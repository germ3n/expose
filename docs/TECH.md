# Tech: exposé-ai.app – Architektur & Stack

Dieses Dokument beschreibt den technischen Aufbau. Produkt und Fluss stehen in `BRIEF.md`, Design in `DESIGN.md` und `brand/tokens.css`.

## 1. Stack im Überblick

| Bereich | Wahl |
|---|---|
| Frontend | Next.js (App Router, TypeScript), Tailwind CSS, **shadcn/ui** |
| Backend | Python 3.12, **FastAPI**, Pydantic v2, SQLAlchemy 2 + Alembic |
| Datenbank | **MySQL 8** (normale Installation, selbst betrieben auf Google Compute Engine, kein Cloud SQL) |
| Datei-Speicher | Google Cloud Storage (PDF-Uploads, Bilder, fertige Exposés) |
| Hosting | **Google Cloud**: Cloud Run, Cloud Load Balancing, Compute Engine (MySQL), Cloud Storage |
| Sprachen | Deutsch, Englisch, Spanisch (`next-intl`), erweiterbar, siehe §15 |
| Auth | E-Mail + Passwort **und** Google-Login |
| PDF-Auslese | `pdfplumber` / PyMuPDF für Text, OpenAI-Vision als Fallback für Scans |
| KI | **OpenAI API (ChatGPT-Modelle)** für Extraktion und Texte |
| Karten & Lage | **Google Maps Platform** (Geocoding, Places, Static Maps, Maps JS) |
| Zahlung | **Stripe** (Einmalkauf, Abo, Rechnungen) |
| PDF-Erzeugung | Headless Chromium (Playwright) rendert dieselbe HTML-Vorlage wie die Vorschau |
| Async-Jobs | Cloud Tasks (HTTP-Tasks an Worker-Endpunkte) |
| Secrets | Secret Manager |

## 2. Systemarchitektur

```
Browser
   │
   ▼
Cloud Load Balancer (HTTPS, Cloud CDN, Cloud Armor)
   ├── /            → Cloud Run: web   (Next.js)
   └── /api/*       → Cloud Run: api   (FastAPI)
                         ├── MySQL auf Compute Engine  Nutzer, Exposés, Käufe
                         │   (eine Instanz, privates VPC)
                         ├── Cloud Storage             Uploads, Bilder, PDFs
                         ├── Cloud Tasks ──► Cloud Run: worker
                         │                    ├── PDF-Auslese + OpenAI
                         │                    ├── Lage-Analyse (Google Maps)
                         │                    └── PDF-Rendering (Chromium)
                         ├── OpenAI API
                         ├── Google Maps Platform
                         └── Stripe  ◄── Webhooks ──► /api/webhooks/stripe
```

- **Ein Repo (Monorepo):** `apps/web`, `apps/api`, `packages/` für geteilte Typen. Der API-Client im Frontend wird aus dem OpenAPI-Schema von FastAPI generiert, damit Frontend und Backend typgleich bleiben.
- **Drei Cloud-Run-Dienste:** `web`, `api`, `worker`. Der `worker` ist vom `api` getrennt, weil Chromium und PDF-Verarbeitung viel Speicher brauchen und anders skalieren.
- **Ein Pfad pro Dienst am Load Balancer:** Frontend und API liegen auf derselben Domain. Dadurch gibt es keine CORS-Probleme und Cookies sind First-Party.

## 3. Hosting, Autoscaling & Load Balancing (Google Cloud)

- **Cloud Run** skaliert automatisch nach Anfragen. Pro Dienst werden `min-instances` und `max-instances` gesetzt (Produktion: `web` und `api` min. 1, damit es keine Kaltstarts im Wizard gibt; `worker` min. 0).
- **Global External Application Load Balancer** vor Cloud Run (Serverless NEG). Er übernimmt TLS, Pfad-Routing, Cloud CDN für statische Assets und **Cloud Armor** (Rate Limiting, WAF-Regeln).
- **MySQL 8, ganz normal** und selbst betrieben auf einer Compute-Engine-VM (kein Cloud SQL, keine Replikation, kein ProxySQL). Eine Instanz, nur private IP im VPC. Cloud Run greift per **Direct VPC egress** zu, Port 3306 ist per Firewall nur für das Cloud-Run-Subnetz offen, TLS ist Pflicht.
  - **Backups:** tägliches `mysqldump` bzw. Disk-Snapshot nach Cloud Storage (EU), Restore wird getestet.
  - **Verbindungen:** kleiner Pool pro Cloud-Run-Instanz, `max-instances` so begrenzt, dass `max_connections` nie erreicht wird.
  - **Monitoring:** Ops Agent, Alarme für Disk-Füllstand, Verbindungen und Erreichbarkeit.
  - Wenn die Last oder Ausfallsicherheit es später verlangt, werden Replica, Pooling oder ein Managed-Dienst nachgerüstet. Die Anwendung spricht nur Standard-MySQL.
- **Stateless-Regel:** Kein Dienst hält Zustand im Speicher oder auf der lokalen Platte. Sessions liegen in der DB bzw. im Cookie, Dateien in Cloud Storage. Nur so funktioniert Autoscaling.
- **Umgebungen:** `dev`, `staging`, `prod` als getrennte Google-Cloud-Projekte. Infrastruktur als Code mit **Terraform**.
- **CI/CD:** GitHub Actions → Cloud Build → Artifact Registry → Cloud Run (Deployment per Revision, Traffic-Split für Rollbacks). Datenbankmigrationen (Alembic) laufen als eigener Schritt vor dem Rollout.
- **Region:** `europe-west3` (Frankfurt), wegen DSGVO und niedriger Latenz in Deutschland.
- **Monitoring:** Cloud Logging, Cloud Monitoring, Error Reporting, Uptime Checks. Strukturierte JSON-Logs mit Request-ID.

## 4. Frontend

### 4.1 Grundlagen

- Next.js mit App Router und TypeScript (strict).
- **shadcn/ui** als Basis (Radix UI + Tailwind). Die Komponenten liegen im Repo unter `components/ui/` und werden an die Marke angepasst.
- **Design Tokens** kommen aus `brand/tokens.css` und werden in `tailwind.config` bzw. die shadcn-Theme-Variablen gemappt. Keine Hex-Werte im Code, nur Tokens. Schrift: Plus Jakarta Sans (via `next/font`).
- Formulare: `react-hook-form` + `zod`. Serverdaten: TanStack Query. Wizard-Zustand lebt im Entwurf auf dem Server, nicht nur im Browser.
- **Live-Vorschau:** Das Exposé wird als HTML-Vorlage in React gerendert (A4-Seiten in CSS `@page`), und derselbe Code läuft im Worker für das PDF. So gilt „Vorschau = PDF“ (siehe `BRIEF.md` §9).
- **Auto-Save:** Änderungen werden entprellt (Debounce) per `PATCH` an den Entwurf gesendet.

### 4.2 Wiederverwendbare Komponenten (verbindliche Regel)

**Bevor eine neue Komponente angelegt wird, muss geprüft werden, ob es sie oder etwas Ähnliches schon gibt.**

Ordnerstruktur:

```
components/
  ui/          shadcn-Primitive (Button, Input, Dialog …) – kaum eigene Logik
  common/      projektweite, generische Bausteine (StatusBadge, EmptyState, PriceInput …)
  wizard/      Wizard-spezifisch (Stepper, FieldWithSourceBadge, MapPanel …)
  expose/      Bausteine der Exposé-Vorlage (Seiten, Eckdatenraster, Kontaktblock …)
  marketing/   Landingpage-Sektionen
COMPONENTS.md  Register aller Komponenten (Name, Zweck, Props, Fundort)
```

Ablauf vor jeder neuen Komponente:

1. **`COMPONENTS.md` durchsuchen** (Name, Zweck, Stichworte).
2. **shadcn/ui prüfen:** Gibt es die Komponente im shadcn-Katalog? Dann per `npx shadcn@latest add <name>` hinzufügen, nicht selbst bauen.
3. **Code durchsuchen** (`grep`/IDE) nach ähnlichen Komponenten oder Mustern.
4. **Erweitern vor Neubauen:** Passt eine bestehende Komponente mit einer zusätzlichen Variante oder Prop (`cva`-Variants), wird sie erweitert.
5. **Nur wenn nichts passt:** neue Komponente anlegen, im richtigen Ordner ablegen und **im selben Pull Request in `COMPONENTS.md` eintragen**.
6. Im PR-Template steht dazu eine Pflicht-Checkbox: „Ich habe geprüft, dass es keine passende Komponente gibt.“

Weitere Regeln: Komponenten sind klein, haben eine Aufgabe, werden über Props gesteuert (keine festen Texte oder Farben), und jede Komponente in `common/` und `expose/` hat einen Storybook-Eintrag.

## 5. Backend (Python)

- **FastAPI** mit klarer Schichtung: `routers/` (HTTP) → `services/` (Geschäftslogik) → `repositories/` (DB) und `integrations/` (OpenAI, Google Maps, Stripe, Storage).
- Jede externe Anbindung liegt hinter einer eigenen Schnittstelle in `integrations/`, damit sie testbar und austauschbar ist.
- Validierung und Schemas mit Pydantic. Migrationen mit Alembic. Tests mit pytest (Integrationen werden gemockt).
- Lange Aufgaben (PDF-Auslese, Lage-Analyse, Textgenerierung, PDF-Rendering) laufen **asynchron** über Cloud Tasks. Das Frontend fragt den Status ab (Polling oder Server-Sent Events).

## 6. Authentifizierung

- **Zwei Wege:** E-Mail + Passwort **oder** Google-Login (OpenID Connect). Beide Wege führen zum selben Konto, verknüpft über die verifizierte E-Mail-Adresse.
- Passwörter mit **Argon2id** gehasht. E-Mail-Bestätigung und „Passwort vergessen“ per Einmal-Link (zeitlich begrenzt).
- Session als **httpOnly-, Secure-, SameSite=Lax-Cookie**, serverseitig in der DB gespeichert (widerrufbar). CSRF-Schutz für schreibende Anfragen.
- Rate Limiting auf Login, Registrierung und Passwort-Reset (Cloud Armor + App-Ebene).
- Nach erfolgreicher Registrierung wird direkt ein neuer Exposé-Entwurf angelegt und der Wizard bei Schritt 1 geöffnet (`BRIEF.md` §5).
- **Ein Nutzer pro Konto.** Keine Teams oder Rollen, kein `account`-Konstrukt. Entschieden: Maklerbüros mit mehreren Nutzern sind nicht vorgesehen.
- Auth wird **selbst im Backend gebaut** (entschieden), kein Identity Platform / Firebase.

## 7. Daten für das Exposé: PDF-Auslese oder manuelle Eingabe

Makler haben zwei Wege, die Eckdaten zu liefern, und beide enden im selben Formular:

1. **PDF-Upload:** Die Daten werden automatisch ausgelesen und vorausgefüllt.
2. **Manuelle Eingabe:** Der Makler füllt das Formular selbst aus, ganz ohne PDF.

Zusätzlich liegen wiederkehrende Angaben im **Makler-Profil** (Logo, Kontaktdaten, Brand Color, Impressum, Hausstil) und werden in jedes neue Exposé übernommen.

### Ablauf der PDF-Auslese

1. Upload direkt nach Cloud Storage per **Signed URL** (Größen- und Typprüfung, Virenscan).
2. Worker extrahiert den Text (`pdfplumber`/PyMuPDF). Bei Scans oder wenig Text: Seiten als Bild an OpenAI-Vision.
3. OpenAI bekommt den Text und ein **JSON-Schema** der Felder (Titel, Objektart, Vermarktungsart, Preis, Wohnfläche, Zimmer, Baujahr, Adresse, Energieausweis, Provision, optionale Felder) und liefert strukturiertes JSON (Structured Outputs).
4. Ergebnis wird mit Pydantic und fachlichen Regeln validiert (Zahlenbereiche, Energieklasse A+ bis H, Adresse geocodierbar).
5. Jedes Feld wird mit **Herkunft** gespeichert: `pdf` | `manual` | `ai`, plus Konfidenz. Das Frontend zeigt automatisch erkannte Felder als solche an (`BRIEF.md` Schritt 1). Fehlende Pflichtfelder werden markiert.
6. Manuelle Änderungen überschreiben immer die Auslese, und eine erneute Auslese überschreibt nie manuell gesetzte Felder.

## 8. KI-Anbindung (OpenAI / ChatGPT)

Zwei Aufgaben: **Datenextraktion** (§7) und **Textgenerierung** (Objektbeschreibung, Lagebeschreibung).

- Zugriff nur serverseitig über das offizielle `openai`-Python-SDK. Der Schlüssel liegt im Secret Manager.
- Modell pro Aufgabe konfigurierbar (z. B. günstigeres Modell für Extraktion, besseres für Texte), nicht im Code fest verdrahtet.
- **Prompts liegen versioniert im Repo** (`apps/api/prompts/`) und nutzen Vorlagen mit klar getrennten Eingabedaten.
- **Keine erfundenen Fakten:** Der Prompt erlaubt nur Angaben aus den übergebenen Daten (Eckdaten, Umfeldanalyse mit Entfernungen). Ausgabe in der **Exposé-Sprache** (Deutsch, Englisch oder Spanisch, siehe §15), im gewählten Ton (zum Stil passend: elegant, modern …).
- **Modell:** zunächst das günstigste verfügbare OpenAI-Modell. Der Modellname steht in der Konfiguration (`OPENAI_MODEL_EXTRACT`, `OPENAI_MODEL_TEXT`) und wird später ohne Codeänderung getauscht. Die Qualität wird mit einem festen Satz Testobjekte pro Sprache geprüft, bevor das Modell gewechselt wird.
- Texte sind frei editierbar und können neu generiert werden. Manuell bearbeitete Texte werden nicht ohne Bestätigung überschrieben.
- Kosten- und Missbrauchsschutz: Limit für Neugenerierungen pro Exposé und Nutzer, Timeouts, Retries mit Backoff, Logging von Token-Verbrauch.
- **Datenschutz:** Auftragsverarbeitungsvertrag (AVV) mit OpenAI, EU-Datenverarbeitung wenn möglich, keine Nutzung der Daten zum Training. Personenbezogene Daten (Eigentümernamen u. Ä.) werden vor dem Senden entfernt, wenn sie für die Aufgabe nicht nötig sind.

## 9. Google Maps: Lage & Umfeldanalyse

APIs der Google Maps Platform:

| Zweck | API |
|---|---|
| Adresse → Koordinaten (und Autocomplete im Formular) | Geocoding API, Places Autocomplete |
| Einrichtungen in der Nähe (Supermärkte, Bahnhöfe, Schulen, Ärzte …) | **Places API (New) – Nearby Search** |
| Entfernung / Gehzeit | Routes API (Compute Route Matrix) oder Luftlinie als günstige Näherung |
| Interaktive Karte im Wizard (Schritt 2) | Maps JavaScript API |
| Karte als Bild im Exposé-PDF | Maps Static API |

Ablauf:

1. Adresse wird geocodiert. Koordinaten werden am Exposé gespeichert.
2. Pro Kategorie (Einkaufen, ÖPNV, Sport, Bildung, Gesundheit, Gastronomie, Freizeit/Natur, siehe `BRIEF.md` Schritt 2) wird eine Nearby Search mit passenden Place-Types und Radius ausgeführt. Pro Kategorie werden die nächsten N Treffer behalten.
3. Entfernungen werden berechnet und gerundet („Bahnhof – 450 m“).
4. Ergebnis wird als strukturierte Daten am Exposé gespeichert und fließt in die KI-Lagebeschreibung ein.
5. **Adress-Datenschutz:** Ist „Adresse verbergen“ aktiv, wird die Karte im Exposé auf Stadtteil-Ebene gezoomt und der exakte Pin nicht gezeigt. Die genauen Koordinaten werden nur für die Analyse benutzt und nicht ins Exposé-Rendering gegeben.
6. **Limit:** Pro Exposé sind höchstens 2 Analysen erlaubt (Zähler am Exposé, serverseitig geprüft). Danach nur noch Anzeige des gespeicherten Ergebnisses.
7. **Kosten:** Ergebnisse werden pro Exposé gespeichert (kein erneutes Abfragen bei jedem Aufruf), der API-Schlüssel ist per HTTP-Referrer bzw. IP eingeschränkt, es gibt Budget-Alarme und Quoten in Google Cloud. Die Nutzungsbedingungen von Google (Attribution, Caching-Grenzen für Places-Daten) werden beachtet.

## 10. Zahlung (Stripe)

Zwei Modelle laufen parallel (`BRIEF.md` §3):

**A) Einmalkauf pro Exposé: 30 €**

- Stripe **Checkout Session** (`mode=payment`) mit einem Produkt/Preis „Exposé“ und der `expose_id` in den Metadaten.
- Die Freischaltung passiert **nur per Webhook** (`checkout.session.completed`), nie über die Weiterleitungs-URL. Danach: Exposé = `purchased`, Bearbeitungszähler = 3, Download ohne Wasserzeichen freigegeben.
- Webhooks sind idempotent (Event-ID wird gespeichert) und die Signatur wird geprüft.

**B) Abonnement für Vielnutzer**

- Stripe Checkout (`mode=subscription`) und das **Stripe Customer Portal** für Kündigung, Zahlungsmittel und Rechnungen.
- Zustand des Abos kommt aus Webhooks (`customer.subscription.*`, `invoice.paid`, `invoice.payment_failed`) und wird in der DB gespiegelt.
- **Drei Stufen: Starter, Pro, Ultra.** Preise und Kontingente sind Platzhalter und werden nachgetragen. Sie stehen nicht im Code, sondern in der Tabelle `plans` (Stripe-Price-ID, Kontingent) und werden per Seed/Migration befüllt:

  | Plan | Preis / Monat | Exposés / Monat |
  |---|---|---|
  | Starter | `TBD` | `TBD` |
  | Pro | `TBD` | `TBD` |
  | Ultra | `TBD` | `TBD` |

- Beim Download prüft das Backend: bezahltes Einzel-Exposé **oder** aktives Abo mit freiem Kontingent. Ein Download über das Abo verbraucht ein Kontingent.
- Plan-Wechsel (Up-/Downgrade) läuft über das Customer Portal, Proration übernimmt Stripe.

**Gemeinsam**

- Stripe-Kunde (`stripe_customer_id`) wird beim ersten Kauf angelegt und am Konto gespeichert. Keine Kartendaten im eigenen System.
- **Umsatzsteuer:** **Stripe Tax** ist aktiviert, Registrierung in Deutschland, **19 % USt** werden berechnet und abgeführt. Produkte erhalten einen Steuercode für elektronisch erbrachte Dienstleistungen und ein festes `tax_behavior` (netto oder brutto, siehe `todo.md`). Im Checkout wird die Steuer-ID (USt-IdNr.) von Firmenkunden erfasst (`tax_id_collection`). Die Adresse wird für die Steuerberechnung erhoben.
- **Rechnungen:** Automatisch über Stripe (Invoicing für Einmalkäufe aktiviert) mit ausgewiesener Umsatzsteuer, Ablage und Download im Konto. Pflichtangaben auf der Rechnung (Firmenname, Anschrift, USt-IdNr./Steuernummer) werden in den Stripe-Einstellungen hinterlegt. Steuerberater prüft die Einrichtung.
- Die Preise `30 €` und die Abo-Preise sind Konfiguration in Stripe, nicht im Code.
- Zahlungsmethoden: Karte, SEPA-Lastschrift, ggf. PayPal/Apple Pay/Google Pay.
- Widerrufsrecht bei digitalen Inhalten: Zustimmung zum sofortigen Beginn und Verzicht auf Widerruf wird im Checkout abgefragt und gespeichert (mit AGB/Widerrufsbelehrung abstimmen).

## 11. Datenmodell (Kern, MySQL)

| Tabelle | Inhalt |
|---|---|
| `users` | id, email, password_hash (nullable bei Google), locale (`de`/`en`/`es`), region (Ländercode, z. B. `DE`), email_verified_at, created_at |
| `oauth_identities` | user_id, provider (`google`), provider_user_id |
| `sessions` | id, user_id, expires_at, user_agent |
| `broker_profiles` | user_id, firma, logo_key, brand_color, kontaktdaten, foto_key, impressum |
| `house_styles` | user_id, layout_style, palette (JSON), font_pair |
| `exposes` | id, user_id, language (`de`/`en`/`es`), region, status (`draft` / `purchased` / `downloaded`), title, data (JSON, strukturierte Felder), field_sources (JSON: pdf/manual/ai), style (JSON), purchased_at, first_downloaded_at |
| `expose_files` | expose_id, type (`source_pdf` / `photo` / `floorplan` / `render`), storage_key, position, is_cover |
| `location_results` | expose_id, lat, lng, category, name, distance_m, place_id |
| `expose_texts` | expose_id, kind (`object` / `location`), text, is_manual_edit, version |
| `orders` | id, user_id, expose_id, stripe_session_id, amount, status |
| `subscriptions` | user_id, stripe_subscription_id, plan_id, status, current_period_end |
| `plans` | id, name (`starter` / `pro` / `ultra`), stripe_price_id_month, stripe_price_id_year, monthly_quota (Werte `TBD`) |
| `invoices` | user_id, stripe_invoice_id, pdf_url, amount, issued_at |
| `webhook_events` | stripe_event_id (unique), processed_at |
| `jobs` | id, expose_id, kind, status, error, created_at |

Strukturierte Eckdaten liegen als JSON am Exposé (flexibel für optionale Felder), Felder, nach denen gefiltert oder sortiert wird (Status, Datum, Titel), sind eigene Spalten mit Index. Alle Migrationen laufen über Alembic.

## 12. Dateien & PDF-Erzeugung

- Uploads (Fotos, Grundrisse, Quell-PDFs) gehen direkt per Signed URL nach Cloud Storage. Bilder werden serverseitig verkleinert und in Web- und Druckgröße abgelegt.
- Der Bucket ist **privat**. Auslieferung nur über kurzlebige Signed URLs nach Rechteprüfung.
- Das PDF entsteht im Worker: Chromium öffnet die interne Render-Route der Exposé-Vorlage (A4, `@page`), mit Schriften, Farben und Bildern aus dem Entwurf, und druckt als PDF.
- **Ansicht vor dem Kauf:** Der Makler sieht das Exposé als A4-Seiten direkt im Browser (HTML-Vorschau), **immer mit Wasserzeichen**. Das Wasserzeichen ist Teil des Renderings und kann nicht per Parameter abgeschaltet werden. Ein Download der Vorschau wird nicht angeboten.
- **Duplizieren:** Ein heruntergeladenes (gesperrtes) Exposé kann als neuer Entwurf kopiert werden. Das Duplikat ist ein neues Exposé und braucht einen neuen Kauf bzw. ein neues Abo-Kontingent.
- Das unmarkierte PDF wird erst nach bestätigter Zahlung (bzw. Abo-Kontingent) erzeugt und ausgeliefert. Es gibt keinen Weg, die saubere Version vorher anzufordern.
- **Keine Bearbeitung nach dem Download.** Bearbeiten ist nur im Status `draft` möglich. Mit dem ersten Download des bezahlten PDFs wechselt das Exposé auf `downloaded` und wird schreibgeschützt (serverseitig erzwungen, alle `PATCH`/Regenerier-Endpunkte lehnen es ab). Weitere Downloads derselben Datei sind möglich. Der Zähler `edits_remaining` entfällt.
- Der Makler wird vor dem Bezahlen und vor dem Download deutlich darauf hingewiesen, dass danach nichts mehr geändert werden kann.

## 13. Sicherheit & Datenschutz (DSGVO)

- Hosting in der EU, alle Verbindungen per TLS, Verschlüsselung at rest (MySQL-Disk, Backups, Cloud Storage).
- Auftragsverarbeitungsverträge mit Google Cloud, OpenAI und Stripe. Verzeichnis von Verarbeitungstätigkeiten, Datenschutzerklärung entsprechend.
- **Konto ist immer Pflicht:** Auch Einzelkäufer melden sich mit E-Mail an (bzw. Google). Die E-Mail-Adresse wird für die Erinnerungen unten gebraucht.
- **Abonnenten:** Exposés, generierte Texte, hochgeladene PDFs und Bilder bleiben dauerhaft gespeichert, solange das Abo aktiv ist. Mit Ablauf des Abos werden sie **1 Monat später gelöscht** (`GRACE_DAYS = 30`). Der Nutzer erhält vorher **Erinnerungs-E-Mails** (Ende des Abos, ca. 7 Tage vor der Löschung) und kann in der Frist alles herunterladen. Reaktiviert er das Abo, wird die Löschung abgebrochen.
- **Einzelkäufer ohne Abo:** Daten bleiben erhalten, bis das Konto **6 Monate inaktiv** ist (kein Login). Dann geht eine E-Mail raus: Das Konto wird **in 1 Monat gelöscht** (`INACTIVITY_MONTHS = 6`, `INACTIVITY_WARNING_DAYS = 30`). Meldet sich der Nutzer in der Frist an, ist er wieder aktiv und die Löschung entfällt. Sonst werden Konto, Exposés und Dateien gelöscht.
- Ein täglicher Job (Cloud Scheduler → Worker) prüft Abo-Ende und Inaktivität, verschickt Erinnerungen und führt Löschungen aus. Gesendete Erinnerungen werden gespeichert, damit nichts doppelt verschickt wird.
- Löschfunktion für Konto und Daten auf Wunsch des Nutzers (DSGVO). Rechnungen sind ausgenommen.
- Rechnungsdaten unterliegen den gesetzlichen Aufbewahrungsfristen (Steuerrecht) und werden davon ausgenommen.
- Upload-Härtung: Dateityp- und Größenprüfung, Virenscan, keine Ausführung von Inhalten.
- Secrets nur im Secret Manager, minimale IAM-Rechte pro Dienst (eigene Service Accounts).
- Eingaben werden validiert, Ausgaben escaped, Prompt-Injection aus hochgeladenen PDFs wird durch strikte Schema-Ausgabe und Nicht-Ausführung von Anweisungen aus Dokumenten entschärft.

## 14. Qualität & Entwicklung

- Lint/Format: ESLint + Prettier (Frontend), Ruff + mypy (Backend).
- Tests: Vitest + Playwright (Frontend, E2E für den Wizard), pytest (Backend), Contract-Tests gegen das OpenAPI-Schema.
- Stripe lokal mit der Stripe CLI (Webhook-Weiterleitung), Test-Modus in `dev`/`staging`.
- Feature-Flags für unfertige Teile (z. B. Abo).
- Lokale Entwicklung per Docker Compose (MySQL, API, Web, Storage-Emulator).

## 15. Mehrsprachigkeit (i18n)

Start mit **Deutsch (`de`), Englisch (`en`) und Spanisch (`es`)**. Weitere Sprachen müssen ohne Umbau ergänzbar sein.

**Zwei getrennte Spracheinstellungen:**

| Einstellung | Wo | Wirkt auf |
|---|---|---|
| **UI-Sprache** | `users.locale` (und URL-Präfix) | Oberfläche, Landingpage, E-Mails, Fehlermeldungen, Rechnungen |
| **Exposé-Sprache** | `exposes.language` (Wizard, Schritt 4) | Objekt- und Lagebeschreibung, feste Texte und Überschriften im Exposé, Kategorienamen der Umfeldanalyse |

Ein Makler kann also die Oberfläche auf Deutsch nutzen und ein Exposé auf Englisch oder Spanisch erstellen.

- **Frontend:** `next-intl` mit Locale-Routing (`/de`, `/en`, `/es`), Übersetzungen als JSON pro Sprache (`messages/de.json` …). Keine Texte hart im Code, auch nicht in Komponenten (siehe §4.2: Texte kommen per Props bzw. Übersetzungsschlüssel). Standardsprache `de`, Erkennung über `Accept-Language`, Auswahl wird im Cookie und am Konto gespeichert. `hreflang` und lokalisierte Metadaten für SEO.
- **Fehlende Übersetzungen** lassen den CI-Build fehlschlagen (Prüfskript vergleicht Schlüssel aller Sprachen).
- **Formate:** Zahlen, Währung, Datum und Flächen (m²) über `Intl`, abhängig von der Sprache.
- **Backend:** API liefert **Fehlercodes**, keine Fließtexte. Die Übersetzung passiert im Frontend. E-Mails (Bestätigung, Passwort-Reset, Rechnung) werden pro `users.locale` aus Vorlagen gerendert.
- **KI-Texte:** Prompts haben eine Sprachvariable. Das Modell schreibt direkt in der Exposé-Sprache (keine nachträgliche Übersetzung). Stiltests pro Sprache.
- **Exposé-Vorlage:** Feste Texte (Überschriften wie „Ausstattung“, Labels der Eckdaten, rechtliche Hinweise) kommen aus denselben Sprachdateien. Schriften müssen alle Sonderzeichen abdecken (ä, ö, ü, ß, ñ, ¿, ¡, á, é, í, ó, ú). Texte in anderen Sprachen sind unterschiedlich lang, daher muss das Layout flexibel sein.
- **Google Maps:** `languageCode` bzw. `language` wird an Places und Geocoding übergeben, damit Namen und Kategorien in der Exposé-Sprache erscheinen.
- **Stripe:** Checkout und Customer Portal werden mit `locale` der UI-Sprache geöffnet. Rechnungen in der Sprache des Kunden.
- **Rechtstexte** (Impressum, Datenschutz, AGB, Widerruf): rechtlich verbindlich ist zunächst die deutsche Fassung, Übersetzungen werden als unverbindliche Komfortfassung gekennzeichnet (mit Anwalt klären).
- **Region statt fester Rechtslage:** Pflichtangaben (z. B. Energieausweis, Provision) und rechtliche Hinweise im Exposé richten sich nach der **Region des Nutzers** (`users.region`, Ländercode), nicht nach der Exposé-Sprache. Die Region wird bei der Registrierung bzw. im Profil gewählt (Vorschlag aus Browsersprache/IP, änderbar) und beim Anlegen in `exposes.region` kopiert.
  - Die Regeln liegen als **Konfiguration pro Region** vor (`regions/<code>.json`): Pflichtfelder, optionale Felder, Auswahllisten (z. B. Energieklassen), Pflichttexte und Hinweise, Maßeinheiten, Währung. Wizard-Formular, Validierung, KI-Prompt und Exposé-Vorlage lesen daraus. Keine Länderlogik im Code verstreut.
  - **Startregionen:** Deutschland (`DE`), Spanien (`ES`), England/Großbritannien (`GB`), USA (`US`), Australien (`AU`). Weitere kommen über neue Konfigurationen. Wer Spanisch wählt, bekommt nicht automatisch spanisches Recht, die Region entscheidet. Englisch wird in `GB`, `US` und `AU` genutzt, die Regionen unterscheiden sich aber bei Pflichtangaben, Einheiten (z. B. m² oder sq ft) und Schreibweise (britisch, amerikanisch, australisch).
  - **Währung der Objektpreise:** Der Preis des Objekts im Exposé steht in der Währung der Region (€, £, $, A$). Das ist unabhängig davon, in welcher Währung der Makler uns bezahlt.
  - Google Maps bekommt `region` als Hinweis (Geocoding, Places).

## 16. Entscheidungen

- **Auth:** selbst im Backend gebaut.
- **Datenbank:** ganz normales, selbst betriebenes MySQL auf einer VM (kein Cloud SQL, keine Replikation), siehe §3.
- **Referenz-Exposés (ca. 100):** nur Inspiration. Layout-Stile werden eigenständig als parametrisierbare React-Vorlagen entworfen.
- **Abo:** Starter, Pro, Ultra. Preise und Kontingente `TBD`. **Ungenutzte Kontingente verfallen** am Ende des Abrechnungszeitraums.
- **Bearbeitung:** nur vor dem ersten Download. Davor Ansicht als A4 im Browser, nur mit Wasserzeichen.
- **Teams:** nein, ein Nutzer pro Konto.
- **Maps-Limit:** maximal **2 Lage-Analysen pro Exposé** (`MAX_LOCATION_ANALYSES = 2`). Das Ergebnis wird gespeichert und nicht bei jedem Aufruf neu abgefragt.
- **Inaktivität:** „aktiv“ heißt einfach **Login**. 6 Monate ohne Login lösen die Lösch-Erinnerung aus.
- **Später festgelegt:** Abo-Preise und Kontingente, OpenAI-Modell, Kleinunternehmerregelung.
- **Preise:** netto. Auf alle Preise kommen 19 % USt dazu (Stripe Tax). Angezeigt wird „zzgl. 19 % USt“.
- **Kündigung:** Abos sind jederzeit kündbar (Customer Portal).
- **Exposé duplizieren:** ja. Ein Duplikat zählt als **neues Exposé** (neuer Kauf bzw. Abo-Kontingent), siehe §12.
- **Jahreszahlung:** Rabatt von **2 Monatspreisen** (Jahrespreis = 10 × Monatspreis, also zwei Monate gratis). In Stripe pro Plan ein zweiter Price mit Intervall `year`. Preise `TBD`.
- **Region:** Pflichtangaben und Hinweise im Exposé richten sich nach der **Region des Nutzers**, siehe §15. Startregionen: **DE, ES, GB, US, AU**.
- **Abrechnung:** alle Preise von exposé-ai.app (30 €, Abos) bleiben in **Euro**, in allen Regionen. Die Steuerbehandlung außerhalb Deutschlands wird später geklärt.
- **Sprachen:** Deutsch, Englisch, Spanisch (erweiterbar), siehe §15.
- **OpenAI-Modell:** zunächst das günstigste verfügbare Modell. Das Modell ist per Konfiguration austauschbar und wird später geändert.
- **Steuer:** **Stripe Tax**, 19 % Umsatzsteuer werden abgeführt.
- **Rechtstexte, Firmendaten, Mail-Dienst:** vorerst übersprungen (Platzhalter), später nachtragen.
- **Domain:** vorgesehen ist `expose-ai.app`, bis dahin `homepage.gs` (Konfiguration `APP_DOMAIN` bzw. Terraform `domain`).
- **Aufbewahrung:** Abonnenten: nach Abo-Ende 1 Monat bis zur Löschung. Einzelkäufer: nach 6 Monaten Inaktivität Erinnerung, 1 Monat später Löschung. Beide mit E-Mail-Erinnerung, siehe §13.

Offene Punkte stehen in **`todo.md`**.

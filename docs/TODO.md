# TODO: offene Punkte

Entscheidungen stehen in `tech.md` §16. Hier nur, was noch offen oder zu bauen ist.

## A. Entscheidungen offen

- [ ] **Regelwerk je Region festlegen** (`DE`, `ES`, `GB`, `US`, `AU`): Pflichtfelder, Pflichttexte und Hinweise, z. B. Energieausweis (DE: Energieausweis, ES: Certificado de Eficiencia Energética, GB: EPC, US/AU: andere bzw. keine bundesweite Pflicht), Provisionsangaben, Einheiten (m² / sq ft), Schreibweisen, Währung des Objektpreises (€ / £ / $ / A$). Wer liefert und prüft die Regeln (Anwalt oder Makler vor Ort)?

## B. Bewusst später (übersprungen)

- [ ] **Umsatzsteuer außerhalb Deutschlands** (EU-OSS/Reverse Charge, GB, US, AU) und Stripe-Tax-Registrierungen: wird später geklärt (Steuerberater).
- [ ] **Später festlegen:** Abo-Preise und Kontingente (netto), OpenAI-Modell samt Kostenbudget, Kleinunternehmerregelung (Steuerberater).
- [ ] **Rechtstexte** (Impressum, Datenschutz, AGB, Widerruf; Sprachfassungen DE/EN/ES).
- [ ] **Firmendaten** für Rechnung, Impressum und Stripe (Name, Anschrift, USt-IdNr.).
- [ ] **Mail-Dienst** und Absenderadresse. Wird spätestens für Bestätigung, Passwort-Reset und die Lösch-Erinnerungen gebraucht.
- [ ] **Domain** (vorgesehen: `expose-ai.app`; bis dahin läuft die Seite auf `homepage.gs`; Konfiguration `APP_DOMAIN` bzw. Terraform `domain`): betrifft Google-OAuth-Redirect, Stripe-Webhook, E-Mail-Absender, Maps-Key, Cookies.
- [ ] **Landingpage-Platzhalter** in `LANDINGPAGE.md` (Zielgruppen der Pläne).

## C. Infrastruktur

- [ ] Google-Cloud-Projekte `dev`, `staging`, `prod` anlegen, Terraform-Grundgerüst.
- [ ] Eine Compute-Engine-VM mit normalem MySQL 8: Maschinentyp, Disk-Größe, private IP, Firewall, TLS.
- [ ] Tägliches Backup nach Cloud Storage und Restore-Test.
- [ ] Monitoring und Alarme (Disk, Verbindungen, Erreichbarkeit).
- [ ] Cloud Run (`web`, `api`, `worker`) hinter Load Balancer mit Autoscaling, Cloud Armor.
- [ ] Cloud Scheduler für den täglichen Lösch-/Erinnerungs-Job.

## D. Umsetzung

- [ ] Repo-Setup (Monorepo `apps/web`, `apps/api`, `packages/`), CI/CD.
- [ ] `COMPONENTS.md` und PR-Template mit Pflicht-Checkbox „Komponente geprüft“.
- [ ] shadcn/ui mit `brand/tokens.css` verbinden.
- [ ] i18n-Grundgerüst (`next-intl`, `messages/de|en|es.json`, CI-Prüfung auf fehlende Schlüssel).
- [ ] Auth: E-Mail + Passwort (Argon2id), Google-Login, Verifizierung, Passwort-Reset, Sessions. Auch Einzelkäufer brauchen ein Konto.
- [ ] PDF-Auslese (Text + Vision-Fallback) mit JSON-Schema und Feldherkunft (`pdf` / `manual` / `ai`).
- [ ] Wizard Schritte 1–6 mit Auto-Save und Live-Vorschau.
- [ ] Lage-Analyse mit Google Maps (Nearby Search, Entfernungen, Karte, Adress-Datenschutz), max. 2 Analysen pro Exposé.
- [ ] KI-Texte (Objekt, Lage) in DE/EN/ES, Prompts im Repo.
- [ ] Exposé-Vorlagen (Stile, Farben, Schriften mit ä/ö/ü/ß/ñ/¿), Inspiration aus den ca. 100 Referenz-Exposés.
- [ ] A4-Browseransicht mit festem Wasserzeichen, PDF-Rendering mit Chromium im Worker.
- [ ] Sperre nach erstem Download (Status `downloaded`, serverseitig) und Warnhinweise im UI.
- [ ] Exposé duplizieren.
- [ ] Stripe: Einmalkauf, Abo (Starter/Pro/Ultra, jederzeit kündbar), Customer Portal, idempotente Webhooks, Stripe Tax 19 % USt, Preise netto, Rechnungen im Konto.
- [ ] Monatskontingent mit Verfall am Periodenende. Jahresabo: 10 × Monatspreis, Kontingent weiterhin monatlich.
- [ ] Regionen-Konfiguration (`regions/<code>.json`) mit Pflichtfeldern und Pflichttexten, Start `DE`, `ES`, `GB`, `US`, `AU`; Region im Profil wählbar.
- [ ] Lösch-Job: Abo-Ende + 1 Monat (`GRACE_DAYS = 30`); Einzelkäufer: 6 Monate ohne Login → Mail → 1 Monat später Löschung. Erinnerungs-Mails, Abbruch bei Reaktivierung bzw. Login, keine doppelten Mails.
- [ ] DSGVO: AVV mit Google Cloud, OpenAI, Stripe, Mail-Dienst; Konto-Löschfunktion.
- [ ] Tests: pytest, Vitest, Playwright (E2E Wizard und Bezahlfluss im Stripe-Testmodus).

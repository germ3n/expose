# DSGVO: offene Punkte und Stand

Stand: 12.10.2026. Grundlage ist eine Prüfung des Codes und der Terraform-Konfiguration. Nicht geprüft wurden
abgeschlossene Verträge, die Live-Einstellungen bei Stripe, Google, Cloudflare und Telegram sowie die Sichtbarkeit des
GitHub-Repos. Das Dokument ist keine Rechtsberatung; Abschnitt 1 und 3 sollte ein Datenschutzanwalt bestätigen.

Reihenfolge: Abschnitt 1 ist vor dem Start mit echten Kunden zu erledigen. Abschnitt 2 sind Werte, die nur Sie kennen.
Abschnitt 3 sind Entscheidungen in Grauzonen. Abschnitt 4 zeigt, was im Code noch offen ist, Abschnitt 5, was erledigt ist.

## 1. Liegt bei Ihnen: vor dem Start

### 1.1 Rechtstexte fertigstellen (Art. 12–14 DSGVO, § 5 DDG)

- [x] Firmendaten (Einzelunternehmen Berat Uzun, Beyou Productions), Aufsichtsbehörde (BayLDA) und Fristen
      eingetragen (14.10.2026).
- [ ] Texte anwaltlich prüfen lassen, dann den Entwurfshinweis auf den Seiten entfernen
      (`legal.draft` in `messages/*.json`, Anzeige in `app/[locale]/(marketing)/legal/[doc]/page.tsx`).

### 1.2 Verträge mit Dienstleistern (Art. 28, 44 ff. DSGVO)

Für jeden Dienstleister: Auftragsverarbeitungsvertrag abschließen bzw. dessen Geltung dokumentieren, Grundlage der
Übermittlung in Drittländer festhalten (Data Privacy Framework und/oder Standardvertragsklauseln), Ablage des Nachweises.

- [ ] **Google Cloud** (Hosting, Datenbank, Dateien): Cloud Data Processing Addendum in der Konsole akzeptieren.
- [ ] **Google Maps Platform**: Bedingungen prüfen. Die Datenschutzerklärung sagt, Google sei dort eigener
      Verantwortlicher; bitte bestätigen und sonst Abschnitt 8 anpassen.
- [ ] **Google Analytics** (nur falls eingesetzt): Auftragsverarbeitung in den Analytics-Einstellungen akzeptieren,
      Aufbewahrungsdauer wählen (2 oder 14 Monate) und in Abschnitt 13 eintragen, Google Signals aus lassen.
- [ ] **Anthropic** (KI): Data Processing Addendum, Standardvertragsklauseln, Aufbewahrungsdauer der Eingaben klären
      (ggf. Zero Data Retention vereinbaren) und in Abschnitt 7 eintragen. Bestätigen, dass kein Training erfolgt.
- [ ] **Stripe**: Data Processing Agreement (Teil der Stripe-Verträge) dokumentieren.
- [ ] **Mail-Dienstleister**: AVV abschließen, Anbieter und Sitz in Abschnitt 10 eintragen.
- [ ] **Cloudflare** (nur falls Turnstile aktiv): Data Processing Addendum dokumentieren; „Pre-Clearance“ im Widget
      ausgeschaltet lassen, sonst stimmt die Datenschutzerklärung nicht mehr.
- [x] **Telegram**: erhält seit 14.10.2026 keine personenbezogenen Daten mehr (nur Ereignis und Betrag). Ursprünglich: Ohne geklärte Vertragsgrundlage besser abschalten
      (`TELEGRAM_BOT_TOKEN` entfernen) und den Absatz in Abschnitt 15 der Datenschutzerklärung streichen.

### 1.3 Vertrag mit Ihren Kunden (Art. 28 DSGVO)

- [x] **Auftragsverarbeitungsvertrag für Makler** entworfen (`content/legal/{de,en}/dpa.md`, Seite `/legal/dpa`,
      14.10.2026); anwaltlich prüfen lassen. Ursprüngliche Aufgabe: Makler laden Unterlagen und Fotos mit Daten von
      Eigentümern und Mietern hoch; dafür sind Sie Auftragsverarbeiter. AGB § 17 und Datenschutzerklärung Abschnitt 20
      verweisen bereits auf diesen Vertrag, er existiert aber noch nicht. Inhalt: Gegenstand, Art der Daten,
      technische und organisatorische Maßnahmen, Liste der Unterauftragsverarbeiter (die Dienstleister aus 1.2).

### 1.4 Dokumentation und Abläufe (Art. 30, 32–34, 12 DSGVO)

- [ ] **Verzeichnis von Verarbeitungstätigkeiten** anlegen. Die Abschnitte 3 bis 14 der Datenschutzerklärung sind
      eine brauchbare Vorlage: Zweck, Daten, Empfänger, Rechtsgrundlage, Löschfrist je Verarbeitung.
- [ ] **Technische und organisatorische Maßnahmen** aufschreiben (Verschlüsselung, Zugriffsrechte, Sicherungen,
      Löschkonzept). Wird auch als Anlage zum Kunden-AVV gebraucht.
- [ ] **Ablauf bei Datenpannen**: Wer bewertet, wer meldet innerhalb von 72 Stunden an die Aufsichtsbehörde, wie
      werden Betroffene informiert.
- [ ] **Ablauf für Betroffenenanfragen** (Auskunft, Löschung, Berichtigung, Dateien herausgeben): Frist ein Monat.
      Anfragen kommen über das Kontaktformular mit dem Thema „Datenschutz & meine Daten“ (Betreff `[Support/privacy]`)
      oder per E-Mail. Der Datenexport im Profil enthält keine hochgeladenen Dateien; diese müssen auf Anfrage von
      Hand aus dem Speicher geholt werden (`users/<Konto-ID>/` im Bucket). Identität über die Konto-E-Mail prüfen.
- [ ] **Zugriffe im Team** regeln: Wer hat Zugriff auf Google Cloud, Stripe, das Support-Postfach, die
      Telegram-Gruppe und das GitHub-Repo. Das Deploy-Konto und das Repo sind besonders schützenswert.
- [ ] Prüfen, ob ein **Datenschutzbeauftragter** benannt werden muss (in Deutschland in der Regel ab 20 Personen,
      die ständig mit der automatisierten Verarbeitung personenbezogener Daten beschäftigt sind) und Abschnitt 1 der
      Datenschutzerklärung entsprechend ausfüllen.

## 2. Liegt bei Ihnen: Werte, die eingetragen oder bestätigt werden müssen

Am 14.10.2026 eingetragen; bei Änderungen im Code den Text anpassen:

| Wo | Wert | Quelle im Code / Betrieb |
|---|---|---|
| Datenschutzerklärung 3 | Server-Protokolle 30 Tage | Google Cloud Logging, Standard-Bucket |
| Datenschutzerklärung 4 | IP-Hash bei Registrierung 12 Stunden | `SIGNUP_WINDOW_HOURS` |
| Datenschutzerklärung 7 | Anthropic, Aufbewahrung bis 30 Tage | mit dem abgeschlossenen Vertrag abgleichen |
| Datenschutzerklärung 9, 17 | Rechnungen 8 Jahre | `BILLING_RETENTION_YEARS=8` |
| Datenschutzerklärung 10, 17 | Nachweise zu Bestellungen und Kündigungen 4 Jahre | `PROOF_RETENTION_YEARS=4` |
| Datenschutzerklärung 11 | E-Mail-Versand über Resend | Sitz und DPA bei Resend prüfen |
| Datenschutzerklärung 13 | `NEXT_LOCALE` bis zum Schließen des Browsers, `theme` im lokalen Speicher | im Browser geprüft |
| Datenschutzerklärung 14 | Google Analytics: Aufbewahrung 2 Monate | in Google Analytics einstellen |
| Datenschutzerklärung 17 | Datensicherungen 7 Tage | Terraform; Soft Delete im Bucket prüfen |
| AGB | Kündigungsfrist für uns 30 Tage, Preisänderungen 6 Wochen vorher, Haftung = Entgelte der letzten 12 Monate, Empfehlung 5 Exposés nach der ersten Zahlung der geworbenen Person, ohne Obergrenze, Gerichtsstand Waldkraiburg | `terraform.tfvars`: `REFERRAL_FREE_EXPOSES_INVITER=5`, `REFERRAL_REWARD_AFTER=payment`, `REFERRAL_MAX_REWARDED_SIGNUPS=0` |

## 3. Grauzonen: bitte bewusst entscheiden

### 3.1 Verbraucher oder nur Unternehmer: entschieden (14.10.2026)

Verkauft wird an Unternehmer und Verbraucher. Umgesetzt sind Bruttopreise, die ausdrückliche Zustimmung zum Erlöschen
des Widerrufsrechts vor der Zahlung (Tabelle `consents`, mit Wortlaut, Zeitpunkt und E-Mail-Adresse; bleibt nach einer
Kontolöschung erhalten) und der Kündigungsbutton (`/kuendigen`, Tabelle `cancellations`). Beides sind neue
Verarbeitungen: Zweck Nachweis gegenüber dem Kunden, Rechtsgrundlage Art. 6 Abs. 1 lit. c und f DSGVO, Speicherdauer
in der Datenschutzerklärung festlegen.

### 3.2 Cloudflare Turnstile ohne Einwilligung

Turnstile läuft ohne Einwilligung als „unbedingt erforderlich“ (§ 25 Abs. 2 Nr. 2 TDDDG). Das ist vertretbar, aber
nicht gerichtlich geklärt, und Cloudflare nutzt die Daten zusätzlich, um die eigene Erkennung zu verbessern. Wer das
Risiko nicht tragen will: Turnstile aus lassen (Standard) oder einen Anbieter ohne Eigennutzung wählen.

### 3.3 KI-Verarbeitung von Unterlagen und Fotos

E-Mail-Adressen, Telefonnummern und Bankverbindungen werden vor dem Versand aus dem Text entfernt. Namen im Text,
gescannte PDF-Seiten und Fotos (Personen, Kfz-Kennzeichen, Klingelschilder) gehen unverändert an den KI-Anbieter in die
USA. Das ist nur über den Kunden-AVV, den Vertrag mit dem KI-Anbieter und den Hinweis an die Makler abgedeckt, nicht
technisch. Empfehlung: im Wizard beim Foto-Upload einen Hinweis ergänzen, keine erkennbaren Personen hochzuladen.

### 3.4 Telegram-Benachrichtigungen: erledigt (14.10.2026)

Telegram erhält nur noch die Art des Ereignisses (Registrierung, Zahlung) und den Betrag, keine Konto-Kennung, keinen
Empfehlungscode und keine E-Mail-Adresse (`app/services/notify.py`). `TELEGRAM_SHOW_EMAIL=true` darf nicht gesetzt
werden, sonst gehen E-Mail-Adresse und Kennung wieder an Telegram.

### 3.5 Einwilligungs-Nachweis (Art. 7 Abs. 1 DSGVO)

Die Auswahl im Cookie-Hinweis wird nur im Browser des Besuchers gespeichert, es gibt kein serverseitiges Protokoll.
Das ist verbreitet und spart Daten, im Streitfall lässt sich die einzelne Einwilligung aber nicht belegen. Belegt
werden kann der Aufbau des Banners (Screenshots und Code-Stand je Version aufbewahren).

### 3.6 Importierte Inserate und Objektadressen

Der Import von Internetadressen ist „nur für eigene Inserate“, das wird aber nicht geprüft. Importierte Seiten können
Ansprechpartner enthalten. Die Objektadresse geht für die Lageanalyse an Google und ist ein Datum des Eigentümers.
Beides trägt der Makler als Verantwortlicher; der Kunden-AVV und die AGB (§ 10) sollten das klar regeln.

### 3.7 Empfehlungs-Zuordnung

Wer über einen Empfehlungslink kommt und sich registriert, wird dem Werbenden ohne Einwilligung zugeordnet
(berechtigtes Interesse), und die Zuordnung bleibt bis zur Kontolöschung. Vertretbar; sobald Provisionen gezahlt
werden, in den Bedingungen des Empfehlungsprogramms erklären.

## 4. Im Code noch offen (bewusst nicht umgesetzt)

| Punkt | Warum offen | Risiko |
|---|---|---|
| Registrierung verrät, ob eine E-Mail-Adresse schon ein Konto hat (Meldung „bereits vergeben“). | Die Behebung ändert den Anmeldeablauf (Registrierung dürfte nicht mehr sofort einloggen). | Niedrig; Limits je IP und Turnstile bremsen das Durchprobieren. |
| E-Mail-Adresse des Kontos ist nicht selbst änderbar (Art. 16). | Braucht einen Bestätigungsablauf für die neue Adresse. | Niedrig; Berichtigung über den Support möglich, im Ablauf 1.4 festhalten. |
| Kontolöschung ist bei aktivem Abo gesperrt (Art. 17). | Sofortige Kündigung beim Löschen ist eine geschäftliche Entscheidung. | Niedrig; der Hinweis steht im Profil. |
| Datenexport enthält keine hochgeladenen Dateien (Art. 15, 20). | Ein Konto kann mehrere Gigabyte umfassen. | Niedrig, wenn der manuelle Weg aus 1.4 funktioniert. |
| Keine Content Security Policy (Art. 32, Härtung). | Muss im Browser mit Maps, Stripe und Turnstile getestet werden. | Niedrig; keine Lücke bekannt (`docs/ATTACK.md`, HP-01). |
| Datenbank hat eine öffentliche IP-Adresse (Zugriff nur über die Google-Anmeldung). | Private IP braucht ein VPC-Setup. | Niedrig. |
| Die zwei Logdateien sind nicht mehr im Git, stehen aber noch in der Historie. | Historie umschreiben ist ein Eingriff, den Sie anstoßen müssen. | Sehr niedrig; es wurden keine E-Mail- oder IP-Adressen darin gefunden. |

## 5. Erledigt am 12.10.2026

- **Telegram:** Nachrichten enthalten nur noch die Konto-Kennung, keine E-Mail-Adresse.
- **Kontolöschung:** löscht jetzt auch den Kundendatensatz bei Stripe und die Support-Nachrichten des Kontos.
- **Löschfristen:** Support-Nachrichten werden nach 12 Monaten gelöscht (`SUPPORT_RETENTION_DAYS`), Rechnungen und
  Bestellungen gelöschter Konten nach 10 Jahren (`BILLING_RETENTION_YEARS`). Läuft im täglichen Aufräum-Job.
- **Job-Protokoll:** Der Aufräum-Job schreibt keine E-Mail-Adressen gelöschter Konten mehr in das Log.
- **IP-Adressen:** Die Zähler für Anfrage-Limits speichern nur noch einen Hash, nicht mehr die Adresse.
- **KI:** E-Mail-Adressen, Telefonnummern und IBANs werden vor dem Versand aus PDF- und Inseratstexten entfernt.
- **Google-Anmeldung:** fragt nur noch E-Mail-Adresse und Kennung ab, nicht mehr Name und Profilbild.
- **Cookie-Hinweis:** „Alle ablehnen“ und „Alle akzeptieren“ sind gleich gestaltet; die Auswahl gilt 12 Monate, danach
  wird erneut gefragt; „Cookie-Einstellungen“ gibt es jetzt auch im Profil.
- **Widerruf Analytics:** Die Analytics-Cookies werden jetzt auch auf der Hauptdomain gelöscht.
- **Formulierungen:** Bei der Registrierung wird die Datenschutzerklärung nicht mehr „akzeptiert“; das
  Kontaktformular nennt die Löschfrist und verlinkt die Datenschutzerklärung.
- **Datenschutzerklärung** (DE, EN, ES): an alle Punkte oben angepasst.
- **Logdateien** aus dem Git genommen.
- Schon vorher umgesetzt: Datenexport im Profil, Thema „Datenschutz“ im Kontaktformular, Einwilligung für Analytics,
  Empfehlungs-Cookie und Google Maps im Browser, automatische Löschung inaktiver Konten.

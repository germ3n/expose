# TODO: offene Punkte

Entscheidungen stehen in `tech.md` §16. Hier nur, was noch offen oder zu bauen ist.
Was vor dem Start erledigt sein muss, steht in `BLOCKERS.md`; alles zum Datenschutz in `DSGVO.md`.

Stand: 12.10.2026.

## A. Entscheidungen offen

- [ ] **Regelwerk je Region prüfen lassen** (`ES`, `GB`, `US`, `AU`): Pflichtfelder, Pflichttexte und Hinweise, z. B. Energieausweis (ES: Certificado de Eficiencia Energética, GB: EPC, US/AU: andere bzw. keine bundesweite Pflicht), Provisionsangaben, Einheiten (m² / sq ft), Schreibweisen, Währung des Objektpreises (€ / £ / $ / A$). Die Konfiguration liegt in `apps/api/regions/<code>.json`; diese vier Regionen sind dort noch mit `todo_legal_review` markiert. Wer prüft die Regeln (Anwalt oder Makler vor Ort)?
- [ ] **Nur Unternehmer oder auch Verbraucher** als Kunden. Davon hängen AGB, Widerrufsbelehrung, Preisanzeige (netto/brutto) und der Kündigungsweg für Abos ab (siehe `DSGVO.md` 3.1).
- [ ] **Schriften reduzieren:** Es stehen zu viele Schriften zur Auswahl. Entscheiden, welche 10 Schriften wir verwenden wollen.

## B. Bewusst später (übersprungen)

- [ ] **Umsatzsteuer außerhalb Deutschlands** (EU-OSS/Reverse Charge, GB, US, AU) und Stripe-Tax-Registrierungen: wird später geklärt (Steuerberater).
- [ ] **Später festlegen:** Kostenbudget für die KI-Nutzung, Kleinunternehmerregelung (Steuerberater).
- [ ] **Rechtstexte fertigstellen** (Impressum, Datenschutz, AGB, Widerruf). Entwürfe in DE/EN/ES sind auf der Seite eingebunden (`apps/web/content/legal/`); offen sind die Platzhalter und die anwaltliche Prüfung (siehe `DSGVO.md` 1.1 und 2).
- [ ] **Firmendaten** für Rechnung, Impressum und Stripe (Name, Anschrift, USt-IdNr.).
- [ ] **Domain** (vorgesehen: `expose-ai.app`; bis dahin läuft die Seite auf `homepage.gs`; Konfiguration `APP_DOMAIN` bzw. Terraform `domain`): betrifft Google-OAuth-Redirect, Stripe-Webhook, E-Mail-Absender, Maps-Key, Cookies, Turnstile-Hostnamen.
- [ ] **Landingpage-Platzhalter** in `LANDINGPAGE.md` (Zielgruppen der Pläne).
- [ ] **Empfehlungsprogramm:** Provision, Auszahlung und Bedingungen (bisher werden nur Registrierungen und zahlende Kunden gezählt).

## C. Infrastruktur

- [ ] Getrennte Google-Cloud-Projekte für `dev` und `staging` (bisher gibt es nur ein Projekt).
- [ ] Restore-Test der Datenbank-Sicherung (tägliche Sicherung und Point-in-Time-Recovery sind eingerichtet).
- [ ] Monitoring und Alarme (Erreichbarkeit, Fehlerquote, Datenbank-Verbindungen) sowie ein Budget-Alarm für die Kosten.

## D. Umsetzung

- [ ] CI/CD: GitHub-Workflow, der Tests und Prüfungen ausführt (inkl. `npm run i18n:check`) und deployt. Bisher wird von Hand mit `deploy/deploy.sh` deployt.
- [ ] DSGVO: Verträge mit den Dienstleistern (Google Cloud, KI-Anbieter, Stripe, Mail-Dienst, Cloudflare, Telegram) und der AVV für Kunden (siehe `DSGVO.md` 1.2 und 1.3).
- [ ] E2E-Tests laufen mit Cypress gegen eine Wegwerf-Umgebung mit Fake-Integrationen (`npm run e2e` in `apps/web`, siehe `apps/web/cypress/README.md`). Offen: Bezahlfluss gegen den echten Stripe-Testmodus und die Tests in CI.
- [ ] **Echte Exposés statt abstrakter Darstellungen:** Überall, wo im Design ein Exposé vorkommt, muss ein echtes, vom Tool generiertes Design gezeigt werden und kein abstraktes Exposé.

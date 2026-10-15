# TODO: offene Punkte

Entscheidungen stehen in `tech.md` §16. Hier nur, was noch offen oder zu bauen ist.
Was vor dem Start erledigt sein muss, steht in `BLOCKERS.md`; alles zum Datenschutz in `DSGVO.md`.

Stand: 14.10.2026.

## A. Entscheidungen offen

- [ ] **Rechtstexte anwaltlich prüfen lassen**: Impressum, Datenschutzerklärung, AGB, Widerrufsbelehrung und AVV sind am 14.10.2026 mit den Firmendaten fertig formuliert (`apps/web/content/legal/{de,en}/`). Danach den Entwurfshinweis entfernen (`legal.draft` in `messages/*.json`).
- [ ] **Kontingente der Abos** (Exposés pro Monat für Starter, Pro, Ultra) festlegen. Die Preise stehen fest: 19 €, 49 €, 99 € netto pro Monat, jährlich das Zehnfache. Im Betrieb setzen mit `python -m app.cli set-plan <name> --quota N --price-month-cents 1900 --stripe-price-month … --stripe-price-year …`.

Entschieden am 14.10.2026:

- [x] **Markt: zunächst nur Deutschland.** Kunden wählen keine Region mehr (`REGION_CODES = ["DE"]` in `apps/web/lib/types.ts`). Die Regelwerke für `ES`, `GB`, `US`, `AU` bleiben in `apps/api/regions/` (markiert mit `todo_legal_review`) und werden erst bei einer Expansion geprüft.
- [x] **Sprachen: Deutsch und Englisch.** Spanisch ist aus Oberfläche, Exposé-Sprachen, Rechtstexten und Beispielen entfernt. Die API kennt Spanisch weiterhin für bestehende Daten.
- [x] **Kunden: Unternehmer und Verbraucher.** Umgesetzt: Preise brutto (inkl. 19 % MwSt.) mit Nettopreis für Unternehmen; vor jeder Zahlung die Zustimmung zum Erlöschen des Widerrufsrechts (gespeichert in `consents`, bestätigt per E-Mail); Seite „Verträge hier kündigen“ (`/kuendigen`, § 312k BGB) mit sofortiger Eingangsbestätigung.

## B. Bewusst später (übersprungen)

- [ ] **Umsatzsteuer außerhalb Deutschlands** (EU-OSS/Reverse Charge, GB, US, AU): vorerst nicht nötig, da nur in Deutschland verkauft wird. Bei einer Expansion klären (Steuerberater); bis dahin auch keine USt-Registrierung im Ausland.
- [ ] **Später festlegen:** Kostenbudget für die KI-Nutzung, Kleinunternehmerregelung (Steuerberater).
- [ ] **Firmendaten in Stripe** hinterlegen (Berat Uzun, Beyou Productions, Anschrift, USt-IdNr. DE462191347) für Rechnungen und Belege.
- [ ] **Domain** `expose-ai.app` kaufen (entschieden am 14.10.2026; bis dahin läuft die Seite auf `homepage.gs`; Konfiguration `APP_DOMAIN` bzw. Terraform `domain`): betrifft Google-OAuth-Redirect, Stripe-Webhook, E-Mail-Absender, Maps-Key, Cookies, Turnstile-Hostnamen.

## C. Infrastruktur

- [ ] Getrennte Google-Cloud-Projekte für `dev` und `staging` (bisher gibt es nur ein Projekt).
- [ ] Restore-Test der Datenbank-Sicherung (tägliche Sicherung und Point-in-Time-Recovery sind eingerichtet).
- [x] Monitoring und Alarme (Erreichbarkeit, Fehlerquote, Datenbank-Verbindungen) sowie ein Budget-Alarm für die Kosten: `deploy/terraform/monitoring.tf`, Meldungen per Telegram und an `alert_email`.
- [ ] Ausgabenlimit für die KI in der Anthropic-Konsole setzen (deckt das Google-Budget nicht ab).

## D. Umsetzung

- [ ] CI/CD: GitHub-Workflow, der Tests und Prüfungen ausführt (inkl. `npm run i18n:check`) und deployt. Bisher wird von Hand mit `deploy/deploy.sh` deployt.
- [ ] DSGVO: Verträge mit den Dienstleistern (Google Cloud, KI-Anbieter, Stripe, Mail-Dienst, Cloudflare, Telegram) und der AVV für Kunden (siehe `DSGVO.md` 1.2 und 1.3).
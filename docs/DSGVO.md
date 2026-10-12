# DSGVO: offene Punkte und Stand

Stand: 12.10.2026. Grundlage ist eine Prüfung des Codes und der Terraform-Konfiguration. Nicht geprüft wurden
abgeschlossene Verträge, die Live-Einstellungen bei Stripe, Google, Cloudflare und Telegram sowie die Sichtbarkeit des
GitHub-Repos. Das Dokument ist keine Rechtsberatung; Abschnitt 1 und 3 sollte ein Datenschutzanwalt bestätigen.

Reihenfolge: Abschnitt 1 ist vor dem Start mit echten Kunden zu erledigen. Abschnitt 2 sind Werte, die nur Sie kennen.
Abschnitt 3 sind Entscheidungen in Grauzonen. Abschnitt 4 zeigt, was im Code noch offen ist, Abschnitt 5, was erledigt ist.

## 1. Liegt bei Ihnen: vor dem Start

### 1.1 Rechtstexte fertigstellen (Art. 12–14 DSGVO, § 5 DDG)

- [ ] Firmendaten in Impressum, Datenschutzerklärung, AGB und Widerrufsbelehrung eintragen
      (`apps/web/content/legal/{de,en,es}/`): Name und Rechtsform, Anschrift, Vertretung, Telefon, E-Mail-Adressen,
      Register, USt-IdNr., Gerichtsstand.
- [ ] Zuständige Datenschutz-Aufsichtsbehörde eintragen (richtet sich nach dem Bundesland des Firmensitzes).
- [ ] Alle übrigen `[Platzhalter]` füllen, siehe Abschnitt 2.
- [ ] Texte anwaltlich prüfen lassen, dann den Entwurfshinweis auf den Seiten entfernen
      (`legal.draft` in `messages/*.json`, Anzeige in `app/[locale]/(marketing)/legal/[doc]/page.tsx`).
- [ ] Entscheiden: nur Unternehmer oder auch Verbraucher (siehe 3.1). Davon hängen AGB und Widerrufsbelehrung ab.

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
- [ ] **Telegram** (nur falls Benachrichtigungen aktiv): siehe 3.4. Ohne geklärte Vertragsgrundlage besser abschalten
      (`TELEGRAM_BOT_TOKEN` entfernen) und den Absatz in Abschnitt 15 der Datenschutzerklärung streichen.

### 1.3 Vertrag mit Ihren Kunden (Art. 28 DSGVO)

- [ ] **Auftragsverarbeitungsvertrag für Makler** erstellen. Makler laden Unterlagen und Fotos mit Daten von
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

| Wo | Was | Hinweis |
|---|---|---|
| Datenschutzerklärung 3 | Aufbewahrung der Server-Protokolle `[30 Tage]` | In Google Cloud Logging nachsehen; der Load Balancer protokolliert 20 % der Anfragen mit IP-Adresse. |
| Datenschutzerklärung 4 | IP-Hash bei Registrierung `[12 Stunden]` | Entspricht `SIGNUP_WINDOW_HOURS`; bei Änderung anpassen. |
| Datenschutzerklärung 7 | KI-Anbieter und dessen Aufbewahrungsdauer | Tatsächlich eingesetzten Anbieter eintragen. |
| Datenschutzerklärung 9, 16 | Aufbewahrung von Rechnungen `[8 bzw. 10 Jahre]` | Mit dem Steuerberater klären. Der Code löscht Rechnungen gelöschter Konten nach 10 Jahren (`BILLING_RETENTION_YEARS`). |
| Datenschutzerklärung 12 | Laufzeit des Sprach-Cookies `[1 Jahr]`, Eintrag „Design-Einstellung“ | Im Browser prüfen; Eintrag streichen, falls es ihn nicht gibt. |
| Datenschutzerklärung 14 | Was der Empfehlende erfährt | Der Code zeigt ihm nur Anzahlen. |
| Datenschutzerklärung 15 | Telegram: Anbieterangabe und Übermittlungsgrundlage | Anbieterangabe ist ungeprüft. |
| Datenschutzerklärung 16 | Datensicherungen `[7 Tage]` | Terraform stellt 7 Tage für die Datenbank ein; gelöschte Dateien im Bucket prüfen (Soft Delete). |
| AGB | Kündigungs- und Ankündigungsfristen, Haftungshöchstbetrag, Empfehlungsprogramm (§ 18) | Geschäftliche Entscheidung. |

## 3. Grauzonen: bitte bewusst entscheiden

### 3.1 Verbraucher oder nur Unternehmer

Die Texte lassen Verbraucher zu. Dann fehlen noch: Bruttopreise, eine ausdrückliche Zustimmung vor der Zahlung zum
Erlöschen des Widerrufsrechts und ein Kündigungsbutton für Abos (§ 312k BGB). Einfacher ist „nur für Unternehmer“ mit
Bestätigung bei der Registrierung. Kein DSGVO-Thema, aber Voraussetzung für fertige AGB.

### 3.2 Cloudflare Turnstile ohne Einwilligung

Turnstile läuft ohne Einwilligung als „unbedingt erforderlich“ (§ 25 Abs. 2 Nr. 2 TDDDG). Das ist vertretbar, aber
nicht gerichtlich geklärt, und Cloudflare nutzt die Daten zusätzlich, um die eigene Erkennung zu verbessern. Wer das
Risiko nicht tragen will: Turnstile aus lassen (Standard) oder einen Anbieter ohne Eigennutzung wählen.

### 3.3 KI-Verarbeitung von Unterlagen und Fotos

E-Mail-Adressen, Telefonnummern und Bankverbindungen werden vor dem Versand aus dem Text entfernt. Namen im Text,
gescannte PDF-Seiten und Fotos (Personen, Kfz-Kennzeichen, Klingelschilder) gehen unverändert an den KI-Anbieter in die
USA. Das ist nur über den Kunden-AVV, den Vertrag mit dem KI-Anbieter und den Hinweis an die Makler abgedeckt, nicht
technisch. Empfehlung: im Wizard beim Foto-Upload einen Hinweis ergänzen, keine erkennbaren Personen hochzuladen.

### 3.4 Telegram-Benachrichtigungen

Es werden nur noch Konto-Kennung und Betrag gesendet, keine E-Mail-Adresse. Die Kennung bleibt ein personenbezogenes
Datum, und Telegram sitzt außerhalb der EU. Ob Telegram einen AVV oder Standardvertragsklauseln anbietet, ist nicht
geprüft. Sauberste Lösung: Benachrichtigungen über einen Dienst mit AVV (z. B. E-Mail an das eigene Postfach).
`TELEGRAM_SHOW_EMAIL=true` sollte nicht gesetzt werden.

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

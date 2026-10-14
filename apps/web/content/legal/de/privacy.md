# Datenschutzerklärung

> ENTWURF, Stand 14.10.2026, vor Veröffentlichung rechtlich prüfen lassen. Angaben in [eckigen Klammern] müssen ergänzt werden, [TODO: …] markiert offene Punkte.

## 1. Verantwortlicher

Verantwortlich für die Datenverarbeitung auf [DOMAIN] im Sinne der Datenschutz-Grundverordnung (DSGVO) ist:

[FIRMENNAME MIT RECHTSFORM]
[ANSCHRIFT]
E-Mail: [DATENSCHUTZ-E-MAIL]

[Einen Datenschutzbeauftragten haben wir nicht benannt, da wir dazu gesetzlich nicht verpflichtet sind. / Datenschutzbeauftragter: NAME, KONTAKT]

## 2. Überblick

[NAME DES DIENSTES] ist ein Werkzeug, mit dem Gastgeber von Ferienunterkünften (Unternehmen und Privatpersonen) ein gedrucktes Willkommensbuch für ihre Gäste erstellen: mit Anreise, WLAN, Hausregeln, Tipps für die Umgebung und Fotos. Wir verarbeiten personenbezogene Daten nur, soweit es für den Betrieb der Website, das Konto, die Erstellung der Willkommensbücher, die Abrechnung und die Sicherheit des Dienstes nötig ist oder Sie eingewilligt haben. Ihre Gäste nutzen den Dienst nicht; von ihnen verarbeiten wir keine Daten. Wir verkaufen keine Daten und nutzen Ihre Inhalte nicht zum Training von KI-Modellen.

## 3. Aufruf der Website und Hosting

Beim Aufruf der Website verarbeitet unser Hosting-Anbieter technisch notwendige Daten: IP-Adresse, Datum und Uhrzeit, aufgerufene Adresse, übertragene Datenmenge, Statuscode, Referrer und Browserkennung. Diese Daten brauchen wir, um die Website auszuliefern, Angriffe abzuwehren (einschließlich Begrenzung der Anfragen je IP-Adresse) und Fehler zu finden. Um Anmelde-, Passwort- und Kontaktanfragen zu begrenzen, speichert unsere Anwendung für höchstens zwei Tage einen nicht rückrechenbaren, mit einem geheimen Schlüssel gebildeten Hash der IP-Adresse, nicht die Adresse selbst.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einem sicheren und stabilen Betrieb).
- Speicherdauer: Server-Protokolle werden nach [30 Tagen] gelöscht.
- Empfänger: Google Cloud EMEA Limited, Irland (Google Cloud Platform: Server, Datenbank, Dateispeicher, Warteschlange für Hintergrundaufgaben, Load Balancer). Der Serverstandort ist Frankfurt am Main (Region `europe-west3`). Auch die PDF-Dateien der Willkommensbücher erzeugen wir dort auf eigenen Servern.

<!-- if:turnstile -->
### Schutz der Formulare vor Bots (Cloudflare Turnstile)

Die Registrierung, die Anmeldung, „Passwort vergessen“ und das Kontaktformular sind durch Cloudflare Turnstile vor automatisierten Anfragen (Bots) geschützt. Turnstile wird nur auf den Seiten mit diesen Formularen geladen. Beim Absenden prüft der Dienst, ob die Anfrage von einem Menschen stammt. Dazu verarbeitet Cloudflare Ihre IP-Adresse, die Browserkennung (User-Agent), technische Merkmale der verschlüsselten Verbindung (TLS-Fingerabdruck) sowie die Kennung und Adresse unserer Website und liest dafür Informationen aus Ihrem Browser aus. Das dauerhafte Freigabe-Cookie von Cloudflare (`cf_clearance`, „Pre-Clearance“) ist bei uns ausgeschaltet. Wir erhalten von Cloudflare nur das Ergebnis der Prüfung.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Schutz des Dienstes vor Missbrauch und Spam); § 25 Abs. 2 Nr. 2 TDDDG (für den von Ihnen gewünschten Dienst unbedingt erforderlich). Eine Einwilligung wird dafür nicht abgefragt; im Cookie-Hinweis weisen wir darauf hin.
- Anbieter: Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA. Für die Bot-Erkennung verarbeitet Cloudflare die Daten in unserem Auftrag nach seinem Data Processing Addendum. Soweit Cloudflare dieselben Daten nutzt, um seine Bot-Erkennung zu verbessern, ist Cloudflare dafür selbst verantwortlich. Für die Übermittlung in die USA gilt Abschnitt 15.
- Speicherdauer bei Cloudflare: nur so lange, wie es für diese Zwecke erforderlich ist; eine feste Frist nennt Cloudflare nicht.
<!-- endif -->

<!-- if:friendly -->
### Schutz der Formulare vor Bots (Friendly Captcha)

Die Registrierung, die Anmeldung, „Passwort vergessen“ und das Kontaktformular sind durch Friendly Captcha vor automatisierten Anfragen (Bots) geschützt. Friendly Captcha wird nur auf den Seiten mit diesen Formularen geladen und arbeitet ohne Cookies und ohne Tracking: Ihr Browser löst im Hintergrund eine kleine Rechenaufgabe, deren Ergebnis beim Absenden geprüft wird. Dabei wird Ihre IP-Adresse an den Dienst übermittelt und dort nur zur Missbrauchsabwehr (Ratenbegrenzung) in verkürzter bzw. pseudonymisierter Form verarbeitet. Wir erhalten nur das Ergebnis der Prüfung.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Schutz des Dienstes vor Missbrauch und Spam); § 25 Abs. 2 Nr. 2 TDDDG (für den von Ihnen gewünschten Dienst unbedingt erforderlich, kein Cookie-Zugriff). Eine Einwilligung wird dafür nicht abgefragt; im Cookie-Hinweis weisen wir darauf hin.
- Anbieter: Friendly Captcha GmbH, Am Anger 3-5, 83671 Gmund am Tegernsee, Deutschland. Die Verarbeitung erfolgt in unserem Auftrag nach einem Auftragsverarbeitungsvertrag auf Servern innerhalb der EU; eine Übermittlung in ein Drittland findet nicht statt. [TODO: gilt so nur mit dem EU-Endpunkt (`NEXT_PUBLIC_FRIENDLY_EU=true` / `FRIENDLY_CAPTCHA_EU=true`); ohne diese Einstellung wird der globale Endpunkt verwendet, dessen Serverstandort zu prüfen ist.]
- Speicherdauer: nur so lange, wie es für die Missbrauchsabwehr erforderlich ist.
<!-- endif -->

## 4. Registrierung und Konto

Für ein Konto verarbeiten wir: E-Mail-Adresse, Passwort (nur als Hash), gewählte Sprache und Region, Zeitpunkt der Registrierung, der E-Mail-Bestätigung und der letzten Anmeldung. Für angemeldete Sitzungen speichern wir eine Sitzungskennung, deren Ablaufzeit und die Browserkennung.

Um Missbrauch des kostenlosen Willkommensbuchs zu verhindern, speichern wir bei der Registrierung einen nicht rückrechenbaren, mit einem geheimen Schlüssel gebildeten Hash Ihrer IP-Adresse. Die IP-Adresse selbst speichern wir dabei nicht. Der Hash wird nach [12 Stunden] nicht mehr verwendet und bei der nächsten Prüfung gelöscht.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertrag); für den IP-Hash Art. 6 Abs. 1 lit. f DSGVO (Schutz vor Missbrauch).
- Speicherdauer: bis zur Löschung des Kontos, siehe Abschnitt 16.

## 5. Anmeldung mit Google

Sie können sich wahlweise mit Ihrem Google-Konto anmelden. Erst wenn Sie auf die Schaltfläche klicken, werden Sie zu Google weitergeleitet; vorher werden keine Daten an Google übertragen. Nach Ihrer Zustimmung bei Google erhalten wir Ihre E-Mail-Adresse, deren Bestätigungsstatus und Ihre Google-Nutzerkennung. Ihr Google-Passwort erhalten wir nicht.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
- Anbieter: Google Ireland Limited, Irland.

<!-- if:facebook -->
### Anmeldung mit Facebook

Sie können sich auch mit Ihrem Facebook-Konto anmelden. Erst nach einem Klick auf die Schaltfläche werden Sie zu Facebook weitergeleitet; vorher werden keine Daten an Meta übertragen, und auf unseren Seiten ist kein Facebook-Skript eingebunden. Nach Ihrer Zustimmung bei Facebook erhalten wir Ihre Facebook-Nutzerkennung und Ihre dort bestätigte E-Mail-Adresse. Weitere Profildaten fragen wir nicht ab, Ihr Facebook-Passwort erhalten wir nicht. Meta erfährt dabei, dass Sie sich bei uns anmelden, und verarbeitet dies in eigener Verantwortung.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
- Anbieter: Meta Platforms Ireland Limited, Irland.
<!-- endif -->

<!-- if:apple -->
### Anmeldung mit Apple

Ebenso können Sie sich mit Ihrer Apple-ID anmelden. Auch hier werden Sie erst nach einem Klick auf die Schaltfläche zu Apple weitergeleitet. Wir erhalten von Apple eine Nutzerkennung und eine E-Mail-Adresse; wenn Sie bei Apple „E-Mail-Adresse verbergen“ wählen, ist das eine von Apple erzeugte Weiterleitungsadresse. Ihren Namen fragen wir nicht ab, Ihr Apple-Passwort erhalten wir nicht.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
- Anbieter: Apple Distribution International Ltd., Irland.
<!-- endif -->

## 6. Gastgeber-Profil, Willkommensbücher und Dateien

Wir verarbeiten die Inhalte, die Sie im Dienst hinterlegen:

- Gastgeber-Profil: Firma, Name, Telefon, öffentliche E-Mail-Adresse, Website, Anschrift, Impressumstext, Logo, Foto, Farben und Hausstil. Diese Angaben erscheinen auf der Kontaktseite des Willkommensbuchs.
- Willkommensbücher: Angaben zur Unterkunft (Name, Art, Anschrift, Zahl der Gäste, Schlaf- und Badezimmer), Check-in- und Check-out-Zeiten und -Hinweise (diese können Tür- oder Schlüsselbox-Codes enthalten), WLAN-Name und -Passwort, Parken, Notrufnummer, Hausregeln, „Gut zu wissen“-Angaben, bis zu 10 eigene Lieblingsorte mit Tipps, Texte, Designeinstellungen, Koordinaten der Unterkunft und die Ergebnisse der Umgebungssuche.
- Dateien: hochgeladene PDF-Dokumente (z. B. eine Hausmappe), Fotos der Unterkunft und Grundrisse, Bilder, die Sie aus einem PDF oder einem Inserat übernehmen, sowie die erzeugten PDF-Dateien.
- Verarbeitungsprotokoll: welche automatischen Schritte (Auslesen, Import, Texte, Umgebungssuche) für ein Willkommensbuch gelaufen sind und ob sie erfolgreich waren.

Dateien liegen in einem nicht öffentlichen Speicher und werden nur über kurzlebige, signierte Links an angemeldete Berechtigte ausgeliefert. Was im gedruckten oder weitergegebenen Willkommensbuch steht (z. B. Zugangscodes, WLAN-Passwort, Ihre Telefonnummer), entscheiden Sie selbst; nach dem Download haben wir darauf keinen Einfluss mehr.

**Import aus einem Inserat.** Geben Sie die Adresse eines öffentlichen Inserats ein, ruft unser Server diese eine Seite ab, liest den Text und, wenn Sie das wünschen, die Bilder aus und übernimmt bis zu [12] Bilder als Fotos.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
- Speicherdauer: bis zur Löschung des Willkommensbuchs oder des Kontos.

Zu personenbezogenen Daten Dritter in Ihren Inhalten siehe Abschnitt 20.

## 7. Verarbeitung mit künstlicher Intelligenz

Für drei Aufgaben senden wir Inhalte an einen KI-Dienstleister:

1. **Auslesen eines hochgeladenen PDF und Import aus einem Inserat:** der Text des Dokuments bzw. der Inseratsseite (bis zu 60.000 Zeichen). Vor dem Versand entfernen wir E-Mail-Adressen, Telefonnummern und Bankverbindungen (IBAN) automatisch aus dem Text. Alles andere im Text geht unverändert an den Dienstleister, also auch Namen und, falls im Dokument enthalten, Zugangscodes oder WLAN-Passwörter. Bei gescannten PDFs ohne lesbaren Text senden wir stattdessen Bilder der ersten [4] Seiten; aus Bildern können wir nichts automatisch entfernen.
2. **Willkommenstext, Umgebungstext und Kontaktzeile:** die Angaben zur Unterkunft, Ihr Name und Ihre Firma aus dem Gastgeber-Profil, die Namen und Entfernungen der gefundenen Orte in der Umgebung, Ihre Lieblingsorte mit Tipps und, für den Willkommenstext, bis zu [8] verkleinerte Fotos der Unterkunft. Das WLAN-Passwort, die Check-in- und Check-out-Hinweise und die Notrufnummer senden wir dafür **nie** mit. Haben Sie „Genaue Adresse nicht drucken“ gewählt, lassen wir Straße und Hausnummer weg.
3. **Designvorschläge:** nur allgemeine Angaben ohne Personenbezug (Art der Unterkunft, Zahl der Gäste, Ort, Sprache, Markenfarbe, Zahl der Fotos).

Wir weisen das Modell an, keine Namen oder Kontaktdaten auszugeben. Der Dienstleister verarbeitet die Daten in unserem Auftrag und darf sie nicht zum Training seiner Modelle verwenden.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (die Funktionen nutzen Sie, indem Sie sie auslösen).
- Anbieter (je nach Konfiguration ein Anbieter): [Anthropic, PBC, 548 Market Street, San Francisco, CA 94104, USA bzw. Anthropic Ireland, Limited, Irland] [und/oder OpenAI Ireland Limited, Irland / OpenAI, L.L.C., USA]. [TODO: tatsächlich eingesetzten Anbieter und Vertragspartner eintragen (im Code über `AI_PROVIDER` wählbar; die aktuelle Produktionskonfiguration nutzt Anthropic). Prüfen, ob der Vertrag (kommerzielle Bedingungen und DPA) Training ausschließt.] Die Verarbeitung findet [in den USA] statt; zur Übermittlung siehe Abschnitt 15.
- Speicherdauer beim Anbieter: [TODO: laut Vertrag eintragen, z. B. bis zu 30 Tage zur Missbrauchserkennung, oder Null-Speicherung, falls vereinbart].
- KI-erzeugte Inhalte sind im Dienst als solche gekennzeichnet; Sie können sie vor der Verwendung prüfen und ändern. Es findet keine automatisierte Entscheidung über Personen statt.

## 8. Umgebungssuche und Karten (Google Maps Platform)

**Auf unserem Server.** Für die Adresssuche senden unsere Server die Anschrift der Unterkunft an die Google Maps Platform (Geocoding API) und suchen dann mit den Koordinaten nach Orten in der Umgebung (Places API: Einkaufen, Essen, Verkehr, Gesundheit, Sehenswürdigkeiten, Natur, Ausgehen). Für die Karte im PDF lädt unser PDF-Renderer ein Kartenbild (Static Maps API) mit den Koordinaten. Ihre IP-Adresse wird dabei nicht an Google übertragen. Google verarbeitet diese Angaben nach den Bedingungen der Google Maps Platform [als eigener Verantwortlicher / TODO: Rolle von Google prüfen].

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.

**In Ihrem Browser, nur mit Einwilligung.** Die interaktive Karte im Schritt „Umgebung“ und das Kartenbild in der Vorschau und im HTML-Export werden direkt von Google geladen. Dabei erhält Google Ihre IP-Adresse und Browserdaten. Das geschieht erst, wenn Sie im Cookie-Hinweis oder über „Google-Karte laden“ zugestimmt haben. Ohne Zustimmung sehen Sie eine stilisierte Karte, für die nichts von Google geladen wird.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG. Widerruf jederzeit über „Cookie-Einstellungen“ im Seitenfuß oder direkt an der Karte.
- Anbieter: Google Cloud EMEA Limited, Irland; Übermittlung in die USA möglich, siehe Abschnitt 15.

## 9. Zahlungen

Zahlungen wickelt Stripe ab. Zahlungsdaten (z. B. Kartennummer) geben Sie direkt bei Stripe ein; wir erhalten und speichern sie nicht. Wir übermitteln an Stripe Ihre E-Mail-Adresse und die Bestelldaten. Stripe erhebt im Bezahlvorgang Ihren Namen, Ihre Rechnungsanschrift und, wenn Sie sie angeben, Ihre Umsatzsteuer-Identifikationsnummer, um die Umsatzsteuer zu berechnen und die Rechnung auszustellen. Wir speichern Stripe-Kundennummer, Bestellungen, Abonnementstatus und Rechnungen. Stripe verarbeitet einen Teil der Daten in eigener Verantwortung, etwa zur Betrugsprävention und zur Erfüllung eigener gesetzlicher Pflichten.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO; für die Aufbewahrung von Rechnungen Art. 6 Abs. 1 lit. c DSGVO in Verbindung mit § 147 AO und § 257 HGB.
- Anbieter: Stripe Payments Europe, Limited, Irland.
- Speicherdauer: Rechnungen und Buchungsbelege [8 bzw. 10 Jahre] nach den gesetzlichen Aufbewahrungsfristen; bei uns werden sie nach 10 Jahren gelöscht (siehe Abschnitt 16).

## 10. E-Mails

Wir senden E-Mails, die für den Dienst nötig sind: Bestätigung der E-Mail-Adresse, Zurücksetzen des Passworts, Hinweise zum Ende eines Abonnements sowie Erinnerungen vor der Löschung von Konto und Inhalten. Werbung per E-Mail versenden wir nicht ohne Ihre gesonderte Einwilligung.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
- Anbieter: [E-MAIL-DIENSTLEISTER, SITZ]. [TODO: Die aktuelle Konfiguration versendet über den SMTP-Server von Resend (`smtp.resend.com`); Firmendaten, Serverstandort und Grundlage der Übermittlung eintragen.]

## 11. Support-Formular und Kontakt

Wenn Sie uns über das Support-Formular oder per E-Mail schreiben, verarbeiten wir Name (freiwillig), E-Mail-Adresse, Thema, Nachricht, Sprache und, falls Sie angemeldet sind, die Zuordnung zu Ihrem Konto. Zum Schutz vor Missbrauch ist die Zahl der Nachrichten je IP-Adresse begrenzt.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO bei Anfragen zu einem Vertrag, sonst Art. 6 Abs. 1 lit. f DSGVO (Beantwortung von Anfragen).
- Speicherdauer: 12 Monate (365 Tage) nach Eingang der Nachricht; mit dem Konto verknüpfte Nachrichten spätestens mit Löschung des Kontos.

## 12. Cookies und lokale Speicherung

Technisch notwendige Einträge setzen wir ohne Einwilligung (§ 25 Abs. 2 Nr. 2 TDDDG, Art. 6 Abs. 1 lit. f DSGVO). Alle anderen nur, wenn Sie im Cookie-Hinweis zugestimmt haben (§ 25 Abs. 1 TDDDG, Art. 6 Abs. 1 lit. a DSGVO).

| Name | Art | Zweck | Dauer | Einwilligung |
|---|---|---|---|---|
| `session` | Cookie | hält Sie angemeldet | 30 Tage | nein, notwendig |
| `oauth_state` | Cookie | sichert die Anmeldung mit Google, Apple oder Facebook ab | 10 Minuten | nein, notwendig |
| `NEXT_LOCALE` | Cookie | merkt sich die gewählte Sprache | [1 Jahr] | nein, notwendig |
| `xp-analytics-consent`, `xp-referral-consent`, `xp-maps-consent` | lokaler Speicher | merken sich Ihre Auswahl im Cookie-Hinweis und deren Zeitpunkt | 12 Monate, danach fragen wir erneut | nein, notwendig |
| `theme` | lokaler Speicher | merkt sich die Darstellung hell/dunkel | bis Sie sie löschen | nein, notwendig |
| `ref` | Cookie | merkt sich den Empfehlungslink, über den Sie gekommen sind | 30 Tage | ja |
| `_ga`, `_ga_*` | Cookie | Google Analytics | bis zu 2 Jahre | ja |

Ihre Auswahl können Sie jederzeit über „Cookie-Einstellungen“ im Seitenfuß ändern.

## 13. Google Analytics

Nur mit Ihrer Einwilligung nutzen wir Google Analytics 4, um zu verstehen, wie die Website genutzt wird. Dabei werden Cookies gesetzt und Nutzungsdaten (aufgerufene Seiten, ungefährer Standort, Geräte- und Browserdaten, gekürzte IP-Adresse) an Google übermittelt. Ohne Einwilligung wird das Analyse-Skript nicht geladen. Wenn Sie die Einwilligung widerrufen, beenden wir die Messung und löschen die Analytics-Cookies dieser Website.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG.
- Anbieter: Google Ireland Limited, Irland.
- Speicherdauer bei Google: [2 / 14 Monate laut Einstellung in Analytics].
<!-- Abschnitt streichen, wenn Google Analytics nicht eingesetzt wird (keine Mess-ID gesetzt). -->

## 14. Empfehlungslinks

Kommen Sie über einen Empfehlungslink (`?ref=…`) zu uns, halten wir den Code für die Dauer Ihres Besuchs im Arbeitsspeicher Ihres Browsers und speichern ihn bei einer Registrierung an Ihrem Konto, damit die Empfehlung zugeordnet werden kann. Nur mit Ihrer Einwilligung legen wir den Code zusätzlich für 30 Tage in einem Cookie ab, damit er auch bei einem späteren Besuch zählt. Der Empfehlende erfährt [nur die Anzahl der geworbenen Registrierungen und zahlenden Kunden, nicht deren Identität].

- Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Zuordnung von Empfehlungen); für das Cookie Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG.

## 15. Empfänger und Übermittlung in Drittländer

Wir setzen die in den Abschnitten 3 bis 13 genannten Dienstleister ein. Mit Dienstleistern, die Daten in unserem Auftrag verarbeiten, bestehen Verträge zur Auftragsverarbeitung nach Art. 28 DSGVO.

Einige Dienstleister oder deren Konzerngesellschaften haben ihren Sitz in den USA (Google, Stripe, der KI-Anbieter [Anthropic / OpenAI], [Cloudflare], [E-Mail-Dienstleister]). Insbesondere die Inhalte, die wir an den KI-Anbieter senden (Abschnitt 7), werden [in den USA] verarbeitet. Eine Übermittlung dorthin stützen wir auf den Angemessenheitsbeschluss der EU-Kommission zum EU-US Data Privacy Framework, soweit der Empfänger zertifiziert ist, und im Übrigen auf die Standardvertragsklauseln der EU-Kommission (Art. 46 Abs. 2 lit. c DSGVO). Eine Kopie der Garantien erhalten Sie auf Anfrage. [TODO: für jeden Anbieter prüfen und eintragen, ob er unter dem Data Privacy Framework zertifiziert ist oder ob Standardvertragsklauseln vereinbart sind.]

Für interne Benachrichtigungen über neue Registrierungen und Zahlungen nutzen wir den Messenger Telegram (Telegram FZ-LLC, Dubai, Vereinigte Arabische Emirate). Dorthin übermitteln wir nur die interne Kennung des Kontos, die Art der Anmeldung bzw. des Kaufs und den Zahlungsbetrag, keine Namen und keine E-Mail-Adressen. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (zeitnahe Kenntnis von Geschäftsvorfällen); Grundlage der Übermittlung: [TODO: Standardvertragsklauseln o. Ä. klären; für die VAE besteht kein Angemessenheitsbeschluss].
<!-- Absatz streichen, wenn keine Telegram-Benachrichtigungen eingerichtet sind (TELEGRAM_BOT_TOKEN nicht gesetzt). Mit TELEGRAM_SHOW_EMAIL=true würde auch die E-Mail-Adresse übermittelt: dann den Text anpassen. -->

Darüber hinaus geben wir Daten nur weiter, wenn wir gesetzlich dazu verpflichtet sind oder es zur Durchsetzung von Ansprüchen nötig ist.

## 16. Speicherdauer und Löschung

- **Konto mit Abonnement:** Daten bleiben gespeichert, solange das Abonnement läuft. 30 Tage nach seinem Ende werden Konto, Willkommensbücher und Dateien gelöscht. Wir informieren Sie bei Ende des Abonnements und erinnern 7 Tage vor der Löschung erneut per E-Mail.
- **Konto ohne Abonnement:** Nach 6 Monaten ohne Anmeldung senden wir eine Warnung. Melden Sie sich innerhalb von 30 Tagen nicht an, werden Konto, Willkommensbücher und Dateien gelöscht.
- **Löschung durch Sie:** Sie können einzelne Willkommensbücher und Ihr gesamtes Konto jederzeit selbst löschen. Ein laufendes Abonnement muss vorher gekündigt werden.
- **Rechnungen und Bestellungen:** bleiben für die gesetzliche Aufbewahrungsfrist gespeichert, sind nach der Kontolöschung aber nicht mehr mit einem Konto verknüpft, und werden danach gelöscht (bei uns nach 10 Jahren). Den Kundendatensatz bei Stripe (E-Mail-Adresse, Name, Anschrift) löschen wir zusammen mit dem Konto; die ausgestellten Rechnungen bewahrt Stripe im Rahmen der gesetzlichen Pflichten auf.
- **Support-Nachrichten:** werden nach 12 Monaten gelöscht.
- **Sitzungen:** laufen nach 30 Tagen ab. Links zur E-Mail-Bestätigung gelten 48 Stunden, Links zum Zurücksetzen des Passworts 60 Minuten.
- **Datensicherungen:** werden nach [7 Tagen] überschrieben. [TODO: Aufbewahrung der Cloud-SQL-Sicherungen in der Konfiguration prüfen.]

## 17. Ihre Rechte

Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen, die auf berechtigten Interessen beruhen (Art. 21). Eine erteilte Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen (Art. 7 Abs. 3).

Schreiben Sie uns dazu an [DATENSCHUTZ-E-MAIL]. Wir antworten innerhalb eines Monats. Eine Kopie Ihrer gespeicherten Daten können Sie jederzeit selbst im Profil unter „Ihre Daten“ als JSON-Datei herunterladen; hochgeladene Dateien sind darin aufgelistet, die Dateien selbst stellen wir auf Anfrage bereit.

## 18. Beschwerderecht

Sie können sich bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO), zum Beispiel bei der für uns zuständigen Behörde: [NAME UND ANSCHRIFT DER LANDESDATENSCHUTZBEHÖRDE].

## 19. Pflicht zur Bereitstellung, automatisierte Entscheidungen

Für ein Konto ist die Angabe einer E-Mail-Adresse erforderlich; ohne sie können wir den Dienst nicht bereitstellen. Alle weiteren Angaben sind freiwillig, soweit sie nicht für das jeweilige Willkommensbuch benötigt werden. Eine automatisierte Entscheidungsfindung einschließlich Profiling im Sinne von Art. 22 DSGVO findet nicht statt.

## 20. Personenbezogene Daten Dritter in Ihren Inhalten

Ihre Inhalte können Daten anderer Personen enthalten, etwa Namen und Telefonnummern von Mitgastgebern, Reinigungskräften oder Nachbarn, Personen auf Fotos oder Angaben in einer hochgeladenen Hausmappe. Für diese Daten sind Sie verantwortlich; Sie dürfen sie nur aufnehmen, wenn Sie dazu berechtigt sind. Soweit Sie den Dienst als Unternehmer nutzen, verarbeiten wir diese Daten in Ihrem Auftrag nach dem Vertrag zur Auftragsverarbeitung (Art. 28 DSGVO), der Teil unserer AGB ist. [TODO: Rollenverteilung für private Gastgeber (Verbraucher) rechtlich prüfen.] Bitte entfernen Sie Daten, die für das Willkommensbuch nicht gebraucht werden, vor dem Hochladen.

## 21. Änderungen

Wir passen diese Datenschutzerklärung an, wenn sich der Dienst oder die Rechtslage ändert. Es gilt die jeweils hier veröffentlichte Fassung.

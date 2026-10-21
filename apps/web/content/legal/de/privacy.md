# Datenschutzerklärung

> ENTWURF, Stand 14.10.2026. Vor der Veröffentlichung anwaltlich prüfen lassen.

## 1. Verantwortlicher

Verantwortlich für die Datenverarbeitung auf expose-ai.app im Sinne der Datenschutz-Grundverordnung (DSGVO) ist:

Berat Uzun, Beyou Productions (Einzelunternehmen)
Richard-Wagner-Straße 53, 84478 Waldkraiburg, Deutschland
E-Mail: info@be-you.pro, Telefon: +49 151 40902086

Einen Datenschutzbeauftragten haben wir nicht benannt, da wir dazu gesetzlich nicht verpflichtet sind.

## 2. Überblick

exposé-ai.app ist ein Werkzeug, mit dem Immobilienmakler und private Anbieter Immobilien-Exposés erstellen. Wir verarbeiten personenbezogene Daten nur, soweit es für den Betrieb der Website, das Konto, die Erstellung der Exposés, die Abrechnung und die Sicherheit des Dienstes nötig ist oder Sie eingewilligt haben. Wir verkaufen keine Daten und nutzen Ihre Inhalte nicht zum Training von KI-Modellen.

## 3. Aufruf der Website und Hosting

Beim Aufruf der Website verarbeitet unser Hosting-Anbieter technisch notwendige Daten: IP-Adresse, Datum und Uhrzeit, aufgerufene Adresse, übertragene Datenmenge, Statuscode, Referrer und Browserkennung. Diese Daten brauchen wir, um die Website auszuliefern, Angriffe abzuwehren (einschließlich Begrenzung der Anfragen je IP-Adresse) und Fehler zu finden. Um Anmelde-, Passwort- und Kontaktanfragen zu begrenzen, speichert unsere Anwendung für höchstens zwei Tage einen nicht rückrechenbaren, mit einem geheimen Schlüssel gebildeten Hash der IP-Adresse, nicht die Adresse selbst.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einem sicheren und stabilen Betrieb).
- Speicherdauer: Server-Protokolle werden nach 30 Tagen gelöscht.
- Empfänger: Google Cloud EMEA Limited, Irland (Google Cloud Platform: Server, Datenbank, Dateispeicher, Load Balancer). Der Serverstandort ist Frankfurt am Main (Region `europe-west3`).

<!-- if:turnstile -->
### Schutz der Formulare vor Bots (Cloudflare Turnstile)

Die Registrierung, „Passwort vergessen“ und das Kontaktformular sind durch Cloudflare Turnstile vor automatisierten Anfragen (Bots) geschützt. Turnstile wird nur auf den Seiten mit diesen Formularen geladen. Beim Absenden prüft der Dienst, ob die Anfrage von einem Menschen stammt. Dazu verarbeitet Cloudflare Ihre IP-Adresse, die Browserkennung (User-Agent), technische Merkmale der verschlüsselten Verbindung (TLS-Fingerabdruck) sowie die Kennung und Adresse unserer Website und liest dafür Informationen aus Ihrem Browser aus. Das dauerhafte Freigabe-Cookie von Cloudflare (`cf_clearance`, „Pre-Clearance“) ist bei uns ausgeschaltet. Wir erhalten von Cloudflare nur das Ergebnis der Prüfung.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Schutz des Dienstes vor Missbrauch und Spam); § 25 Abs. 2 Nr. 2 TDDDG (für den von Ihnen gewünschten Dienst unbedingt erforderlich). Eine Einwilligung wird dafür nicht abgefragt; im Cookie-Hinweis weisen wir darauf hin.
- Anbieter: Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA. Für die Bot-Erkennung verarbeitet Cloudflare die Daten in unserem Auftrag nach seinem Data Processing Addendum. Soweit Cloudflare dieselben Daten nutzt, um seine Bot-Erkennung zu verbessern, ist Cloudflare dafür selbst verantwortlich. Für die Übermittlung in die USA gilt Abschnitt 16.
- Speicherdauer bei Cloudflare: nur so lange, wie es für diese Zwecke erforderlich ist; eine feste Frist nennt Cloudflare nicht.
<!-- endif -->

<!-- if:friendly -->
### Schutz der Formulare vor Bots (Friendly Captcha)

Die Registrierung, „Passwort vergessen“ und das Kontaktformular sind durch Friendly Captcha vor automatisierten Anfragen (Bots) geschützt. Friendly Captcha wird nur auf den Seiten mit diesen Formularen geladen und arbeitet ohne Cookies und ohne Tracking: Ihr Browser löst im Hintergrund eine kleine Rechenaufgabe, deren Ergebnis beim Absenden geprüft wird. Dabei wird Ihre IP-Adresse an den Dienst übermittelt und dort nur zur Missbrauchsabwehr (Ratenbegrenzung) in verkürzter bzw. pseudonymisierter Form verarbeitet. Wir erhalten nur das Ergebnis der Prüfung.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Schutz des Dienstes vor Missbrauch und Spam); § 25 Abs. 2 Nr. 2 TDDDG (für den von Ihnen gewünschten Dienst unbedingt erforderlich, kein Cookie-Zugriff). Eine Einwilligung wird dafür nicht abgefragt; im Cookie-Hinweis weisen wir darauf hin.
- Anbieter: Friendly Captcha GmbH, Am Anger 3-5, 83671 Gmund am Tegernsee, Deutschland. Die Verarbeitung erfolgt in unserem Auftrag nach einem Auftragsverarbeitungsvertrag auf Servern innerhalb der EU; eine Übermittlung in ein Drittland findet nicht statt.
- Speicherdauer: nur so lange, wie es für die Missbrauchsabwehr erforderlich ist.
<!-- endif -->

## 4. Registrierung und Konto

Für ein Konto verarbeiten wir: E-Mail-Adresse, Passwort (nur als Hash), gewählte Sprache und Region, Zeitpunkt der Registrierung, der E-Mail-Bestätigung und der letzten Anmeldung. Für angemeldete Sitzungen speichern wir eine Sitzungskennung, deren Ablaufzeit und die Browserkennung.

Um Missbrauch des kostenlosen Exposés zu verhindern, speichern wir bei der Registrierung einen nicht rückrechenbaren, mit einem geheimen Schlüssel gebildeten Hash Ihrer IP-Adresse. Die IP-Adresse selbst speichern wir dabei nicht. Der Hash wird nach 12 Stunden gelöscht.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertrag); für den IP-Hash Art. 6 Abs. 1 lit. f DSGVO (Schutz vor Missbrauch).
- Speicherdauer: bis zur Löschung des Kontos, siehe Abschnitt 17.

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

## 6. Makler-Profil, Exposés und Dateien

Wir verarbeiten die Inhalte, die Sie im Dienst hinterlegen:

- Makler-Profil: Firma, Name, Telefon, öffentliche E-Mail-Adresse, Website, Anschrift, Impressumstext, Logo, Foto, Farben und Hausstil.
- Exposés: Objektdaten (z. B. Adresse, Preis, Flächen, Ausstattung), Texte, Designeinstellungen, Koordinaten des Objekts und Ergebnisse der Lageanalyse.
- Dateien: hochgeladene PDF-Dokumente, Fotos und Grundrisse sowie die erzeugten Exposés.
- Verarbeitungsprotokoll: welche automatischen Schritte (Auslesen, Import, Texte, Lageanalyse) für ein Exposé gelaufen sind und ob sie erfolgreich waren.

Dateien liegen in einem nicht öffentlichen Speicher und werden nur über kurzlebige, signierte Links an angemeldete Berechtigte ausgeliefert.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
- Speicherdauer: bis zur Löschung des Exposés oder des Kontos.

Zu personenbezogenen Daten Dritter in Ihren Inhalten siehe Abschnitt 21.

## 7. Verarbeitung mit künstlicher Intelligenz

Um Daten aus Ihren Unterlagen auszulesen, Inserate zu importieren und Text- und Gestaltungsvorschläge zu erzeugen, senden wir die dafür nötigen Inhalte an einen KI-Dienstleister: Objektdaten, den Text hochgeladener PDF-Dokumente (bei gescannten Dokumenten Bilder der Seiten), bis zu 8 Fotos eines Exposés sowie Angaben aus dem Makler-Profil, soweit sie für den Text benötigt werden. Der Dienstleister verarbeitet die Daten in unserem Auftrag und darf sie nicht zum Training seiner Modelle verwenden. Vor dem Versand entfernen wir E-Mail-Adressen, Telefonnummern und Bankverbindungen automatisch aus dem Text und weisen das Modell an, keine Namen oder Kontaktdaten auszugeben. Namen im Text und Inhalte von Bildern können wir nicht automatisch entfernen.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
- Anbieter: Anthropic Ireland, Limited, Dublin, Irland; die Verarbeitung erfolgt auch durch die Muttergesellschaft Anthropic, PBC, San Francisco, USA (siehe Abschnitt 16).
- Speicherdauer beim Anbieter: Eingaben und Ausgaben werden beim Anbieter nach höchstens 30 Tagen gelöscht, sofern sie nicht wegen eines Verstoßes gegen dessen Nutzungsrichtlinien länger aufbewahrt werden müssen. <!-- Mit dem abgeschlossenen Vertrag (Commercial Terms / DPA) abgleichen. -->
- KI-erzeugte Inhalte sind im Dienst gekennzeichnet. Es findet keine automatisierte Entscheidung über Personen statt.

## 8. Lageanalyse und Karten

Die Lageanalyse und die Karten nutzen je nach unserer Konfiguration einen von zwei Anbietern: **Google Maps Platform** oder **OpenStreetMap** (OpenStreetMap-Mitwirkende, über die Dienste Nominatim, Overpass und den Kachel-Server bzw. eine gehostete Entsprechung). Welcher Anbieter aktiv ist, erkennen Sie am Quellenhinweis auf der Karte.

**Auf unserem Server.** Für die Adresssuche, die Lageanalyse und die Karte im PDF senden unsere Server die Adresse bzw. die Koordinaten des Objekts an den aktiven Anbieter (Google: Geocoding, Places und Static Maps; OpenStreetMap: Nominatim-Geocoding und Overpass-Umkreissuche). Ihre IP-Adresse wird dabei nicht an den Anbieter übertragen. Der Anbieter verarbeitet diese Angaben nach seinen eigenen Bedingungen als eigener Verantwortlicher.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.

**In Ihrem Browser, nur mit Einwilligung.** Die interaktive Karte im Schritt „Lage“ und das Kartenbild in der Vorschau und im HTML-Export werden direkt von den Servern des Anbieters geladen (Google bzw. der Kachel-Anbieter – OpenStreetMap, MapTiler oder Geoapify). Dabei erhält der Anbieter Ihre IP-Adresse und Browserdaten. Das geschieht erst, wenn Sie im Cookie-Hinweis oder an der Karte zugestimmt haben. Ohne Zustimmung sehen Sie eine stilisierte Karte, für die nichts extern geladen wird.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG. Widerruf jederzeit über „Cookie-Einstellungen“ im Seitenfuß oder direkt an der Karte.
- Anbieter: Google Cloud EMEA Limited, Irland (Google Maps Platform); für OpenStreetMap-basierte Karten die OpenStreetMap Foundation (Vereinigtes Königreich) sowie – soweit wir einen gehosteten Dienst verwenden – dessen Betreiber (z. B. Geoapify GmbH, Deutschland, oder MapTiler AG, Schweiz).

## 9. Zahlungen

Zahlungen wickelt Stripe ab. Zahlungsdaten (z. B. Kartennummer) geben Sie direkt bei Stripe ein; wir erhalten und speichern sie nicht. Wir übermitteln an Stripe Ihre E-Mail-Adresse und die Bestelldaten und speichern Stripe-Kundennummer, Bestellungen, Abonnementstatus und Rechnungen. Stripe verarbeitet einen Teil der Daten in eigener Verantwortung, etwa zur Betrugsprävention und zur Erfüllung eigener gesetzlicher Pflichten.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO; für die Aufbewahrung von Rechnungen Art. 6 Abs. 1 lit. c DSGVO in Verbindung mit § 147 AO und § 257 HGB.
- Anbieter: Stripe Payments Europe, Limited, Irland.
- Speicherdauer: Rechnungen und Buchungsbelege 8 Jahre nach den gesetzlichen Aufbewahrungsfristen.

## 10. Bestellung, Widerrufsrecht und Kündigung

**Zustimmung vor dem Kauf.** Bevor Sie ein Exposé kaufen oder ein Abonnement abschließen, erklären Sie über ein Ankreuzfeld, dass wir vor Ablauf der Widerrufsfrist mit der Leistung beginnen sollen. Wir speichern dazu Ihre Konto-Kennung, E-Mail-Adresse, den bestellten Gegenstand, den genauen Wortlaut der Erklärung und den Zeitpunkt, und wir senden Ihnen nach der Zahlung eine Bestellbestätigung mit dieser Erklärung per E-Mail.

**Kündigung über „Verträge hier kündigen“.** Wenn Sie über diese Seite kündigen, verarbeiten wir Name, E-Mail-Adresse, die Angabe zum Vertrag, die Art der Kündigung, gegebenenfalls den Grund sowie den Zeitpunkt. Gehört die E-Mail-Adresse zu einem Konto mit laufendem Abonnement, beenden wir es zum Ende des bezahlten Zeitraums. Sie erhalten sofort eine Eingangsbestätigung per E-Mail. Zum Schutz vor Missbrauch ist die Zahl der Kündigungen je IP-Adresse begrenzt (Hash der IP-Adresse, siehe Abschnitt 3).

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b und c DSGVO (Vertragsdurchführung und gesetzliche Bestätigungspflichten, §§ 312f, 312k BGB); für die Aufbewahrung als Nachweis Art. 6 Abs. 1 lit. f DSGVO (Nachweis gegenüber Ihnen im Streitfall).
- Speicherdauer: 4 Jahre ab der Erklärung, damit die dreijährige Verjährungsfrist sicher abgelaufen ist. Die Nachweise bleiben auch nach einer Löschung des Kontos bis dahin erhalten, sind dann aber nicht mehr mit einem Konto verknüpft.

## 11. E-Mails

Wir senden E-Mails, die für den Dienst nötig sind: Bestätigung der E-Mail-Adresse, Zurücksetzen des Passworts, Bestellbestätigungen, Eingangsbestätigungen von Kündigungen, Hinweise zu Abonnement und Zahlungen sowie Erinnerungen vor der Löschung von Konto und Inhalten. Werbung per E-Mail versenden wir nicht ohne Ihre gesonderte Einwilligung.

Kann eine E-Mail wegen einer technischen Störung nicht versendet werden, speichern wir sie (Empfängeradresse, Betreff, Inhalt, Fehlermeldung) und versuchen den Versand bis zu 24 Stunden lang erneut. Nach erfolgreichem Versand wird sie sofort gelöscht. E-Mails mit einem befristeten Link (Passwort zurücksetzen, E-Mail-Bestätigung) senden wir nach Ablauf des Links nicht mehr nach und löschen sie. Eine E-Mail, die auch nach 24 Stunden nicht versendet werden konnte, bewahren wir höchstens 30 Tage auf, um sie von Hand zuzustellen oder den Fehler zu klären, und löschen sie dann.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO; für die Zwischenspeicherung nicht versendeter E-Mails zusätzlich Art. 6 Abs. 1 lit. f DSGVO (zuverlässige Zustellung der für den Vertrag nötigen Mitteilungen).
- Anbieter: Resend, Inc., San Francisco, USA (Versand der E-Mails in unserem Auftrag; siehe Abschnitt 16).

## 12. Support-Formular und Kontakt

Wenn Sie uns über das Support-Formular oder per E-Mail schreiben, verarbeiten wir Name (freiwillig), E-Mail-Adresse, Thema, Nachricht, Sprache und, falls Sie angemeldet sind, die Zuordnung zu Ihrem Konto. Zum Schutz vor Missbrauch ist die Zahl der Nachrichten je IP-Adresse begrenzt.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO bei Anfragen zu einem Vertrag, sonst Art. 6 Abs. 1 lit. f DSGVO (Beantwortung von Anfragen).
- Speicherdauer: 12 Monate nach Eingang der Nachricht; mit dem Konto verknüpfte Nachrichten spätestens mit Löschung des Kontos.

## 13. Cookies und lokale Speicherung

Technisch notwendige Einträge setzen wir ohne Einwilligung (§ 25 Abs. 2 Nr. 2 TDDDG, Art. 6 Abs. 1 lit. f DSGVO). Alle anderen nur, wenn Sie im Cookie-Hinweis zugestimmt haben (§ 25 Abs. 1 TDDDG, Art. 6 Abs. 1 lit. a DSGVO).

| Name | Art | Zweck | Dauer | Einwilligung |
|---|---|---|---|---|
| `session` | Cookie | hält Sie angemeldet | 30 Tage | nein, notwendig |
| `oauth_state` | Cookie | sichert die Anmeldung mit Google ab | 10 Minuten | nein, notwendig |
| `NEXT_LOCALE` | Cookie | merkt sich die gewählte Sprache | bis zum Schließen des Browsers | nein, notwendig |
| `xp-analytics-consent`, `xp-referral-consent`, `xp-maps-consent` | lokaler Speicher | merken sich Ihre Auswahl im Cookie-Hinweis und deren Zeitpunkt | 12 Monate, danach fragen wir erneut | nein, notwendig |
| `theme` | lokaler Speicher | merkt sich die helle oder dunkle Darstellung | bis Sie sie löschen | nein, notwendig |
| `ref` | Cookie | merkt sich den Empfehlungslink, über den Sie gekommen sind | 30 Tage | ja |
| `invite` | Cookie | merkt sich einen geöffneten Einladungslink, damit sein kostenloser Tarif hinzugefügt wird, sobald Sie mit bestätigter Adresse angemeldet sind | bis zur Einlösung, höchstens 30 Tage und nie über den Ablauf der Einladung hinaus | nein, notwendig |
| `_ga`, `_ga_*` | Cookie | Google Analytics | bis zu 2 Jahre | ja |

Ihre Auswahl können Sie jederzeit über „Cookie-Einstellungen“ im Seitenfuß ändern.

## 14. Google Analytics

Nur mit Ihrer Einwilligung nutzen wir Google Analytics 4, um zu verstehen, wie die Website genutzt wird. Dabei werden Cookies gesetzt und Nutzungsdaten (aufgerufene Seiten, ungefährer Standort, Geräte- und Browserdaten, gekürzte IP-Adresse) an Google übermittelt. Ohne Einwilligung wird das Analyse-Skript nicht geladen. Wenn Sie die Einwilligung widerrufen, beenden wir die Messung und löschen die Analytics-Cookies dieser Website.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG.
- Anbieter: Google Ireland Limited, Irland.
- Speicherdauer bei Google: Nutzungsdaten werden nach 2 Monaten gelöscht. <!-- In Google Analytics unter Datenaufbewahrung auf 2 Monate stellen; Google Signals aus lassen. -->

## 15. Empfehlungslinks

Kommen Sie über einen Empfehlungslink (`?ref=…`) zu uns, halten wir den Code für die Dauer Ihres Besuchs im Arbeitsspeicher Ihres Browsers und speichern ihn bei einer Registrierung an Ihrem Konto, damit die Empfehlung zugeordnet werden kann. Nur mit Ihrer Einwilligung legen wir den Code zusätzlich für 30 Tage in einem Cookie ab, damit er auch bei einem späteren Besuch zählt. Der Empfehlende erfährt nur die Anzahl der geworbenen Registrierungen und zahlenden Kunden, nicht deren Identität.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Zuordnung von Empfehlungen); für das Cookie Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG.

## 16. Empfänger und Übermittlung in Drittländer

Wir setzen die in den Abschnitten 3 bis 14 genannten Dienstleister ein. Mit Dienstleistern, die Daten in unserem Auftrag verarbeiten, bestehen Verträge zur Auftragsverarbeitung nach Art. 28 DSGVO.

Einige Dienstleister oder deren Konzerngesellschaften haben ihren Sitz in den USA (Google, Stripe, Anthropic, Resend). Eine Übermittlung dorthin stützen wir auf den Angemessenheitsbeschluss der EU-Kommission zum EU-US Data Privacy Framework, soweit der Empfänger zertifiziert ist, und im Übrigen auf die Standardvertragsklauseln der EU-Kommission (Art. 46 Abs. 2 lit. c DSGVO). Eine Kopie der Garantien erhalten Sie auf Anfrage.

Für interne Benachrichtigungen über neue Registrierungen, Zahlungen und eingelöste Einladungslinks nutzen wir den Messenger Telegram. Dorthin übermitteln wir keine personenbezogenen Daten, sondern nur die Art des Ereignisses und den Betrag bzw. bei einem Einladungslink den Tarif und wie oft der Link genutzt wurde.

Darüber hinaus geben wir Daten nur weiter, wenn wir gesetzlich dazu verpflichtet sind oder es zur Durchsetzung von Ansprüchen nötig ist.

## 17. Speicherdauer und Löschung

- **Konto mit Abonnement:** Daten bleiben gespeichert, solange das Abonnement läuft. Einen Monat (30 Tage) nach seinem Ende werden Konto, Exposés und Dateien gelöscht. Vorher erinnern wir per E-Mail.
- **Konto ohne Abonnement:** Nach 6 Monaten ohne Anmeldung senden wir eine Warnung. Melden Sie sich innerhalb von 30 Tagen nicht an, werden Konto, Exposés und Dateien gelöscht.
- **Löschung durch Sie:** Sie können einzelne Exposés und Ihr gesamtes Konto jederzeit selbst löschen. Ein laufendes Abonnement muss vorher gekündigt werden.
- **Rechnungen:** bleiben für die gesetzliche Aufbewahrungsfrist gespeichert, sind nach der Kontolöschung aber nicht mehr mit einem Konto verknüpft, und werden danach gelöscht (bei uns nach 8 Jahren). Den Kundendatensatz bei Stripe (E-Mail-Adresse, Name, Anschrift) löschen wir zusammen mit dem Konto; die ausgestellten Rechnungen bewahrt Stripe im Rahmen der gesetzlichen Pflichten auf.
- **Nachweise zu Bestellungen und Kündigungen:** 4 Jahre, siehe Abschnitt 10.
- **Nicht versendete E-Mails:** bis zum erfolgreichen Versand, höchstens 24 Stunden; danach noch höchstens 30 Tage, siehe Abschnitt 11.
- **Sitzungen:** laufen nach 30 Tagen ab. Links zur E-Mail-Bestätigung gelten 48 Stunden.
- **Datensicherungen:** werden nach 7 Tagen überschrieben.

## 18. Ihre Rechte

Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen, die auf berechtigten Interessen beruhen (Art. 21). Eine erteilte Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen (Art. 7 Abs. 3).

Schreiben Sie uns dazu an info@be-you.pro. Wir antworten innerhalb eines Monats. Eine Kopie Ihrer gespeicherten Daten können Sie jederzeit selbst im Profil unter „Ihre Daten“ als JSON-Datei herunterladen; hochgeladene Dateien stellen wir auf Anfrage bereit.

## 19. Beschwerderecht

Sie können sich bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO), zum Beispiel bei der für uns zuständigen Behörde: Bayerisches Landesamt für Datenschutzaufsicht (BayLDA), Promenade 18, 91522 Ansbach, www.lda.bayern.de.

## 20. Pflicht zur Bereitstellung, automatisierte Entscheidungen

Für ein Konto ist die Angabe einer E-Mail-Adresse erforderlich; ohne sie können wir den Dienst nicht bereitstellen. Alle weiteren Angaben sind freiwillig, soweit sie nicht für das jeweilige Exposé benötigt werden. Eine automatisierte Entscheidungsfindung einschließlich Profiling im Sinne von Art. 22 DSGVO findet nicht statt.

## 21. Personenbezogene Daten Dritter in Ihren Inhalten

Hochgeladene Unterlagen und Fotos können Daten anderer Personen enthalten, etwa von Eigentümern oder Mietern. Für diese Daten sind Sie verantwortlich; wir verarbeiten sie in Ihrem Auftrag nach dem [Vertrag zur Auftragsverarbeitung](/legal/dpa) (Art. 28 DSGVO), der Teil unserer AGB ist. Bitte entfernen Sie Daten, die für das Exposé nicht gebraucht werden, vor dem Hochladen.

## 22. Änderungen

Wir passen diese Datenschutzerklärung an, wenn sich der Dienst oder die Rechtslage ändert. Es gilt die jeweils hier veröffentlichte Fassung.

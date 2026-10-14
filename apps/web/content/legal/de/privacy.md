# Datenschutzerklärung

> ENTWURF, Stand 14.10.2026, vor Veröffentlichung rechtlich prüfen lassen. Angaben in [eckigen Klammern] müssen ergänzt werden, [TODO: …] markiert offene Punkte.

## 1. Verantwortlicher

Verantwortlich für die Datenverarbeitung auf [DOMAIN] im Sinne der Datenschutz-Grundverordnung (DSGVO) ist:

[FIRMENNAME MIT RECHTSFORM]
[ANSCHRIFT]
E-Mail: [DATENSCHUTZ-E-MAIL]

[Einen Datenschutzbeauftragten haben wir nicht benannt, da wir dazu gesetzlich nicht verpflichtet sind. / Datenschutzbeauftragter: NAME, KONTAKT]

Für die Gästelisten, die Veranstalter im Dienst führen, gilt eine eigene Rollenverteilung; siehe Abschnitt 7.

## 2. Überblick

[NAME DES DIENSTES] ist ein Werkzeug, mit dem Veranstalter (Paare und andere Privatpersonen ebenso wie Unternehmen, etwa Hochzeits- und Eventplaner) eine gedruckte Planungsmappe für eine Hochzeit, eine Feier oder eine andere Veranstaltung erstellen: mit Eckdaten, Zeitplan, Ablauf des Tages, Budgetaufteilung, Anfragen an Dienstleister, Umgebung des Veranstaltungsorts, Fotos und Sitzplan. Dazu können Veranstalter eine Gästeliste führen und, mit einem Abonnement, einen Gäste-Link an ihre Gäste schicken.

Wir verarbeiten personenbezogene Daten nur, soweit es für den Betrieb der Website, das Konto, die Erstellung der Planungsmappen, die Gästeliste und die Rückmeldeseite, die Abrechnung und die Sicherheit des Dienstes nötig ist oder Sie eingewilligt haben. Wir verkaufen keine Daten und nutzen Ihre Inhalte und die Daten Ihrer Gäste nicht zum Training von KI-Modellen.

**Sie sind Gast und haben einen Gäste-Link erhalten?** Die für Sie wichtigen Informationen stehen in Abschnitt 7.3.

## 3. Aufruf der Website und Hosting

Beim Aufruf der Website verarbeitet unser Hosting-Anbieter technisch notwendige Daten: IP-Adresse, Datum und Uhrzeit, aufgerufene Adresse, übertragene Datenmenge, Statuscode, Referrer und Browserkennung. Diese Daten brauchen wir, um die Website auszuliefern, Angriffe abzuwehren (einschließlich Begrenzung der Anfragen je IP-Adresse) und Fehler zu finden. Um Anmelde-, Passwort- und Kontaktanfragen zu begrenzen, speichert unsere Anwendung für höchstens zwei Tage einen nicht rückrechenbaren, mit einem geheimen Schlüssel gebildeten Hash der IP-Adresse, nicht die Adresse selbst. Für die Begrenzung der Antworten auf der Rückmeldeseite (Abschnitt 7.2) gilt dieselbe Frist von höchstens zwei Tagen. [TODO: Die Rückmeldeseite speichert die IP-Adresse derzeit im Klartext im Zählerschlüssel (`services/guests.py`, `rsvp:<id>:<ip>`), nicht als Hash wie die übrigen Begrenzungen (`security.ip_token`). Code anpassen; bis dahin ist der vorige Satz so nicht richtig.]

- Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einem sicheren und stabilen Betrieb).
- Speicherdauer: Server-Protokolle werden nach [30 Tagen] gelöscht.
- Empfänger: Google Cloud EMEA Limited, Irland (Google Cloud Platform: Server, Datenbank, Dateispeicher, Warteschlange für Hintergrundaufgaben, Load Balancer). Der Serverstandort ist Frankfurt am Main (Region `europe-west3`). Auch die PDF-Dateien der Planungsmappen erzeugen wir dort auf eigenen Servern.

<!-- if:turnstile -->
### Schutz der Formulare vor Bots (Cloudflare Turnstile)

Die Registrierung, die Anmeldung, „Passwort vergessen“, das Kontaktformular und die Rückmeldeseite für Gäste sind durch Cloudflare Turnstile vor automatisierten Anfragen (Bots) geschützt. Turnstile wird nur auf den Seiten mit diesen Formularen geladen. Beim Absenden prüft der Dienst, ob die Anfrage von einem Menschen stammt. Dazu verarbeitet Cloudflare Ihre IP-Adresse, die Browserkennung (User-Agent), technische Merkmale der verschlüsselten Verbindung (TLS-Fingerabdruck) sowie die Kennung und Adresse unserer Website und liest dafür Informationen aus Ihrem Browser aus. Das dauerhafte Freigabe-Cookie von Cloudflare (`cf_clearance`, „Pre-Clearance“) ist bei uns ausgeschaltet. Wir erhalten von Cloudflare nur das Ergebnis der Prüfung.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Schutz des Dienstes vor Missbrauch und Spam); § 25 Abs. 2 Nr. 2 TDDDG (für den von Ihnen gewünschten Dienst unbedingt erforderlich). Eine Einwilligung wird dafür nicht abgefragt; im Cookie-Hinweis weisen wir darauf hin.
- Anbieter: Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA. Für die Bot-Erkennung verarbeitet Cloudflare die Daten in unserem Auftrag nach seinem Data Processing Addendum. Soweit Cloudflare dieselben Daten nutzt, um seine Bot-Erkennung zu verbessern, ist Cloudflare dafür selbst verantwortlich. Für die Übermittlung in die USA gilt Abschnitt 16.
- Speicherdauer bei Cloudflare: nur so lange, wie es für diese Zwecke erforderlich ist; eine feste Frist nennt Cloudflare nicht.
<!-- endif -->

<!-- if:friendly -->
### Schutz der Formulare vor Bots (Friendly Captcha)

Die Registrierung, die Anmeldung, „Passwort vergessen“, das Kontaktformular und die Rückmeldeseite für Gäste sind durch Friendly Captcha vor automatisierten Anfragen (Bots) geschützt. Friendly Captcha wird nur auf den Seiten mit diesen Formularen geladen und arbeitet ohne Cookies und ohne Tracking: Ihr Browser löst im Hintergrund eine kleine Rechenaufgabe, deren Ergebnis beim Absenden geprüft wird. Dabei wird Ihre IP-Adresse an den Dienst übermittelt und dort nur zur Missbrauchsabwehr (Ratenbegrenzung) in verkürzter bzw. pseudonymisierter Form verarbeitet. Wir erhalten nur das Ergebnis der Prüfung.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Schutz des Dienstes vor Missbrauch und Spam); § 25 Abs. 2 Nr. 2 TDDDG (für den von Ihnen gewünschten Dienst unbedingt erforderlich, kein Cookie-Zugriff). Eine Einwilligung wird dafür nicht abgefragt; im Cookie-Hinweis weisen wir darauf hin.
- Anbieter: Friendly Captcha GmbH, Am Anger 3-5, 83671 Gmund am Tegernsee, Deutschland. Die Verarbeitung erfolgt in unserem Auftrag nach einem Auftragsverarbeitungsvertrag auf Servern innerhalb der EU; eine Übermittlung in ein Drittland findet nicht statt. [TODO: gilt so nur mit dem EU-Endpunkt (`NEXT_PUBLIC_FRIENDLY_EU=true` / `FRIENDLY_CAPTCHA_EU=true`); ohne diese Einstellung wird der globale Endpunkt verwendet, dessen Serverstandort zu prüfen ist.]
- Speicherdauer: nur so lange, wie es für die Missbrauchsabwehr erforderlich ist.
<!-- endif -->

## 4. Registrierung und Konto

Für ein Konto verarbeiten wir: E-Mail-Adresse, Passwort (nur als Hash), gewählte Sprache und Region, Zeitpunkt der Registrierung, der E-Mail-Bestätigung und der letzten Anmeldung. Für angemeldete Sitzungen speichern wir eine Sitzungskennung, deren Ablaufzeit und die Browserkennung.

Um Missbrauch der kostenlosen Planungsmappe zu verhindern, speichern wir bei der Registrierung einen nicht rückrechenbaren, mit einem geheimen Schlüssel gebildeten Hash Ihrer IP-Adresse. Die IP-Adresse selbst speichern wir dabei nicht. Der Hash wird nach [12 Stunden] nicht mehr verwendet und bei der nächsten Prüfung gelöscht.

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

## 6. Veranstalter-Profil, Planungsmappen und Dateien

Wir verarbeiten die Inhalte, die Sie im Dienst hinterlegen:

- Veranstalter-Profil: Firma, Name, Telefon, öffentliche E-Mail-Adresse, Website, Anschrift, Impressumstext, Logo, Foto, Farben und Hausstil. Diese Angaben erscheinen auf der Kontaktseite der Planungsmappe.
- Planungsmappen: Name und Art der Veranstaltung, Gastgeber bzw. Feiernde (z. B. die Namen des Brautpaars), Datum, Beginn und Ende, erwartete Gästezahl, Budget und Währung, Stil und Wünsche, Name und Anschrift des Veranstaltungsorts, Tischgröße, wichtige Termine, gewünschte oder gebuchte Dienstleister (Kategorie, Name, Notiz), Zeitplan, Ablauf des Tages, Budgetaufteilung, Anfragevorlagen an Dienstleister, Texte, Designeinstellungen, Koordinaten des Veranstaltungsorts und die Ergebnisse der Umgebungssuche.
- Dateien: hochgeladene PDF-Dokumente (z. B. ein Briefing oder ein Angebot des Veranstaltungsorts), Bilder, die wir auf Ihren Wunsch aus einem solchen PDF übernehmen (bis zu [20]), Fotos (z. B. des Veranstaltungsorts oder ein Moodboard), Grundrisse und die erzeugten PDF-Dateien.
- Verarbeitungsprotokoll: welche automatischen Schritte (Auslesen, Planung, Texte, Umgebungssuche) für eine Planungsmappe gelaufen sind und ob sie erfolgreich waren.

Dateien liegen in einem nicht öffentlichen Speicher und werden nur über kurzlebige, signierte Links an angemeldete Berechtigte ausgeliefert. Was in der gedruckten oder weitergegebenen Planungsmappe steht (z. B. die Namen Ihrer Gäste im Sitzplan, Ihre Telefonnummer, Budgetangaben), entscheiden Sie selbst; nach dem Download haben wir darauf keinen Einfluss mehr.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
- Speicherdauer: bis zur Löschung der Planungsmappe oder des Kontos.

Zur Gästeliste siehe Abschnitt 7, zu weiteren personenbezogenen Daten Dritter in Ihren Inhalten Abschnitt 21.

## 7. Gästeliste und Rückmeldeseite

### 7.1 Gästeliste

Zu jeder Planungsmappe können Sie eine Gästeliste führen (bis zu [1.000] Einträge je Veranstaltung). Je Gast verarbeiten wir: Name, E-Mail-Adresse (freiwillig), Gruppe (z. B. Familie, Freunde, Kollegen), Zahl der Begleitpersonen, Angaben zur Ernährung (z. B. vegetarisch, Allergien), Status der Rückmeldung (offen, Zusage, Absage), eine Notiz, die Herkunft des Eintrags (von Ihnen angelegt oder über die Rückmeldeseite) und den Zeitpunkt der letzten Änderung.

Die Gästeliste nutzen wir für die Übersicht im Dienst, für den Sitzplan und für die Zählung der Plätze und Ernährungswünsche. In der Planungsmappe (PDF, Vorschau und HTML-Export) erscheinen die Namen der Gäste und ihrer Begleitpersonen im Sitzplan sowie die Angaben zur Ernährung **nur zusammengezählt**, ohne Namen (z. B. „vegetarisch (3)“). E-Mail-Adressen und Notizen werden nie gedruckt. Die Gästeliste bleibt auch nach dem ersten Download der Planungsmappe änderbar; Änderungen erscheinen aber nicht in dem bereits erzeugten und gespeicherten PDF. Wenn Sie eine Planungsmappe duplizieren, wird die Gästeliste mitkopiert (die Rückmeldungen werden dabei auf „offen“ zurückgesetzt).

An den KI-Dienstleister geben wir aus der Gästeliste **keine Namen, E-Mail-Adressen oder Notizen** weiter, sondern nur Zahlen und Bezeichnungen: die Zahl der eingeladenen Personen, die Zahl je Gruppe (mit der von Ihnen vergebenen Gruppenbezeichnung) und die Zahl der Gäste mit Angaben zur Ernährung (nie die Angaben selbst) (siehe Abschnitt 8). Bitte verwenden Sie daher keine Namen als Gruppenbezeichnung.

### 7.2 Rückmeldeseite (Gäste-Link)

Mit einem Abonnement können Sie für eine Veranstaltung einen Gäste-Link erzeugen und an Ihre Gäste weitergeben. Wer den Link öffnet, sieht Name und Art der Veranstaltung, die Gastgeber, Datum, Beginn, den Namen des Veranstaltungsorts und den Ort, aber keine Daten anderer Gäste. Die Seite ist von Suchmaschinen ausgeschlossen.

Auf der Seite gibt ein Gast an: Namen, E-Mail-Adresse (freiwillig), ob er kommt, die Zahl der Begleitpersonen, Angaben zur Ernährung (nur bei Zusage) und eine Nachricht an die Gastgeber (freiwillig). Die Antwort wird in die Gästeliste des Veranstalters übernommen. Stimmt die E-Mail-Adresse oder, ohne E-Mail-Adresse, der Name mit einem Eintrag der Gästeliste überein, wird dieser Eintrag aktualisiert; sonst wird ein neuer Eintrag angelegt. [TODO: Da der Abgleich auch allein über den Namen erfolgt, kann jeder, der den Link kennt, die Antwort eines anderen Gastes überschreiben, wenn er dessen Namen eingibt. Abgleich und Schutz gegen Überschreiben prüfen (Art. 5 Abs. 1 lit. f, Art. 32 DSGVO).] Wir senden Gästen keine E-Mails.

Die Seite ist durch eine Bot-Prüfung (Abschnitt 3) und eine Begrenzung der Antworten je IP-Adresse und Veranstaltung ([30] je Stunde) geschützt. Der Veranstalter kann den Link jederzeit abschalten; bereits gegebene Antworten bleiben in der Gästeliste. Ein bestehender Link bleibt auch nach dem Ende des Abonnements gültig, bis der Veranstalter ihn abschaltet oder die Planungsmappe gelöscht wird.

### 7.3 Informationen für Gäste

Diese Informationen richten sich an Personen, deren Daten ein Veranstalter in seine Gästeliste aufgenommen hat oder die über die Rückmeldeseite geantwortet haben (Art. 13 und 14 DSGVO).

- **Verantwortlich** für Ihre Daten in der Gästeliste ist der Veranstalter, der Sie eingeladen hat bzw. die Gästeliste im Dienst führt (das kann auch ein beauftragter Hochzeits- oder Eventplaner sein). Die Rückmeldeseite nennt die Gastgeber der Veranstaltung, aber nicht das Konto, das die Liste führt. [TODO: Prüfen, ob die Rückmeldeseite den Verantwortlichen mit Kontaktdaten nennen muss (Art. 13 Abs. 1 lit. a DSGVO), z. B. aus dem Veranstalter-Profil.] Wir stellen ihm den Dienst zur Verfügung und verarbeiten Ihre Daten [in seinem Auftrag (Art. 28 DSGVO)]. [TODO: Rollenverteilung klären. (1) Unternehmen als Veranstalter (z. B. Eventplaner): Veranstalter Verantwortlicher, wir Auftragsverarbeiter; AVV nötig (siehe AGB § 19). (2) Privatpersonen (z. B. Brautpaar): Für sie gilt in der Regel die Haushaltsausnahme (Art. 2 Abs. 2 lit. c DSGVO), sie sind dann keine Verantwortlichen im Sinne der DSGVO; ein Auftragsverarbeitungsvertrag mit ihnen geht ins Leere, und für unsere eigene Verarbeitung (Erwägungsgrund 18) könnten wir selbst Verantwortlicher sein. (3) Für die Rückmeldeseite, die wir gestalten und betreiben und auf der wir die Daten direkt bei den Gästen erheben, kommt auch eine gemeinsame Verantwortlichkeit (Art. 26 DSGVO) in Betracht. Je nach Ergebnis diesen Abschnitt, Abschnitt 1 und den Hinweis auf der Rückmeldeseite anpassen.]
- **Herkunft der Daten:** Entweder hat der Veranstalter Sie selbst in die Gästeliste eingetragen (Name und gegebenenfalls E-Mail-Adresse, Gruppe, Begleitpersonen, Ernährung, Notiz), oder Sie haben über die Rückmeldeseite geantwortet.
- **Zwecke:** Planung der Veranstaltung durch den Veranstalter, insbesondere Überblick über Zu- und Absagen, Sitzplan und Verpflegung.
- **Rechtsgrundlage:** [Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse des Veranstalters an der Planung seiner Veranstaltung); bei Angaben über die Rückmeldeseite auch Art. 6 Abs. 1 lit. b DSGVO (Durchführung der Einladung auf Ihren Wunsch)]. Für Angaben zur Ernährung, die Rückschlüsse auf Ihre Gesundheit oder Religion zulassen, siehe 7.4. [TODO: Rechtsgrundlagen nach Klärung der Rollen festlegen.]
- **Empfänger:** der Veranstalter und, soweit er die Planungsmappe weitergibt, die Personen, denen er sie zeigt (im Sitzplan nur Ihr Name, ohne E-Mail-Adresse). Bei uns: unser Hosting-Anbieter Google Cloud (Abschnitt 3) und der Anbieter der Bot-Prüfung (Abschnitt 3). Der KI-Dienstleister erhält keine Namen, sondern nur Zahlen und Gruppenbezeichnungen, von den Ernährungsangaben nur, wie viele Gäste eine gemacht haben (Abschnitt 8).
- **Speicherdauer:** bis der Veranstalter Ihren Eintrag, die Planungsmappe oder sein Konto löscht, spätestens mit der automatischen Löschung des Kontos (Abschnitt 17). Eine automatische Löschung nach dem Tag der Veranstaltung gibt es derzeit nicht. [TODO: Löschfrist für Gästedaten nach dem Veranstaltungsdatum festlegen und umsetzen (Speicherbegrenzung, Art. 5 Abs. 1 lit. e DSGVO), z. B. [3] Monate nach dem Veranstaltungstag.]
- **Ihre Rechte:** Sie haben die in Abschnitt 18 genannten Rechte. Wenden Sie sich am besten an den Veranstalter. Sie können sich auch an uns wenden ([DATENSCHUTZ-E-MAIL]); wir leiten Ihr Anliegen dann an den Veranstalter weiter [und unterstützen ihn bei der Beantwortung]. Ihre Antwort auf der Rückmeldeseite können Sie ändern, indem Sie erneut mit demselben Namen oder derselben E-Mail-Adresse antworten. Sie haben außerdem ein Beschwerderecht (Abschnitt 19).
- **Pflicht zur Angabe:** Die Angaben sind freiwillig. Für eine Antwort über die Rückmeldeseite ist Ihr Name nötig; alle anderen Felder können Sie leer lassen.

[TODO: Der Hinweis auf der Rückmeldeseite (`messages/*.json`, `rsvp.privacy`, angezeigt in `components/common/RsvpForm.tsx`) verlinkt diese Datenschutzerklärung nicht und sagt „Sie wird mit niemandem sonst geteilt“. Das stimmt so nicht (Hosting-Anbieter, Bot-Prüfung, zusammengefasste Angaben an den KI-Dienstleister). Hinweis anpassen und einen Link auf diesen Abschnitt (Anker 7.3) ergänzen; der Hinweis sollte vor dem Absenden sichtbar sein und den Veranstalter als Verantwortlichen nennen. Für Gäste, die der Veranstalter selbst einträgt, trifft die Informationspflicht nach Art. 14 DSGVO den Verantwortlichen; den Veranstaltern im Dienst eine Vorlage für diese Information anbieten.]

### 7.4 Angaben zur Ernährung (besondere Kategorien)

Angaben zur Ernährung können Gesundheitsdaten (z. B. Allergien, Zöliakie, Diabetes) oder Hinweise auf religiöse Überzeugungen (z. B. halal, koscher) enthalten. Das sind besondere Kategorien personenbezogener Daten nach Art. 9 DSGVO. Wir verarbeiten diese Angaben nur, damit der Veranstalter die Verpflegung planen kann. Sie erscheinen in der Planungsmappe nur zusammengezählt und ohne Namen; an den KI-Dienstleister geht nur die Zahl der Gäste, die überhaupt eine Angabe gemacht haben, nie die Angaben selbst. Bei kleinen Veranstaltungen kann eine Angabe trotzdem einer Person zuzuordnen sein.

Bitte geben Sie nur an, was für das Essen wichtig ist (z. B. „keine Nüsse“ statt einer Diagnose).

- Rechtsgrundlage: [Art. 9 Abs. 2 lit. a DSGVO (ausdrückliche Einwilligung) für Angaben, die ein Gast selbst über die Rückmeldeseite macht.] Die Rückmeldeseite fragt dafür eine gesonderte, nicht vorausgewählte Einwilligung ab; ohne sie wird die Angabe nicht gespeichert. Wir speichern den Zeitpunkt der Einwilligung. Ändert der Veranstalter die Angabe später selbst, gilt sie nicht mehr als von der Einwilligung gedeckt. [TODO: Für Angaben, die der Veranstalter selbst einträgt, Rechtsgrundlage klären (bei Privatpersonen Haushaltsausnahme; bei Unternehmen in der Regel Einwilligung der Gäste nötig; die App weist den Veranstalter darauf hin). Prüfen, ob eine Datenschutz-Folgenabschätzung (Art. 35 DSGVO) erforderlich ist.]
- Widerruf: Gäste können ihre Einwilligung jederzeit mit Wirkung für die Zukunft widerrufen: indem sie auf der Rückmeldeseite erneut ohne diese Angabe antworten (mit derselben E-Mail-Adresse), oder gegenüber dem Veranstalter oder uns. Die Angabe wird dann aus der Gästeliste entfernt. Eine Absage entfernt sie ebenfalls.

## 8. Verarbeitung mit künstlicher Intelligenz

Für vier Aufgaben senden wir Inhalte an einen KI-Dienstleister:

1. **Auslesen eines hochgeladenen PDF** (z. B. Briefing, Angebot des Veranstaltungsorts): der Text des Dokuments (bis zu 30 Seiten bzw. 60.000 Zeichen). Vor dem Versand entfernen wir E-Mail-Adressen, Telefonnummern und Bankverbindungen (IBAN) automatisch aus dem Text. Alles andere im Text geht unverändert an den Dienstleister, also auch Namen (z. B. der Feiernden, von Ansprechpartnern oder, falls im Dokument enthalten, von Gästen). Bei gescannten PDFs ohne lesbaren Text senden wir stattdessen Bilder der ersten [4] Seiten; aus Bildern können wir nichts automatisch entfernen.
2. **Planung** (Zeitplan, Ablauf des Tages, Budgetaufteilung, Anfragevorlagen): die Angaben zur Veranstaltung (Name, Art, Gastgeber, Datum, Uhrzeiten, erwartete Gäste, Budget, Stil, Name des Veranstaltungsorts, von der Anschrift nur Ort und Land, wichtige Termine, Dienstleister mit Namen und Notizen) und aus der Gästeliste nur Zahlen, Gruppenbezeichnungen und die Zahl der Gäste mit Angaben zur Ernährung (nie die Angaben selbst), **nie Namen, E-Mail-Adressen oder Notizen von Gästen** (siehe Abschnitt 7).
3. **Einleitung, Text zum Veranstaltungsort und Kontaktzeile:** die Angaben zur Veranstaltung (ohne den Plan aus Nr. 2), Ihr Name und Ihre Firma aus dem Veranstalter-Profil, die Namen und Entfernungen der gefundenen Orte in der Umgebung und, für die Einleitung, bis zu [8] verkleinerte Fotos. Haben Sie „Genaue Adresse nicht drucken“ gewählt, lassen wir Straße und Hausnummer weg. Daten aus der Gästeliste senden wir dafür nicht mit.
4. **Designvorschläge:** nur allgemeine Angaben ohne Personenbezug (Art der Veranstaltung, Zahl der Gäste, Stil, Ort, Sprache, Markenfarbe, Zahl der Fotos).

Wir weisen das Modell an, keine Namen von Dienstleistern, Preise oder Adressen zu erfinden. Der Dienstleister verarbeitet die Daten in unserem Auftrag und darf sie nicht zum Training seiner Modelle verwenden.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (die Funktionen nutzen Sie, indem Sie sie auslösen). Für die Angaben zur Ernährung siehe Abschnitt 7.4.
- Anbieter (je nach Konfiguration ein Anbieter): [Anthropic, PBC, 548 Market Street, San Francisco, CA 94104, USA bzw. Anthropic Ireland, Limited, Irland] [und/oder OpenAI Ireland Limited, Irland / OpenAI, L.L.C., USA]. [TODO: tatsächlich eingesetzten Anbieter und Vertragspartner eintragen (im Code über `AI_PROVIDER` wählbar; die aktuelle Produktionskonfiguration nutzt Anthropic). Prüfen, ob der Vertrag (kommerzielle Bedingungen und DPA) Training ausschließt.] Die Verarbeitung findet [in den USA] statt; zur Übermittlung siehe Abschnitt 16.
- Speicherdauer beim Anbieter: [TODO: laut Vertrag eintragen, z. B. bis zu 30 Tage zur Missbrauchserkennung, oder Null-Speicherung, falls vereinbart].
- KI-erzeugte Inhalte sind im Dienst als solche gekennzeichnet; Sie können sie vor der Verwendung prüfen und ändern. Es findet keine automatisierte Entscheidung über Personen statt.

## 9. Umgebungssuche und Karten (Google Maps Platform)

**Auf unserem Server.** Für die Adresssuche senden unsere Server die Anschrift des Veranstaltungsorts an die Google Maps Platform (Geocoding API) und suchen dann mit den Koordinaten nach Orten in der Umgebung (Places API: Unterkünfte für Gäste, Floristen, Bäckereien und Konditoreien, Friseur und Kosmetik, Restaurants, öffentlicher Verkehr, Parken). Für die Karte im PDF lädt unser PDF-Renderer ein Kartenbild (Static Maps API) mit den Koordinaten. Ihre IP-Adresse wird dabei nicht an Google übertragen. Google verarbeitet diese Angaben nach den Bedingungen der Google Maps Platform [als eigener Verantwortlicher / TODO: Rolle von Google prüfen].

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.

**In Ihrem Browser, nur mit Einwilligung.** Die interaktive Karte im Schritt „Location & Fotos“ und das Kartenbild in der Vorschau und im HTML-Export werden direkt von Google geladen. Dabei erhält Google Ihre IP-Adresse und Browserdaten. Das geschieht erst, wenn Sie im Cookie-Hinweis oder über „Google-Karte laden“ zugestimmt haben. Ohne Zustimmung sehen Sie eine stilisierte Karte, für die nichts von Google geladen wird. Die Rückmeldeseite für Gäste enthält keine Karte.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG. Widerruf jederzeit über „Cookie-Einstellungen“ im Seitenfuß oder direkt an der Karte.
- Anbieter: Google Cloud EMEA Limited, Irland; Übermittlung in die USA möglich, siehe Abschnitt 16.

## 10. Zahlungen

Zahlungen wickelt Stripe ab. Zahlungsdaten (z. B. Kartennummer) geben Sie direkt bei Stripe ein; wir erhalten und speichern sie nicht. Wir übermitteln an Stripe Ihre E-Mail-Adresse und die Bestelldaten. Stripe erhebt im Bezahlvorgang Ihren Namen, Ihre Rechnungsanschrift und, wenn Sie sie angeben, Ihre Umsatzsteuer-Identifikationsnummer, um die Umsatzsteuer zu berechnen und die Rechnung auszustellen. Wir speichern Stripe-Kundennummer, Bestellungen, Abonnementstatus und Rechnungen. Stripe verarbeitet einen Teil der Daten in eigener Verantwortung, etwa zur Betrugsprävention und zur Erfüllung eigener gesetzlicher Pflichten. Daten Ihrer Gäste werden nicht an Stripe übermittelt.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO; für die Aufbewahrung von Rechnungen Art. 6 Abs. 1 lit. c DSGVO in Verbindung mit § 147 AO und § 257 HGB.
- Anbieter: Stripe Payments Europe, Limited, Irland.
- Speicherdauer: Rechnungen und Buchungsbelege [8 bzw. 10 Jahre] nach den gesetzlichen Aufbewahrungsfristen; bei uns werden sie nach 10 Jahren gelöscht (siehe Abschnitt 17).

## 11. E-Mails

Wir senden E-Mails, die für den Dienst nötig sind: Bestätigung der E-Mail-Adresse, Zurücksetzen des Passworts, Hinweise zum Ende eines Abonnements sowie Erinnerungen vor der Löschung von Konto und Inhalten. Werbung per E-Mail versenden wir nicht ohne Ihre gesonderte Einwilligung. An Gäste aus Ihrer Gästeliste senden wir keine E-Mails.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
- Anbieter: [E-MAIL-DIENSTLEISTER, SITZ]. [TODO: Die aktuelle Konfiguration versendet über den SMTP-Server von Resend (`smtp.resend.com`); Firmendaten, Serverstandort und Grundlage der Übermittlung eintragen.]

## 12. Support-Formular und Kontakt

Wenn Sie uns über das Support-Formular oder per E-Mail schreiben, verarbeiten wir Name (freiwillig), E-Mail-Adresse, Thema, Nachricht, Sprache und, falls Sie angemeldet sind, die Zuordnung zu Ihrem Konto. Zum Schutz vor Missbrauch ist die Zahl der Nachrichten je IP-Adresse begrenzt.

- Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO bei Anfragen zu einem Vertrag, sonst Art. 6 Abs. 1 lit. f DSGVO (Beantwortung von Anfragen).
- Speicherdauer: 12 Monate (365 Tage) nach Eingang der Nachricht; mit dem Konto verknüpfte Nachrichten spätestens mit Löschung des Kontos.

## 13. Cookies und lokale Speicherung

Technisch notwendige Einträge setzen wir ohne Einwilligung (§ 25 Abs. 2 Nr. 2 TDDDG, Art. 6 Abs. 1 lit. f DSGVO). Alle anderen nur, wenn Sie im Cookie-Hinweis zugestimmt haben (§ 25 Abs. 1 TDDDG, Art. 6 Abs. 1 lit. a DSGVO). Der Cookie-Hinweis erscheint auch auf der Rückmeldeseite für Gäste.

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

## 14. Google Analytics

Nur mit Ihrer Einwilligung nutzen wir Google Analytics 4, um zu verstehen, wie die Website genutzt wird. Dabei werden Cookies gesetzt und Nutzungsdaten (aufgerufene Seiten, ungefährer Standort, Geräte- und Browserdaten, gekürzte IP-Adresse) an Google übermittelt. Ohne Einwilligung wird das Analyse-Skript nicht geladen. Wenn Sie die Einwilligung widerrufen, beenden wir die Messung und löschen die Analytics-Cookies dieser Website. [TODO: Prüfen, ob Analytics auf der Rückmeldeseite überhaupt laufen soll; die Seitenadresse enthält den Zugangsschlüssel des Gäste-Links (`/rsvp/<token>`), der so an Google übermittelt würde. Empfehlung: auf dieser Seite nicht messen oder den Pfad vor dem Senden kürzen.]

- Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG.
- Anbieter: Google Ireland Limited, Irland.
- Speicherdauer bei Google: [2 / 14 Monate laut Einstellung in Analytics].
<!-- Abschnitt streichen, wenn Google Analytics nicht eingesetzt wird (keine Mess-ID gesetzt). -->

## 15. Empfehlungslinks

Kommen Sie über einen Empfehlungslink (`?ref=…`) zu uns, halten wir den Code für die Dauer Ihres Besuchs im Arbeitsspeicher Ihres Browsers und speichern ihn bei einer Registrierung an Ihrem Konto, damit die Empfehlung zugeordnet werden kann. Nur mit Ihrer Einwilligung legen wir den Code zusätzlich für 30 Tage in einem Cookie ab, damit er auch bei einem späteren Besuch zählt. Der Empfehlende erfährt [nur die Anzahl der geworbenen Registrierungen und zahlenden Kunden, nicht deren Identität].

- Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Zuordnung von Empfehlungen); für das Cookie Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG.

## 16. Empfänger und Übermittlung in Drittländer

Wir setzen die in den Abschnitten 3 bis 14 genannten Dienstleister ein. Mit Dienstleistern, die Daten in unserem Auftrag verarbeiten, bestehen Verträge zur Auftragsverarbeitung nach Art. 28 DSGVO. [Soweit wir Gästedaten im Auftrag eines Veranstalters verarbeiten, sind diese Dienstleister unsere Unterauftragsverarbeiter.]

Einige Dienstleister oder deren Konzerngesellschaften haben ihren Sitz in den USA (Google, Stripe, der KI-Anbieter [Anthropic / OpenAI], [Cloudflare], [E-Mail-Dienstleister]). Insbesondere die Inhalte, die wir an den KI-Anbieter senden (Abschnitt 8), werden [in den USA] verarbeitet. Eine Übermittlung dorthin stützen wir auf den Angemessenheitsbeschluss der EU-Kommission zum EU-US Data Privacy Framework, soweit der Empfänger zertifiziert ist, und im Übrigen auf die Standardvertragsklauseln der EU-Kommission (Art. 46 Abs. 2 lit. c DSGVO). Eine Kopie der Garantien erhalten Sie auf Anfrage. [TODO: für jeden Anbieter prüfen und eintragen, ob er unter dem Data Privacy Framework zertifiziert ist oder ob Standardvertragsklauseln vereinbart sind.]

Für interne Benachrichtigungen über neue Registrierungen und Zahlungen nutzen wir den Messenger Telegram (Telegram FZ-LLC, Dubai, Vereinigte Arabische Emirate). Dorthin übermitteln wir nur die interne Kennung des Kontos, die Art der Anmeldung bzw. des Kaufs und den Zahlungsbetrag, keine Namen, keine E-Mail-Adressen und keine Gästedaten. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (zeitnahe Kenntnis von Geschäftsvorfällen); Grundlage der Übermittlung: [TODO: Standardvertragsklauseln o. Ä. klären; für die VAE besteht kein Angemessenheitsbeschluss].
<!-- Absatz streichen, wenn keine Telegram-Benachrichtigungen eingerichtet sind (TELEGRAM_BOT_TOKEN nicht gesetzt). Mit TELEGRAM_SHOW_EMAIL=true würde auch die E-Mail-Adresse übermittelt: dann den Text anpassen. -->

Darüber hinaus geben wir Daten nur weiter, wenn wir gesetzlich dazu verpflichtet sind oder es zur Durchsetzung von Ansprüchen nötig ist.

## 17. Speicherdauer und Löschung

- **Konto mit Abonnement:** Daten bleiben gespeichert, solange das Abonnement läuft. 30 Tage nach seinem Ende werden Konto, Planungsmappen, Gästelisten und Dateien gelöscht. Wir informieren Sie bei Ende des Abonnements und erinnern 7 Tage vor der Löschung erneut per E-Mail.
- **Konto ohne Abonnement:** Nach 6 Monaten ohne Anmeldung senden wir eine Warnung. Melden Sie sich innerhalb von 30 Tagen nicht an, werden Konto, Planungsmappen, Gästelisten und Dateien gelöscht.
- **Löschung durch Sie:** Sie können einzelne Gäste, einzelne Planungsmappen (mit ihrer Gästeliste) und Ihr gesamtes Konto jederzeit selbst löschen. Ein laufendes Abonnement muss vorher gekündigt werden.
- **Gästelisten:** werden mit der Planungsmappe bzw. dem Konto gelöscht. [TODO: siehe Abschnitt 7.3, Löschfrist nach dem Veranstaltungstag.]
- **Rechnungen und Bestellungen:** bleiben für die gesetzliche Aufbewahrungsfrist gespeichert, sind nach der Kontolöschung aber nicht mehr mit einem Konto verknüpft, und werden danach gelöscht (bei uns nach 10 Jahren). Den Kundendatensatz bei Stripe (E-Mail-Adresse, Name, Anschrift) löschen wir zusammen mit dem Konto; die ausgestellten Rechnungen bewahrt Stripe im Rahmen der gesetzlichen Pflichten auf.
- **Support-Nachrichten:** werden nach 12 Monaten gelöscht.
- **Zähler zur Begrenzung von Anfragen:** werden nach höchstens zwei Tagen gelöscht.
- **Sitzungen:** laufen nach 30 Tagen ab. Links zur E-Mail-Bestätigung gelten 48 Stunden, Links zum Zurücksetzen des Passworts 60 Minuten.
- **Datensicherungen:** werden nach [7 Tagen] überschrieben. [TODO: Aufbewahrung der Cloud-SQL-Sicherungen in der Konfiguration prüfen.]

## 18. Ihre Rechte

Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen, die auf berechtigten Interessen beruhen (Art. 21). Eine erteilte Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen (Art. 7 Abs. 3).

Schreiben Sie uns dazu an [DATENSCHUTZ-E-MAIL]. Wir antworten innerhalb eines Monats. Eine Kopie Ihrer gespeicherten Daten können Sie jederzeit selbst im Profil unter „Ihre Daten“ als JSON-Datei herunterladen; hochgeladene Dateien sind darin aufgelistet, die Dateien selbst stellen wir auf Anfrage bereit. [TODO: Die Gästelisten sind in dieser Datei derzeit nicht enthalten (`services/data_export.py`); ergänzen oder einen eigenen Export der Gästeliste anbieten.]

Gäste wenden sich mit ihren Rechten bitte an den Veranstalter (siehe Abschnitt 7.3).

## 19. Beschwerderecht

Sie können sich bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO), zum Beispiel bei der für uns zuständigen Behörde: [NAME UND ANSCHRIFT DER LANDESDATENSCHUTZBEHÖRDE].

## 20. Pflicht zur Bereitstellung, automatisierte Entscheidungen

Für ein Konto ist die Angabe einer E-Mail-Adresse erforderlich; ohne sie können wir den Dienst nicht bereitstellen. Alle weiteren Angaben sind freiwillig, soweit sie nicht für die jeweilige Planungsmappe benötigt werden. Eine automatisierte Entscheidungsfindung einschließlich Profiling im Sinne von Art. 22 DSGVO findet nicht statt; der Sitzplan ist ein Vorschlag, den der Veranstalter selbst prüft.

## 21. Personenbezogene Daten Dritter in Ihren Inhalten

Neben der Gästeliste (Abschnitt 7) können Ihre Inhalte Daten anderer Personen enthalten, etwa die Namen der Feiernden, Namen und Notizen zu Dienstleistern und Ansprechpartnern, Personen auf Fotos oder Angaben in einem hochgeladenen Dokument. Für diese Daten sind Sie verantwortlich; Sie dürfen sie nur aufnehmen, wenn Sie dazu berechtigt sind, und müssen die betroffenen Personen, soweit nötig, selbst informieren. Soweit Sie den Dienst als Unternehmer nutzen, verarbeiten wir diese Daten in Ihrem Auftrag nach dem Vertrag zur Auftragsverarbeitung (Art. 28 DSGVO), der Teil unserer AGB ist. [TODO: Rollenverteilung für private Veranstalter (Verbraucher) rechtlich prüfen, siehe Abschnitt 7.3.] Bitte entfernen Sie Daten, die für die Planungsmappe nicht gebraucht werden, vor dem Hochladen.

## 22. Änderungen

Wir passen diese Datenschutzerklärung an, wenn sich der Dienst oder die Rechtslage ändert. Es gilt die jeweils hier veröffentlichte Fassung.

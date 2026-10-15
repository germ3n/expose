# Verzeichnis von Verarbeitungstätigkeiten (Art. 30 Abs. 1 DSGVO)

> Stand 15.10.2026. Internes Dokument, nicht veröffentlichen. Bei jeder Änderung an Datenschutzerklärung, Diensten oder
> Löschfristen mitpflegen; die Abschnittsnummern verweisen auf `apps/web/content/legal/de/privacy.md`.

**Verantwortlicher:** Berat Uzun, Beyou Productions (Einzelunternehmen), Richard-Wagner-Straße 53, 84478 Waldkraiburg,
info@be-you.pro, +49 151 40902086. Kein Datenschutzbeauftragter (nicht verpflichtet).

**Technische und organisatorische Maßnahmen (Art. 32):** siehe Anlage zum AVV (`apps/web/content/legal/de/dpa.md`).

**Drittlandübermittlung (für alle Zeilen mit USA):** EU-US Data Privacy Framework, soweit zertifiziert, sonst
Standardvertragsklauseln (Art. 46 Abs. 2 lit. c).

| # | Verarbeitung | Zweck | Betroffene | Daten | Empfänger (Auftragsverarbeiter, AV / eigener Verantwortlicher, V) | Rechtsgrundlage | Löschfrist |
|---|---|---|---|---|---|---|---|
| 1 | Hosting, Server-Protokolle (DSE 3) | Auslieferung der Website, Angriffsabwehr, Fehlersuche | Besucher | IP-Adresse, Zeitpunkt, URL, Statuscode, Referrer, Browserkennung | Google Cloud EMEA (AV, Frankfurt) | Art. 6 Abs. 1 lit. f | 30 Tage |
| 2 | Begrenzung von Anfragen (DSE 3, 4) | Schutz vor Missbrauch (Anmeldung, Passwort, Kontakt, Registrierung) | Besucher | Hash der IP-Adresse mit geheimem Schlüssel | keine | Art. 6 Abs. 1 lit. f | 2 Tage; Registrierungs-Hash 12 Stunden |
| 3 | Bot-Schutz der Formulare (DSE 3) | Schutz vor Spam und automatisierten Anfragen | Besucher der Formulare | IP-Adresse, Browserkennung, TLS-Merkmale | Cloudflare (AV, USA) bzw. Friendly Captcha (AV, EU), je nach Einstellung | Art. 6 Abs. 1 lit. f, § 25 Abs. 2 Nr. 2 TDDDG | beim Anbieter, keine feste Frist |
| 4 | Konto und Anmeldung (DSE 4, 5) | Bereitstellung des Kontos | Kunden | E-Mail, Passwort-Hash, Sprache, Region, Zeitpunkte, Sitzungen, ggf. Google-/Facebook-/Apple-Kennung | Google Cloud (AV); Google, Meta, Apple bei Anmeldung über sie (V) | Art. 6 Abs. 1 lit. b | bis Kontolöschung (Löschkonzept DSE 17) |
| 5 | Makler-Profil, Exposés, Dateien (DSE 6) | Erstellung der Exposés | Kunden; Dritte in Unterlagen und Fotos (Eigentümer, Mieter) | Profilangaben, Objektdaten, Texte, PDFs, Fotos, Verarbeitungsprotokoll | Google Cloud (AV) | Art. 6 Abs. 1 lit. b; Daten Dritter im Auftrag des Kunden (AVV) | bis Löschung des Exposés oder Kontos |
| 6 | KI-Verarbeitung (DSE 7) | Auslesen, Import, Text- und Gestaltungsvorschläge | Kunden; Dritte in Unterlagen | Objektdaten, PDF-Text, bis 8 Fotos, Profilangaben (E-Mail, Telefon, IBAN vorher entfernt) | Anthropic (AV, Irland/USA) | Art. 6 Abs. 1 lit. b | beim Anbieter höchstens 30 Tage |
| 7 | Lageanalyse und Karten (DSE 8) | Adresssuche, Lageanalyse, Karte | Kunden, Besucher (Karte im Browser) | Objektadresse und Koordinaten; im Browser IP und Browserdaten | Google Maps Platform (V) | Art. 6 Abs. 1 lit. b; Karte im Browser lit. a, § 25 Abs. 1 TDDDG | bei Google |
| 8 | Zahlungen und Rechnungen (DSE 9) | Abrechnung, gesetzliche Aufbewahrung | Kunden | E-Mail, Stripe-Kundennummer, Bestellungen, Abo-Status, Rechnungen | Stripe (AV und V, Irland/USA) | Art. 6 Abs. 1 lit. b, lit. c (§ 147 AO, § 257 HGB) | Rechnungen 8 Jahre, nach Kontolöschung ohne Kontobezug |
| 9 | Zustimmung vor dem Kauf (DSE 10) | Nachweis des vorzeitigen Leistungsbeginns (§ 356 BGB) | Kunden | Konto-Kennung, E-Mail, Gegenstand, Wortlaut, Zeitpunkt | Google Cloud (AV) | Art. 6 Abs. 1 lit. b, c, f | 4 Jahre |
| 10 | Kündigungen über „Verträge hier kündigen“ (DSE 10) | Kündigung, Eingangsbestätigung (§ 312k BGB), Nachweis | Kunden, sonstige Absender | Name, E-Mail, Vertrag, Art, Grund, Zeitpunkt | Google Cloud (AV) | Art. 6 Abs. 1 lit. b, c, f | 4 Jahre |
| 11 | E-Mail-Versand (DSE 11) | Vertragsnotwendige Mitteilungen | Kunden, Absender von Kündigungen und Support-Anfragen | E-Mail-Adresse, Inhalt der Mitteilung | Resend (AV, USA) | Art. 6 Abs. 1 lit. b | beim Anbieter nach dessen Fristen |
| 12 | Zwischenspeicher nicht versendeter E-Mails (DSE 11, Tabelle `mail_outbox`) | Erneuter Versand bei technischer Störung, Nachverfolgung | wie 11 | Empfängeradresse, Betreff, Inhalt, Fehlermeldung, Versuche | Google Cloud (AV) | Art. 6 Abs. 1 lit. b, f | sofort nach Versand; befristete Links mit Ablauf; nicht zustellbare höchstens 24 Stunden + 30 Tage |
| 13 | Support-Formular (DSE 12) | Beantwortung von Anfragen | Kunden, Interessenten | Name (freiwillig), E-Mail, Thema, Nachricht, Sprache, ggf. Konto | Google Cloud (AV), Resend (AV) | Art. 6 Abs. 1 lit. b bzw. f | 12 Monate, spätestens mit Kontolöschung |
| 14 | Cookies und lokale Speicherung (DSE 13) | Anmeldung, Sprache, Einwilligungen | Besucher | siehe Tabelle DSE 13 | keine | § 25 Abs. 2 Nr. 2 bzw. Abs. 1 TDDDG, Art. 6 Abs. 1 lit. f bzw. a | siehe Tabelle DSE 13 |
| 15 | Google Analytics (DSE 14) | Reichweitenmessung | Besucher mit Einwilligung | Nutzungsdaten, gekürzte IP, Geräte- und Browserdaten | Google (AV, Irland/USA) | Art. 6 Abs. 1 lit. a, § 25 Abs. 1 TDDDG | 2 Monate |
| 16 | Empfehlungslinks (DSE 15) | Zuordnung und Belohnung von Empfehlungen | Empfehlende, Geworbene | Empfehlungscode am Konto, ggf. Cookie | keine | Art. 6 Abs. 1 lit. f; Cookie lit. a | mit dem Konto; Cookie 30 Tage |
| 17 | Betriebsbenachrichtigungen und Überwachung (DSE 16) | Hinweise auf Registrierungen, Zahlungen, Störungen und Kosten | keine (nur Art des Ereignisses, Betrag, Konto-Kennung) | Ereignis, Betrag, Konto-Kennung | Telegram, Google Cloud Monitoring | Art. 6 Abs. 1 lit. f | im Chat bis zur manuellen Löschung |
| 18 | Datensicherung | Wiederherstellung nach Fehlern | alle oben | Datenbank | Google Cloud (AV) | Art. 6 Abs. 1 lit. f, Art. 32 | 7 Tage |

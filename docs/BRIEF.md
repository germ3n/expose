# Brief: exposé-ai.app – Exposé-Builder für Immobilienmakler

## 1. Produktidee

exposé-ai.app ist eine Plattform, auf der Immobilienmakler in wenigen Minuten ein professionelles, gestaltetes Immobilien-Exposé als PDF (DIN A4) erstellen.

Der Makler lädt eine einfache PDF mit den Eckdaten des Objekts hoch. Das Tool liest die Daten aus, füllt ein Formular vor, analysiert die Lage anhand der Adresse, formuliert Objekt- und Lagebeschreibung und erzeugt daraus ein hochwertig gestaltetes Exposé. Der Makler sieht während des gesamten Prozesses eine Live-Vorschau und bezahlt erst, wenn er das fertige Exposé herunterladen möchte.

## 2. Zielgruppe

- Immobilienmakler (Einzelmakler und Maklerbüros)
- Start-Markt: Deutschland. Pflichtangaben und rechtliche Hinweise im Exposé richten sich nach der **Region des Nutzers** (Land, im Profil gewählt), nicht nach der Sprache. Startregionen: **Deutschland, Spanien, England, USA und Australien**. Weitere kommen über Konfiguration dazu. Die Preise von exposé-ai.app (30 €, Abos) sind in allen Regionen in Euro.
- Sprachen: **Deutsch, Englisch und Spanisch** (weitere Sprachen später). Das gilt für die Oberfläche **und** für das Exposé. Die Sprache des Exposés wird pro Exposé gewählt und kann von der Oberflächensprache abweichen.

## 3. Geschäftsmodell

- **Pay-per-Exposé:** 30 € pro Exposé. Bezahlt wird beim Download.
- **Abonnement:** für Vielnutzer, in drei Stufen: **Starter, Pro und Ultra**, monatlich oder jährlich. Bei Jahreszahlung gibt es einen Rabatt von **2 Monatspreisen** (zwei Monate gratis). Preise und Umfang (Exposés pro Monat) werden nachgetragen (Platzhalter: `TBD`). Nicht genutzte Exposés eines Monats **verfallen** am Ende des Abrechnungszeitraums.
- **Umsatzsteuer:** Auf alle Preise fällt **19 % USt** an, die abgeführt wird (Stripe Tax). Alle Preise werden **netto** angezeigt („zzgl. 19 % USt“).
- **Keine Bearbeitung nach dem Download:** Bearbeiten ist nur möglich, **bevor** das Exposé heruntergeladen wurde. Mit dem ersten Download ist es abgeschlossen und nicht mehr änderbar. Der Makler wird vor dem Kauf und vor dem Download ausdrücklich darauf hingewiesen.
- **Wasserzeichen und Ansicht vor dem Kauf:** Vor der Bezahlung kann der Makler das Exposé im Browser als A4-Seiten ansehen, aber **immer nur mit Wasserzeichen**. Ein Download der Vorschau gibt es nicht. Erst nach der Bezahlung (oder mit Abo-Kontingent) ist das PDF ohne Wasserzeichen verfügbar.
- **Speicherung:** Auch Einzelkäufer brauchen ein Konto (E-Mail-Anmeldung). **Abonnenten:** Exposés und Dateien bleiben dauerhaft gespeichert. Endet das Abo, werden sie **1 Monat später gelöscht**, mit Erinnerung per E-Mail. **Einzelkäufer ohne Abo:** Nach **6 Monaten Inaktivität** kommt eine E-Mail, dass das Konto **in 1 Monat gelöscht** wird. Meldet sich der Nutzer an, bleibt es bestehen.

## 4. Seitenstruktur

| Bereich | Seite | Zugang |
|---|---|---|
| Öffentlich | **Landingpage** (Startseite, als Verkaufs-Funnel aufgebaut) | alle |
| Öffentlich | Beispiel-Exposés (Galerie der Stilrichtungen) | alle |
| Öffentlich | Preise (eigene Seite oder Sektion der Landingpage) | alle |
| Öffentlich | Registrierung / Anmeldung / Passwort vergessen | alle |
| Öffentlich | Impressum, Datenschutz, AGB, Widerrufsbelehrung | alle |
| Konto | Dashboard / Exposé-Übersicht | angemeldet |
| Konto | **Exposé-Wizard** (6 Schritte) | angemeldet |
| Konto | Makler-Profil & Hausstil | angemeldet |
| Konto | Rechnungen & Abo-Verwaltung | angemeldet |

Inhalte, Texte und Aufbau der Landingpage stehen in **`LANDINGPAGE.md`**.

## 5. Nutzerfluss

1. Besucher landet auf der **Landingpage**.
2. Klick auf **„Jetzt Exposé erstellen“**. Der Button steht oben in der Navigation, ist immer sichtbar und wird in mehreren Sektionen wiederholt.
3. **Registrierung**, oder **Anmeldung** wenn bereits ein Konto besteht.
   - Registrierung so kurz wie möglich: E-Mail + Passwort (optional: Anmeldung mit Google).
   - Keine Zahlungsdaten bei der Registrierung.
   - Weitere Angaben (Logo, Kontaktdaten, Firma) werden erst später im Wizard bzw. Profil abgefragt.
4. Direkt danach startet der **Wizard bei Schritt 1** mit einem neuen Exposé-Entwurf. Es gibt keinen Umweg über das Dashboard.
5. Bereits angemeldete Nutzer landen mit „Jetzt Exposé erstellen“ direkt im Wizard. Über die Navigation erreichen sie ihr Dashboard.
6. Bezahlung erst beim Download (Schritt 6).

## 6. Konto

Ein Konto ist Pflicht, damit Makler zu ihren Exposés zurückkehren, sie bearbeiten und erneut herunterladen können.

Das Konto enthält:

- **Exposé-Übersicht:** alle Exposés mit Status (Entwurf / gekauft / heruntergeladen) und Download-Möglichkeit. Für Abonnenten dauerhaft, ohne Abo nur bis zum Ablauf der Speicherfrist.
- **Makler-Profil:** Logo, Brand Color, Kontaktdaten, Foto und Impressum. Diese Angaben werden in jedes neue Exposé automatisch übernommen.
- **Hausstil:** Der Makler kann sein gewähltes Design speichern (Layout-Stil, Farben, Schrift). Neue Exposés starten automatisch mit diesem Stil, damit alle Exposés eines Maklers einheitlich aussehen.
- **Rechnungen:** Übersicht und Download aller Rechnungen
- **Abo-Verwaltung:** Plan (Starter / Pro / Ultra) wählen, wechseln und jederzeit kündigen, verbleibendes Monatskontingent sehen
- **Sprache:** Oberflächensprache (Deutsch / Englisch / Spanisch) im Profil einstellbar

## 7. Exposé-Wizard

Ein Exposé wird über einen Wizard in 6 Schritten erstellt.

### Navigation

- Oben befindet sich eine Schrittleiste mit nummerierten Kreisen (1–6), jeweils mit kurzer Beschriftung.
- Jeder Schritt kann direkt angetippt werden. Der Makler kann frei zwischen allen Schritten hin und her springen.
- Der aktuelle Schritt und abgeschlossene Schritte sind erkennbar. Schritte mit fehlenden Pflichtangaben werden markiert.
- Neben dem Wizard wird permanent eine **Live-Vorschau** des Exposés angezeigt, die sich bei jeder Eingabe aktualisiert.
- **Entwürfe werden automatisch gespeichert.** Der Makler kann jederzeit abbrechen und später weitermachen.

### Schritt 1 – Eckdaten

- Upload einer PDF mit den Eckdaten des Objekts
- Das Tool liest alle relevanten Eckdaten automatisch aus und füllt das Formular vor.
- Automatisch erkannte Felder sind als solche erkennbar, damit der Makler sie prüfen kann.
- Fehlende Pflichtfelder werden hervorgehoben und können manuell ergänzt werden.
- Alle Felder sind editierbar und können um weitere Angaben erweitert werden.
- Alternativ ist auch eine Eingabe ganz ohne PDF möglich.

**Pflichtfelder** (Beispiel Region Deutschland, andere Regionen können abweichen):

- Titel des Exposés
- Objektart (z. B. Wohnung, Haus, Grundstück, Gewerbe)
- Vermarktungsart (Kauf / Miete)
- Preis (Kaufpreis bzw. Kaltmiete)
- Wohnfläche
- Anzahl Zimmer
- Baujahr
- Adresse
- Energieausweis: Art des Ausweises, Energiekennwert, wesentlicher Energieträger, Energieeffizienzklasse
- Provision / Käuferprovision

**Optionale Felder (Beispiele):** Grundstücksfläche, Etage, Anzahl Bad/Schlafzimmer, Zustand, Ausstattung (Balkon, Garten, Keller, Aufzug, Stellplatz …), Heizungsart, Nebenkosten, Hausgeld, Verfügbarkeit.

### Schritt 2 – Lage

- Die Adresse (aus Schritt 1) wird übernommen und kann angepasst werden.
- Das Tool analysiert das Umfeld des Objekts, zum Beispiel:
  - Einkaufen (Supermärkte, Drogerien)
  - Öffentlicher Verkehr (Bahnhöfe, Haltestellen)
  - Sport und Fitness (Fitnessstudios, Sportplätze, Schwimmbäder)
  - Bildung (Schulen, Kitas)
  - Gesundheit (Ärzte, Apotheken)
  - Gastronomie
  - Freizeit und Natur (Parks, Grünflächen)
- Ergebnisse werden mit Entfernung angezeigt (z. B. „Bahnhof – 450 m“).
- Eine **Karte mit Pins** zeigt das Objekt und die Einrichtungen im Umfeld. Die Karte erscheint auch im Exposé.
- **Adress-Datenschutz:** Der Makler kann wählen, dass die genaue Adresse im Exposé nicht angezeigt wird (z. B. nur Ort / Stadtteil). Die Adresse wird dann nur für die Analyse verwendet.

### Schritt 3 – Bilder

- Upload von Objektfotos
- Upload von Grundrissen (werden als Grundrisse gekennzeichnet)
- Reihenfolge der Bilder festlegen
- Titelbild auswählen
- Bilder wieder entfernen

### Schritt 4 – Texte

- Der Makler wählt die **Sprache des Exposés** (Deutsch, Englisch, Spanisch). Vorbelegt ist die Oberflächensprache. Die Sprache gilt für die generierten Texte und alle festen Texte im Exposé.
- Das Tool formuliert automatisch:
  - eine **Objektbeschreibung** auf Basis der Eckdaten
  - eine **Lagebeschreibung** auf Basis der Umfeldanalyse
- Beide Texte sind frei editierbar.
- Texte können neu generiert werden.

### Schritt 5 – Design

**Layout-Stil**

- Der Makler wählt zwischen mehreren Stilrichtungen, z. B. *minimalistisch*, *elegant*, *hochwertig/Luxus*, *modern*.
- Das Tool schlägt passend zum Objekt einen Stil vor (z. B. „hochwertig“ bei einem teuren Objekt). Der Makler kann den Vorschlag jederzeit ändern.
- Grundlage der Gestaltung ist eine große Sammlung professioneller Referenz-Exposés (ca. 100), die das Tool als Vorlage und Orientierung nutzt.

**Farben**

Drei Möglichkeiten:

1. Eine vorgefertigte Farbpalette auswählen
2. Eine **Brand Color** angeben. Daraus wird automatisch eine passende Palette erzeugt.
3. Alle 4–5 Farben der Palette einzeln festlegen

**Schrift**

- Auswahl aus einer kuratierten Liste hochwertiger Schriftkombinationen (Überschrift + Fließtext)
- Nur seriöse, professionelle Schriften, keine verspielten oder geschwungenen Schriften

**Branding**

- Logo des Maklers (aus dem Profil, hier änderbar)
- Kontaktblock des Maklers im Exposé

**Hausstil speichern**

- Der Makler kann die aktuelle Auswahl als seinen Hausstil speichern, damit alle künftigen Exposés gleich aussehen.

### Schritt 6 – Prüfen & Kaufen

- Gesamtansicht des Exposés als A4-Seiten im Browser (**immer mit Wasserzeichen**, ohne Download), Seite für Seite durchblätterbar
- Prüfung auf Vollständigkeit: Fehlende Pflichtangaben werden aufgelistet und verlinken auf den passenden Schritt.
- Hinweis: Nach dem Download kann das Exposé nicht mehr bearbeitet werden.
- Bezahlung (30 € netto zzgl. 19 % USt) bzw. Nutzung des Abo-Kontingents
- Nach erfolgreicher Bezahlung: Download des Exposés als PDF (DIN A4) ohne Wasserzeichen
- Rechnung wird automatisch erstellt und im Konto abgelegt.

## 8. Nach dem Kauf

- Mit dem ersten Download ist das Exposé **abgeschlossen** und nicht mehr bearbeitbar. Es kann beliebig oft erneut heruntergeladen werden (solange es gespeichert ist).
- Vor der Bezahlung und vor dem Download weist die Oberfläche deutlich darauf hin.
- **Abonnenten:** Das Exposé bleibt dauerhaft im Konto gespeichert. Endet das Abo, werden alle Exposés und Dateien nach 1 Monat gelöscht. Der Nutzer wird vorher per E-Mail erinnert.
- **Einzelkäufer ohne Abo:** Das Konto und die Exposés bleiben erhalten. Nach 6 Monaten Inaktivität erinnert eine E-Mail an die Löschung nach 1 weiterem Monat.
- **Duplizieren:** Ein heruntergeladenes Exposé kann als neuer Entwurf kopiert und dann geändert werden. Das Duplikat zählt als neues Exposé (neuer Kauf bzw. Abo-Kontingent). Entschieden.

## 9. Das fertige Exposé

- Format: PDF, DIN A4
- Inhalte (je nach Angaben):
  - Titelseite mit Titelbild, Titel, Eckdaten und Preis
  - Übersicht der Eckdaten
  - Objektbeschreibung
  - Ausstattung
  - Bildergalerie
  - Grundrisse
  - Lagebeschreibung mit Karte und Umfeldanalyse
  - Energieausweis-Angaben
  - Provision und rechtliche Hinweise
  - Kontaktseite des Maklers mit Logo und Kontaktdaten
- Das Design folgt dem gewählten Stil, den Farben und den Schriften.
- Die Vorschau entspricht exakt dem späteren PDF (bis auf das Wasserzeichen).

## 10. Offene Punkte

Alle offenen Punkte (Abo-Preise, Löschfristen, netto/brutto u. a.) stehen in **`todo.md`**.

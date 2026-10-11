/**
 * Ratgeber "Exposé erstellen" (German only: the guide targets the German market, so the page, its
 * hreflang and its sitemap entry exist for /de only).
 *
 * REVIEW BEFORE PROMOTING: the section "Pflichtangaben zum Energieausweis" summarises § 87 GEG
 * (Gebäudeenergiegesetz, Pflichtangaben in Immobilienanzeigen). Have it checked against the current
 * law text before the page is linked from anywhere prominent.
 */
export type GuideBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "note"; text: string };

export type GuideSection = { id: string; title: string; blocks: GuideBlock[] };

export const EXPOSE_GUIDE = {
  slug: "expose-erstellen",
  title: "Exposé erstellen: Aufbau, Pflichtangaben und Checkliste",
  description:
    "So erstellen Sie ein Immobilien-Exposé: Aufbau Seite für Seite, Pflichtangaben zum Energieausweis, Checkliste und typische Fehler. Mit Tipps für Makler und Verkäufer.",
  lead:
    "Ein Exposé ist die Visitenkarte einer Immobilie: Es entscheidet, ob ein Interessent einen Besichtigungstermin vereinbart. Dieser Ratgeber zeigt, was hineingehört, in welcher Reihenfolge und welche Angaben Sie rechtlich nicht vergessen dürfen.",
  datePublished: "2026-10-11",
  dateModified: "2026-10-11",
  sections: [
    {
      id: "was-ist-ein-expose",
      title: "Was ist ein Immobilien-Exposé?",
      blocks: [
        {
          type: "p",
          text: "Ein Immobilien-Exposé ist eine Objektbeschreibung, die alle wichtigen Informationen zu einer Immobilie bündelt: Eckdaten wie Wohnfläche, Zimmer und Baujahr, Ausstattung, Lage, Fotos, Grundrisse und die Angaben zum Energieausweis. Es wird meist als PDF oder als Online-Seite an Interessenten verschickt und dient als Entscheidungsgrundlage für eine Besichtigung.",
        },
        {
          type: "p",
          text: "Ein gutes Exposé beantwortet die ersten Fragen eines Interessenten, bevor er sie stellt, und weckt gleichzeitig den Wunsch, die Immobilie persönlich zu sehen. Es ist sachlich und vollständig, aber nicht überladen.",
        },
      ],
    },
    {
      id: "was-gehoert-hinein",
      title: "Was gehört in ein Exposé?",
      blocks: [
        { type: "p", text: "Diese Bestandteile sollte jedes vollständige Exposé enthalten:" },
        {
          type: "ul",
          items: [
            "Titelseite mit aussagekräftigem Foto, Objektart, Ort und Kaufpreis oder Miete",
            "Eckdaten: Wohn- und Nutzfläche, Zimmer, Etage, Baujahr, Zustand, Grundstücksgröße",
            "Objektbeschreibung: ein kurzer, konkreter Text, der das Besondere der Immobilie benennt",
            "Ausstattung: Böden, Heizung, Küche, Bäder, Balkon oder Terrasse, Stellplatz, Keller",
            "Lagebeschreibung: Anbindung, Einkaufen, Schulen, Ärzte, Freizeit, mit realistischen Entfernungen",
            "Fotos in guter Qualität und ein Grundriss",
            "Angaben zum Energieausweis (siehe unten)",
            "Kosten: Kaufpreis oder Kaltmiete, Nebenkosten, Hausgeld, bei Kauf der Hinweis zur Käuferprovision",
            "Kontaktdaten und Ansprechpartner, bei Maklern mit Firmenangaben",
          ],
        },
      ],
    },
    {
      id: "pflichtangaben-energieausweis",
      title: "Pflichtangaben zum Energieausweis",
      blocks: [
        {
          type: "p",
          text: "Wer eine Immobilie zum Verkauf oder zur Vermietung bewirbt, muss in der Anzeige bestimmte Angaben aus dem Energieausweis machen, sofern bei Anzeigenschaltung ein Energieausweis vorliegen muss. Das regelt das Gebäudeenergiegesetz (GEG). Für Wohngebäude sind das in der Regel:",
        },
        {
          type: "ul",
          items: [
            "die Art des Energieausweises: Bedarfsausweis oder Verbrauchsausweis",
            "der Endenergiebedarf oder der Endenergieverbrauch in kWh/(m²·a)",
            "der wesentliche Energieträger der Heizung, zum Beispiel Gas, Öl oder Fernwärme",
            "das Baujahr des Wohngebäudes",
            "das Baujahr der Wärmeerzeugung, soweit im Energieausweis angegeben",
            "die Energieeffizienzklasse von A+ bis H",
          ],
        },
        {
          type: "p",
          text: "Außerdem muss der Energieausweis Interessenten bei der Besichtigung vorgelegt und dem Käufer oder Mieter nach Vertragsschluss übergeben werden. Ein Energieausweis ist zehn Jahre gültig. Fehlen die Pflichtangaben, drohen Bußgelder und Abmahnungen.",
        },
        {
          type: "note",
          text: "Dieser Abschnitt ist eine Orientierung und keine Rechtsberatung. Ausnahmen gibt es zum Beispiel für Baudenkmäler. Prüfen Sie im Zweifel die aktuelle Gesetzeslage.",
        },
      ],
    },
    {
      id: "aufbau",
      title: "Aufbau eines Exposés Seite für Seite",
      blocks: [
        { type: "p", text: "Bewährt hat sich ein Aufbau mit acht bis zwölf Seiten, der Interessenten Schritt für Schritt durch das Objekt führt:" },
        {
          type: "ol",
          items: [
            "Titelseite: das beste Foto, Objektart, Ort, Preis",
            "Leitgedanke oder Kurzbeschreibung: ein Absatz, der den Charakter der Immobilie trifft",
            "Eckdaten auf einen Blick",
            "Objektbeschreibung und Ausstattung",
            "Fotoseiten, möglichst nach Räumen geordnet",
            "Grundriss mit Maßen oder Flächenangaben",
            "Lage und Umgebung, am besten mit Karte",
            "Energieausweis und Kosten",
            "Kontakt und nächste Schritte",
            "Rechtliche Hinweise und Provisionshinweis",
          ],
        },
      ],
    },
    {
      id: "texte-und-fotos",
      title: "Tipps für Texte und Fotos",
      blocks: [
        {
          type: "ul",
          items: [
            "Konkret statt blumig: „Süd-West-Balkon mit 8 m²“ ist besser als „traumhafter Balkon“.",
            "Zahlen vor Adjektiven: Fläche, Zimmer und Zustand überzeugen mehr als Superlative.",
            "Ehrlich bleiben: Unbequeme Punkte wie ein anstehender Heizungstausch schaffen Vertrauen, wenn sie früh genannt werden.",
            "Helle Fotos bei Tageslicht, aufgeräumte Räume, gerade Linien, ein Foto pro Raum und ein bis zwei Außenaufnahmen.",
            "Ein Grundriss gehört dazu, denn er beantwortet die meisten Fragen zur Raumaufteilung.",
            "Entfernungen in der Lagebeschreibung realistisch angeben, am besten in Gehminuten oder Metern.",
          ],
        },
      ],
    },
    {
      id: "haeufige-fehler",
      title: "Häufige Fehler",
      blocks: [
        {
          type: "ul",
          items: [
            "Fehlende oder unvollständige Energieausweis-Angaben in der Anzeige",
            "Zu viele Seiten und zu viel Text, sodass die Eckdaten untergehen",
            "Unscharfe, dunkle oder stark bearbeitete Fotos",
            "Uneinheitliche Gestaltung, Schriften und Abstände wechseln von Seite zu Seite",
            "Veraltete Angaben zu Preis, Verfügbarkeit oder Ansprechpartner",
            "Keine klare Handlungsaufforderung, wie und bis wann sich Interessenten melden können",
          ],
        },
      ],
    },
  ] satisfies GuideSection[],
  faq: [
    {
      q: "Wie lang sollte ein Exposé sein?",
      a: "Für Wohnimmobilien sind acht bis zwölf Seiten üblich. Wichtig ist, dass die Eckdaten sofort sichtbar sind und weiterführende Details auf den folgenden Seiten stehen.",
    },
    {
      q: "Muss im Exposé der Preis stehen?",
      a: "Ja, Kaufpreis oder Miete gehören zu den wichtigsten Angaben. Bei Mietobjekten sollten zusätzlich Nebenkosten und Kaution genannt werden, bei Kaufobjekten der Hinweis zur Käuferprovision, sofern sie anfällt.",
    },
    {
      q: "In welchem Format wird ein Exposé verschickt?",
      a: "Am häufigsten als PDF, weil es auf jedem Gerät gleich aussieht und sich leicht weiterleiten lässt. Ergänzend nutzen viele Makler eine Online-Version oder den Inseratstext für Immobilienportale.",
    },
    {
      q: "Wie lange ist ein Energieausweis gültig?",
      a: "Ein Energieausweis ist zehn Jahre gültig. Danach muss für Verkauf oder Vermietung ein neuer vorliegen.",
    },
    {
      q: "Kann ein Exposé automatisch erstellt werden?",
      a: "Ja. Mit expose.ai laden Sie ein PDF mit den Objektdaten hoch, die Angaben werden ausgelesen, die Lage analysiert, die Texte geschrieben und das Exposé gestaltet. Sie prüfen und passen alles an, bevor Sie es herunterladen.",
    },
  ],
} as const;

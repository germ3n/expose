# Komponenten-Register

**Pflicht:** Vor jeder neuen Komponente dieses Register durchsuchen, dann den shadcn-Katalog (`npx shadcn@latest add <name>`), dann den Code. Erweitern vor Neubauen (Variante/Prop). Neue Komponenten im selben PR hier eintragen. Texte und Farben kommen nie fest in Komponenten: Texte per Props/`messages/*.json`, Farben per Tokens (`brand/tokens.css`, Kopie in `styles/tokens.css` via `npm run tokens:sync`).

**Produkt und Namen.** Die App erzeugt Planungsmappen für Hochzeiten, Feiern und andere Veranstaltungen (eventdraft.app): Eckdaten, Zeitplan, Ablauf des Tages, Budgetaufteilung, Anfragen an Dienstleister, Umgebung des Veranstaltungsorts, Sitzplan. Dazu Gästeliste und (Abo) ein öffentlicher Gäste-Link für Rückmeldungen. Sie war vorher ein Exposé-Generator für Makler und danach ein Willkommensbuch-Generator für Ferienunterkünfte; deshalb heißen Typen, Ordner, CSS-Klassen (`xp-*`), die Tabelle und die API-Pfade weiter `expose`: **ein Exposé = eine Veranstaltung = eine Planungsmappe**. Nicht stückweise umbenennen.

Ordner: `components/ui` (shadcn), `common` (generisch, auch das Rückmeldeformular für Gäste), `wizard`, `expose` (die Mappe selbst: Vorschau, Render-Seite, PDF), `marketing` (Landingpage), `account` (Auth/Dashboard/Profil/Abrechnung).

## ui (shadcn, base-nova / Base UI)

Installiert: accordion, alert, alert-dialog, badge, button, card, checkbox, dialog, dropdown-menu, input, label, popover, progress, radio-group, select, separator, sheet, skeleton, sonner, switch, tabs, textarea, toggle, toggle-group, tooltip. Angepasst: Button-Größen (h-10/h-12), Input/Select-Höhe, Sonner ohne Theme-Switch. Pfad: `components/ui/*.tsx`.

## common

| Name | Zweck | Props | Pfad |
|---|---|---|---|
| Providers | TanStack Query, Tooltip, Toaster, Theme | children | common/Providers.tsx |
| Logo, LogoMark | Marke + Link zur Startseite | className, inverse | common/Logo.tsx |
| LocaleSwitcher | UI-Sprache de/en/es wechseln | className | common/LocaleSwitcher.tsx |
| ThemeToggle | hell/dunkel (next-themes) | - | common/ThemeToggle.tsx |
| StatusBadge (+EXPOSE_STATUS_TONE) | Statuspille mit Punkt | tone, children | common/StatusBadge.tsx |
| EmptyState | Leerzustand | icon, title, description, action | common/EmptyState.tsx |
| Spinner | Ladeanzeige | className, label | common/Spinner.tsx |
| FormField | Label + Feld + Hinweis/Fehler | label, htmlFor, hint, error, required, adornment | common/FormField.tsx |
| UnitInput | Input mit Einheit | unit + Input-Props | common/UnitInput.tsx |
| SelectField | Einfach-Auswahl über Optionen | value, onChange, options, placeholder, invalid | common/SelectField.tsx |
| ConfirmDialog | Bestätigungsdialog | open, onOpenChange, title, description, confirmLabel, cancelLabel, onConfirm, destructive, busy | common/ConfirmDialog.tsx |
| ErrorBanner | Fehlermeldung (übersetzt) | title, message | common/ErrorBanner.tsx |
| LinkButton | Locale-Link im Button-Look | Link-Props + variant, size | common/LinkButton.tsx |
| PageHeader | Seitentitel mit Aktionen | title, description, actions | common/PageHeader.tsx |
| ColorField | Farbfeld (Picker + Hex) | value, onChange | common/ColorField.tsx |
| FileDropzone | Drag & Drop Upload | onFiles, accept, multiple, busy, label, hint | common/FileDropzone.tsx |
| AuthGate | Client-Schutz für angemeldeten Bereich | children | common/AuthGate.tsx |
| VerifyEmailRequired | statt des Kontobereichs, bis die E-Mail bestätigt ist | email | common/VerifyEmailRequired.tsx |
| AppHeader | Kopfzeile des Kontobereichs | - | common/AppHeader.tsx |
| DownloadButton | PDF-Download inkl. Sperr-Warnung (erster Download sperrt die Mappe, die Gästeliste bleibt änderbar) | exposeId, status, title, variant, size, className, onDownloaded | common/DownloadButton.tsx |
| ExportHtmlButton | fertige Mappe als eigenständige HTML-Datei (nur bezahlt/heruntergeladen) | exposeId, title, variant, size, className | common/ExportHtmlButton.tsx |
| BillingToggle | Monatlich/Jährlich + "2 Monate gratis" | value, onChange, labels | common/BillingToggle.tsx |
| PlanCard | Preisspalte (Einzel/Abo) | name, price, features, featured, badge, cta | common/PlanCard.tsx |
| CaptchaWidget (+`useCaptcha` in lib/captcha.ts) | Turnstile oder Friendly Captcha in Formularen (Registrierung, Anmeldung, Passwort, Support, Rückmeldung) | container | common/CaptchaWidget.tsx |
| RsvpForm | öffentliche Rückmeldeseite `/rsvp/[token]`: Zu-/Absage, Begleitpersonen, Ernährung, Nachricht; landet in der Gästeliste (Abgleich über E-Mail, sonst Name). Datenschutzzeile `rsvp.privacy` ohne Link (TODO, siehe `content/legal/*/privacy.md` Abschnitt 7) | token | common/RsvpForm.tsx |
| SupportForm | Kontaktformular (mit oder ohne Anmeldung) | - | common/SupportForm.tsx |
| Analytics | Consent-Banner (Analytics, Empfehlungs-Cookie, Google Maps) + GA4 nach Einwilligung | - | common/Analytics.tsx |
| ReferralCapture | merkt sich `?ref=`, Cookie nur mit Einwilligung | - | common/ReferralCapture.tsx |
| LegalLine | Zeile mit Impressum/Datenschutz/AGB/Widerruf für Bereiche ohne Footer | - | common/LegalLine.tsx |
| MotionProvider, Reveal | Einblend-Animationen, respektiert reduced motion | children, delay, index | common/Reveal.tsx |

## expose (die Mappe; identisch für Vorschau, Browseransicht, PDF)

Gerendert wird jede Mappe mit einem generierten Design (`DesignSpec`, API `services/design.py`; Mappen ohne Design bekommen `lib/expose/fallback-design.ts`).

| Name | Zweck | Props | Pfad |
|---|---|---|---|
| ExposeDocument | alle A4-Seiten (Server/Client). Nutzt `/render/[id]` | expose, region, brand, watermark, mode | expose/ExposeDocument.tsx |
| ExposeScope | setzt Palette/Schrift als CSS-Variablen | model, mode, className, appChrome | expose/ExposeScope.tsx |
| renderPage | rendert eine Seite aus `PageSpec` (leitet an `d2/render.tsx` weiter) | model, spec, index, opts | expose/renderPage.tsx |
| Frame | A4-Rahmen eines generierten Designs: Kopf, Fuß, Wasserzeichen, wiederkehrendes Element | siehe Datei | expose/d2/Frame.tsx |
| Cover, Facts, Description, Timeline, BudgetPage, Schedule, Vendors, Seating, Gallery, Floorplan, Location, Contact, Statement, PhotoPage, Opener | Seitentypen (siehe `PageSpec` unten) | model, pageNo, total, watermark (+ seitenspezifisch) | expose/d2/pages.tsx |
| TitleBlock, ContentPage, Stats, FactList, Ph | Bausteine der d2-Seiten | siehe Datei | expose/d2/parts.tsx |
| Watermark | festes Diagonal-Wasserzeichen | text | expose/Watermark.tsx |
| PreviewViewer | Browseransicht, IMMER mit Wasserzeichen bis bezahlt (kein Prop) | expose, region, brand, layout single/stack, focusKind, jump, onArrange, onPick, picked | expose/PreviewViewer.tsx |
| ScaledPage | skaliert A4 auf Containerbreite | children, shadow | expose/ScaledPage.tsx |
| DesignThumb | eine Seite mit einem Kandidaten-Design (eigene Mappe oder Demo-Daten) | design, kind, expose, brand | expose/DesignThumb.tsx |
| SamplePage | Seite der Demo-Mappe (Landingpage, Galerie); nie echte Nutzerdaten | kind, design, language, className, shadow | expose/SamplePage.tsx |
| Heading (+DemoProvider) | Überschrift einer Mappenseite; in Demo-Seiten ein div (eine h1 pro Marketingseite) | siehe Datei | expose/Heading.tsx |
| ExposeMap | Karte mit Pins je Kategorie (Google Static Map oder Platzhalter) | location, hideAddress, language, region, credit, approxLabel | expose/ExposeMap.tsx |
| ExternalMaps (+useExternalMaps) | erlaubt Google-Kartenbilder nur im PDF-Renderer und nach Einwilligung | allowed, children | expose/ExternalMaps.tsx |
| Photo, BrokerMark | Bild mit Platzhalter; Logo bzw. Name des Veranstalters (Profil `broker_profiles`) | siehe Dateien | expose/*.tsx |
| RenderReady | setzt `body[data-ready=1]` für den PDF-Worker | - | expose/RenderReady.tsx |
| ExposePage, FactRow | Rahmen/Kennzahlenzeile der alten Vorlage; derzeit nirgends importiert | - | expose/*.tsx |

**Seitentypen** (`PageSpec` in `lib/expose/model.ts`, Reihenfolge aus `buildExposeModel`): `cover`; `description` (Einleitung, ggf. über mehrere Seiten); `facts` (auf einen Blick: Datum, Uhrzeiten, Ort, Gäste, Budget, Stil); `timeline` (Planungs-Checkliste mit den wichtigen Terminen, `range` über `model.timeline`); `budget` (Budgetaufteilung als Grafik, mit Beträgen, wenn ein Gesamtbudget gesetzt ist); `schedule` (Ablauf des Tages, `range` über `model.schedule`); `location` (Veranstaltungsort und Umgebung mit Karte, Folgeseiten nur Text); `vendors` (gewünschte/gebuchte Dienstleister und Anfragevorlagen, `range` über `model.inquiries`); `seating` (Sitzplan, `range` über `model.tables`); `gallery`; `floorplan` (Grundriss des Veranstaltungsorts); `contact`. Nur in generierten Designs (Rhythmus): `statement` (Zitat), `photo` (ganzseitiges Foto), `opener` (Kapiteltrenner). Entfallen gegenüber dem Willkommensbuch: `arrival`, `features`, `picks`.

**Sitzplan** (`lib/expose/seating.ts`): `seatingPlan(guests, tableSize, expected)` setzt alle Zusagen und offenen Rückmeldungen (Absagen bekommen keinen Platz); ein Gast und seine Begleitpersonen („Name +1“) sitzen immer zusammen; Gruppen, die an einen Tisch passen, kommen an den Tisch, den sie am besten füllen (First-Fit-Decreasing, größte Gruppen zuerst, Gäste ohne Gruppe zuletzt); größere Gruppen füllen neue Tische nebeneinander. Ohne Gästeliste werden `expected` leere Plätze verteilt. Tischgröße aus `data.table_size` (2-30, Standard 8). Deterministisch, damit Vorschau und PDF übereinstimmen. `guestCounts` liefert Eingeladene, Zu-/Absagen, offene, Plätze und Ernährungsangaben (nur zusammengezählt, ohne Namen gedruckt). Die Render-Daten enthalten keine E-Mail-Adressen und Notizen der Gäste (API `to_out(public=True)`). Tests: `tests/seating.test.ts`.

**Texte** (`expose.texts`): `welcome` (Einleitung), `location` (Text zum Veranstaltungsort), `contact` (Zeile auf der Kontaktseite; leer = Standardsatz). **Umgebungs-Kategorien** (API `google_maps.py`): lodging, florists, bakeries, beauty, restaurants, transit, parking.

Logik: `lib/expose/model.ts` (Seitenliste, Fakten, Tische, Budgetzeilen), `seating.ts` (Sitzplan, Zählung), `design.ts` (aufgelöste Farben eines Designs), `budget.ts` (wie viel Inhalt auf eine Seite passt), `arrange.ts` (verschiebbare Blöcke), `map.ts` (Kartenausschnitt, Static-Maps-URL), `export-html.ts` (HTML-Export), `palette.ts`, `font-pairs.ts`, `font-catalog.ts`, `fields.ts`, `units.ts`, `text.ts`, `strings.ts` (feste Texte aus `messages/expose/*.json`, Sprache = Sprache der Mappe). Entfernt: `wifi.ts` (WLAN-QR-Code).

## wizard

| Name | Zweck | Pfad |
|---|---|---|
| WizardShell | Rahmen: Stepper, Formular, Live-Vorschau, Tabs mobil | wizard/WizardShell.tsx |
| Stepper | Schrittleiste mit Kreisen und Markern | wizard/Stepper.tsx |
| SaveIndicator | Autosave-Status | wizard/SaveIndicator.tsx |
| ReadOnlyBanner | gesperrt + Duplizieren (Gästeliste bleibt änderbar) | wizard/ReadOnlyBanner.tsx |
| PreviewPane | Live-Vorschau neben dem Formular | wizard/PreviewPane.tsx |
| StepContent, StepNav, StepSection | Schritt-Rahmen | wizard/Step*.tsx |
| StepData, StepLocation (+StepImages), StepGuests, StepPlan, StepDesign, StepReview | die 6 Schritte: Die Feier (Eckdaten, wichtige Termine, Dienstleister, PDF-Import), Location & Fotos, Gäste & Sitzplan (Gästeliste, Einfügen „Name, Gruppe“ je Zeile, Gäste-Link im Abo, Sitzplan-Vorschau), Plan & Texte (KI-Plan, Zeitplan, Ablauf, Budget, Anfragen, Sprache, Texte), Layout, Prüfen & Kaufen | wizard/Step*.tsx |
| DataFieldGroup | Felder an Entwurf gebunden (RHF+zod, Autosave) | wizard/DataFieldGroup.tsx |
| FieldWithSourceBadge, SourceBadge | Herkunft pdf/ai/manuell + fehlend | wizard/ |
| RowsEditor | bearbeitbare Zeilenliste (wichtige Termine, Dienstleister, Zeitplan, Ablauf, Budget, Anfragen): verschieben, entfernen, hinzufügen | wizard/RowsEditor.tsx |
| PdfUploader | PDF-Upload (Briefing, Angebot des Veranstaltungsorts) + Job-Polling | wizard/PdfUploader.tsx |
| MapPanel, LocationList | Google-Karte (Maps JS, nach Einwilligung) oder Platzhalter; gefundene Orte je Kategorie | wizard/ |
| ImageManager | Reihenfolge, Titelbild, Löschen | wizard/ImageManager.tsx |
| TextEditor | Text + Generieren/Neu (welcome = Einleitung, location = Veranstaltungsort); in StepPlan | wizard/TextEditor.tsx |
| ContactTextEditor | Zeile auf der Kontaktseite; in StepPlan | wizard/ContactTextEditor.tsx |
| PaletteStep | Farben wählen (eigene Farben zuerst) | wizard/PaletteStep.tsx |
| DesignPicker, SelectedMark | Designvorschläge in der gewählten Palette | wizard/ |
| DesignTweaks | Design von Hand anpassen (Farben, Schriften, Ränder, Cover) | wizard/DesignTweaks.tsx |
| PageOrder | Seiten sortieren, ausblenden, Layout einer Seite | wizard/PageOrder.tsx |
| ElementEditor | Eigenschaften des in der Vorschau gewählten Elements | wizard/ElementEditor.tsx |
| BrandingForm | Logo und Kontaktblock (schreibt ins Veranstalter-Profil) | wizard/BrandingForm.tsx |
| CompletenessList, PurchasePanel | Prüfen & Kaufen (Einzelkauf, Gratis-Mappe oder Kontingent; Sperr-Warnung) | wizard/ |

Zustand: `lib/wizard/context.tsx` (lokaler Entwurf, Debounce-PATCH 700 ms), Felder: `lib/wizard/fields.ts`. Die Gästeliste wird nicht über den Entwurf gespeichert, sondern direkt über die Gäste-Endpunkte (`lib/api.ts`). Entfernt mit dem Umbau: UrlImporter (Inserats-Import), RuleTagInput, ExtraFields, FavouritesEditor, StepTexts (Texte stehen jetzt in StepPlan).

## marketing

SiteHeader, SiteFooter, Section/SectionHead, StartCta (Ziel `/start`), Hero, ProblemSection, BeforeAfter, HowItWorks, FeatureSections, StyleShowcase, ComparisonTable, PricingSection, FaqSection, FinalCta, ExamplesGallery, LocationDots (Demo-Karte). Pfad: `components/marketing/`. Vertrauensleiste und Kundenstimmen sind bewusst nicht gebaut (nur echte Daten).

## account

AuthShell, AuthShowcase, BrochureStack, GoogleButton, AppleButton, FacebookButton, RegisterForm, LoginForm, ForgotPasswordForm, ResetPasswordForm, VerifyEmail, NewDraft (legt Entwurf an), DashboardView, DashboardFilters, ExposeCard, CardPreview, PlanQuota, ProfileView, AffiliateSection, BillingView. Pfad: `components/account/`.

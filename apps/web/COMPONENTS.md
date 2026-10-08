# Komponenten-Register

**Pflicht:** Vor jeder neuen Komponente dieses Register durchsuchen, dann den shadcn-Katalog (`npx shadcn@latest add <name>`), dann den Code. Erweitern vor Neubauen (Variante/Prop). Neue Komponenten im selben PR hier eintragen. Texte und Farben kommen nie fest in Komponenten: Texte per Props/`messages/*.json`, Farben per Tokens (`brand/tokens.css`, Kopie in `styles/tokens.css` via `npm run tokens:sync`).

Ordner: `components/ui` (shadcn), `common` (generisch), `wizard`, `expose` (Vorlage), `marketing` (Landingpage), `account` (Auth/Dashboard/Profil/Abrechnung, Erweiterung zu tech.md §4.2).

## ui (shadcn, base-nova / Base UI)

Installiert: accordion, alert, alert-dialog, badge, button, card, checkbox, dialog, dropdown-menu, input, label, popover, progress, radio-group, select, separator, sheet, skeleton, sonner, switch, tabs, textarea, toggle, toggle-group, tooltip. Angepasst: Button-Größen (h-10/h-12), Input/Select-Höhe, Sonner ohne Theme-Switch. Pfad: `components/ui/*.tsx`.

## common

| Name | Zweck | Props | Pfad |
|---|---|---|---|
| Providers | TanStack Query, Tooltip, Toaster | children | common/Providers.tsx |
| Logo, LogoMark | Marke + Link zur Startseite | className, inverse | common/Logo.tsx |
| LocaleSwitcher | UI-Sprache de/en/es wechseln | className | common/LocaleSwitcher.tsx |
| StatusBadge (+EXPOSE_STATUS_TONE) | Statuspille mit Punkt | tone, children | common/StatusBadge.tsx |
| EmptyState | Leerzustand | icon, title, description, action | common/EmptyState.tsx |
| Spinner | Ladeanzeige | className, label | common/Spinner.tsx |
| FormField | Label + Feld + Hinweis/Fehler | label, htmlFor, hint, error, required, adornment | common/FormField.tsx |
| UnitInput | Input mit Einheit (EUR, m²) | unit + Input-Props | common/UnitInput.tsx |
| SelectField | Einfach-Auswahl über Optionen | value, onChange, options, placeholder, invalid | common/SelectField.tsx |
| ConfirmDialog | Bestätigungsdialog | open, onOpenChange, title, description, confirmLabel, cancelLabel, onConfirm, destructive, busy | common/ConfirmDialog.tsx |
| ErrorBanner | Fehlermeldung (übersetzt) | title, message | common/ErrorBanner.tsx |
| LinkButton | Locale-Link im Button-Look | Link-Props + variant, size | common/LinkButton.tsx |
| PageHeader | Seitentitel mit Aktionen | title, description, actions | common/PageHeader.tsx |
| ColorField | Farbfeld (Picker + Hex) | value, onChange | common/ColorField.tsx |
| FileDropzone | Drag & Drop Upload | onFiles, accept, multiple, busy, label, hint | common/FileDropzone.tsx |
| AuthGate | Client-Schutz für angemeldeten Bereich | children | common/AuthGate.tsx |
| AppHeader | Kopfzeile des Kontobereichs | - | common/AppHeader.tsx |
| DownloadButton | PDF-Download inkl. Sperr-Warnung | exposeId, status, title, variant, size | common/DownloadButton.tsx |
| BillingToggle | Monatlich/Jährlich + "2 Monate gratis" | value, onChange, labels | common/BillingToggle.tsx |
| PlanCard | Preisspalte (Einzel/Abo) | name, price, features, featured, badge, cta | common/PlanCard.tsx |

## expose (Vorlage; identisch für Vorschau, Browseransicht, PDF)

| Name | Zweck | Props | Pfad |
|---|---|---|---|
| ExposeDocument | Alle A4-Seiten (Server/Client). Nutzt `/render/[id]` | expose, region, brand, watermark, mode | expose/ExposeDocument.tsx |
| ExposeScope | setzt Palette/Schrift als CSS-Variablen | model, mode, className, appChrome | expose/ExposeScope.tsx |
| renderPage | rendert eine Seite aus PageSpec | model, spec, index, opts | expose/renderPage.tsx |
| ExposePage | A4-Rahmen, Kopf/Fuß, Wasserzeichen | model, kind, pageNo, total, watermark, bare | expose/ExposePage.tsx |
| Watermark | festes Diagonal-Wasserzeichen | text | expose/Watermark.tsx |
| PreviewViewer | Browseransicht, IMMER mit Wasserzeichen (kein Prop) | expose, region, brand, layout single/stack, focusKind | expose/PreviewViewer.tsx |
| ScaledPage | skaliert A4 auf Containerbreite | children, shadow | expose/ScaledPage.tsx |
| SamplePage | Seite des Demo-Exposés (Galerie, Stilwahl) | layout, kind, palette, fonts, language | expose/SamplePage.tsx |
| ExposeMap | Karte mit Pins (Google Static oder Platzhalter) | location, hideAddress, language, credit | expose/ExposeMap.tsx |
| EnergyScale | Energieeffizienz-Skala | classes, active, label | expose/EnergyScale.tsx |
| Photo, FactRow, PriceBlock, BrokerMark | Bausteine der Seiten | siehe Dateien | expose/*.tsx |
| RenderReady | setzt `body[data-ready=1]` für den PDF-Worker | - | expose/RenderReady.tsx |
| CoverPage, FactsPage, DescriptionPage, FeaturesPage, GalleryPage, FloorplanPage, LocationPage, LegalPage, ContactPage, SectionHead | Seitentypen | model, pageNo, total, watermark (+ seitenspezifisch) | expose/pages/*.tsx |

Logik: `lib/expose/model.ts` (Seitenliste, Fakten), `palette.ts`, `font-pairs.ts`, `strings.ts` (feste Texte aus `messages/expose/*.json`, Sprache = Exposé-Sprache).

## wizard

| Name | Zweck | Pfad |
|---|---|---|
| WizardShell | Rahmen: Stepper, Formular, Live-Vorschau, Tabs mobil | wizard/WizardShell.tsx |
| Stepper | Schrittleiste mit Kreisen und Markern | wizard/Stepper.tsx |
| SaveIndicator | Autosave-Status | wizard/SaveIndicator.tsx |
| ReadOnlyBanner | gesperrt + Duplizieren | wizard/ReadOnlyBanner.tsx |
| PreviewPane | Live-Vorschau neben dem Formular | wizard/PreviewPane.tsx |
| StepContent, StepNav, StepSection | Schritt-Rahmen | wizard/Step*.tsx |
| StepData, StepLocation, StepImages, StepTexts, StepDesign, StepReview | die 6 Schritte | wizard/Step*.tsx |
| DataFieldGroup | Felder an Entwurf gebunden (RHF+zod, Autosave) | wizard/DataFieldGroup.tsx |
| FieldWithSourceBadge, SourceBadge | Herkunft pdf/ai + fehlend | wizard/ |
| PdfUploader | PDF-Upload + Job-Polling | wizard/PdfUploader.tsx |
| FeatureTagInput, ExtraFields | Ausstattung, freie Angaben | wizard/ |
| MapPanel, LocationList | Google-Karte (Maps JS) oder Platzhalter, Entfernungen | wizard/ |
| ImageManager | Reihenfolge, Titelbild, Löschen | wizard/ImageManager.tsx |
| TextEditor | Text + Generieren/Neu | wizard/TextEditor.tsx |
| StyleCard, PalettePicker, FontPairPicker, BrandingForm | Design | wizard/ |
| CompletenessList, PurchasePanel | Prüfen & Kaufen | wizard/ |

Zustand: `lib/wizard/context.tsx` (lokaler Entwurf, Debounce-PATCH 700 ms).

## marketing

SiteHeader, SiteFooter, Section/SectionHead, StartCta (Ziel `/start`), Hero, ProblemSection, BeforeAfter, HowItWorks, FeatureSections, StyleShowcase, ComparisonTable, PricingSection, FaqSection, FinalCta, ExamplesGallery. Pfad: `components/marketing/`. Vertrauensleiste und Kundenstimmen sind bewusst nicht gebaut (nur echte Daten).

## account

AuthShell, GoogleButton, RegisterForm, LoginForm, ForgotPasswordForm, ResetPasswordForm, NewDraft (legt Entwurf an), DashboardView, ExposeCard, PlanQuota, ProfileView, BillingView. Pfad: `components/account/`.

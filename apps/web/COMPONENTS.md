# Komponenten-Register

**Pflicht:** Vor jeder neuen Komponente dieses Register durchsuchen, dann den shadcn-Katalog (`npx shadcn@latest add <name>`), dann den Code. Erweitern vor Neubauen (Variante/Prop). Neue Komponenten im selben PR hier eintragen. Texte und Farben kommen nie fest in Komponenten: Texte per Props/`messages/*.json`, Farben per Tokens (`brand/tokens.css`, Kopie in `styles/tokens.css` via `npm run tokens:sync`).

Ordner: `components/ui` (shadcn), `common` (generisch), `cv` (Lebenslauf-Seite und Editor), `marketing` (Landingpage), `account` (Auth/Dashboard/Profil/Abrechnung, Erweiterung zu tech.md §4.2).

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
| SelectField | Einfach-Auswahl über Optionen | value, onChange, options, placeholder, invalid | common/SelectField.tsx |
| ConfirmDialog | Bestätigungsdialog | open, onOpenChange, title, description, confirmLabel, cancelLabel, onConfirm, destructive, busy | common/ConfirmDialog.tsx |
| ErrorBanner | Fehlermeldung (übersetzt) | title, message | common/ErrorBanner.tsx |
| LinkButton | Locale-Link im Button-Look | Link-Props + variant, size | common/LinkButton.tsx |
| PageHeader | Seitentitel mit Aktionen | title, description, actions | common/PageHeader.tsx |
| AuthGate | Client-Schutz für angemeldeten Bereich | children | common/AuthGate.tsx |
| AppHeader | Kopfzeile des Kontobereichs | - | common/AppHeader.tsx |
| DownloadButton | PDF-Download inkl. Sperr-Warnung | exposeId, status, title, variant, size | common/DownloadButton.tsx |
| BillingToggle | Monatlich/Jährlich + "2 Monate gratis" | value, onChange, labels | common/BillingToggle.tsx |
| PlanCard | Preisspalte (Einzel/Abo) | name, price, features, featured, badge, cta | common/PlanCard.tsx |

## cv (Lebenslauf: Seite, Editor)

| Name | Zweck | Props | Pfad |
|---|---|---|---|
| CvPage | Der Lebenslauf auf A4; identisch für Live-Vorschau, Beispiele und PDF | cv, themeId, language, photoUrl, mode | cv/CvPage.tsx |
| CvWizard | Editor: Abschnittsliste, Formular, Live-Vorschau, Download, Kauf | id | cv/CvWizard.tsx |
| SectionEditor | Formular eines Abschnitts + „Mit KI schreiben“ + Foto | cv, section, onChange, onDraft, drafting, photoUrl, onPhoto, photoBusy | cv/SectionEditor.tsx |
| StartPanel | Startbildschirm: beschreiben, alten Lebenslauf nutzen, leer starten | onGenerate, onUpload, onBlank, busy | cv/StartPanel.tsx |
| NewCv | Legt einen Lebenslauf an und leitet in den Editor | – | cv/NewCv.tsx |
| RenderReady | Meldet dem PDF-Renderer, dass Schriften und Bilder geladen sind | – | cv/RenderReady.tsx |

## marketing

SiteHeader, SiteFooter, Section/SectionHead, StartCta (Ziel `/start`), Hero, HowItWorks, CvThemes, PricingSection, FaqSection, FinalCta, ExamplesGallery. Pfad: `components/marketing/`. Vertrauensleiste und Kundenstimmen sind bewusst nicht gebaut (nur echte Daten).

## account

AuthShell, GoogleButton, RegisterForm, LoginForm, ForgotPasswordForm, ResetPasswordForm, AuthShowcase/PageStack (Beispiel-Lebensläufe neben dem Formular), DashboardView, DashboardFilters, ExposeCard (ein Lebenslauf in der Übersicht), PlanQuota, ProfileView, BillingView. Pfad: `components/account/`.

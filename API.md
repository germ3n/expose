# API-Vertrag (Frontend ↔ Backend)

Verbindlich für `apps/web` und `apps/api`. Quelle der Fachlogik: `BRIEF.md`, `tech.md`. Alle Pfade unter `/api`, JSON, UTF-8. Session per httpOnly-Cookie `session`. Fehler: HTTP-Status plus `{ "error": { "code": "snake_case_code", "message": "englisch, nur für Entwickler", "fields": { "feldname": "code" } } }`. Das Frontend übersetzt anhand von `code`.

Locales: `de` | `en` | `es`. Regionen: `DE` | `ES` | `GB` | `US` | `AU`. IDs sind Strings (UUID). Zeitstempel ISO 8601.

## Auth
| Methode | Pfad | Body / Antwort |
|---|---|---|
| POST | `/auth/register` | `{email, password, locale, region}` → `201 User`, setzt Cookie |
| POST | `/auth/login` | `{email, password}` → `User` |
| POST | `/auth/logout` | `204` |
| GET | `/auth/me` | `User` oder `401` |
| GET | `/auth/google/start?next=/path` | Redirect zu Google |
| GET | `/auth/google/callback` | setzt Cookie, Redirect zu `next` |
| POST | `/auth/verify-email` | `{token}` → `204`; `400 invalid_verification_token` (ungültig/abgelaufen, 48 h). Idempotent. |
| POST | `/auth/resend-verification` | → `204` (Session nötig, nichts zu tun wenn schon bestätigt) |
| POST | `/auth/forgot-password` | `{email}` → `204` (immer) |
| POST | `/auth/reset-password` | `{token, password}` → `204` |

`User`: `{id, email, locale, region, has_password, email_verified, plan: null | {name: "starter"|"pro"|"ultra", interval: "month"|"year", status, current_period_end, quota_total, quota_used, pending: null | {name, interval}, cancel_at_period_end: bool}}`

## Profil
| GET/PATCH | `/profile` | `Profile`: `{locale, region, company, name, phone, email_public, website, address, imprint, brand_color, logo_url, photo_url, house_style: null | Style}` |
| POST | `/profile/logo`, `/profile/photo` | multipart `file` → `Profile` |

`Style`: `{layout: "minimal"|"elegant"|"luxury"|"modern", palette: {primary, secondary, accent, background, text}, fonts: "<fontpair-id>"}`

## Exposés
`ExposeSummary`: `{id, title, status: "draft"|"purchased"|"downloaded", language, region, cover_url, created_at, updated_at, locked: bool, property_type, marketing_type, city}` (die letzten drei stammen aus `data`, für Suche/Filter im Dashboard; `null`, solange nicht gesetzt)
`Expose`: `ExposeSummary` + `{data: ExposeData, field_sources: {<feld>: "pdf"|"manual"|"ai"}, missing_required: [<feld>], style: Style, texts: {object: string|null, location: string|null}, hide_address: bool, files: [File], location: LocationResult|null, location_analyses_left: int, can_download: bool}`
`ExposeData` (alle optional, Zahlen als number): `title, property_type, marketing_type ("sale"|"rent"), price, area_living, area_plot, rooms, bedrooms, bathrooms, floor, year_built, condition, heating, features: [string], address: {street, number, zip, city, country}, energy: {certificate_type, value, carrier, class}, commission, additional_costs, service_charge, available_from, extra: {<label>: <wert>}`
`File`: `{id, kind: "photo"|"floorplan", url, position, is_cover}`
`LocationResult`: `{lat, lng, categories: [{key, items: [{name, distance_m, lat, lng}]}]}` mit `key` in `shopping|transit|sport|education|health|food|nature`.

| Methode | Pfad | Beschreibung |
|---|---|---|
| GET | `/exposes` | `[ExposeSummary]` |
| POST | `/exposes` | `{language?}` → `201 Expose` (neuer Entwurf, Stil aus Hausstil, Profil übernommen) |
| GET | `/exposes/{id}` | `Expose` |
| PATCH | `/exposes/{id}` | Teilupdate: `{data?, style?, texts?, hide_address?, language?}` (nur solange nicht heruntergeladen, d. h. Status `draft` oder `purchased`; bei `downloaded` `409 expose_locked`). Manuell gesetzte Felder erhalten `field_sources=manual` |
| DELETE | `/exposes/{id}` | `204` (nur Entwurf, sonst `409 expose_locked`) |
| POST | `/exposes/{id}/duplicate` | `201 Expose` (neuer Entwurf, zählt als neues Exposé) |
| POST | `/exposes/{id}/source-pdf` | multipart `file` → `{job_id}`; Ergebnis füllt `data` + `field_sources` |
| GET | `/jobs/{job_id}` | `{status: "pending"|"running"|"done"|"failed", error_code?}` |
| POST | `/exposes/{id}/location/analyze` | startet Analyse (max. 2 pro Exposé, sonst `429 location_limit_reached`) → `{job_id}` |
| POST | `/exposes/{id}/texts/generate` | `{kind: "object"|"location"}` → `{job_id}`; Ergebnis in `texts` |
| POST | `/exposes/{id}/files` | multipart `file`, `kind` → `File` |
| PATCH | `/exposes/{id}/files` | `{order: [file_id], cover_id}` → `[File]` |
| DELETE | `/exposes/{id}/files/{file_id}` | `204` |
| GET | `/exposes/{id}/preview` | Daten für die Browser-Vorschau (siehe unten), **immer mit Wasserzeichen-Flag** |
| POST | `/exposes/{id}/checkout` | `{}` → `{url}` (Stripe Checkout, Einmalkauf 30 € netto) oder `{url: null, paid_with_plan: true}` wenn Abo-Kontingent genutzt wurde |
| POST | `/exposes/{id}/download` | nur bezahlt/Kontingent, sonst `402 payment_required`. Setzt Status `downloaded`, sperrt. Antwort: `application/pdf` |
| GET | `/exposes/{id}/download` | erneuter Download, wenn `downloaded` |

Preview: `GET /exposes/{id}/preview` → `{expose: Expose, watermark: true, brand: {...}}`. Das Wasserzeichen kann nicht abgeschaltet werden. Für das PDF rendert der Worker die Frontend-Route `/render/{id}?token=...` (intern).

## Abrechnung
| Methode | Pfad | |
|---|---|---|
| GET | `/billing/plans` | `[{name, prices: {month: {amount, currency: "EUR"}, year: {...}}, monthly_quota}]` (Beträge `null`/`TBD`, solange nicht festgelegt) |
| POST | `/billing/subscribe` | `{plan, interval}` → `{url}` |
| POST | `/billing/change-plan` | `{plan, interval}` → `PlanState` (wie `User.plan`, plus `pending`). **Höherer Tarif (Upgrade):** gilt sofort als Neustart: der volle Preis des neuen Tarifs wird sofort berechnet (keine Anteilsberechnung, keine Gutschrift für den alten Tarif), ein neuer Abrechnungszeitraum beginnt heute und das Kontingent startet bei 0 (Verbrauch im alten Tarif zählt nicht). **Niedrigerer Tarif oder anderes Intervall:** wird zum Ende des laufenden Zeitraums wirksam; bis dahin bleiben Tarif und Kontingent unverändert, es gibt keine Gutschrift (`pending: {name, interval}`). Den aktuellen Tarif erneut wählen verwirft einen geplanten Wechsel. Fehler: `409 no_active_subscription`, `409 already_on_plan`, `409 plan_unavailable`, `402 payment_failed`, `502 billing_unavailable` |
| POST | `/billing/cancel` | → `PlanState` mit `cancel_at_period_end: true`. Kündigt zum Ende des bezahlten Zeitraums; Tarif und Kontingent bleiben bis dahin voll nutzbar, keine Erstattung. Ein geplanter Tarifwechsel entfällt. Idempotent; `409 no_active_subscription` |
| POST | `/billing/resume` | → `PlanState`. Nimmt die Kündigung zurück. Auch ein Tarifwechsel (`/billing/change-plan`) hebt sie auf |
| POST | `/billing/portal` | `{url}` |
| GET | `/billing/invoices` | `[{id, number, amount_net, tax, amount_gross, currency, issued_at, pdf_url}]`; Beträge in Cent. `pdf_url` ist Stripes gehostetes PDF, sonst `/api/billing/invoices/{id}/pdf` |
| GET | `/billing/invoices/{id}/pdf` | PDF der eigenen Rechnung (von der API erzeugt; `404 invoice_not_found` bei fremder/unbekannter Id) |
| POST | `/webhooks/stripe` | Stripe-Webhook (idempotent) |

## Sonstiges
| GET | `/health` | `{status: "ok"}` |
| GET | `/regions/{code}` | Regionskonfiguration: `{code, currency, area_unit, required_fields: [...], optional_fields: [...], energy_classes: [...], legal_notes: {de,en,es}}` |

## Ergänzungen und Festlegungen (Backend, `apps/api`)

Das Backend setzt den Vertrag oben um. Folgende Punkte sind präzisiert bzw. ergänzt. Das OpenAPI-Schema liegt in `apps/api/openapi.json` (erzeugt mit `uv run python scripts/export_openapi.py`).

**Sperre.** `locked` = Status `downloaded`. Ein bezahltes, noch nicht heruntergeladenes Exposé (`purchased`) bleibt bearbeitbar. Alle schreibenden Endpunkte (PATCH, Dateien, source-pdf, location/analyze, texts/generate, DELETE) liefern bei `downloaded` `409 expose_locked`.

**Auth/CSRF.** Cookie `session`: httpOnly, SameSite=Lax, Secure in Produktion, 30 Tage, serverseitig in der DB. CSRF-Schutz ohne zusätzlichen Header: bei schreibenden Methoden wird der `Origin`-Header gegen `APP_BASE_URL`/`CORS_ORIGINS` geprüft (`403 csrf_origin_mismatch`). Das Frontend muss nichts Besonderes senden, Requests laufen same-origin über `/api`. Rate Limit auf register/login/forgot/reset: `429 rate_limited`. Passwort: 8 bis 128 Zeichen.

**Fehlerformat.** Validierungsfehler: `422 validation_error` mit `fields: {"password": "too_short" | "required" | "invalid" | "invalid_choice" | "too_small" | "too_large" | ...}`; verschachtelte Felder mit Punkt (`data.energy.class`). Weitere Codes: `unauthenticated` (401), `invalid_credentials` (401), `email_taken` (409), `invalid_reset_token` (400), `invalid_verification_token` (400), `expose_not_found` (404), `expose_locked` (409), `location_limit_reached` (429), `address_required` (422), `address_not_found` (Job-Fehler), `location_required` (422), `text_manually_edited` (409), `text_generation_limit_reached` (429), `payment_required` (402), `missing_required_fields` (422, mit `fields`), `already_purchased` (409), `already_subscribed` (409), `no_active_subscription` (409), `already_on_plan` (409), `payment_failed` (402), `billing_unavailable` (502), `plan_unavailable` (409), `expose_not_downloaded` (409), `file_too_large` (413), `unsupported_file_type` (422), `invalid_image` (422), `pdf_unreadable` (Job-Fehler), `invalid_signature` (400), `region_not_found` (404), `active_subscription` (409).

**field_sources / missing_required.** Schlüssel sind Feldnamen, verschachtelte Felder mit Punkt: `address.city`, `energy.class`, `energy.value` usw. Ein Feld mit `null` im PATCH wird geleert (Wert und Quelle entfallen). `missing_required` nutzt dieselben Schlüssel und kommt aus `GET /regions/{code}` (`required_fields`). `extra` zählt als ein Feld.

**Zahlung/Download.** `POST /exposes/{id}/checkout` und `POST /exposes/{id}/download` liefern `422 missing_required_fields`, solange Pflichtfelder fehlen. Download eines Entwurfs ohne Zahlung und ohne Kontingent: `402 payment_required`. Mit freiem Abo-Kontingent verbraucht `checkout` (`paid_with_plan: true`) bzw. ein direkter `download` genau eine Einheit. Kontingent ist monatlich (auch bei Jahresabo) und verfällt am Ende des jeweiligen Zeitraums. Rückleitung nach Stripe: `APP_BASE_URL` + `/{locale}/wizard/{expose_id}?step=6&checkout=success|cancel` bzw. `/{locale}/account/billing?checkout=success|cancel` (konfigurierbar, `CHECKOUT_*_PATH`).
`GET /billing/plans`: `amount` in Cent (netto, `null` = TBD); Jahrespreis = 10 x Monatspreis.

**Texte.** `POST /exposes/{id}/texts/generate` akzeptiert zusätzlich `force: true`; ohne `force` liefert ein manuell bearbeiteter Text `409 text_manually_edited`. `PATCH /exposes/{id}` mit `texts: {object|location: string|null}` setzt den Text manuell (`null` löscht). Maximal 10 Generierungen je Exposé und Art.

**Vorschau/Adresse verbergen.** `preview` und PDF verwenden bei `hide_address=true` keine Straße/Hausnummer, Koordinaten auf 2 Nachkommastellen gerundet, Einrichtungen ohne `lat`/`lng` (`null`). `GET /exposes/{id}` (Editor) liefert die vollen Daten.

**Zusätzliche Endpunkte.**
| Methode | Pfad | |
|---|---|---|
| GET | `/files/{file_id}` | Bild-Auslieferung (Session des Besitzers). Alle `url`-Felder zeigen hierauf |
| GET | `/profile/logo`, `/profile/photo` | Profilbilder (Session) |
| DELETE | `/account` | Konto samt Daten löschen (DSGVO), `409 active_subscription` bei laufendem Abo |
| GET | `/exposes/{id}/render-data?token=` | intern, nur für den PDF-Worker (kurzlebiges signiertes Token, nur beim Download erzeugt). Antwort wie `preview`, aber `watermark: false`. Die Frontend-Route `/render/{id}?token=...` ruft diesen Endpunkt auf und rendert ohne Wasserzeichen |
| GET | `/exposes/{id}/brand/{logo\|photo}?token=` | intern, Markenbilder für den Worker |
| GET | `/dev/stripe/checkout/{session}` | nur mit Fake-Stripe (kein `STRIPE_SECRET_KEY`): simuliert Zahlung/Abo und leitet zur Rückleitungs-URL weiter |

**Regionen.** `area_unit` ist `sqm` oder `sqft`. Zusätzlich `todo_legal_review: true` bei Regionen, deren Regeln nur Platzhalter sind (alle außer `DE`).

**Jobs.** `GET /jobs/{id}` liefert `error_code` bei `failed` (z. B. `pdf_unreadable`, `address_not_found`, `internal_error`). Ein fehlgeschlagener Lage-Job verbraucht keine der 2 Analysen.

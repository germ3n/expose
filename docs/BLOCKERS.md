# Release blockers

Status as of 2026-10-14. What stands between the current code and taking real customers.
Tick an item when it is done and verified on the live site.

## 1. Blockers (do not open to the public before these)

### 1.1 Company and tax (everything else depends on these)

- [ ] **Legal form of the company.** The legal texts say "Beyou Productions GbR, vertreten durch die Gesellschafter
      Berat Uzun [und WEITERE GESELLSCHAFTER]". The owner gave the company as "BeyoU Productions by Berat Uzun",
      which reads like a sole proprietorship (Einzelunternehmen). A GbR needs at least two partners. Confirm the form
      and the exact spelling, then fix all legal texts (`imprint`, `privacy`, `terms`, `withdrawal`, `dpa`, DE and EN).
      For a sole proprietorship, the imprint must name Berat Uzun in full.
- [ ] **Business registration, tax number and VAT ID** exist and match the imprint (`DE462191347`).
- [ ] **Small-business VAT rule (Kleinunternehmerregelung): decide with the tax advisor.** Prices are already shown
      gross including 19 % VAT, but `docs/TODO.md` (B) still lists this as undecided. Prices, invoices and Stripe
      depend on the answer.
- [ ] **Invoices meet § 14 UStG.** Our own invoice PDF (`apps/api/app/services/invoice_pdf.py`) must show the full
      company name and address, the tax number or VAT ID, a sequential number, the date of supply, net, rate and tax.
      Check one invoice once the company data is set.
- [ ] **Business bank account** linked to Stripe for payouts.

### 1.2 Legal texts and consumer law

- [ ] **Legal pages are drafts.** Impressum, Datenschutz, AGB, Widerruf and AVV (`dpa`) show draft texts under a
      "not finished" notice (Markdown in `apps/web/content/legal/{de,en}/`, rendered by
      `apps/web/app/[locale]/(marketing)/legal/[doc]/page.tsx`).
      Still needed: the remaining `[placeholders]` (see `docs/DSGVO.md` section 2), the data protection authority
      (company seat in Bavaria, so the Bayerisches Landesamt für Datenschutzaufsicht, Ansbach), then a legal review.
- [ ] **Customer DPA (AVV): record the acceptance.** The draft exists (`legal/{de,en}/dpa.md`) and is part of the AGB
      (§ 17), so it is concluded electronically together with the AGB (Art. 28(9) GDPR); no signature and no "are you
      a broker" question is needed, because the AVV applies only where the user is a controller. Missing: sign-up
      only shows "by registering you accept the AGB" and stores nothing. Store the acceptance in `consents`
      (kind `terms`, with the AGB/AVV version, time and e-mail), also for Google sign-in, and ask existing accounts
      once when the AGB change. Optional: a "Download AVV as PDF" link in the profile for customers who need it for
      their own records.
- [ ] **Withdrawal button (§ 356a BGB, in force since 2026-06-19).** Online contracts with consumers need a
      "Vertrag widerrufen" function, similar to the cancellation button (`/kuendigen`). Not built yet. Have the
      lawyer confirm when it applies (the right of withdrawal can expire after the waiver before payment).
- [ ] **Accessibility (BFSG, in force since 2025-06-28)** applies to online services sold to consumers. Micro
      enterprises (under 10 staff and at most EUR 2 million turnover) are exempt. Record the decision; without the
      exemption an accessibility statement and a WCAG check are needed.
- [ ] **Image and content rights.** No licence records for `stock_pics/` (33 photos) or for the photos in the example
      gallery (`apps/web/public/examples/`). `examples/` also holds what look like real third-party exposés
      ("Herzogenaurach, Wiesengrund.pdf", "Leipzig, Schwägrichenstr.pdf"). Everything shown publicly needs a
      documented right to use it, or must be replaced.
- [ ] **Trademark check** for the product name and the company name (DPMA, EUIPO) before the domain and branding are
      final.
- [ ] **Data protection contracts and documents** from `docs/DSGVO.md` sections 1.2 and 1.4: DPAs with Google Cloud,
      Anthropic, Stripe, the mail provider (and Cloudflare / Telegram if used), record of processing activities,
      breach procedure, process for data subject requests.
- [ ] **EU AI Act Art. 50(2):** the PDF has no machine-readable "AI-generated" marker. Have the exemption for
      broker-edited text confirmed, or add a marker (`docs/COMPLIANCE.md`).
- [x] **Prices and plan quotas.** Stripe prices are set up and checkout works (confirmed by the owner, 2026-10-12).
- [x] **Consent gaps** (code done 2026-10-12, verified locally in a browser; not yet on the live site).
  - Marketing pages, thumbnails and the dashboard never contact Google: sample exposés show the built-in stylized map.
  - Wizard: the Google map (interactive map in the location step, map image in the live preview and in the HTML
    export) loads only after the user clicks "Load Google map"; it can be switched off again there. The PDF always
    has the real map (rendered on our server).
  - Affiliate code: kept in memory for the visit and sent with the sign-up; the `ref` cookie is set only after the
    visitor accepts the cookie banner (the banner text names it), and removed on decline.
- [ ] **Privacy policy must list every cookie and service** (part of the legal texts): `session`, `oauth_state`,
      `NEXT_LOCALE`, `ref` (with consent), theme / analytics choice / map choice in localStorage, Google Analytics
      (with consent), Google Maps (with consent in the browser; always on our server for the PDF and the location
      analysis), Google sign-in, Stripe, the AI provider (property data and photos are sent to it), the support
      form, hashed IPs for the sign-up limit.

### 1.3 Accounts and services for live operation

- [ ] **Stripe live mode.** Activate the account with the company data; create the products and prices again in live
      mode (test price IDs do not exist there) and put the live IDs in the production config; create the live webhook
      endpoint and set its own `whsec_…`; configure the customer portal; live keys only in production, test keys
      locally.
- [ ] **Domain.** Move from `homepage.gs` to `expose-ai.app` (`APP_DOMAIN`, Terraform `domain`) before launch, not
      after: Google OAuth redirect, Stripe webhook, mail sender, Maps key restriction, cookies and Turnstile hostnames
      all depend on it.
- [ ] **Google sign-in.** Publish the OAuth consent screen to production and complete the brand / domain
      verification for the final domain.
- [ ] **Mail deliverability.** SPF, DKIM and DMARC for the sending domain (`docs/DEPLOY.md` lists SPF and DKIM only).
- [ ] **Two-factor sign-in** on Google Cloud, Stripe, GitHub and the mail provider (the AVV annex promises it).
- [x] **Monitoring and alerts** (availability, error rate, database connections), a budget alert for Google Cloud:
      `deploy/terraform/monitoring.tf`, to Telegram and `alert_email` (set up 2026-10-15).
- [ ] **Spending limit for the AI provider** (Anthropic console: monthly limit and usage notification).
- [ ] **Restore test** of the database backup.

## 2. Deploy steps still open

- [ ] Commit and deploy API and web (nothing since the 2026-10-12 session is deployed).
- [ ] Run the database migrations: `alembic upgrade head` (up to `0008`: affiliate columns, `support_messages`,
      `signup_events`, referral rewards, `consents`, `cancellations`).
- [ ] `terraform apply` for the load balancer redirect change (`deploy/terraform/lb.tf`).
- [x] Mail: verification mails arrive (confirmed by the owner, 2026-10-12). Not yet checked: that the support
      form's mail reaches a mailbox at `support@<domain>` (or set `SUPPORT_EMAIL`).

## 3. Verify right after deploying

These depend on production settings. If one is wrong, it fails for everyone.

- [ ] **`CORS_ORIGINS` / `APP_BASE_URL` contain the live origin.** State-changing requests without a matching
      `Origin` are refused (403 `csrf_origin_mismatch`). Test: register and save an exposé in the browser.
- [x] **`TRUSTED_PROXY_HOPS=2` yields the real client IP.** Verified 2026-10-15 on homepage.gs: 11th login per
      minute gets 429, a spoofed `X-Forwarded-For` does not reset it, a second network (phone) is not affected.
- [x] **One full pass with real services** (real AI model, Stripe test card): register, confirm the e-mail,
      upload a PDF or import a listing URL, generate the description with photos, pay, see the watermark disappear
      in the preview, download the PDF, export HTML.
- [x] Listing import against a real listing page of at least one portal that allows it (only immowelt's home page
      was fetched so far; ImmoScout24 blocks automated access by design).
- [ ] Google sign-in with a brand-new Google account, with and without a referral link.
- [ ] Web Docker build succeeds (the retry loop around `npm run build` has not been run yet).
- [x] The cookie banner now shows without `NEXT_PUBLIC_GA_ID` too, with separate switches for analytics, the `ref`
      cookie and Google Maps. Not yet clicked through in a browser.
- [x] Re-run the pentest checks for HP-02 (missing Origin) and HP-06 (text generation rate limit), see
      `docs/ATTACK.md`.
- [x] Rate limits ran on SQLite in tests only; watch the first real 429s on MySQL.
- [ ] One real payment in live mode with a real card (then refund it): checkout, webhook, invoice with the correct
      company data and VAT, waiver consent stored, confirmation mail.
- [x] `/kuendigen`: send a cancellation and check the confirmation mail and the `cancellations` row. Verified
      2026-10-15 on homepage.gs (ordinary and extraordinary, without subscription). The support copy arrives too.
      Still open: a test with an active subscription (end date in the mail, then resume).

## 4. Should be done soon, not blocking

- [ ] Guide `/de/ratgeber/expose-erstellen`: have the energy certificate section (§ 87 GEG) checked against the
      current law text. The note on "Baujahr der Wärmeerzeugung" is unverified.
- [ ] `deploy/deploy.sh` does not pass `NEXT_PUBLIC_APP_NAME`; the default brand name applies until it does.
- [ ] HTML export: re-measure the file size after the duplicate-stylesheet change.
- [ ] Affiliate programme tracks sign-ups and paying customers only. Commission, payout and terms are undecided.
- [x] Anonymous support messages are deleted after 12 months (`SUPPORT_RETENTION_DAYS`, see `docs/DSGVO.md` 5).
- [ ] CI: a GitHub workflow that runs the tests and `npm run i18n:check` (deploys are manual with `deploy/deploy.sh`).
- [ ] Separate Google Cloud projects for `dev` and `staging`.
- [ ] Business liability / cyber insurance (optional, owner's decision).
- [ ] `docs/COMPLIANCE.md` still names DE/EN/ES legal texts; Spanish was removed on 2026-10-14.

## 5. Can wait until after launch

- Real reviews, a named author, Organization logo and `sameAs` profiles (SEO audit).
- Off-site presence (the SEO/GEO audits found no brand mentions).
- Vendoring the font files into the repo so builds do not need Google at all.

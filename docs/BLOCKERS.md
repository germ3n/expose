# Release blockers

Status as of 2026-10-12. What stands between the current code and taking real customers.
Tick an item when it is done and verified on the live site.

## 1. Blockers (do not open to the public before these)

- [ ] **Legal pages are placeholders.** Impressum, Datenschutz, AGB and Widerruf render a placeholder notice
      (`apps/web/app/[locale]/(marketing)/legal/[doc]/page.tsx`, texts in `messages/*.json` under `legal`).
      A missing Impressum alone is grounds for an Abmahnung in Germany, and payments need terms and a privacy policy.
      Needs real texts from a lawyer or a generator, plus the company data.
- [ ] **Prices and plan quotas.** Plans are seeded with no price and no quota (`plans.price_month_cents`,
      `plans.monthly_quota` = NULL means "TBD"). Set them (`python -m app.cli set-plan ...`), create the Stripe
      prices and store `stripe_price_id_month` / `stripe_price_id_year`. Check the pricing section shows no "TBD".
- [ ] **Consent gaps.**
  - The landing page loads a Google Static Maps image for every visitor without consent (the visitor's IP goes to
    Google). Fix: self-host a pre-rendered map image.
  - Google Maps JavaScript in the wizard's location step (signed-in users): gate behind consent, or name it in the
    privacy policy with a legal basis.
  - The affiliate `ref` cookie (30 days, set on `/?ref=CODE`) is a tracking cookie: add it to the cookie banner
    or decide on a legal basis, and list it in the privacy policy.
  - The privacy policy must list every cookie and service: `session`, `oauth_state`, `NEXT_LOCALE`, `ref`,
    theme and consent choice in localStorage, Google Analytics, Google Maps, Google sign-in, Stripe, the AI provider
    (property data and photos are sent to it), the support form, hashed IPs for the sign-up limit.

## 2. Deploy steps still open

- [ ] Commit and deploy API and web (nothing from the 2026-10-12 session is deployed).
- [ ] Run the database migration: `alembic upgrade head` (revision `0006`: affiliate columns, `support_messages`,
      `signup_events`).
- [ ] `terraform apply` for the load balancer redirect change (`deploy/terraform/lb.tf`).
- [ ] Mail: `MAIL_BACKEND=smtp` with working SMTP, and a mailbox at `support@<domain>` (or set `SUPPORT_EMAIL`).
      Verification mails and the support form depend on it; sign-up is unusable without verification mails now that
      the API refuses unconfirmed accounts.

## 3. Verify right after deploying

These depend on production settings. If one is wrong, it fails for everyone.

- [ ] **`CORS_ORIGINS` / `APP_BASE_URL` contain the live origin.** State-changing requests without a matching
      `Origin` are refused (403 `csrf_origin_mismatch`). Test: register and save an exposé in the browser.
- [ ] **`TRUSTED_PROXY_HOPS=2` yields the real client IP.** Otherwise all visitors share one IP and sign-ups stop
      after 5 in 12 hours (and the support form after 5 per hour). Check a request log of `expose-api`, then confirm
      a second network is not affected.
- [ ] **One full pass with real services** (real AI model, Stripe test card): register, confirm the e-mail,
      upload a PDF or import a listing URL, generate the description with photos, pay, see the watermark disappear
      in the preview, download the PDF, export HTML.
- [ ] Listing import against a real listing page of at least one portal that allows it (only immowelt's home page
      was fetched so far; ImmoScout24 blocks automated access by design).
- [ ] Google sign-in with a brand-new Google account, with and without a referral link.
- [ ] Web Docker build succeeds (the retry loop around `npm run build` has not been run yet).
- [ ] Re-run the pentest checks for HP-02 (missing Origin) and HP-06 (text generation rate limit), see
      `docs/ATTACK.md`.
- [ ] Rate limits ran on SQLite in tests only; watch the first real 429s on MySQL.

## 4. Should be done soon, not blocking

- [ ] Guide `/de/ratgeber/expose-erstellen`: have the energy certificate section (§ 87 GEG) checked against the
      current law text. The note on "Baujahr der Wärmeerzeugung" is unverified.
- [ ] `deploy/deploy.sh` does not pass `NEXT_PUBLIC_APP_NAME`; the default brand name applies until it does.
- [ ] HTML export: re-measure the file size after the duplicate-stylesheet change.
- [ ] Affiliate programme tracks sign-ups and paying customers only. Commission, payout and terms are undecided.
- [ ] Anonymous support messages are kept forever; decide a retention period.

## 5. Can wait until after launch

- Real reviews, a named author, Organization logo and `sameAs` profiles (SEO audit).
- Off-site presence (the SEO/GEO audits found no brand mentions).
- Vendoring the font files into the repo so builds do not need Google at all.

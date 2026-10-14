# Privacy policy

> DRAFT, 14 October 2026, to be reviewed by a lawyer before publication. Translation of `../de/privacy.md`; the German version is binding. Items in [square brackets] must be filled in, [TODO: …] marks open points.

## 1. Controller

The controller for data processing on [DOMAIN] within the meaning of the General Data Protection Regulation (GDPR) is:

[COMPANY NAME WITH LEGAL FORM]
[ADDRESS]
E-mail: [PRIVACY E-MAIL]

[We have not appointed a data protection officer because we are not legally required to. / Data protection officer: NAME, CONTACT]

## 2. Overview

[SERVICE NAME] is a tool with which hosts of holiday rentals (businesses and private individuals) create a printed welcome book for their guests: with arrival details, Wi-Fi, house rules, tips for the area and photos. We process personal data only as far as necessary to operate the website, the account, the creation of welcome books, billing and the security of the service, or where you have consented. Your guests do not use the service; we process no data about them. We do not sell data and do not use your content to train AI models.

## 3. Visiting the website and hosting

When you visit the website, our hosting provider processes technically necessary data: IP address, date and time, requested address, amount of data transferred, status code, referrer and browser identifier. We need this data to deliver the website, fend off attacks (including limiting requests per IP address) and find errors. To limit sign-in, password and contact requests, our application stores, for at most two days, a non-reversible hash of the IP address formed with a secret key, not the address itself.

- Legal basis: Art. 6(1)(f) GDPR (legitimate interest in secure and stable operation).
- Retention: server logs are deleted after [30 days].
- Recipient: Google Cloud EMEA Limited, Ireland (Google Cloud Platform: servers, database, file storage, queue for background tasks, load balancer). The server location is Frankfurt am Main (region `europe-west3`). We also generate the PDF files of the welcome books there, on our own servers.

<!-- if:turnstile -->
### Protecting the forms against bots (Cloudflare Turnstile)

Sign-up, sign-in, password reset and the contact form are protected against automated requests (bots) by Cloudflare Turnstile. Turnstile is loaded only on the pages with these forms. When you submit, the service checks whether the request comes from a human. For this, Cloudflare processes your IP address, the browser identifier (user agent), technical characteristics of the encrypted connection (TLS fingerprint), and the key and address of our website, and reads information from your browser to do so. Cloudflare's persistent clearance cookie (`cf_clearance`, "pre-clearance") is switched off on our site. We receive only the result of the check from Cloudflare.

- Legal basis: Art. 6(1)(f) GDPR (protecting the service against abuse and spam); § 25(2) no. 2 TDDDG (strictly necessary for the service you requested). No consent is requested for this; the cookie notice points it out.
- Provider: Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA. For bot detection, Cloudflare processes the data on our behalf under its Data Processing Addendum. Where Cloudflare uses the same data to improve its bot detection, Cloudflare is itself the controller. Section 15 applies to the transfer to the USA.
- Retention at Cloudflare: only as long as needed for these purposes; Cloudflare does not state a fixed period.
<!-- endif -->

<!-- if:friendly -->
### Protecting the forms against bots (Friendly Captcha)

Sign-up, sign-in, password reset and the contact form are protected against automated requests (bots) by Friendly Captcha. Friendly Captcha is loaded only on the pages with these forms and works without cookies and without tracking: your browser solves a small computational puzzle in the background whose result is checked when you submit. Your IP address is sent to the service and processed there only for abuse prevention (rate limiting), in shortened or pseudonymised form. We receive only the result of the check.

- Legal basis: Art. 6(1)(f) GDPR (protecting the service against abuse and spam); § 25(2) no. 2 TDDDG (strictly necessary for the service you requested, no cookie access). No consent is requested for this; the cookie notice points it out.
- Provider: Friendly Captcha GmbH, Am Anger 3-5, 83671 Gmund am Tegernsee, Germany. The processing is carried out on our behalf under a data processing agreement on servers within the EU; no transfer to a third country takes place. [TODO: true only with the EU endpoint (`NEXT_PUBLIC_FRIENDLY_EU=true` / `FRIENDLY_CAPTCHA_EU=true`); without it the global endpoint is used, whose server location must be checked.]
- Retention: only as long as needed for abuse prevention.
<!-- endif -->

## 4. Registration and account

For an account we process: e-mail address, password (as a hash only), chosen language and region, and the times of registration, e-mail confirmation and last sign-in. For signed-in sessions we store a session identifier, its expiry time and the browser identifier.

To prevent abuse of the free welcome book, we store at registration a non-reversible hash of your IP address formed with a secret key. We do not store the IP address itself for this. The hash is no longer used after [12 hours] and is deleted at the next check.

- Legal basis: Art. 6(1)(b) GDPR (contract); for the IP hash Art. 6(1)(f) GDPR (protection against abuse).
- Retention: until the account is deleted, see section 16.

## 5. Sign-in with Google

You may optionally sign in with your Google account. Only when you click the button are you redirected to Google; no data is sent to Google before that. After you agree at Google, we receive your e-mail address, its verification status and your Google user identifier. We do not receive your Google password.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: Google Ireland Limited, Ireland.

<!-- if:facebook -->
### Sign-in with Facebook

You can also sign in with your Facebook account. Only after clicking the button are you redirected to Facebook; no data is sent to Meta before that, and no Facebook script is embedded on our pages. After you agree at Facebook, we receive your Facebook user identifier and the e-mail address confirmed there. We do not request any other profile data and do not receive your Facebook password. Meta learns that you are signing in with us and processes this as its own controller.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: Meta Platforms Ireland Limited, Ireland.
<!-- endif -->

<!-- if:apple -->
### Sign-in with Apple

You can likewise sign in with your Apple ID. Here too you are redirected to Apple only after clicking the button. We receive a user identifier and an e-mail address from Apple; if you choose "Hide My Email" at Apple, this is a relay address generated by Apple. We do not request your name and do not receive your Apple password.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: Apple Distribution International Ltd., Ireland.
<!-- endif -->

## 6. Host profile, welcome books and files

We process the content you store in the service:

- Host profile: company, name, phone, public e-mail address, website, address, legal notice text, logo, photo, colours and house style. These details appear on the contact page of the welcome book.
- Welcome books: details of the rental (name, type, address, number of guests, bedrooms and bathrooms), check-in and check-out times and instructions (these may contain door or key-box codes), Wi-Fi name and password, parking, emergency number, house rules, "good to know" items, up to 10 favourite places of your own with tips, texts, design settings, the coordinates of the rental and the results of the search for nearby places.
- Files: uploaded PDF documents (e.g. a house manual), photos of the rental and floor plans, pictures you take over from a PDF or a listing, and the generated PDF files.
- Processing log: which automatic steps (extraction, import, texts, nearby search) ran for a welcome book and whether they succeeded.

Files are kept in non-public storage and delivered to signed-in authorised users only via short-lived signed links. What appears in the printed or shared welcome book (e.g. access codes, Wi-Fi password, your phone number) is your decision; once downloaded, we have no influence on it.

**Import from a listing.** If you enter the address of a public listing, our server fetches that one page, reads its text and, if you wish, its images, and takes over up to [12] images as photos.

- Legal basis: Art. 6(1)(b) GDPR.
- Retention: until the welcome book or the account is deleted.

On personal data of third parties in your content, see section 20.

## 7. Processing with artificial intelligence

For three tasks we send content to an AI provider:

1. **Extracting an uploaded PDF and importing a listing:** the text of the document or of the listing page (up to 60,000 characters). Before sending, we automatically remove e-mail addresses, phone numbers and bank details (IBAN) from the text. Everything else in the text goes to the provider unchanged, including names and, if the document contains them, access codes or Wi-Fi passwords. For scanned PDFs without readable text we send images of the first [4] pages instead; we cannot remove anything automatically from images.
2. **Welcome message, neighbourhood guide and contact line:** the details of the rental, your name and company from the host profile, the names and distances of the nearby places found, your favourite places with tips and, for the welcome message, up to [8] downsized photos of the rental. We **never** send the Wi-Fi password, the check-in and check-out instructions or the emergency number for this. If you have chosen "Do not print the exact address", we leave out the street and house number.
3. **Design suggestions:** only general details without personal reference (type of rental, number of guests, town, language, brand colour, number of photos).

We instruct the model not to output names or contact details. The provider processes the data on our behalf and may not use it to train its models.

- Legal basis: Art. 6(1)(b) GDPR (you use these features by triggering them).
- Provider (one, depending on configuration): [Anthropic, PBC, 548 Market Street, San Francisco, CA 94104, USA or Anthropic Ireland, Limited, Ireland] [and/or OpenAI Ireland Limited, Ireland / OpenAI, L.L.C., USA]. [TODO: enter the provider and contracting party actually used (selectable in the code via `AI_PROVIDER`; the current production configuration uses Anthropic). Check that the contract (commercial terms and DPA) excludes training.] Processing takes place [in the USA]; on the transfer see section 15.
- Retention at the provider: [TODO: enter per contract, e.g. up to 30 days for abuse detection, or zero retention if agreed].
- AI-generated content is marked as such in the service; you can check and change it before use. No automated decisions about individuals are made.

## 8. Nearby search and maps (Google Maps Platform)

**On our server.** To look up the address, our servers send the address of the rental to the Google Maps Platform (Geocoding API) and then search for places nearby using the coordinates (Places API: groceries, food, transit, health, sights, nature, nightlife). For the map in the PDF, our PDF renderer loads a map image (Static Maps API) with the coordinates. Your IP address is not sent to Google in the process. Google processes these details under the Google Maps Platform terms [as a controller in its own right / TODO: check Google's role].

- Legal basis: Art. 6(1)(b) GDPR.

**In your browser, only with consent.** The interactive map in the "Neighbourhood" step and the map image in the preview and in the HTML export are loaded directly from Google. Google receives your IP address and browser data. This happens only after you have agreed in the cookie notice or via "Load Google map". Without consent you see a stylised map for which nothing is loaded from Google.

- Legal basis: Art. 6(1)(a) GDPR, § 25(1) TDDDG. Withdraw at any time via "Cookie settings" in the footer or directly at the map.
- Provider: Google Cloud EMEA Limited, Ireland; transfer to the USA possible, see section 15.

## 9. Payments

Payments are processed by Stripe. You enter payment data (e.g. card number) directly at Stripe; we do not receive or store it. We send Stripe your e-mail address and the order data. During checkout, Stripe collects your name, billing address and, if you provide it, your VAT number in order to calculate VAT and issue the invoice. We store the Stripe customer ID, orders, subscription status and invoices. Stripe processes part of the data as its own controller, for example for fraud prevention and to meet its own legal obligations.

- Legal basis: Art. 6(1)(b) GDPR; for keeping invoices Art. 6(1)(c) GDPR in conjunction with § 147 AO and § 257 HGB.
- Provider: Stripe Payments Europe, Limited, Ireland.
- Retention: invoices and accounting records [8 or 10 years] according to the statutory retention periods; in our systems they are deleted after 10 years (see section 16).

## 10. E-mails

We send e-mails needed for the service: confirmation of the e-mail address, password reset, notices about the end of a subscription and reminders before the account and content are deleted. We do not send advertising by e-mail without your separate consent.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: [E-MAIL PROVIDER, SEAT]. [TODO: the current configuration sends via Resend's SMTP server (`smtp.resend.com`); enter company details, server location and the basis for the transfer.]

## 11. Support form and contact

If you write to us via the support form or by e-mail, we process your name (optional), e-mail address, subject, message, language and, if you are signed in, the link to your account. To prevent abuse, the number of messages per IP address is limited.

- Legal basis: Art. 6(1)(b) GDPR for enquiries about a contract, otherwise Art. 6(1)(f) GDPR (answering enquiries).
- Retention: 12 months (365 days) after receipt of the message; messages linked to the account at the latest when the account is deleted.

## 12. Cookies and local storage

We set technically necessary entries without consent (§ 25(2) no. 2 TDDDG, Art. 6(1)(f) GDPR). All others only if you have agreed in the cookie notice (§ 25(1) TDDDG, Art. 6(1)(a) GDPR).

| Name | Type | Purpose | Duration | Consent |
|---|---|---|---|---|
| `session` | cookie | keeps you signed in | 30 days | no, necessary |
| `oauth_state` | cookie | secures sign-in with Google, Apple or Facebook | 10 minutes | no, necessary |
| `NEXT_LOCALE` | cookie | remembers the chosen language | [1 year] | no, necessary |
| `xp-analytics-consent`, `xp-referral-consent`, `xp-maps-consent` | local storage | remember your choice in the cookie notice and when you made it | 12 months, then we ask again | no, necessary |
| `theme` | local storage | remembers the light/dark appearance | until you delete it | no, necessary |
| `ref` | cookie | remembers the referral link you arrived through | 30 days | yes |
| `_ga`, `_ga_*` | cookie | Google Analytics | up to 2 years | yes |

You can change your choice at any time via "Cookie settings" in the footer.

## 13. Google Analytics

Only with your consent do we use Google Analytics 4 to understand how the website is used. Cookies are set and usage data (pages viewed, approximate location, device and browser data, truncated IP address) is sent to Google. Without consent the analytics script is not loaded. If you withdraw consent, we stop measuring and delete this website's Analytics cookies.

- Legal basis: Art. 6(1)(a) GDPR, § 25(1) TDDDG.
- Provider: Google Ireland Limited, Ireland.
- Retention at Google: [2 / 14 months per the Analytics setting].
<!-- Delete this section if Google Analytics is not used (no measurement id set). -->

## 14. Referral links

If you reach us through a referral link (`?ref=…`), we hold the code in your browser's memory for the duration of your visit and, if you register, store it with your account so the referral can be attributed. Only with your consent do we additionally store the code in a cookie for 30 days so that it also counts on a later visit. The referrer learns [only the number of referred registrations and paying customers, not their identity].

- Legal basis: Art. 6(1)(f) GDPR (attributing referrals); for the cookie Art. 6(1)(a) GDPR, § 25(1) TDDDG.

## 15. Recipients and transfers to third countries

We use the service providers named in sections 3 to 13. With providers that process data on our behalf, data processing agreements under Art. 28 GDPR are in place.

Some providers or their group companies are based in the USA (Google, Stripe, the AI provider [Anthropic / OpenAI], [Cloudflare], [e-mail provider]). In particular, the content we send to the AI provider (section 7) is processed [in the USA]. We base transfers there on the EU Commission's adequacy decision for the EU-US Data Privacy Framework where the recipient is certified, and otherwise on the EU Commission's standard contractual clauses (Art. 46(2)(c) GDPR). You can obtain a copy of the safeguards on request. [TODO: check and enter for each provider whether it is certified under the Data Privacy Framework or whether standard contractual clauses are agreed.]

For internal notifications about new registrations and payments we use the messenger Telegram (Telegram FZ-LLC, Dubai, United Arab Emirates). We send it only the internal identifier of the account, the type of sign-up or purchase and the payment amount, no names and no e-mail addresses. Legal basis: Art. 6(1)(f) GDPR (prompt knowledge of business events); basis for the transfer: [TODO: clarify standard contractual clauses or similar; there is no adequacy decision for the UAE].
<!-- Delete this paragraph if no Telegram notifications are set up (TELEGRAM_BOT_TOKEN not set). With TELEGRAM_SHOW_EMAIL=true the e-mail address would also be sent: adjust the text then. -->

Beyond that, we pass on data only where we are legally obliged to or where it is necessary to enforce claims.

## 16. Retention and deletion

- **Account with a subscription:** data stays stored while the subscription runs. 30 days after it ends, the account, welcome books and files are deleted. We notify you when the subscription ends and remind you again by e-mail 7 days before deletion.
- **Account without a subscription:** after 6 months without a sign-in we send a warning. If you do not sign in within 30 days, the account, welcome books and files are deleted.
- **Deletion by you:** you can delete individual welcome books and your whole account yourself at any time. A running subscription must be cancelled first.
- **Invoices and orders:** are kept for the statutory retention period but are no longer linked to an account after the account is deleted, and are deleted afterwards (in our systems after 10 years). We delete the customer record at Stripe (e-mail address, name, address) together with the account; Stripe keeps the issued invoices as required by law.
- **Support messages:** are deleted after 12 months.
- **Sessions:** expire after 30 days. E-mail confirmation links are valid for 48 hours, password reset links for 60 minutes.
- **Backups:** are overwritten after [7 days]. [TODO: check the retention of the Cloud SQL backups in the configuration.]

## 17. Your rights

You have the right of access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18), data portability (Art. 20) and to object to processing based on legitimate interests (Art. 21). You can withdraw consent at any time with effect for the future (Art. 7(3)).

Write to us at [PRIVACY E-MAIL]. We reply within one month. You can download a copy of your stored data yourself at any time as a JSON file in your profile under "Your data"; uploaded files are listed in it, and we provide the files themselves on request.

## 18. Right to lodge a complaint

You can lodge a complaint with a data protection supervisory authority (Art. 77 GDPR), for example the one responsible for us: [NAME AND ADDRESS OF THE STATE DATA PROTECTION AUTHORITY].

## 19. Obligation to provide data, automated decisions

An e-mail address is required for an account; without it we cannot provide the service. All other details are voluntary unless needed for the respective welcome book. No automated decision-making including profiling within the meaning of Art. 22 GDPR takes place.

## 20. Personal data of third parties in your content

Your content may contain data of other people, such as names and phone numbers of co-hosts, cleaners or neighbours, people in photos, or details in an uploaded house manual. You are responsible for this data and may include it only if you are entitled to. Where you use the service as a business, we process this data on your behalf under the data processing agreement (Art. 28 GDPR) that forms part of our terms. [TODO: have the allocation of roles for private hosts (consumers) checked.] Please remove data that is not needed for the welcome book before uploading.

## 21. Changes

We update this privacy policy when the service or the law changes. The version published here applies.

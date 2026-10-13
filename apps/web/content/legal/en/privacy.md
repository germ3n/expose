# Privacy policy

> DRAFT, 12 October 2026. Translation of `../de/privacy.md`; the German version is binding. Items in [square brackets] must be filled in.

## 1. Controller

The controller for data processing on [DOMAIN] within the meaning of the General Data Protection Regulation (GDPR) is:

[COMPANY NAME WITH LEGAL FORM]
[ADDRESS]
E-mail: [PRIVACY E-MAIL]

[We have not appointed a data protection officer, as we are not legally required to. / Data protection officer: NAME, CONTACT]

## 2. Overview

[SERVICE NAME] is a tool with which estate agents create property brochures. We process personal data only as far as needed to run the website, the account, brochure creation, billing and the security of the service, or where you have consented. We do not sell data and do not use your content to train AI models.

## 3. Visiting the website and hosting

When you visit the website, our hosting provider processes technically necessary data: IP address, date and time, requested address, amount of data transferred, status code, referrer and browser identifier. We need this data to deliver the website, fend off attacks (including limiting requests per IP address) and find errors. To limit sign-in, password and contact requests, our application stores, for at most two days, a non-reversible hash of the IP address formed with a secret key, not the address itself.

- Legal basis: Art. 6(1)(f) GDPR (legitimate interest in secure and stable operation).
- Retention: server logs are deleted after [30 days].
- Recipient: Google Cloud EMEA Limited, Ireland (Google Cloud Platform: servers, database, file storage, load balancer). The server location is Frankfurt am Main (region `europe-west3`).

<!-- if:turnstile -->
### Protecting the forms against bots (Cloudflare Turnstile)

Sign-up, password reset and the contact form are protected against automated requests (bots) by Cloudflare Turnstile. Turnstile is loaded only on the pages with these forms. When you submit, the service checks whether the request comes from a human. For this, Cloudflare processes your IP address, the browser identifier (user agent), technical characteristics of the encrypted connection (TLS fingerprint), and the key and address of our website, and reads information from your browser to do so. Cloudflare's persistent clearance cookie (`cf_clearance`, "pre-clearance") is switched off on our site. We receive only the result of the check from Cloudflare.

- Legal basis: Art. 6(1)(f) GDPR (protecting the service against abuse and spam); § 25(2) no. 2 TDDDG (strictly necessary for the service you requested). No consent is requested for this; the cookie notice points it out.
- Provider: Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA. For bot detection, Cloudflare processes the data on our behalf under its Data Processing Addendum. Where Cloudflare uses the same data to improve its bot detection, Cloudflare is itself the controller. Section 15 applies to the transfer to the USA.
- Retention at Cloudflare: only as long as needed for these purposes; Cloudflare does not state a fixed period.
<!-- endif -->

<!-- if:friendly -->
### Protecting the forms against bots (Friendly Captcha)

Sign-up, password reset and the contact form are protected against automated requests (bots) by Friendly Captcha. Friendly Captcha is loaded only on the pages with these forms and works without cookies and without tracking: your browser solves a small computational puzzle in the background whose result is checked when you submit. Your IP address is sent to the service and processed there only for abuse prevention (rate limiting), in shortened or pseudonymised form. We receive only the result of the check.

- Legal basis: Art. 6(1)(f) GDPR (protecting the service against abuse and spam); § 25(2) no. 2 TDDDG (strictly necessary for the service you requested, no cookie access). No consent is requested for this; the cookie notice points it out.
- Provider: Friendly Captcha GmbH, Am Anger 3-5, 83671 Gmund am Tegernsee, Germany. The processing is carried out on our behalf under a data processing agreement on servers within the EU; no transfer to a third country takes place.
- Retention: only as long as needed for abuse prevention.
<!-- endif -->

## 4. Registration and account

For an account we process: e-mail address, password (as a hash only), chosen language and region, and the times of registration, e-mail confirmation and last sign-in. For signed-in sessions we store a session identifier, its expiry time and the browser identifier.

To prevent abuse of the free brochure, we store at registration a non-reversible hash of your IP address formed with a secret key. We do not store the IP address itself for this. The hash is deleted after [12 hours].

- Legal basis: Art. 6(1)(b) GDPR (contract); for the IP hash Art. 6(1)(f) GDPR (protection against abuse).
- Retention: until the account is deleted, see section 16.

## 5. Sign-in with Google

You may optionally sign in with your Google account. Only when you click the button are you redirected to Google; no data is sent to Google before that. After you agree at Google, we receive your e-mail address, its verification status and your Google user identifier. We do not receive your Google password.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: Google Ireland Limited, Ireland.

<!-- if:facebook -->
### Sign-in with Facebook

You can also sign in with your Facebook account. Only after you click the button are you redirected to Facebook; no data is sent to Meta before that, and no Facebook script is embedded in our pages. After you agree at Facebook, we receive your Facebook user identifier and the e-mail address you confirmed there. We do not ask for further profile data and do not receive your Facebook password. In the process Meta learns that you sign in with us and processes this under its own responsibility.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: Meta Platforms Ireland Limited, Ireland.
<!-- endif -->

<!-- if:apple -->
### Sign-in with Apple

You can likewise sign in with your Apple ID. Here too you are only redirected to Apple after you click the button. We receive a user identifier and an e-mail address from Apple; if you choose "Hide My Email" at Apple, this is a relay address created by Apple. We do not ask for your name and do not receive your Apple password.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: Apple Distribution International Ltd., Ireland.
<!-- endif -->

## 6. Agent profile, brochures and files

We process the content you store in the service:

- Agent profile: company, name, phone, public e-mail address, website, address, legal notice text, logo, photo, colours and house style.
- Brochures: property data (e.g. address, price, areas, features), texts, design settings, coordinates of the property and results of the location analysis.
- Files: uploaded PDF documents, photos and floor plans, and the generated brochures.
- Processing log: which automatic steps (extraction, import, texts, location analysis) ran for a brochure and whether they succeeded.

Files are kept in non-public storage and are delivered only via short-lived signed links to signed-in, authorised users.

- Legal basis: Art. 6(1)(b) GDPR.
- Retention: until the brochure or the account is deleted.

For personal data of third parties in your content, see section 20.

## 7. Processing with artificial intelligence

To extract data from your documents, import listings and generate text and design suggestions, we send the content needed for this to an AI provider: property data, the text of uploaded PDF documents (for scanned documents, images of the pages), up to [8] photos of a brochure, and details from the agent profile as far as needed for the text. The provider processes the data on our behalf and may not use it to train its models. Before sending, we automatically remove e-mail addresses, phone numbers and bank details from the text and instruct the model not to output names or contact details. We cannot automatically remove names in the text or the content of images.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: [Anthropic, PBC, USA / Anthropic Ireland Limited, Ireland] [and/or OpenAI Ireland Limited, Ireland]. <!-- Enter the provider actually used; selectable in code via AI_PROVIDER. -->
- Retention at the provider: [per contract, e.g. up to 30 days for abuse detection].
- AI-generated content is marked in the service. No automated decisions about individuals are made.

## 8. Location analysis and maps (Google Maps Platform)

**On our server.** For address search, location analysis and the map in the PDF, our servers send the address or coordinates of the property to the Google Maps Platform (Geocoding, Places, Static Maps). Your IP address is not sent to Google in the process. Google processes these details as a controller in its own right under the Google Maps Platform terms.

- Legal basis: Art. 6(1)(b) GDPR.

**In your browser, only with consent.** The interactive map in the "Location" step and the map image in the preview and the HTML export are loaded directly from Google. Google receives your IP address and browser data. This happens only after you have agreed in the cookie notice or via "Load Google map". Without consent you see a stylised map for which nothing is loaded from Google.

- Legal basis: Art. 6(1)(a) GDPR, § 25(1) TDDDG. You can withdraw at any time via "Cookie settings" in the footer or directly at the map.
- Provider: Google Cloud EMEA Limited, Ireland.

## 9. Payments

Payments are handled by Stripe. You enter payment details (e.g. card number) directly at Stripe; we neither receive nor store them. We send Stripe your e-mail address and the order data, and store the Stripe customer number, orders, subscription status and invoices. Stripe processes some of the data under its own responsibility, for example for fraud prevention and to meet its own legal obligations.

- Legal basis: Art. 6(1)(b) GDPR; for keeping invoices Art. 6(1)(c) GDPR in conjunction with § 147 AO and § 257 HGB.
- Provider: Stripe Payments Europe, Limited, Ireland.
- Retention: invoices and accounting records [8 or 10 years] under the statutory retention periods.

## 10. E-mails

We send e-mails that are necessary for the service: e-mail confirmation, password reset, notices about subscription and payments, and reminders before the account and content are deleted. We do not send advertising by e-mail without your separate consent.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: [E-MAIL PROVIDER, SEAT].

## 11. Support form and contact

When you write to us via the support form or by e-mail, we process name (optional), e-mail address, topic, message, language and, if you are signed in, the link to your account. To protect against abuse, the number of messages per IP address is limited.

- Legal basis: Art. 6(1)(b) GDPR for enquiries about a contract, otherwise Art. 6(1)(f) GDPR (answering enquiries).
- Retention: 12 months after the message was received; messages linked to an account at the latest when the account is deleted.

## 12. Cookies and local storage

We set technically necessary entries without consent (§ 25(2) no. 2 TDDDG, Art. 6(1)(f) GDPR). All others only if you have agreed in the cookie notice (§ 25(1) TDDDG, Art. 6(1)(a) GDPR).

| Name | Type | Purpose | Duration | Consent |
|---|---|---|---|---|
| `session` | cookie | keeps you signed in | 30 days | no, necessary |
| `oauth_state` | cookie | secures sign-in with Google | 10 minutes | no, necessary |
| `NEXT_LOCALE` | cookie | remembers the chosen language | [1 year] | no, necessary |
| `xp-analytics-consent`, `xp-referral-consent`, `xp-maps-consent` | local storage | remember your choice in the cookie notice and when you made it | 12 months, then we ask again | no, necessary |
| [light/dark setting] | local storage | remembers the appearance | until you delete it | no, necessary |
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

Some providers or their group companies are based in the USA (Google, Stripe, [AI provider], [e-mail provider]). We base transfers there on the EU Commission's adequacy decision for the EU-US Data Privacy Framework where the recipient is certified, and otherwise on the EU Commission's standard contractual clauses (Art. 46(2)(c) GDPR). You can obtain a copy of the safeguards on request.

For internal notifications about new registrations and payments we use the messenger Telegram (Telegram FZ-LLC, Dubai, United Arab Emirates). We send it only the internal identifier of the account and the payment amount, no names and no e-mail addresses. Legal basis: Art. 6(1)(f) GDPR (prompt knowledge of business events); basis for the transfer: [standard contractual clauses / to be clarified].
<!-- Delete this paragraph if no Telegram notifications are set up (TELEGRAM_BOT_TOKEN not set). -->

Beyond that, we pass on data only where we are legally obliged to or where it is necessary to enforce claims.

## 16. Retention and deletion

- **Account with a subscription:** data stays stored while the subscription runs. 30 days after it ends, the account, brochures and files are deleted. We send a reminder by e-mail beforehand.
- **Account without a subscription:** after 6 months without a sign-in we send a warning. If you do not sign in within 30 days, the account, brochures and files are deleted.
- **Deletion by you:** you can delete individual brochures and your whole account yourself at any time. A running subscription must be cancelled first.
- **Invoices:** are kept for the statutory retention period but are no longer linked to an account after the account is deleted, and are deleted afterwards (in our systems after 10 years). We delete the customer record at Stripe (e-mail address, name, address) together with the account; Stripe keeps the issued invoices as required by law.
- **Sessions:** expire after 30 days. E-mail confirmation links are valid for 48 hours.
- **Backups:** are overwritten after [7 days].

## 17. Your rights

You have the right of access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18), data portability (Art. 20) and to object to processing based on legitimate interests (Art. 21). You can withdraw consent at any time with effect for the future (Art. 7(3)).

Write to us at [PRIVACY E-MAIL]. We reply within one month. You can download a copy of your stored data yourself at any time as a JSON file in your profile under “Your data”; we provide uploaded files on request.

## 18. Right to lodge a complaint

You can lodge a complaint with a data protection supervisory authority (Art. 77 GDPR), for example the one responsible for us: [NAME AND ADDRESS OF THE STATE DATA PROTECTION AUTHORITY].

## 19. Obligation to provide data, automated decisions

An e-mail address is required for an account; without it we cannot provide the service. All other details are voluntary unless needed for the respective brochure. No automated decision-making including profiling within the meaning of Art. 22 GDPR takes place.

## 20. Personal data of third parties in your content

Uploaded documents and photos may contain data of other people, such as owners or tenants. You as the agent are responsible for this data; we process it on your behalf under the data processing agreement (Art. 28 GDPR) that forms part of our terms. Please remove data that is not needed for the brochure before uploading.

## 21. Changes

We update this privacy policy when the service or the law changes. The version published here applies.

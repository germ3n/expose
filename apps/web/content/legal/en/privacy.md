# Privacy policy

> DRAFT, as of 14 October 2026. Have a lawyer review it before publication.

## 1. Controller

The controller for data processing on expose-ai.app within the meaning of the General Data Protection Regulation (GDPR) is:

Berat Uzun, Beyou Productions (sole proprietorship)
Richard-Wagner-Straße 53, 84478 Waldkraiburg, Germany
E-mail: info@be-you.pro, phone: +49 151 40902086

We have not appointed a data protection officer, as we are not legally required to do so.

## 2. Overview

exposé-ai.app is a tool with which estate agents and private sellers and landlords create property brochures. We process personal data only as far as necessary to run the website, the account, brochure creation, billing and the security of the service, or where you have given your consent. We do not sell data and do not use your content to train AI models.

## 3. Visiting the website and hosting

When you visit the website, our hosting provider processes technically necessary data: IP address, date and time, requested address, amount of data transferred, status code, referrer and browser identifier. We need this data to deliver the website, fend off attacks (including limiting requests per IP address) and find errors. To limit sign-in, password and contact requests, our application stores, for at most two days, a non-reversible hash of the IP address formed with a secret key, not the address itself.

- Legal basis: Art. 6(1)(f) GDPR (legitimate interest in secure and stable operation).
- Retention: server logs are deleted after 30 days.
- Recipient: Google Cloud EMEA Limited, Ireland (Google Cloud Platform: servers, database, file storage, load balancer). The server location is Frankfurt am Main (region `europe-west3`).

<!-- if:turnstile -->
### Protecting the forms against bots (Cloudflare Turnstile)

Registration, "Forgot password" and the contact form are protected against automated requests (bots) by Cloudflare Turnstile. Turnstile is loaded only on the pages with these forms. When you submit a form, the service checks whether the request comes from a human. For this purpose, Cloudflare processes your IP address, the browser identifier (user agent), technical characteristics of the encrypted connection (TLS fingerprint) and the identifier and address of our website, and reads information from your browser to do so. Cloudflare's persistent clearance cookie (`cf_clearance`, "pre-clearance") is switched off on our site. We receive only the result of the check from Cloudflare.

- Legal basis: Art. 6(1)(f) GDPR (protecting the service against abuse and spam); § 25(2) no. 2 TDDDG (strictly necessary for the service you have requested). No consent is requested for this; we point it out in the cookie notice.
- Provider: Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA. For bot detection, Cloudflare processes the data on our behalf under its Data Processing Addendum. Where Cloudflare uses the same data to improve its bot detection, Cloudflare is itself the controller for this. Section 16 applies to the transfer to the USA.
- Retention at Cloudflare: only as long as necessary for these purposes; Cloudflare does not state a fixed period.
<!-- endif -->

<!-- if:friendly -->
### Protecting the forms against bots (Friendly Captcha)

Registration, "Forgot password" and the contact form are protected against automated requests (bots) by Friendly Captcha. Friendly Captcha is loaded only on the pages with these forms and works without cookies and without tracking: your browser solves a small computational puzzle in the background, and the result is checked when you submit the form. In the process, your IP address is transmitted to the service and processed there only for abuse prevention (rate limiting), in shortened or pseudonymised form. We receive only the result of the check.

- Legal basis: Art. 6(1)(f) GDPR (protecting the service against abuse and spam); § 25(2) no. 2 TDDDG (strictly necessary for the service you have requested, no cookie access). No consent is requested for this; we point it out in the cookie notice.
- Provider: Friendly Captcha GmbH, Am Anger 3-5, 83671 Gmund am Tegernsee, Germany. The processing is carried out on our behalf under a data processing agreement on servers within the EU; no transfer to a third country takes place.
- Retention: only as long as necessary for abuse prevention.
<!-- endif -->

## 4. Registration and account

For an account, we process: e-mail address, password (as a hash only), chosen language and region, and the times of registration, e-mail confirmation and last sign-in. For signed-in sessions, we store a session identifier, its expiry time and the browser identifier.

To prevent abuse of the free brochure, we store at registration a non-reversible hash of your IP address formed with a secret key. We do not store the IP address itself for this. The hash is deleted after 12 hours.

- Legal basis: Art. 6(1)(b) GDPR (contract); for the IP hash, Art. 6(1)(f) GDPR (protection against abuse).
- Retention: until the account is deleted, see section 17.

## 5. Sign-in with Google

You may optionally sign in with your Google account. Only when you click the button are you redirected to Google; no data is sent to Google before that. After you give your consent at Google, we receive your e-mail address, its verification status and your Google user identifier. We do not receive your Google password.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: Google Ireland Limited, Ireland.

<!-- if:facebook -->
### Sign-in with Facebook

You can also sign in with your Facebook account. Only after you click the button are you redirected to Facebook; no data is sent to Meta before that, and no Facebook script is embedded in our pages. After you give your consent at Facebook, we receive your Facebook user identifier and the e-mail address you have confirmed there. We do not request any further profile data and do not receive your Facebook password. In the process, Meta learns that you are signing in with us and processes this under its own responsibility.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: Meta Platforms Ireland Limited, Ireland.
<!-- endif -->

<!-- if:apple -->
### Sign-in with Apple

You can likewise sign in with your Apple ID. Here too, you are redirected to Apple only after you click the button. We receive a user identifier and an e-mail address from Apple; if you choose "Hide My Email" at Apple, this is a relay address created by Apple. We do not request your name and do not receive your Apple password.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: Apple Distribution International Ltd., Ireland.
<!-- endif -->

## 6. Agent profile, brochures and files

We process the content you store in the service:

- Agent profile: company, name, phone, public e-mail address, website, address, legal notice text, logo, photo, colours and house style.
- Brochures: property data (e.g. address, price, floor areas, features), texts, design settings, coordinates of the property and results of the location analysis.
- Files: uploaded PDF documents, photos and floor plans, and the generated brochures.
- Processing log: which automatic steps (extraction, import, texts, location analysis) ran for a brochure and whether they succeeded.

Files are kept in non-public storage and are delivered only via short-lived signed links to signed-in, authorised users.

- Legal basis: Art. 6(1)(b) GDPR.
- Retention: until the brochure or the account is deleted.

For personal data of third parties in your content, see section 21.

## 7. Processing with artificial intelligence

To extract data from your documents, import listings and generate text and design suggestions, we send the content needed for this to an AI service provider: property data, the text of uploaded PDF documents (for scanned documents, images of the pages), up to 8 photos of a brochure and details from the agent profile as far as they are needed for the text. The provider processes the data on our behalf and may not use it to train its models. Before sending, we automatically remove e-mail addresses, phone numbers and bank details from the text and instruct the model not to output any names or contact details. We cannot automatically remove names in the text or the content of images.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: Anthropic Ireland, Limited, Dublin, Ireland; the processing is also carried out by its parent company Anthropic, PBC, San Francisco, USA (see section 16).
- Retention at the provider: inputs and outputs are deleted by the provider after no more than 30 days, unless they have to be kept longer because of a breach of its usage policies. <!-- Check against the contract concluded (Commercial Terms / DPA). -->
- AI-generated content is marked as such in the service. No automated decisions about individuals are made.

## 8. Location analysis and maps

The surroundings analysis and the maps use one of two providers, depending on our configuration: **Google Maps Platform** or **OpenStreetMap** (OpenStreetMap contributors, via the Nominatim, Overpass and tile services or a hosted equivalent). The attribution shown on the map tells you which one is active.

**On our server.** For the address search, the location analysis and the map in the PDF, our servers send the address or the coordinates of the property to the active provider (Google: Geocoding, Places and Static Maps; OpenStreetMap: Nominatim geocoding and Overpass place search). Your IP address is not sent to the provider in the process. The provider processes these details as a controller in its own right under its own terms.

- Legal basis: Art. 6(1)(b) GDPR.

**In your browser, only with consent.** The interactive map in the "Location" step and the map image in the preview and in the HTML export are loaded directly from the provider's servers (Google, or the tile provider — OpenStreetMap, MapTiler or Geoapify). In the process, the provider receives your IP address and browser data. This happens only after you have given your consent in the cookie notice or at the map. Without consent, you see a stylised map for which nothing is loaded externally.

- Legal basis: Art. 6(1)(a) GDPR, § 25(1) TDDDG. You can withdraw your consent at any time via "Cookie settings" in the footer or directly at the map.
- Providers: Google Cloud EMEA Limited, Ireland (Google Maps Platform); for OpenStreetMap-based maps, the OpenStreetMap Foundation (United Kingdom) and, where we use a hosted service, its operator (e.g. Geoapify GmbH, Germany, or MapTiler AG, Switzerland).

## 9. Payments

Payments are handled by Stripe. You enter payment details (e.g. card number) directly at Stripe; we neither receive nor store them. We send Stripe your e-mail address and the order data, and we store the Stripe customer number, orders, subscription status and invoices. Stripe processes some of the data under its own responsibility, for example for fraud prevention and to meet its own legal obligations.

- Legal basis: Art. 6(1)(b) GDPR; for keeping invoices, Art. 6(1)(c) GDPR in conjunction with § 147 AO and § 257 HGB.
- Provider: Stripe Payments Europe, Limited, Ireland.
- Retention: invoices and accounting records for 8 years in accordance with the statutory retention periods.

## 10. Orders, right of withdrawal and cancellation

**Consent before purchase.** Before you buy a brochure or take out a subscription, you declare by ticking a checkbox that we are to begin performance before the end of the withdrawal period. For this, we store your account identifier, your e-mail address, the item ordered, the exact wording of the declaration and the time, and after payment we send you an order confirmation by e-mail containing this declaration.

**Cancellation via "Cancel contracts here".** If you cancel via this page, we process your name, e-mail address, the details of the contract, the type of cancellation, the reason if given, and the time. If the e-mail address belongs to an account with a running subscription, we end it at the end of the paid period. You immediately receive an acknowledgement of receipt by e-mail. To protect against abuse, the number of cancellations per IP address is limited (hash of the IP address, see section 3).

- Legal basis: Art. 6(1)(b) and (c) GDPR (performance of the contract and statutory confirmation obligations, §§ 312f, 312k BGB); for keeping the records as evidence, Art. 6(1)(f) GDPR (evidence towards you in the event of a dispute).
- Retention: 4 years from the declaration, so that the three-year limitation period has safely expired. Until then, the records are kept even after the account is deleted, but are then no longer linked to an account.

## 11. E-mails

We send e-mails that are necessary for the service: confirmation of the e-mail address, password reset, order confirmations, acknowledgements of receipt of cancellations, notices about subscriptions and payments, and reminders before the account and content are deleted. We do not send advertising by e-mail without your separate consent.

If an e-mail cannot be sent because of a technical fault, we store it (recipient address, subject, content, error message) and retry sending it for up to 24 hours. Once it has been sent, it is deleted immediately. E-mails with a link that expires (password reset, e-mail confirmation) are not sent after the link has expired and are deleted. An e-mail that still could not be sent after 24 hours is kept for at most 30 days so that we can deliver it by hand or investigate the fault, and is deleted afterwards.

- Legal basis: Art. 6(1)(b) GDPR; for temporarily storing e-mails that could not be sent, also Art. 6(1)(f) GDPR (reliable delivery of the notices needed for the contract).
- Provider: Resend, Inc., San Francisco, USA (sending the e-mails on our behalf; see section 16).

## 12. Support form and contact

When you write to us via the support form or by e-mail, we process your name (optional), e-mail address, topic, message, language and, if you are signed in, the link to your account. To protect against abuse, the number of messages per IP address is limited.

- Legal basis: Art. 6(1)(b) GDPR for enquiries about a contract, otherwise Art. 6(1)(f) GDPR (answering enquiries).
- Retention: 12 months after the message was received; messages linked to an account at the latest when the account is deleted.

## 13. Cookies and local storage

We set technically necessary entries without consent (§ 25(2) no. 2 TDDDG, Art. 6(1)(f) GDPR). We set all others only if you have given your consent in the cookie notice (§ 25(1) TDDDG, Art. 6(1)(a) GDPR).

| Name | Type | Purpose | Duration | Consent |
|---|---|---|---|---|
| `session` | cookie | keeps you signed in | 30 days | no, necessary |
| `oauth_state` | cookie | secures sign-in with Google | 10 minutes | no, necessary |
| `NEXT_LOCALE` | cookie | remembers the chosen language | until the browser is closed | no, necessary |
| `xp-analytics-consent`, `xp-referral-consent`, `xp-maps-consent` | local storage | remember your choice in the cookie notice and when you made it | 12 months, after which we ask again | no, necessary |
| `theme` | local storage | remembers the light or dark appearance | until you delete it | no, necessary |
| `ref` | cookie | remembers the referral link through which you arrived | 30 days | yes |
| `invite` | cookie | remembers an invite link you opened, so its free plan is added once you are signed in with a confirmed address | until it is redeemed, at most 30 days and never past the invite's expiry | no, necessary |
| `_ga`, `_ga_*` | cookie | Google Analytics | up to 2 years | yes |

You can change your choice at any time via "Cookie settings" in the footer.

## 14. Google Analytics

Only with your consent do we use Google Analytics 4 to understand how the website is used. In the process, cookies are set and usage data (pages viewed, approximate location, device and browser data, truncated IP address) is sent to Google. Without consent, the analytics script is not loaded. If you withdraw your consent, we stop measuring and delete this website's Analytics cookies.

- Legal basis: Art. 6(1)(a) GDPR, § 25(1) TDDDG.
- Provider: Google Ireland Limited, Ireland.
- Retention at Google: usage data is deleted after 2 months. <!-- In Google Analytics, set data retention to 2 months; keep Google Signals switched off. -->

## 15. Referral links

If you reach us through a referral link (`?ref=…`), we hold the code in your browser's memory for the duration of your visit and, if you register, store it with your account so that the referral can be attributed. Only with your consent do we additionally store the code in a cookie for 30 days so that it also counts on a later visit. The referrer learns only the number of referred registrations and paying customers, not their identity.

- Legal basis: Art. 6(1)(f) GDPR (attributing referrals); for the cookie, Art. 6(1)(a) GDPR, § 25(1) TDDDG.

## 16. Recipients and transfers to third countries

We use the service providers named in sections 3 to 14. With service providers that process data on our behalf, we have concluded data processing agreements under Art. 28 GDPR.

Some service providers or their group companies are based in the USA (Google, Stripe, Anthropic, Resend). We base transfers there on the EU Commission's adequacy decision for the EU-US Data Privacy Framework where the recipient is certified, and otherwise on the EU Commission's standard contractual clauses (Art. 46(2)(c) GDPR). You can obtain a copy of the safeguards on request.

For internal notifications about new registrations, payments and redeemed invite links, we use the messenger Telegram. We do not send it any personal data, only the type of event and the amount, or for an invite link the plan and how often the link has been used.

Beyond that, we pass on data only where we are legally obliged to do so or where it is necessary to enforce claims.

## 17. Retention and deletion

- **Account with a subscription:** data remains stored as long as the subscription runs. One month (30 days) after it ends, the account, brochures and files are deleted. We send a reminder by e-mail beforehand.
- **Account without a subscription:** after 6 months without a sign-in, we send a warning. If you do not sign in within 30 days, the account, brochures and files are deleted.
- **Deletion by you:** you can delete individual brochures and your whole account yourself at any time. A running subscription must be cancelled first.
- **Invoices:** are kept for the statutory retention period, but are no longer linked to an account after the account is deleted, and are deleted afterwards (in our systems after 8 years). We delete the customer record at Stripe (e-mail address, name, address) together with the account; Stripe keeps the issued invoices as required by its legal obligations.
- **Records of orders and cancellations:** 4 years, see section 10.
- **E-mails that could not be sent:** until they are sent, at most 24 hours; after that at most 30 more days, see section 11.
- **Sessions:** expire after 30 days. E-mail confirmation links are valid for 48 hours.
- **Backups:** are overwritten after 7 days.

## 18. Your rights

You have the right of access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18), data portability (Art. 20) and to object to processing based on legitimate interests (Art. 21). You can withdraw any consent you have given at any time with effect for the future (Art. 7(3)).

To do so, write to us at info@be-you.pro. We reply within one month. You can download a copy of your stored data yourself at any time as a JSON file in your profile under "Your data"; we provide uploaded files on request.

## 19. Right to lodge a complaint

You can lodge a complaint with a data protection supervisory authority (Art. 77 GDPR), for example with the authority responsible for us: Bayerisches Landesamt für Datenschutzaufsicht (BayLDA) (Bavarian Data Protection Authority), Promenade 18, 91522 Ansbach, www.lda.bayern.de.

## 20. Obligation to provide data, automated decisions

An e-mail address is required for an account; without it, we cannot provide the service. All other details are voluntary unless they are needed for the respective brochure. No automated decision-making, including profiling, within the meaning of Art. 22 GDPR takes place.

## 21. Personal data of third parties in your content

Uploaded documents and photos may contain data of other people, such as owners or tenants. You are responsible for this data; we process it on your behalf under the [data processing agreement](/legal/dpa) (Art. 28 GDPR), which forms part of our terms and conditions. Please remove data that is not needed for the brochure before uploading.

## 22. Changes

We update this privacy policy when the service or the legal situation changes. The version published here at any given time applies.

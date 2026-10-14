# Privacy policy

> DRAFT, 14 October 2026, to be reviewed by a lawyer before publication. Translation of `../de/privacy.md`; the German version is binding. Items in [square brackets] must be filled in, [TODO: …] marks open points.

## 1. Controller

The controller for data processing on [DOMAIN] within the meaning of the General Data Protection Regulation (GDPR) is:

[COMPANY NAME WITH LEGAL FORM]
[ADDRESS]
E-mail: [PRIVACY E-MAIL]

[We have not appointed a data protection officer, as we are not legally required to do so. / Data protection officer: NAME, CONTACT]

## 2. Overview

[SERVICE NAME] is a tool with which travellers (private persons as well as businesses, such as travel agencies or tour guides who prepare a trip for their clients) create a personalised travel guide as a PDF: with day plans, places and map links, the area around the accommodation, bookings, key phrases, safety tips, a packing list, a budget split and photos.

We process personal data only to the extent necessary to operate the website, the account, the creation of travel guides, billing and the security of the service, or where you have consented. We do not sell data and do not use your content to train AI models.

For details of your dietary needs and mobility, which can be health data, special rules apply; see section 7.

## 3. Visiting the website and hosting

When you visit the website, our hosting provider processes technically necessary data: IP address, date and time, requested address, amount of data transferred, status code, referrer and browser identifier. We need this data to deliver the website, fend off attacks (including limiting requests per IP address) and find errors. To limit sign-in, password and contact requests, our application stores, for no more than two days, a non-reversible hash of the IP address computed with a secret key, not the address itself.

- Legal basis: Art. 6(1)(f) GDPR (legitimate interest in secure and stable operation).
- Retention: server logs are deleted after [30 days].
- Recipient: Google Cloud EMEA Limited, Ireland (Google Cloud Platform: servers, database, file storage, queue for background tasks, load balancer). The server location is Frankfurt am Main (region `europe-west3`). We also generate the PDF files of the travel guides there, on our own servers.

<!-- if:turnstile -->
### Protecting forms against bots (Cloudflare Turnstile)

Registration, sign-in, "forgot password" and the contact form are protected against automated requests (bots) by Cloudflare Turnstile. Turnstile is loaded only on the pages with these forms. On submission, the service checks whether the request comes from a human. To do so, Cloudflare processes your IP address, the browser identifier (user agent), technical characteristics of the encrypted connection (TLS fingerprint) and the identifier and address of our website, and reads information from your browser for this purpose. Cloudflare's persistent clearance cookie (`cf_clearance`, "pre-clearance") is switched off for our site. We receive only the result of the check from Cloudflare.

- Legal basis: Art. 6(1)(f) GDPR (protecting the service against abuse and spam); § 25(2) no. 2 TDDDG (strictly necessary for the service you requested). No consent is requested for this; we point it out in the cookie notice.
- Provider: Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA. For bot detection, Cloudflare processes the data on our behalf under its Data Processing Addendum. Insofar as Cloudflare uses the same data to improve its bot detection, Cloudflare is itself the controller. Section 16 applies to the transfer to the USA.
- Retention at Cloudflare: only as long as necessary for these purposes; Cloudflare does not state a fixed period.
<!-- endif -->

<!-- if:friendly -->
### Protecting forms against bots (Friendly Captcha)

Registration, sign-in, "forgot password" and the contact form are protected against automated requests (bots) by Friendly Captcha. Friendly Captcha is loaded only on the pages with these forms and works without cookies and without tracking: your browser solves a small computational puzzle in the background, and the result is checked on submission. Your IP address is transmitted to the service and processed there in shortened or pseudonymised form solely to prevent abuse (rate limiting). We receive only the result of the check.

- Legal basis: Art. 6(1)(f) GDPR (protecting the service against abuse and spam); § 25(2) no. 2 TDDDG (strictly necessary for the service you requested, no cookie access). No consent is requested for this; we point it out in the cookie notice.
- Provider: Friendly Captcha GmbH, Am Anger 3-5, 83671 Gmund am Tegernsee, Germany. Processing takes place on our behalf under a data processing agreement on servers within the EU; there is no transfer to a third country. [TODO: this applies only with the EU endpoint (`NEXT_PUBLIC_FRIENDLY_EU=true` / `FRIENDLY_CAPTCHA_EU=true`); without this setting the global endpoint is used, whose server location must be checked.]
- Retention: only as long as necessary to prevent abuse.
<!-- endif -->

## 4. Registration and account

For an account we process: e-mail address, password (as a hash only), chosen language and region, time of registration, of e-mail confirmation and of the last sign-in. For signed-in sessions we store a session identifier, its expiry time and the browser identifier.

To prevent abuse of the free travel guide, we store at registration a non-reversible hash of your IP address computed with a secret key. We do not store the IP address itself. The hash is no longer used after [12 hours] and is deleted at the next check.

- Legal basis: Art. 6(1)(b) GDPR (contract); for the IP hash Art. 6(1)(f) GDPR (protection against abuse).
- Retention: until the account is deleted, see section 17.

## 5. Sign-in with Google

You can optionally sign in with your Google account. Only when you click the button are you redirected to Google; no data is transferred to Google before that. After you consent at Google, we receive your e-mail address, its verification status and your Google user ID. We do not receive your Google password.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: Google Ireland Limited, Ireland.

<!-- if:facebook -->
### Sign-in with Facebook

You can also sign in with your Facebook account. Only after you click the button are you redirected to Facebook; no data is transferred to Meta before that, and no Facebook script is embedded on our pages. After you consent at Facebook, we receive your Facebook user ID and the e-mail address verified there. We do not request any other profile data, and we do not receive your Facebook password. Meta learns that you are signing in with us and processes this under its own responsibility.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: Meta Platforms Ireland Limited, Ireland.
<!-- endif -->

<!-- if:apple -->
### Sign-in with Apple

You can also sign in with your Apple ID. Here too, you are redirected to Apple only after clicking the button. We receive a user ID and an e-mail address from Apple; if you choose "Hide My Email" at Apple, this is a relay address generated by Apple. We do not request your name, and we do not receive your Apple password.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: Apple Distribution International Ltd., Ireland.
<!-- endif -->

## 6. Profile, travel guides and files

We process the content you store in the service:

- Profile: company, name, phone, public e-mail address, website, address, legal notice text, logo, photo, colours and house style. These details appear on the contact page of the travel guide.
- Travel guides: title, destination, start date and number of days, number of travellers, travel style, pace, interests, budget and currency, name and address of the accommodation, its coordinates, bookings and reminders (e.g. flights, trains, check-in, tickets with a time slot, each with date and label), day plans, places, key phrases, safety tips, packing list, budget split, texts, design settings and the results of the area search. Dietary needs and mobility only with your explicit consent, see section 7.
- Files: uploaded PDF documents (e.g. booking confirmations, an itinerary or notes), pictures we take over from such a PDF at your request (up to [20]), photos (e.g. of the destination or the accommodation) and the generated PDF files.
- Processing log: which automatic steps (extraction, day plans, texts, area search) have run for a travel guide and whether they succeeded.

Files are kept in non-public storage and are delivered only to signed-in authorised users via short-lived signed links. What appears in the printed or shared travel guide (e.g. the address of your accommodation, your bookings, budget figures, your phone number) is your decision; with "Do not print the exact address" the guide shows only the town and an approximate area. After the download we have no further influence on it.

- Legal basis: Art. 6(1)(b) GDPR.
- Retention: until the travel guide or the account is deleted.

For personal data of other people in your content, such as fellow travellers, see section 21.

## 7. Dietary needs and mobility (special categories)

### 7.1 What we process and why

In the "The trip" step you can optionally state dietary needs (e.g. "vegetarian", "no nuts") and mobility (e.g. "no long climbs", "wheelchair access"). This information helps the AI suggest suitable restaurants, routes and day plans. It can reveal health data (e.g. allergies, coeliac disease, a disability) or religious beliefs (e.g. halal, kosher). These are special categories of personal data under Art. 9 GDPR.

We store this information and send it to the AI provider (section 8) **only if you have given your explicit consent** by ticking the separate checkbox below the fields. The checkbox is not pre-ticked. Without consent, our server discards the information and neither stores it nor sends it to the AI provider.

- The information is used only to create the day plans for this travel guide (section 8 no. 2).
- It is **never printed** in the travel guide (PDF, preview and HTML export) and is **not sent** for the introduction texts or the design suggestions (section 8 nos. 3 and 4).
- The AI provider may take it into account in the day plans, e.g. by suggesting step-free routes or vegetarian restaurants. Such suggestions do appear in the guide. Please check the day plans before you print or pass on the guide.

Please state only what matters for the trip (e.g. "no nuts" rather than a diagnosis).

- Legal basis: Art. 9(2)(a) GDPR in conjunction with Art. 6(1)(a) GDPR (explicit consent).
- Recipients: our hosting provider (section 3) and the AI provider (section 8), each as processor. The transfer to the AI provider in a third country is based on the safeguards described in section 16.
- Retention: as long as consent exists, at the latest until the travel guide or the account is deleted (section 17).
- Voluntary: the information is voluntary. Without it you can use all functions; the day plans simply do not take it into account.

[TODO: (1) The service currently stores only whether consent was given, not when. Store the time and the text of the consent so that it can be demonstrated (Art. 7(1) GDPR). (2) The consent checkbox speaks of "my details". If the information concerns fellow travellers (e.g. a child's allergy, a partner's wheelchair), they must consent themselves; point this out next to the fields and in the terms (§ 9). (3) When duplicating a travel guide, check whether the information and the consent are copied along. (4) Check whether a data protection impact assessment (Art. 35 GDPR) is required.]

### 7.2 Withdrawal

You can withdraw your consent at any time with effect for the future by unticking the checkbox in the "The trip" step. Our server then deletes the dietary and mobility information from the travel guide immediately. You can also write to us ([PRIVACY E-MAIL]). Withdrawal does not affect the lawfulness of processing carried out before it. Day plans already generated are not changed automatically; you can edit them or have them generated again. Once a travel guide is final after the first download (terms § 7), it can no longer be edited; in that case, write to us and we will delete the information.

## 8. Processing with artificial intelligence

We send content to an AI provider for four tasks:

1. **Extracting data from an uploaded PDF** (e.g. booking confirmations, an itinerary or notes): the text of the document (up to 30 pages or 60,000 characters). Before sending, we automatically remove e-mail addresses, phone numbers and bank details (IBAN) from the text. Everything else in the text goes to the provider unchanged, including names of travellers, booking numbers, flight numbers or seat numbers if the document contains them. For scanned PDFs without readable text, we instead send images of the first [4] pages; we cannot automatically remove anything from images. Please remove passport numbers, dates of birth and similar details before uploading. We do not extract dietary needs or mobility from documents.
2. **Day plans** (day plans, places, key phrases, safety tips, packing list, budget split): the details of the trip (title, destination, dates, number of days and travellers, travel style, pace, interests, budget, name of the accommodation, of the address only town and country, bookings and reminders) and, **only with your consent under section 7**, your dietary needs and mobility.
3. **Introduction, accommodation text and contact line:** the details of the trip (without the day plans and other results from no. 2 and **never dietary needs or mobility**), your name and company from the profile, the names and distances of the places found nearby and, for the introduction, up to [8] reduced-size photos. If you chose "Do not print the exact address", we omit street and house number.
4. **Design suggestions:** only general information without personal reference (destination, travel style, interests, language, brand colour, number of photos).

We instruct the model not to invent addresses, prices or opening hours. The provider processes the data on our behalf and may not use it to train its models.

- Legal basis: Art. 6(1)(b) GDPR (you use these functions by triggering them); for dietary needs and mobility Art. 9(2)(a) GDPR (section 7).
- Provider: OpenAI Ireland Limited, 1st Floor, The Liffey Trust Centre, 117-126 Sheriff Street Upper, Dublin 1, D01 YC43, Ireland; processing by OpenAI, L.L.C., USA, as sub-processor. [TODO: check the contracting party and the address. The code can alternatively use Anthropic (`AI_PROVIDER`); if it is used in production, name it here and in section 16. Check whether the contract (business terms and DPA) excludes training, and conclude the DPA.] Processing takes place [in the USA]; for the transfer see section 16.
- Retention at the provider: [TODO: enter per contract, e.g. up to 30 days for abuse detection, or zero data retention if agreed].
- AI-generated content is marked as such in the service; you can review and change it before use. No automated decision-making about persons takes place.

## 9. Area search and maps (Google Maps Platform)

**On our server.** For the address search, our servers send the address of the accommodation (or of the destination) to the Google Maps Platform (Geocoding API) and then use the coordinates to search for places nearby (Places API: sights, museums, restaurants, cafés and bakeries, parks, beaches and hiking areas, public transport, pharmacies and hospitals). For the map in the PDF, our PDF renderer loads a map image (Static Maps API) with the coordinates. Your IP address is not transmitted to Google in the process. Google processes this information under the Google Maps Platform terms [as an independent controller / TODO: check Google's role].

- Legal basis: Art. 6(1)(b) GDPR.

**In your browser, only with consent.** The interactive map in the "Stay & photos" step and the map image in the preview and in the HTML export are loaded directly from Google. Google receives your IP address and browser data in the process. This only happens once you have consented in the cookie notice or via "Load Google map". Without consent you see a stylised map for which nothing is loaded from Google.

- Legal basis: Art. 6(1)(a) GDPR, § 25(1) TDDDG. You can withdraw at any time via "Cookie settings" in the page footer or directly at the map.
- Provider: Google Cloud EMEA Limited, Ireland; transfer to the USA possible, see section 16.

**Map links in the travel guide.** For each place, the travel guide contains a link to a Google Maps search (place name and destination). Nothing is transmitted to Google until you or a reader of the guide opens such a link. Google Maps then opens and Google processes the search and your device data under its own responsibility (Google Ireland Limited, Ireland; [privacy policy](https://policies.google.com/privacy)).

## 10. Payments

Payments are handled by Stripe. You enter payment data (e.g. card number) directly with Stripe; we neither receive nor store it. We transmit your e-mail address and the order data to Stripe. During checkout, Stripe collects your name, your billing address and, if you provide it, your VAT identification number in order to calculate VAT and issue the invoice. We store the Stripe customer ID, orders, subscription status and invoices. Stripe processes part of the data under its own responsibility, for example for fraud prevention and to fulfil its own legal obligations. The content of your travel guides, in particular dietary needs and mobility, is not transmitted to Stripe.

- Legal basis: Art. 6(1)(b) GDPR; for keeping invoices Art. 6(1)(c) GDPR in conjunction with § 147 AO and § 257 HGB.
- Provider: Stripe Payments Europe, Limited, Ireland.
- Retention: invoices and accounting records [8 or 10 years] under the statutory retention periods; we delete them after 10 years (see section 17).

## 11. E-mails

We send e-mails that are necessary for the service: confirmation of the e-mail address, password reset, notices about the end of a subscription and reminders before the deletion of the account and content. We do not send advertising by e-mail without your separate consent.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: [E-MAIL SERVICE PROVIDER, REGISTERED OFFICE]. [TODO: The current configuration sends via Resend's SMTP server (`smtp.resend.com`); enter company details, server location and the basis for the transfer.]

## 12. Support form and contact

When you write to us via the support form or by e-mail, we process your name (optional), e-mail address, subject, message, language and, if you are signed in, the link to your account. To protect against abuse, the number of messages per IP address is limited.

- Legal basis: Art. 6(1)(b) GDPR for enquiries about a contract, otherwise Art. 6(1)(f) GDPR (answering enquiries).
- Retention: 12 months (365 days) after receipt of the message; messages linked to an account at the latest when the account is deleted.

## 13. Cookies and local storage

We set technically necessary entries without consent (§ 25(2) no. 2 TDDDG, Art. 6(1)(f) GDPR). All others only if you have consented in the cookie notice (§ 25(1) TDDDG, Art. 6(1)(a) GDPR).

| Name | Type | Purpose | Duration | Consent |
|---|---|---|---|---|
| `session` | cookie | keeps you signed in | 30 days | no, necessary |
| `oauth_state` | cookie | secures sign-in with Google, Apple or Facebook | 10 minutes | no, necessary |
| `NEXT_LOCALE` | cookie | remembers the chosen language | [1 year] | no, necessary |
| `xp-analytics-consent`, `xp-referral-consent`, `xp-maps-consent` | local storage | remember your choice in the cookie notice and when you made it | 12 months, then we ask again | no, necessary |
| `theme` | local storage | remembers light/dark display | until you delete it | no, necessary |
| `ref` | cookie | remembers the referral link you came through | 30 days | yes |
| `_ga`, `_ga_*` | cookie | Google Analytics | up to 2 years | yes |

You can change your choice at any time via "Cookie settings" in the page footer.

## 14. Google Analytics

Only with your consent do we use Google Analytics 4 to understand how the website is used. Cookies are set and usage data (pages visited, approximate location, device and browser data, shortened IP address) is transmitted to Google. Without consent, the analytics script is not loaded. If you withdraw consent, we stop measuring and delete this website's Analytics cookies. We do not transmit the content of your travel guides, in particular dietary needs and mobility, to Google Analytics.

- Legal basis: Art. 6(1)(a) GDPR, § 25(1) TDDDG.
- Provider: Google Ireland Limited, Ireland.
- Retention at Google: [2 / 14 months per the setting in Analytics].
<!-- Delete this section if Google Analytics is not used (no measurement ID set). -->

## 15. Referral links

If you come to us via a referral link (`?ref=…`), we keep the code in your browser's memory for the duration of your visit and, if you register, store it with your account so that the referral can be attributed. Only with your consent do we also store the code in a cookie for 30 days so that it still counts on a later visit. The referrer learns [only the number of registrations and paying customers referred, not their identity].

- Legal basis: Art. 6(1)(f) GDPR (attributing referrals); for the cookie Art. 6(1)(a) GDPR, § 25(1) TDDDG.

## 16. Recipients and transfers to third countries

We use the service providers named in sections 3 to 14. Data processing agreements under Art. 28 GDPR are in place with service providers that process data on our behalf.

Some service providers or their group companies are based in the USA (Google, Stripe, the AI provider OpenAI, [Cloudflare], [e-mail service provider]). In particular, the content we send to the AI provider (section 8), including dietary needs and mobility if you have consented (section 7), is processed [in the USA]. We base transfers there on the European Commission's adequacy decision for the EU-US Data Privacy Framework where the recipient is certified, and otherwise on the European Commission's standard contractual clauses (Art. 46(2)(c) GDPR). You can obtain a copy of the safeguards on request. [TODO: check and enter for each provider whether it is certified under the Data Privacy Framework or whether standard contractual clauses have been agreed. Check whether the consent text in the app should also mention the transfer to the USA.]

For internal notifications about new registrations and payments we use the messenger Telegram (Telegram FZ-LLC, Dubai, United Arab Emirates). We transmit there only the internal account ID, the type of sign-up or purchase and the payment amount, no names, no e-mail addresses and no content of travel guides. Legal basis: Art. 6(1)(f) GDPR (timely knowledge of business transactions); basis for the transfer: [TODO: clarify standard contractual clauses or similar; there is no adequacy decision for the UAE].
<!-- Delete this paragraph if no Telegram notifications are set up (TELEGRAM_BOT_TOKEN not set). With TELEGRAM_SHOW_EMAIL=true the e-mail address would also be transmitted: adjust the text then. -->

Beyond that, we only pass on data if we are legally obliged to or if it is necessary to enforce claims.

## 17. Retention and deletion

- **Account with a subscription:** data remains stored as long as the subscription runs. 30 days after it ends, the account, travel guides and files are deleted. We inform you when the subscription ends and remind you again by e-mail 7 days before deletion.
- **Account without a subscription:** after 6 months without sign-in we send a warning. If you do not sign in within 30 days, the account, travel guides and files are deleted.
- **Deletion by you:** you can delete individual travel guides and your entire account yourself at any time. A running subscription must be cancelled first.
- **Dietary needs and mobility:** are deleted as soon as you withdraw your consent (section 7.2), otherwise together with the travel guide or the account.
- **Invoices and orders:** remain stored for the statutory retention period but are no longer linked to an account after it is deleted, and are deleted afterwards (by us after 10 years). We delete the customer record at Stripe (e-mail address, name, address) together with the account; Stripe keeps the invoices issued as required by law.
- **Support messages:** are deleted after 12 months.
- **Counters for limiting requests:** are deleted after two days at the most.
- **Sessions:** expire after 30 days. E-mail confirmation links are valid for 48 hours, password reset links for 60 minutes.
- **Backups:** are overwritten after [7 days]. [TODO: check the retention of Cloud SQL backups in the configuration. Deleted dietary and mobility information remains in backups until they are overwritten.]

## 18. Your rights

You have the right of access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18), data portability (Art. 20) and to object to processing based on legitimate interests (Art. 21). You can withdraw consent at any time with effect for the future (Art. 7(3)), for dietary needs and mobility as described in section 7.2.

Write to us at [PRIVACY E-MAIL]. We will reply within one month. You can download a copy of your stored data yourself at any time as a JSON file in your profile under "Your data"; uploaded files are listed in it, and we provide the files themselves on request.

## 19. Right to lodge a complaint

You can lodge a complaint with a data protection supervisory authority (Art. 77 GDPR), for example the authority responsible for us: [NAME AND ADDRESS OF THE STATE DATA PROTECTION AUTHORITY].

## 20. Obligation to provide data, automated decisions

An e-mail address is required for an account; without it we cannot provide the service. All other information is voluntary unless it is needed for the respective travel guide; dietary needs and mobility are always voluntary (section 7). No automated decision-making including profiling within the meaning of Art. 22 GDPR takes place; the day plans are suggestions that you check yourself.

## 21. Personal data of third parties in your content

Your content may contain data of other people, such as the names of fellow travellers in booking confirmations, people in photos or the names of contact persons. You are responsible for this data; you may only include it if you are entitled to, and must inform the persons concerned yourself where required. Enter dietary needs or mobility of fellow travellers only if they have consented themselves (section 7). Insofar as you use the service as a business, for example as a travel agency for your clients, we process this data on your behalf under the data processing agreement (Art. 28 GDPR) that forms part of our terms. [TODO: legally review the allocation of roles for private users who plan a trip for family or friends (household exemption, Art. 2(2)(c) GDPR).] Please remove data that is not needed for the travel guide before uploading.

## 22. Changes

We adapt this privacy policy when the service or the legal situation changes. The version published here applies.

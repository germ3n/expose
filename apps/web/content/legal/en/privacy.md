# Privacy policy

> DRAFT, 14 October 2026, to be reviewed by a lawyer before publication. Translation of `../de/privacy.md`; the German version is binding. Items in [square brackets] must be filled in, [TODO: …] marks open points.

## 1. Controller

The controller for data processing on [DOMAIN] within the meaning of the General Data Protection Regulation (GDPR) is:

[COMPANY NAME WITH LEGAL FORM]
[ADDRESS]
E-mail: [PRIVACY E-MAIL]

[We have not appointed a data protection officer, as we are not legally required to do so. / Data protection officer: NAME, CONTACT]

A separate allocation of roles applies to the guest lists that organisers keep in the service; see section 7.

## 2. Overview

[SERVICE NAME] is a tool with which organisers (couples and other private persons as well as businesses, such as wedding and event planners) create a printed planning packet for a wedding, a celebration or another event: with the key facts, planning timeline, run-of-show, budget split, inquiries to vendors, the area around the venue, photos and a seating chart. Organisers can also keep a guest list and, with a subscription, send a guest link to their guests.

We process personal data only to the extent necessary to operate the website, the account, the creation of planning packets, the guest list and the RSVP page, billing and the security of the service, or where you have consented. We do not sell data and do not use your content or your guests' data to train AI models.

**Are you a guest who received a guest link?** The information relevant to you is in section 7.3.

## 3. Visiting the website and hosting

When you visit the website, our hosting provider processes technically necessary data: IP address, date and time, requested address, amount of data transferred, status code, referrer and browser identifier. We need this data to deliver the website, fend off attacks (including limiting requests per IP address) and find errors. To limit sign-in, password and contact requests, our application stores, for no more than two days, a non-reversible hash of the IP address computed with a secret key, not the address itself. The same maximum of two days applies to limiting answers on the RSVP page (section 7.2). [TODO: The RSVP page currently stores the IP address in plain text in the counter key (`services/guests.py`, `rsvp:<id>:<ip>`), not as a hash like the other limits (`security.ip_token`). Fix the code; until then the previous sentence is not accurate.]

- Legal basis: Art. 6(1)(f) GDPR (legitimate interest in secure and stable operation).
- Retention: server logs are deleted after [30 days].
- Recipient: Google Cloud EMEA Limited, Ireland (Google Cloud Platform: servers, database, file storage, queue for background tasks, load balancer). The server location is Frankfurt am Main (region `europe-west3`). We also generate the PDF files of the planning packets there, on our own servers.

<!-- if:turnstile -->
### Protecting forms against bots (Cloudflare Turnstile)

Registration, sign-in, "forgot password", the contact form and the RSVP page for guests are protected against automated requests (bots) by Cloudflare Turnstile. Turnstile is loaded only on the pages with these forms. On submission, the service checks whether the request comes from a human. To do so, Cloudflare processes your IP address, the browser identifier (user agent), technical characteristics of the encrypted connection (TLS fingerprint) and the identifier and address of our website, and reads information from your browser for this purpose. Cloudflare's persistent clearance cookie (`cf_clearance`, "pre-clearance") is switched off for our site. We receive only the result of the check from Cloudflare.

- Legal basis: Art. 6(1)(f) GDPR (protecting the service against abuse and spam); § 25(2) no. 2 TDDDG (strictly necessary for the service you requested). No consent is requested for this; we point it out in the cookie notice.
- Provider: Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA. For bot detection, Cloudflare processes the data on our behalf under its Data Processing Addendum. Insofar as Cloudflare uses the same data to improve its bot detection, Cloudflare is itself the controller. Section 16 applies to the transfer to the USA.
- Retention at Cloudflare: only as long as necessary for these purposes; Cloudflare does not state a fixed period.
<!-- endif -->

<!-- if:friendly -->
### Protecting forms against bots (Friendly Captcha)

Registration, sign-in, "forgot password", the contact form and the RSVP page for guests are protected against automated requests (bots) by Friendly Captcha. Friendly Captcha is loaded only on the pages with these forms and works without cookies and without tracking: your browser solves a small computational puzzle in the background, and the result is checked on submission. Your IP address is transmitted to the service and processed there in shortened or pseudonymised form solely to prevent abuse (rate limiting). We receive only the result of the check.

- Legal basis: Art. 6(1)(f) GDPR (protecting the service against abuse and spam); § 25(2) no. 2 TDDDG (strictly necessary for the service you requested, no cookie access). No consent is requested for this; we point it out in the cookie notice.
- Provider: Friendly Captcha GmbH, Am Anger 3-5, 83671 Gmund am Tegernsee, Germany. Processing takes place on our behalf under a data processing agreement on servers within the EU; there is no transfer to a third country. [TODO: this applies only with the EU endpoint (`NEXT_PUBLIC_FRIENDLY_EU=true` / `FRIENDLY_CAPTCHA_EU=true`); without this setting the global endpoint is used, whose server location must be checked.]
- Retention: only as long as necessary to prevent abuse.
<!-- endif -->

## 4. Registration and account

For an account we process: e-mail address, password (as a hash only), chosen language and region, time of registration, of e-mail confirmation and of the last sign-in. For signed-in sessions we store a session identifier, its expiry time and the browser identifier.

To prevent abuse of the free planning packet, we store at registration a non-reversible hash of your IP address computed with a secret key. We do not store the IP address itself. The hash is no longer used after [12 hours] and is deleted at the next check.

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

## 6. Organiser profile, planning packets and files

We process the content you store in the service:

- Organiser profile: company, name, phone, public e-mail address, website, address, legal notice text, logo, photo, colours and house style. These details appear on the contact page of the planning packet.
- Planning packets: name and type of the event, hosts or those celebrating (e.g. the names of the couple), date, start and end time, expected number of guests, budget and currency, style and wishes, name and address of the venue, table size, key dates, vendors wished for or booked (category, name, note), planning timeline, run-of-show, budget split, inquiry templates for vendors, texts, design settings, coordinates of the venue and the results of the area search.
- Files: uploaded PDF documents (e.g. a brief or an offer from the venue), pictures we take over from such a PDF at your request (up to [20]), photos (e.g. of the venue, or a moodboard), floor plans and the generated PDF files.
- Processing log: which automatic steps (extraction, planning, texts, area search) have run for a planning packet and whether they succeeded.

Files are kept in non-public storage and are delivered only to signed-in authorised users via short-lived signed links. What appears in the printed or shared planning packet (e.g. your guests' names in the seating chart, your phone number, budget figures) is your decision; after the download we have no further influence on it.

- Legal basis: Art. 6(1)(b) GDPR.
- Retention: until the planning packet or the account is deleted.

For the guest list see section 7, for other personal data of third parties in your content section 21.

## 7. Guest list and RSVP page

### 7.1 Guest list

For each planning packet you can keep a guest list (up to [1,000] entries per event). For each guest we process: name, e-mail address (optional), group (e.g. family, friends, colleagues), number of plus-ones, dietary information (e.g. vegetarian, allergies), RSVP status (pending, yes, no), a note, the origin of the entry (added by you or via the RSVP page) and the time of the last change.

We use the guest list for the overview in the service, for the seating chart and for counting seats and dietary needs. In the planning packet (PDF, preview and HTML export) the names of guests and their plus-ones appear in the seating chart, while dietary information appears **only as totals**, without names (e.g. "vegetarian (3)"). E-mail addresses and notes are never printed. The guest list remains editable after the first download of the planning packet; changes do not, however, appear in the PDF that has already been generated and stored. If you duplicate a planning packet, the guest list is copied along (the RSVP answers are reset to "pending").

We pass **no names, e-mail addresses or notes** from the guest list to the AI provider, only numbers and labels: the number of invited people, the number per group (with the group label you assigned) and the number of guests with dietary needs (never the needs themselves) (see section 8). Please therefore do not use names as group labels.

### 7.2 RSVP page (guest link)

With a subscription you can create a guest link for an event and pass it on to your guests. Anyone who opens the link sees the name and type of the event, the hosts, the date, the start time, the name of the venue and the town, but no data of other guests. The page is excluded from search engines.

On the page a guest enters: name, e-mail address (optional), whether they will attend, the number of plus-ones, dietary information (only when attending) and a message to the hosts (optional). The answer is added to the organiser's guest list. If the e-mail address or, without an e-mail address, the name matches an entry in the guest list, that entry is updated; otherwise a new entry is created. [TODO: Since matching also works by name alone, anyone who knows the link can overwrite another guest's answer by entering that guest's name. Review the matching and protection against overwriting (Art. 5(1)(f), Art. 32 GDPR).] We do not send e-mails to guests.

The page is protected by a bot check (section 3) and a limit on answers per IP address and event ([30] per hour). The organiser can switch the link off at any time; answers already given remain in the guest list. An existing link remains valid after the subscription ends until the organiser switches it off or the planning packet is deleted.

### 7.3 Information for guests

This information is for people whose data an organiser has added to their guest list or who have answered via the RSVP page (Art. 13 and 14 GDPR).

- **Controller** for your data in the guest list is the organiser who invited you or who keeps the guest list in the service (this may also be a commissioned wedding or event planner). The RSVP page names the hosts of the event, but not the account that keeps the list. [TODO: Check whether the RSVP page must name the controller with contact details (Art. 13(1)(a) GDPR), e.g. from the organiser profile.] We provide the service to the organiser and process your data [on their behalf (Art. 28 GDPR)]. [TODO: Clarify the allocation of roles. (1) Businesses as organisers (e.g. event planners): organiser is controller, we are processor; DPA required (see terms § 19). (2) Private persons (e.g. a couple): the household exemption (Art. 2(2)(c) GDPR) usually applies to them, so they are not controllers within the meaning of the GDPR; a data processing agreement with them is meaningless, and we might be the controller for our own processing (Recital 18). (3) For the RSVP page, which we design and operate and on which we collect the data directly from guests, joint controllership (Art. 26 GDPR) is also possible. Depending on the outcome, adjust this section, section 1 and the note on the RSVP page.]
- **Source of the data:** either the organiser entered you in the guest list themselves (name and, where applicable, e-mail address, group, plus-ones, dietary information, note), or you answered via the RSVP page.
- **Purposes:** planning of the event by the organiser, in particular an overview of acceptances and declines, the seating chart and catering.
- **Legal basis:** [Art. 6(1)(f) GDPR (the organiser's legitimate interest in planning their event); for information given via the RSVP page also Art. 6(1)(b) GDPR (handling the invitation at your request)]. For dietary information that reveals your health or religion, see 7.4. [TODO: Determine the legal bases once the roles are clarified.]
- **Recipients:** the organiser and, insofar as they pass on the planning packet, the people they show it to (in the seating chart only your name, without e-mail address). On our side: our hosting provider Google Cloud (section 3) and the provider of the bot check (section 3). The AI provider receives no names, only numbers and group labels, and of the dietary information only how many guests gave any (section 8).
- **Retention:** until the organiser deletes your entry, the planning packet or their account, at the latest with the automatic deletion of the account (section 17). There is currently no automatic deletion after the day of the event. [TODO: Set and implement a deletion period for guest data after the event date (storage limitation, Art. 5(1)(e) GDPR), e.g. [3] months after the day of the event.]
- **Your rights:** you have the rights listed in section 18. It is best to contact the organiser. You can also contact us ([PRIVACY E-MAIL]); we will then forward your request to the organiser [and support them in answering it]. You can change your answer on the RSVP page by answering again with the same name or the same e-mail address. You also have the right to lodge a complaint (section 19).
- **Obligation to provide data:** the information is voluntary. Your name is required for an answer via the RSVP page; you can leave all other fields empty.

[TODO: The note on the RSVP page (`messages/*.json`, `rsvp.privacy`, shown in `components/common/RsvpForm.tsx`) does not link to this privacy policy and says "It is not shared with anyone else." That is not accurate (hosting provider, bot check, aggregated information to the AI provider). Adjust the note and add a link to this section (anchor 7.3); the note should be visible before submitting and should name the organiser as controller. For guests whom the organiser enters themselves, the information duty under Art. 14 GDPR lies with the controller; offer organisers a template for this information in the service.]

### 7.4 Dietary information (special categories)

Dietary information can include health data (e.g. allergies, coeliac disease, diabetes) or indications of religious beliefs (e.g. halal, kosher). These are special categories of personal data under Art. 9 GDPR. We process this information only so that the organiser can plan the catering. It appears in the planning packet only as totals and without names; the AI provider only receives the number of guests who gave any such information, never the information itself. At small events an entry may nevertheless be attributable to one person.

Please state only what matters for the food (e.g. "no nuts" rather than a diagnosis).

- Legal basis: [Art. 9(2)(a) GDPR (explicit consent) for information that a guest provides themselves via the RSVP page.] The RSVP page asks for this separately with a consent checkbox that is not pre-ticked; without it the information is not stored. We store when consent was given. If the organiser later changes the entry themselves, it is no longer covered by the consent. [TODO: For information the organiser enters themselves, clarify the legal basis (household exemption for private persons; for businesses, guests' consent is usually required; the app points this out to the organiser). Check whether a data protection impact assessment (Art. 35 GDPR) is required.]
- Withdrawal: guests can withdraw consent at any time with effect for the future, by answering again on the RSVP page without this information (with the same e-mail address), or towards the organiser or us. The entry is then removed from the guest list. Declining removes it as well.

## 8. Processing with artificial intelligence

We send content to an AI provider for four tasks:

1. **Extracting data from an uploaded PDF** (e.g. a brief, an offer from the venue): the text of the document (up to 30 pages or 60,000 characters). Before sending, we automatically remove e-mail addresses, phone numbers and bank details (IBAN) from the text. Everything else in the text goes to the provider unchanged, including names (e.g. of those celebrating, of contact persons or, if contained in the document, of guests). For scanned PDFs without readable text, we instead send images of the first [4] pages; we cannot automatically remove anything from images.
2. **Planning** (planning timeline, run-of-show, budget split, inquiry templates): the details of the event (name, type, hosts, date, times, expected guests, budget, style, name of the venue, of the address only town and country, key dates, vendors with names and notes) and from the guest list only numbers, group labels and the number of guests with dietary needs (never the needs themselves), **never names, e-mail addresses or notes of guests** (see section 7).
3. **Introduction, venue text and contact line:** the details of the event (without the plan from no. 2), your name and company from the organiser profile, the names and distances of the places found nearby and, for the introduction, up to [8] reduced-size photos. If you chose "Do not print the exact address", we omit street and house number. We do not send any data from the guest list for this.
4. **Design suggestions:** only general information without personal reference (type of event, number of guests, style, town, language, brand colour, number of photos).

We instruct the model not to invent vendor names, prices or addresses. The provider processes the data on our behalf and may not use it to train its models.

- Legal basis: Art. 6(1)(b) GDPR (you use these functions by triggering them). For dietary information see section 7.4.
- Provider (one provider, depending on configuration): [Anthropic, PBC, 548 Market Street, San Francisco, CA 94104, USA or Anthropic Ireland, Limited, Ireland] [and/or OpenAI Ireland Limited, Ireland / OpenAI, L.L.C., USA]. [TODO: enter the provider and contracting party actually used (selectable in the code via `AI_PROVIDER`; the current production configuration uses Anthropic). Check whether the contract (commercial terms and DPA) excludes training.] Processing takes place [in the USA]; for the transfer see section 16.
- Retention at the provider: [TODO: enter per contract, e.g. up to 30 days for abuse detection, or zero retention if agreed].
- AI-generated content is marked as such in the service; you can review and change it before use. No automated decision-making about persons takes place.

## 9. Area search and maps (Google Maps Platform)

**On our server.** For the address search, our servers send the address of the venue to the Google Maps Platform (Geocoding API) and then use the coordinates to search for places nearby (Places API: accommodation for guests, florists, bakeries, hair and beauty, restaurants, public transport, parking). For the map in the PDF, our PDF renderer loads a map image (Static Maps API) with the coordinates. Your IP address is not transmitted to Google in the process. Google processes this information under the Google Maps Platform terms [as an independent controller / TODO: check Google's role].

- Legal basis: Art. 6(1)(b) GDPR.

**In your browser, only with consent.** The interactive map in the "Venue & photos" step and the map image in the preview and in the HTML export are loaded directly from Google. Google receives your IP address and browser data in the process. This only happens once you have consented in the cookie notice or via "Load Google map". Without consent you see a stylised map for which nothing is loaded from Google. The RSVP page for guests contains no map.

- Legal basis: Art. 6(1)(a) GDPR, § 25(1) TDDDG. You can withdraw at any time via "Cookie settings" in the page footer or directly at the map.
- Provider: Google Cloud EMEA Limited, Ireland; transfer to the USA possible, see section 16.

## 10. Payments

Payments are handled by Stripe. You enter payment data (e.g. card number) directly with Stripe; we neither receive nor store it. We transmit your e-mail address and the order data to Stripe. During checkout, Stripe collects your name, your billing address and, if you provide it, your VAT identification number in order to calculate VAT and issue the invoice. We store the Stripe customer ID, orders, subscription status and invoices. Stripe processes part of the data under its own responsibility, for example for fraud prevention and to fulfil its own legal obligations. Your guests' data is not transmitted to Stripe.

- Legal basis: Art. 6(1)(b) GDPR; for keeping invoices Art. 6(1)(c) GDPR in conjunction with § 147 AO and § 257 HGB.
- Provider: Stripe Payments Europe, Limited, Ireland.
- Retention: invoices and accounting records [8 or 10 years] under the statutory retention periods; we delete them after 10 years (see section 17).

## 11. E-mails

We send e-mails that are necessary for the service: confirmation of the e-mail address, password reset, notices about the end of a subscription and reminders before the deletion of the account and content. We do not send advertising by e-mail without your separate consent. We do not send e-mails to guests on your guest list.

- Legal basis: Art. 6(1)(b) GDPR.
- Provider: [E-MAIL SERVICE PROVIDER, REGISTERED OFFICE]. [TODO: The current configuration sends via Resend's SMTP server (`smtp.resend.com`); enter company details, server location and the basis for the transfer.]

## 12. Support form and contact

When you write to us via the support form or by e-mail, we process your name (optional), e-mail address, subject, message, language and, if you are signed in, the link to your account. To protect against abuse, the number of messages per IP address is limited.

- Legal basis: Art. 6(1)(b) GDPR for enquiries about a contract, otherwise Art. 6(1)(f) GDPR (answering enquiries).
- Retention: 12 months (365 days) after receipt of the message; messages linked to an account at the latest when the account is deleted.

## 13. Cookies and local storage

We set technically necessary entries without consent (§ 25(2) no. 2 TDDDG, Art. 6(1)(f) GDPR). All others only if you have consented in the cookie notice (§ 25(1) TDDDG, Art. 6(1)(a) GDPR). The cookie notice also appears on the RSVP page for guests.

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

Only with your consent do we use Google Analytics 4 to understand how the website is used. Cookies are set and usage data (pages visited, approximate location, device and browser data, shortened IP address) is transmitted to Google. Without consent, the analytics script is not loaded. If you withdraw consent, we stop measuring and delete this website's Analytics cookies. [TODO: Check whether Analytics should run on the RSVP page at all; the page address contains the access key of the guest link (`/rsvp/<token>`), which would thus be transmitted to Google. Recommendation: do not measure on this page, or shorten the path before sending.]

- Legal basis: Art. 6(1)(a) GDPR, § 25(1) TDDDG.
- Provider: Google Ireland Limited, Ireland.
- Retention at Google: [2 / 14 months per the setting in Analytics].
<!-- Delete this section if Google Analytics is not used (no measurement ID set). -->

## 15. Referral links

If you come to us via a referral link (`?ref=…`), we keep the code in your browser's memory for the duration of your visit and, if you register, store it with your account so that the referral can be attributed. Only with your consent do we also store the code in a cookie for 30 days so that it still counts on a later visit. The referrer learns [only the number of registrations and paying customers referred, not their identity].

- Legal basis: Art. 6(1)(f) GDPR (attributing referrals); for the cookie Art. 6(1)(a) GDPR, § 25(1) TDDDG.

## 16. Recipients and transfers to third countries

We use the service providers named in sections 3 to 14. Data processing agreements under Art. 28 GDPR are in place with service providers that process data on our behalf. [Insofar as we process guest data on behalf of an organiser, these service providers are our sub-processors.]

Some service providers or their group companies are based in the USA (Google, Stripe, the AI provider [Anthropic / OpenAI], [Cloudflare], [e-mail service provider]). In particular, the content we send to the AI provider (section 8) is processed [in the USA]. We base transfers there on the European Commission's adequacy decision for the EU-US Data Privacy Framework where the recipient is certified, and otherwise on the European Commission's standard contractual clauses (Art. 46(2)(c) GDPR). You can obtain a copy of the safeguards on request. [TODO: check and enter for each provider whether it is certified under the Data Privacy Framework or whether standard contractual clauses have been agreed.]

For internal notifications about new registrations and payments we use the messenger Telegram (Telegram FZ-LLC, Dubai, United Arab Emirates). We transmit there only the internal account ID, the type of sign-up or purchase and the payment amount, no names, no e-mail addresses and no guest data. Legal basis: Art. 6(1)(f) GDPR (timely knowledge of business transactions); basis for the transfer: [TODO: clarify standard contractual clauses or similar; there is no adequacy decision for the UAE].
<!-- Delete this paragraph if no Telegram notifications are set up (TELEGRAM_BOT_TOKEN not set). With TELEGRAM_SHOW_EMAIL=true the e-mail address would also be transmitted: adjust the text then. -->

Beyond that, we only pass on data if we are legally obliged to or if it is necessary to enforce claims.

## 17. Retention and deletion

- **Account with a subscription:** data remains stored as long as the subscription runs. 30 days after it ends, the account, planning packets, guest lists and files are deleted. We inform you when the subscription ends and remind you again by e-mail 7 days before deletion.
- **Account without a subscription:** after 6 months without sign-in we send a warning. If you do not sign in within 30 days, the account, planning packets, guest lists and files are deleted.
- **Deletion by you:** you can delete individual guests, individual planning packets (with their guest list) and your entire account yourself at any time. A running subscription must be cancelled first.
- **Guest lists:** are deleted together with the planning packet or the account. [TODO: see section 7.3, deletion period after the day of the event.]
- **Invoices and orders:** remain stored for the statutory retention period but are no longer linked to an account after it is deleted, and are deleted afterwards (by us after 10 years). We delete the customer record at Stripe (e-mail address, name, address) together with the account; Stripe keeps the invoices issued as required by law.
- **Support messages:** are deleted after 12 months.
- **Counters for limiting requests:** are deleted after two days at the most.
- **Sessions:** expire after 30 days. E-mail confirmation links are valid for 48 hours, password reset links for 60 minutes.
- **Backups:** are overwritten after [7 days]. [TODO: check the retention of Cloud SQL backups in the configuration.]

## 18. Your rights

You have the right of access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18), data portability (Art. 20) and to object to processing based on legitimate interests (Art. 21). You can withdraw consent at any time with effect for the future (Art. 7(3)).

Write to us at [PRIVACY E-MAIL]. We will reply within one month. You can download a copy of your stored data yourself at any time as a JSON file in your profile under "Your data"; uploaded files are listed in it, and we provide the files themselves on request. [TODO: The guest lists are currently not included in this file (`services/data_export.py`); add them or offer a separate export of the guest list.]

Guests, please address your rights to the organiser (see section 7.3).

## 19. Right to lodge a complaint

You can lodge a complaint with a data protection supervisory authority (Art. 77 GDPR), for example the authority responsible for us: [NAME AND ADDRESS OF THE STATE DATA PROTECTION AUTHORITY].

## 20. Obligation to provide data, automated decisions

An e-mail address is required for an account; without it we cannot provide the service. All other information is voluntary unless it is needed for the respective planning packet. No automated decision-making including profiling within the meaning of Art. 22 GDPR takes place; the seating chart is a suggestion that the organiser checks themselves.

## 21. Personal data of third parties in your content

Besides the guest list (section 7), your content may contain data of other people, such as the names of those celebrating, names of and notes on vendors and contact persons, people in photos or information in an uploaded document. You are responsible for this data; you may only include it if you are entitled to, and must inform the persons concerned yourself where required. Insofar as you use the service as a business, we process this data on your behalf under the data processing agreement (Art. 28 GDPR) that forms part of our terms. [TODO: legally review the allocation of roles for private organisers (consumers), see section 7.3.] Please remove data that is not needed for the planning packet before uploading.

## 22. Changes

We adapt this privacy policy when the service or the legal situation changes. The version published here applies.

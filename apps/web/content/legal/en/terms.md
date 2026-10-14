# Terms and conditions

> DRAFT, 14 October 2026, to be reviewed by a lawyer before publication. Translation of `../de/terms.md`; the German version is binding. Items in [square brackets] must be filled in, [TODO: …] marks open points.

## § 1 Scope and provider

1. These terms apply to all contracts between [COMPANY NAME], [ADDRESS] ("we") and the users of the platform [SERVICE NAME] at [DOMAIN] ("service").
2. The service is aimed at hosts of holiday rentals, both businesses (§ 14 BGB) and consumers (§ 13 BGB), for example private individuals who let their own flat or holiday home. Where a provision applies only to consumers or only to businesses, this is stated expressly. [TODO: check the distinction between private and business hosts; whether letting is "predominantly" a business activity depends on the individual case. When in doubt, apply the consumer rules.]
3. Conflicting terms of the user do not apply, even if we do not expressly object to them.

## § 2 Description of the service

1. With the service, users create a designed welcome book for their holiday rental as a print-ready PDF document (A4) and as an HTML file. The user enters the details of the rental (e.g. arrival, Wi-Fi, house rules, emergency number, favourite places), uploads a PDF (e.g. an existing house manual) or imports their own publicly accessible listing by its web address. The service extracts data from these, searches for nearby places from the address on request, generates text suggestions (welcome message, neighbourhood guide, contact line) and typesets the welcome book in a selectable design.
2. For data extraction and text suggestions we use artificial intelligence (AI) systems from third-party providers. For the nearby search and maps we use the Google Maps Platform.
3. We owe the provision of the service to the extent described on the website at the time. Printing and shipping printed copies are not part of the service. No particular letting success is owed.
4. The service is not legal advice. Whether further details or notices are required for the rental (e.g. registration numbers, fire safety or emergency notices, requirements of the booking platform) is for the user alone to check.
5. We may develop and change the service as long as the agreed core functions remain and the change is reasonable for the user.

## § 3 Registration and account

1. Use requires an account. Registration is by e-mail address and password or by signing in with Google<!-- if:apple -->, Apple<!-- endif --><!-- if:facebook -->, Facebook<!-- endif -->. The e-mail address must be confirmed.
2. The user must be of legal age and have full legal capacity. Their details must be correct and kept up to date.
3. Access credentials must be kept secret. The user informs us without delay if they suspect misuse of their account.
4. One account per person or company is permitted. Creating further accounts to use the free welcome book more than once is prohibited.

## § 4 Conclusion of contract

1. A free-of-charge user contract is concluded when registration is completed.
2. The presentation of prices and plans on the website is not a binding offer. The user makes a binding offer by completing the order via our payment provider Stripe with the payment button. Before that, they can check and correct their entries at any time. The contract is concluded when we confirm the order or unlock the service.
3. The contract languages are German, English and Spanish. We do not store the contract text separately for the user; the terms are available on the website at any time, orders and invoices in the account.
4. [TODO: ensure confirmation of the contract on a durable medium (§ 312f BGB). The service itself currently sends no order or payment confirmation by e-mail; check whether Stripe's receipts/invoice e-mails are switched on and contain what is needed, including the declarations under § 9 (2).]

## § 5 Prices, payment and invoices

1. The prices stated on the website at the time of the order apply. They are in euros and stated net, plus statutory VAT; the price of a single welcome book is currently €[30] net. Consumers are shown the total price including VAT before placing the order.
2. Payment is processed by Stripe and is due on conclusion of the contract; for subscriptions, in advance at the start of each billing period.
3. We provide invoices electronically in the account.
4. If a payment fails or is charged back, we may block the affected services until it is settled.

## § 6 Preview, free welcome book and single purchase

1. Drafts can be created free of charge and viewed in the browser. Until unlocked, the preview carries a watermark; a download is not possible.
2. Each account receives [1] free welcome book once. There is no entitlement to further free welcome books; the referral programme (§ 18) remains unaffected.
3. With a single purchase, one welcome book is unlocked for the stated one-off price. Once unlocked, the preview, the PDF and the HTML export are available without a watermark.

## § 7 Welcome book becomes final with the first download

1. A welcome book can only be edited until its PDF has been downloaded for the first time. With the first download it is final and can no longer be changed. We point this out expressly before purchase and before the download.
2. A final welcome book can still be viewed and downloaded as often as desired for as long as the account exists (§ 16).
3. "Duplicate" creates a copy as a new draft, for example when the Wi-Fi password or the house rules change. The copy counts as a new welcome book and must be unlocked separately.

## § 8 Subscriptions

1. Subscriptions are available in the plans described on the website, billed monthly or yearly. Each plan includes a monthly allowance of welcome books.
2. Unused welcome books expire at the end of each monthly period and are not carried over. This also applies to yearly billing.
3. The subscription renews for the chosen billing period unless it is cancelled.
4. The user can cancel the subscription in the account at any time with effect from the end of the current billing period. Until then, the plan and remaining allowance stay usable. There is no pro-rata refund for the current period. Statutory rights of consumers, in particular the right of withdrawal and mandatory termination rights, remain unaffected. [TODO: for consumers, check whether the cancellation button meets § 312k BGB (currently only in the signed-in account area); check maximum term and notice period of yearly subscriptions under § 309 no. 9 BGB.]
5. If the user moves to a higher plan, the new plan applies immediately: a new billing period begins on the day of the change, the full price of the new plan is charged at once and the allowance starts afresh. There is no credit for the old plan. Other changes (to a lower plan or to another billing interval) take effect at the start of the next billing period; until then the previous plan and its allowance apply, and there is no credit or additional charge. [TODO: check an upgrade without credit towards consumers for transparency and fairness.]
6. We may terminate the subscription with [30 days'] notice to the end of a billing period. The right of either party to terminate for good cause remains unaffected. Good cause for us includes in particular serious or repeated breaches of § 10.
7. We announce price changes for running subscriptions by e-mail at least [6 weeks] before they take effect. They apply from the next billing period after that notice period. The user can cancel before they take effect; we point this out in the announcement.

## § 9 Right of withdrawal for consumers

1. Consumers have a statutory right of withdrawal. Details are in the [withdrawal instructions](/legal/withdrawal). Businesses have no right of withdrawal.
2. When a single welcome book (digital content) is bought, the right of withdrawal expires early if the consumer has expressly agreed that we begin performance before the withdrawal period ends, has acknowledged that they thereby lose their right of withdrawal, and we have confirmed the contract to them on a durable medium (§ 356 (5) BGB). [TODO: the order process does not currently collect this consent and acknowledgement: Stripe Checkout at most asks for acceptance of the terms (`STRIPE_REQUIRE_TOS`, off by default, and only for single purchases). Without a separate declaration that must be actively ticked before payment (e.g. a checkbox, or `custom_text`/an own step before checkout), the right of withdrawal remains for 14 days, even after the download. The same applies to subscriptions (§ 356 (4) BGB).]

## § 10 User obligations and content

1. The user is responsible for all content they upload, enter or import (texts, photos, floor plans, documents, logos, details of the rental). They warrant that they hold the necessary rights, in particular to photos and texts of third parties (e.g. a photographer or a booking platform), and that the content infringes neither third-party rights nor the law.
2. Import by web address is permitted only for the user's own listings whose texts and images they are allowed to use. The terms of use of the respective portal must be observed.
3. The user is responsible for the details in the welcome book being correct and up to date, in particular emergency numbers, emergency instructions, house rules, check-in and check-out instructions and details of nearby places. They check them before the download and before every handover to guests.
4. Whether access codes, key-box codes, the Wi-Fi password or other confidential details are included in the welcome book is the user's decision alone. Printed or shared copies may be seen by third parties. The user ensures that codes are changed where necessary and outdated copies are replaced.
5. If the content contains personal data of third parties (e.g. names and phone numbers of co-hosts, cleaners or neighbours, people in photos), the user ensures that they are allowed to process it, pass it to us and publish it in the welcome book. Personal data that is not needed should be removed before uploading.
6. The following in particular are prohibited: unlawful or misleading content; circumventing watermarks, locks, allowances or technical limits; automated access that burdens the service beyond normal use; passing on access to third parties outside the user's own household or company.
7. The user indemnifies us against third-party claims based on a breach of these obligations for which the user is responsible, including reasonable legal defence costs.
8. Where there are concrete indications of a breach, we may block or remove content and temporarily suspend the account. We inform the user and take their legitimate interests into account.

## § 11 Rights of use

1. The rights to the user's content remain with the user. The user grants us the non-exclusive right, limited to the term of the contract, to store, process and technically reproduce the content as far as necessary to provide the service, including passing it to the service providers named in the privacy policy. We do not use the content to train AI models or for our own advertising.
2. For an unlocked welcome book, the user receives the non-exclusive right, unlimited in time and territory, to use, print, reproduce and hand it to guests for the respective rental, including commercially.
3. The software, the design templates and the brand of the service remain our property or that of our licensors. Templates may not be extracted from the welcome book and passed on as stand-alone templates.
4. Maps and data about the surroundings come from Google and are additionally subject to Google's terms of use.

## § 12 AI-generated content

1. Extracted data and text suggestions are generated automatically with AI and are marked as such in the service. They may be incorrect, incomplete or unsuitable for the rental; this also applies to details of nearby places, distances and opening hours.
2. The user checks all details and texts before use and corrects them where necessary. The user alone is responsible for statements in the welcome book towards guests and third parties.
3. We do not warrant that copyright arises in AI-generated texts or that they are unique.
4. [TODO: check whether transparency obligations under Art. 50 of the AI Act (EU) 2024/1689, in particular machine-readable marking of AI-generated text, apply to the service.]

## § 13 Availability

We aim for availability that is as uninterrupted as possible. No specific availability is promised. Restrictions may result from maintenance, security measures or disruptions at third-party providers (in particular AI, map and payment services). Where possible, we schedule planned maintenance for low-usage times.

## § 14 Rights in case of defects

1. For consumers, the statutory rights for defects in digital products apply (§§ 327 et seq. BGB).
2. Towards businesses: defects must be reported in text form without delay. We remedy defects within a reasonable period. Claims for defects become time-barred after one year; this does not apply in the cases of § 15 (1).

## § 15 Liability

1. We are liable without limitation for intent and gross negligence, for injury to life, body or health, under the German Product Liability Act, and to the extent of any guarantee we have given.
2. For slightly negligent breach of a material contractual obligation, our liability is limited to the foreseeable damage typical for the contract. Material obligations are those whose fulfilment makes proper performance of the contract possible in the first place and on whose observance the user may regularly rely.
3. Otherwise, liability for slight negligence is excluded.
4. Towards businesses, liability under (2) is limited per claim to [the fees paid by the user in the last twelve months, but at least € …].
5. The user is responsible for keeping their own copies of their content and of downloaded welcome books. In the event of data loss, we are liable only for the effort that would also have arisen had the user kept proper backups.
6. Paragraphs 1 to 5 also apply in favour of our legal representatives, employees and agents.

## § 16 Storage and deletion

1. While a subscription exists, welcome books and files remain stored. When the subscription ends, the account and content are deleted 30 days later. We send a reminder by e-mail beforehand.
2. Accounts without a subscription that nobody has signed in to for 6 months receive a warning by e-mail and are deleted 30 days later unless someone signs in before then.
3. The user can delete individual welcome books and their account themselves at any time. A running subscription must be cancelled before the account is deleted. Deletion permanently removes all welcome books and files; any remaining allowance and free welcome books are forfeited.
4. We keep invoices and booking data as required by statutory retention obligations.

## § 17 Data protection and data processing agreement

1. Information on the processing of personal data is in the [privacy policy](/legal/privacy).
2. Where the user has us process personal data of third parties through their content, we act as their processor. The [data processing agreement (DPA)], which forms part of these terms, applies to this. [TODO: draft and link the DPA; check whether it applies to private hosts.]

## § 18 Referral programme

1. Every user can create a personal referral link in their profile. If another person registers with us for the first time through this link, the registration is attributed to the referrer.
2. Where we grant a reward for referrals, it consists of additional free welcome books for the referrer and for the referred person. The number and the condition of the reward are stated in the profile under "Referral link"; the details shown at the time the condition is met apply. Depending on what is stated there, the reward is credited once the referred person has confirmed their e-mail address, or only once they have paid for a chargeable service for the first time.
3. The reward is granted only once per referred person. The number of referrals for which a referrer receives a reward may be limited; the limit is stated in the profile.
4. Free welcome books from the referral programme are redeemed like the free welcome book under § 6 (2), do not expire while the account exists, and are neither transferable nor payable in cash.
5. Self-referrals, registrations with sham or multiple accounts and other forms of abuse give no entitlement to a reward. In such cases we may refuse rewards, cancel welcome books already credited and suspend the accounts concerned.
6. The referrer learns only the number of registrations and paying customers that came through their link, not their identity. Anyone passing on a referral link may do so only to people who agree to it; unsolicited advertising (spam) is prohibited.
7. We may change or end the referral programme at any time with effect for the future. Welcome books already credited remain.

## § 19 Changes to these terms

1. We may change these terms with effect for the future if there is an objective reason (e.g. changes in the law, new features, closing gaps) and the change does not unreasonably disadvantage the user.
2. We announce changes by e-mail at least [6 weeks] before they take effect. If the user does not object in text form within this period, the changes are deemed accepted. We point out this consequence in the announcement. Changes to the main services or to prices are not covered by this provision. [TODO: have the deemed-acceptance clause checked for consumers (cf. German Federal Court of Justice, judgment of 27 April 2021, XI ZR 26/20).]

## § 20 Final provisions

1. The law of the Federal Republic of Germany applies, excluding the UN Convention on Contracts for the International Sale of Goods. Towards consumers this applies only insofar as it does not deprive them of the protection of mandatory provisions of the state in which they have their habitual residence.
2. If the user is a merchant, a legal entity under public law or a special fund under public law, the exclusive place of jurisdiction is [CITY OF COMPANY SEAT].
3. We are neither willing nor obliged to take part in dispute resolution proceedings before a consumer arbitration board.
4. The German version of these terms is authoritative. Translations are for convenience only.
5. Should a provision be invalid, the validity of the remaining provisions is unaffected.

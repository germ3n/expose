# Data processing agreement (DPA)

> DRAFT, as of 14 October 2026. Have a lawyer review it before publication.

This agreement under Art. 28 GDPR forms part of the [terms and conditions](/legal/terms) and applies between the user, insofar as the user has personal data of third parties processed in the service ("controller"), and Berat Uzun, Beyou Productions, Richard-Wagner-Straße 53, 84478 Waldkraiburg ("processor"). It applies only insofar as the user is the controller of this data within the meaning of the GDPR, and therefore not to purely personal or household use.

## § 1 Subject matter, duration, nature and purpose

1. The subject matter is the processing of personal data that the controller uploads, enters or imports into the service exposé-ai.app in order to create property brochures from it: storing, extracting data from documents, generating text suggestions, location analysis, designing, providing as PDF and HTML, and deleting.
2. The agreement applies for as long as the processor processes the controller's data and ends when that data is deleted (§ 16 of the terms and conditions).

## § 2 Types of data and data subjects

1. Types of data: property data and property addresses; names, addresses and other details in uploaded documents (e.g. land register extracts, energy performance certificates, declarations of division, tenancy agreements); photos in which people, name plates or vehicle registration plates may be recognisable; contact details of the controller and its staff in the brochure.
2. Data subjects: owners, sellers, landlords and tenants of the properties, neighbours and other persons shown in photos or named in documents, staff of the controller.
3. Special categories of personal data (Art. 9 GDPR) are not intended for the service. The controller does not upload such data.

## § 3 Instructions

1. The processor processes the data only on documented instructions from the controller, including with regard to transfers to third countries, unless it is required by law to carry out processing; in that case it informs the controller beforehand, unless the law prohibits this.
2. The instructions are conclusively set out in the terms and conditions, in this agreement and through the use of the functions of the service. The controller gives further instructions in text form to info@be-you.pro.
3. If the processor considers an instruction to be unlawful, it informs the controller without delay.

## § 4 Obligations of the processor

1. Persons who have access to the data are bound to confidentiality.
2. The processor takes the technical and organisational measures under Art. 32 GDPR described in the annex. It may develop them further as long as the level of protection does not decrease.
3. It assists the controller with appropriate measures in responding to requests from data subjects (Art. 12 to 23 GDPR) and in meeting the obligations under Art. 32 to 36 GDPR. If a data subject contacts the processor directly, it forwards the request to the controller.
4. It notifies the controller of a personal data breach without delay, where possible within 48 hours of becoming aware of it, with the information under Art. 33(3) GDPR insofar as it is available.
5. It does not use the data for its own purposes, in particular not to train AI models.

## § 5 Sub-processors

1. The controller consents to the use of the following sub-processors:

| Sub-processor | Service | Place of processing |
|---|---|---|
| Google Cloud EMEA Limited, Dublin, Ireland | Hosting, database, file storage | Frankfurt am Main, Germany |
| Anthropic Ireland, Limited, Dublin, Ireland (with Anthropic, PBC, USA) | Extracting data from documents, text and design suggestions (AI) | USA |

2. For the location analysis and the maps, the processor sends only the property address or the coordinates to the Google Maps Platform; Google processes them there as a controller in its own right under the Google Maps Platform terms.
3. The processor informs the controller by e-mail at least 4 weeks in advance of the engagement or replacement of a sub-processor. The controller may object within this period for an important reason relating to data protection; if no agreement is reached, the controller may terminate the agreement with effect from the date the change takes effect.
4. The processor contractually binds every sub-processor to a level of protection that corresponds to this agreement.

## § 6 Transfers to third countries

Processing outside the European Economic Area takes place only under the conditions of Art. 44 et seq. GDPR, in particular on the basis of the adequacy decision for the EU-US Data Privacy Framework where the recipient is certified, and otherwise on the basis of the EU Commission's standard contractual clauses.

## § 7 Evidence and audits

1. On request, the processor provides the controller with the information necessary to demonstrate compliance with this agreement.
2. The controller may carry out audits after giving notice within a reasonable period, during business hours and without disrupting operations, no more than once a year unless there is a specific reason. As a first step, written information and evidence from the sub-processors (e.g. certifications and audit reports) are sufficient.

## § 8 Deletion and return

1. The controller can delete and download brochures and files itself at any time. When the agreement ends, all data is deleted in accordance with § 16 of the terms and conditions; backups are overwritten after 7 days.
2. Statutory retention obligations of the processor (e.g. for invoices) remain unaffected; they do not concern any content of the controller.

## § 9 Liability and final provisions

1. Liability is governed by Art. 82 GDPR; otherwise the liability rules of the terms and conditions apply.
2. In the event of conflicts, this agreement takes precedence over the terms and conditions insofar as the protection of personal data is concerned.
3. Changes to this agreement are governed by § 19 of the terms and conditions.

## Annex: Technical and organisational measures (Art. 32 GDPR)

- **Confidentiality:** access to production systems only for the owner, with a personal account and two-factor sign-in; Google Cloud data centres with physical access control; user accounts with hashed passwords, sessions with secure cookies; files in non-public storage, delivered only via short-lived signed links to signed-in, authorised users; strict separation of data per account within the application.
- **Integrity:** transmission exclusively encrypted (TLS); changes to brochures only by the signed-in user; finalised brochures are write-protected.
- **Availability and resilience:** operation in the Google Cloud region Frankfurt; daily database backup with point-in-time recovery (7 days); rate limiting to prevent abuse.
- **Encryption:** data in the database and file storage is encrypted at rest at Google Cloud.
- **Data minimisation:** e-mail addresses, phone numbers and bank details are automatically removed from the text before it is sent to the AI service; only the address or coordinates are sent to the Google Maps Platform.
- **Deletion:** automatic deletion policy under § 16 of the terms and conditions; the user can delete individual brochures and the account at any time.
- **Review:** regular review of the measures, in particular when the service or the sub-processors change.
<!-- Check the measures against actual operations (set up two-factor sign-in for Google Cloud, Stripe and GitHub if not already done). -->

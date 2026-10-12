# Compliance review: GDPR and EU AI Act

> Superseded for GDPR by `docs/DSGVO.md` (2026-10-12), which lists what has been fixed since and what is still open.

Status as of 2026-10-12, commit `f632fbe`.

**Verdict: not compliant yet for an EU launch.** The engineering side is in good shape, but the legal documents are missing and there are a handful of code gaps.

Scope: a read of this repository only. Signed contracts, the production configuration and whether the site is live were not checked. This is informational, not legal advice; findings 1–3 and the Art. 50(2) question should go to a data protection lawyer before launch.

## GDPR findings

Severity: 🔴 High = direct violation risk, 🟡 Medium = gap that needs remediation, 🟢 Low = best-practice improvement.

| # | Severity | Article | Issue | Recommendation |
|---|---|---|---|---|
| 1 | 🔴 High | Art. 12–14 | Privacy policy, terms, imprint and withdrawal pages are placeholders (`apps/web/app/[locale]/(marketing)/legal/[doc]/page.tsx`), yet sign-up says "by registering you accept" them. | Write the real texts in DE/EN/ES before taking sign-ups. |
| 2 | 🔴 High | Art. 28, 44–49 | Exposé facts, source PDFs and up to 8 photos go to Anthropic or OpenAI; data also goes to Stripe, Google (Maps, Analytics, OAuth) and the mail provider. Nothing in the repo shows processor agreements or a transfer basis, and `docs/TODO.md` still lists them as open. | Sign DPAs with each vendor, record the US transfer mechanism, and list them in the privacy policy. |
| 3 | 🔴 High | Art. 28 | Source PDFs and photos can contain owner or tenant data. For that content the broker is the controller and we are the processor, but there is no DPA for customers. | Add a customer DPA to the terms. |
| 4 | 🟡 Medium | Art. 17 | Account deletion (`apps/api/app/services/cleanup.py`, `delete_account`) clears the database and files but leaves the Stripe customer record, which holds the email. | Delete or redact the Stripe customer where tax retention allows. |
| 5 | 🟡 Medium | Art. 5(1)(e) | Support messages from visitors who are not signed in (`SupportMessage`) are never deleted. | Add a retention period to the daily cleanup job. |
| 6 | 🟡 Medium | ePrivacy Art. 5(3) / §25 TDDDG | The affiliate `ref` cookie (30 days) is set in `apps/web/proxy.ts` without consent. It is not strictly necessary. | Put it behind the consent banner, or keep the code in the sign-up URL instead. |
| 7 | 🟡 Medium | Art. 6, 13 | Google Maps JS (`apps/web/lib/maps.ts`) and static map images (`apps/web/lib/expose/map.ts`) load in the wizard and preview with no notice, sending the user's IP to Google. | Disclose in the privacy policy; a click-to-load is the safer option. |
| 8 | 🟡 Medium | Art. 15, 20 | There is no data export or self-service access. | A manual process via support is acceptable at this size, but document it. |
| 9 | 🟡 Medium | Art. 30, 33–34 | No record of processing or breach procedure in the repo. | Write both; they are short documents at this scale. |
| 10 | 🟢 Low | Art. 17 | Deletion is refused while a subscription is active (`DELETE /account` in `apps/api/app/routers/auth.py`). | Explain this in the UI and policy, or cancel and delete in one step. |
| 11 | 🟢 Low | Art. 32 | `apps/api/var_api.log` (180k lines) and `apps/web/web_dev.log` are committed and pushed. No emails or keys were found in them. | Remove them from git and ignore them. |

### Already good

- Analytics loads only after opt-in, with equal accept/decline buttons and a way to withdraw (`apps/web/components/common/Analytics.tsx`).
- Inactive accounts are warned and then deleted automatically; invoices are kept but detached from the user (`apps/api/app/services/cleanup.py`).
- Session and reset tokens are stored hashed, and sign-up IPs are stored only as a keyed hash and purged after the window.
- Hosting defaults to Frankfurt (`europe-west3`), the storage bucket blocks public access, and cookies are secure in production.
- No special-category data is collected by design, and nothing in the product makes automated decisions about people (Art. 22 not engaged).

## EU AI Act

**Classification: limited risk.** We build an AI system on top of third-party models, so we are not a general-purpose model provider. Nothing matches a prohibited practice (Art. 5) or a high-risk area in Annex III.

| Requirement | Article | Status | Action |
|---|---|---|---|
| Tell users they are dealing with AI | Art. 50(1) | ✅ Met | AI-filled fields carry an "AI — please check" badge. |
| Machine-readable marking of AI-generated text | Art. 50(2) | 🟡 Partial | The exported PDF carries no marker. An exemption may apply because the broker reviews and edits the text; get this confirmed. The deadline for existing systems is given as 2 Dec 2026 by the review tooling; this date was not verified against the regulation. |
| Disclosure of published AI text | Art. 50(4) | ✅ Likely not applicable | Property ads are not public-interest news, and the broker has editorial control. |

## Priority order

1. Legal texts and company details (finding 1).
2. Vendor DPAs and transfer basis, plus the customer DPA (findings 2 and 3).
3. The code fixes (findings 4, 5, 6, 11).

## How this review was done

The repository was audited with the `gdpr-compliance` and `eu-ai-act` skills from the third-party `grc-skills` plugin marketplace. Those skills are one author's summary of the law; the recent rulings and dates they cite were not independently verified.

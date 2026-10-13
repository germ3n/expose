# End-to-end tests (Cypress)

```bash
cd apps/web
npm run e2e            # starts a throwaway stack, runs every spec in cypress/e2e, stops the stack
npm run e2e:open       # same stack, interactive runner
npm run e2e:examples   # builds the example brochures (see below)
npm run e2e:typecheck  # type-checks the specs
```

`cypress/stack.sh` starts the API on :8100 (SQLite, all integrations faked, no mail leaves the machine) and the web
app on :3100, both with their data in `cypress/.stack/`, and removes nothing of your normal dev setup. No real key
from `apps/api/.env` is used. It needs `apps/api/.venv` (`uv sync --extra render` in `apps/api`); with Chromium
for Playwright installed (`.venv/bin/playwright install chromium`) the PDFs are real, otherwise placeholders.
`E2E_BUILD=1 npm run e2e` tests a production build instead of the dev server (slower start, use it in CI).

## Against a deployed site

The same specs run against a deployment whose Stripe is in sandbox mode:

```bash
E2E_TEST_TOKEN=<token> CYPRESS_BASE_URL=https://homepage.gs npm run e2e:live
```

One-time setup: add `E2E_TEST_TOKEN = "<long random string>"` to `app_secrets` in `terraform.tfvars` and deploy.
With that secret set, the API (see `apps/api/app/e2e.py`):

- lifts the bot check (the tests also keep the Turnstile widget out of the browser), the sign-up limit and the auth rate limit for requests that carry the token,
- keeps mails to `@e2e.example.com` addresses instead of sending them, and lets the tests read the link,
- offers `/api/e2e/*` (mail link, free brochures, settle a sandbox checkout, delete test accounts), which only
  accept those addresses,
- prefixes Telegram messages about them with `[e2e test]` and sends nothing to the support inbox.

Without the secret all of this answers 404, and a live Stripe key switches it off regardless. **Remove the
secret before real customers sign up.** Each spec deletes the accounts it created; Stripe sandbox customers and
invoices of the payment tests stay. A run costs a few AI calls (one PDF import, one generated text).

The payment tests open a real sandbox checkout session and arrive on Stripe's hosted page, but that page does not
load in an automated browser (Stripe's bot protection). The session is therefore settled through
`/api/e2e/complete-checkout`, which feeds in what Stripe's webhooks would send; from there on (paid brochure,
invoice, plan allowance) everything is the deployed code. Not covered: Stripe's page itself and the delivery and
signature of the real webhooks. The example
generator is meant for the local stack (a deployment limits new brochures per account and hour).

## What is covered

| Spec | Covers |
|---|---|
| `marketing.cy.ts` | landing page in de/en/es, prices, legal pages, examples, 404, guest redirects, cookie banner, phone header and no sideways scrolling |
| `auth.cy.ts` | sign-up with e-mail confirmation (nothing can be created before), validation, sign-in/out, wrong password, password reset by mail |
| `wizard.cy.ts` | colours → design → data → photo → text → free download of the PDF → locked; PDF import; missing required fields block the purchase; no access to someone else's brochure |
| `billing.cy.ts` | second brochure is paid through the (fake) Stripe checkout and gets an invoice; no download without payment; plan subscription and its allowance |
| `account.cy.ts` | broker details appear in the brochure; dashboard search, duplicate, delete; data export; account deletion; support form |

Helpers live in `support/commands.ts` (`cy.signUp()`, `cy.createExpose()`, `cy.mailLink()`, …). Texts are taken
from `messages/en.json`, so a renamed label fails the spec that uses it.

## Example brochures

`npm run e2e:examples` builds the 24 properties of `fixtures/examples/properties.json` (16 German, 4 English,
4 Spanish; each with its own palette and design) and writes to `cypress/output/examples/`:

- `<slug>/brochure.pdf` and `<slug>/page-1.webp` … `page-4.webp` (1200 px wide)
- `examples.json`: title, city, price, design, colours, page count and file names per brochure

`EXAMPLES_OUT=public/examples npm run e2e:examples` writes into the website's public folder instead.

Photos: without your own, the four demo illustrations are used (`demo_photos: true` in the manifest). Put photos
you may publish into `fixtures/examples/photos/<slug>/` (or shared ones directly into `fixtures/examples/photos/`);
a file whose name starts with `floorplan` becomes the floor plan. Data and texts come from the fixture, not from
the AI, so the result is the same on every run.

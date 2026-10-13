import { apiHeaders, createdEmails } from "./commands";

// React reports hydration differences and aborted requests as uncaught errors; they are not what a spec is about.
Cypress.on("uncaught:exception", (err) => !/hydrat|Minified React error #4(18|23|25)|AbortError|NEXT_REDIRECT/i.test(err.message));

// The app's own requests (e.g. the sign-up form) carry the test token too, so the bot check and the per-address
// sign-up limit of a deployed API let a whole run through.
beforeEach(() => {
  cy.env(["E2E_TEST_TOKEN"], { log: false }).then(({ E2E_TEST_TOKEN }) => {
    if (!E2E_TEST_TOKEN) return;
    // our own API only: the token must never be attached to a request to someone else's server
    cy.intercept({ url: `${new URL(Cypress.config("baseUrl") as string).origin}/api/**`, middleware: true }, (req) => {
      req.headers["x-e2e-token"] = E2E_TEST_TOKEN as string;
    });
  });
});

// The bot-check widget is kept out of the test browser: its challenge crashes the Electron renderer, and it cannot
// be solved by a script anyway. The form then submits without a captcha token, which the API accepts from a request
// that carries the test token.
beforeEach(() => {
  cy.intercept("https://challenges.cloudflare.com/**", (req) => req.destroy());
});

// Leave nothing behind: the accounts of this spec go, with their brochures and files.
after(() => {
  if (!createdEmails.length) return;
  apiHeaders().then((headers) =>
    cy.request({ method: "POST", url: "/api/e2e/delete-accounts", body: { emails: createdEmails.splice(0) }, headers, failOnStatusCode: false }),
  );
});

import en from "../../messages/en.json";

/** UI texts of the English app, so a spec breaks when a label is renamed there, not silently. */
export const t = en;
export const PASSWORD = "e2e-password-1";

/** A complete German property: everything the DE rule set requires before a brochure can be downloaded. */
export const PROPERTY = {
  title: "Bright 3-room flat with balcony",
  property_type: "apartment",
  marketing_type: "sale",
  price: 489000,
  area_living: 92,
  rooms: 3,
  year_built: 1998,
  commission: "3.57 % incl. VAT",
  address: { street: "Lindenstraße", number: "12", zip: "10969", city: "Berlin" },
  energy: { certificate_type: "consumption", value: 92, carrier: "gas", class: "C" },
};

/** Repeats a request until its answer satisfies `ok` (for state that settles in the background). */
export function until<T>(get: () => Cypress.Chainable<T>, ok: (value: T) => boolean, left = 40): Cypress.Chainable<T> {
  return get().then((value) => {
    if (ok(value)) return cy.wrap(value, { log: false });
    if (!left) throw new Error("the expected state was never reached");
    return cy.wait(500, { log: false }).then(() => until(get, ok, left - 1));
  }) as Cypress.Chainable<T>;
}

export type Account = { email: string; password: string };
export type ExposeRef = { id: string };

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Request to the API through the web app's /api proxy, as the signed-in browser would send it. */
      api<T = unknown>(method: string, url: string, body?: unknown): Chainable<T>;
      /** Remembers "all optional cookies declined" for the pages visited next, so the banner stays away. */
      declineCookies(): Chainable<void>;
      /** Path of the newest verification / reset link mailed to this address. */
      mailLink(email: string, kind: "verify-email" | "reset-password"): Chainable<string>;
      /** New account through the API, signed in; e-mail confirmed unless `verified: false`. */
      signUp(opts?: { verified?: boolean; locale?: string }): Chainable<Account>;
      login(account: Account): Chainable<void>;
      /** Uploads a file of the machine running the tests to an exposé. */
      uploadFile(exposeId: string, file: string, kind?: "photo" | "floorplan"): Chainable<void>;
      /** Draft through the API. `complete` (default) fills every required field and adds a photo. */
      createExpose(opts?: { complete?: boolean; data?: Record<string, unknown> }): Chainable<ExposeRef>;
      /** Waits for a background job (text generation, extraction, location analysis). */
      waitForJob(jobId: string): Chainable<void>;
      /** Path of the newest downloaded file with this extension (waits for the download to land). */
      downloaded(ext: string): Chainable<string>;
      /** On Stripe's hosted checkout: pays with the test card. Does nothing with the local stand-in. */
      payOnStripe(): Chainable<void>;
      /** Free brochures on top of the one every account has. */
      grantFreeExposes(email: string, n: number): Chainable<void>;
    }
  }
}

const origin = () => new URL(Cypress.config("baseUrl") as string).origin;
let counter = 0;
/** Every address handed out, so the accounts can be removed after the spec (support/e2e.ts). */
// (kept on the window: the support file and each spec are bundled separately and would not share a module variable)
const shared = globalThis as unknown as { __e2eEmails?: string[] };
export const createdEmails: string[] = (shared.__e2eEmails ??= []);
/** A fresh address on the test domain: the API keeps mails to it instead of sending them. */
export function uniqueEmail(prefix = "user"): string {
  const email = `${prefix}-${Date.now()}-${++counter}@${Cypress.expose("emailDomain")}`;
  createdEmails.push(email);
  return email;
}
/** Headers of an API call from the test itself: our origin (CSRF check) and the test token. */
export const apiHeaders = (): Cypress.Chainable<Record<string, string>> =>
  cy.env(["E2E_TEST_TOKEN"], { log: false }).then(({ E2E_TEST_TOKEN }) => ({ Origin: origin(), "X-E2E-Token": E2E_TEST_TOKEN as string })) as unknown as Cypress.Chainable<Record<string, string>>;

Cypress.Commands.add("api", (method: string, url: string, body?: unknown) =>
  // a 204 has no body: hand on null instead of the whole response
  apiHeaders().then((headers) =>
    cy.request({ method, url, body: body as Cypress.RequestBody, headers }).then((res) => cy.wrap(res.body ?? null, { log: false })),
  ) as unknown as Cypress.Chainable<unknown>,
);

Cypress.Commands.add("declineCookies", () => {
  cy.on("window:before:load", (win) => {
    for (const key of ["xp-analytics-consent", "xp-referral-consent", "xp-maps-consent"]) {
      win.localStorage.setItem(key, `denied|${Date.now()}`);
    }
  });
});

Cypress.Commands.add("mailLink", (email: string, kind: "verify-email" | "reset-password") => {
  const attempt = (left: number): Cypress.Chainable<string> =>
    apiHeaders().then((headers) =>
      cy.request({ method: "POST", url: "/api/e2e/mail-link", body: { email, kind }, headers, failOnStatusCode: false }).then((res) => {
        if (res.status === 200) return cy.wrap(res.body.path as string, { log: false });
        if (!left) throw new Error(`no ${kind} mail for ${email} (status ${res.status}; is E2E_TEST_TOKEN set on the API?)`);
        return cy.wait(500, { log: false }).then(() => attempt(left - 1));
      }),
    ) as unknown as Cypress.Chainable<string>;
  return attempt(20);
});

Cypress.Commands.add("signUp", (opts: { verified?: boolean; locale?: string } = {}) => {
  const account = { email: uniqueEmail(), password: PASSWORD };
  cy.api("POST", "/api/auth/register", { ...account, locale: opts.locale ?? "en", region: "DE" });
  if (opts.verified !== false) {
    cy.mailLink(account.email, "verify-email").then((link) =>
      cy.api("POST", "/api/auth/verify-email", { token: new URL(link, origin()).searchParams.get("token") }),
    );
  }
  return cy.wrap(account, { log: false });
});

Cypress.Commands.add("login", (account: Account) => {
  cy.api("POST", "/api/auth/login", account);
});

Cypress.Commands.add("uploadFile", (exposeId: string, file: string, kind: "photo" | "floorplan" = "photo") => {
  cy.readFile(file, "binary", { log: false }).then((bin: string) => {
    const name = file.split("/").pop() as string;
    const type = /\.png$/i.test(name) ? "image/png" : /\.webp$/i.test(name) ? "image/webp" : "image/jpeg";
    const form = new FormData();
    form.append("file", Cypress.Blob.binaryStringToBlob(bin, type), name);
    form.append("kind", kind);
    apiHeaders().then((headers) => cy.request({ method: "POST", url: `/api/exposes/${exposeId}/files`, body: form, headers }));
  });
});

Cypress.Commands.add("createExpose", (opts: { complete?: boolean; data?: Record<string, unknown> } = {}) => {
  return cy.api<ExposeRef>("POST", "/api/exposes", { language: "en" }).then((expose) => {
    if (opts.complete === false && !opts.data) return cy.wrap({ id: expose.id }, { log: false });
    const data = opts.complete === false ? opts.data : { ...PROPERTY, ...opts.data };
    cy.api("PATCH", `/api/exposes/${expose.id}`, { data });
    if (opts.complete !== false) cy.uploadFile(expose.id, "cypress/fixtures/house.jpg");
    return cy.wrap({ id: expose.id }, { log: false });
  });
});

Cypress.Commands.add("waitForJob", (jobId: string) => {
  const poll = (left: number): Cypress.Chainable<void> =>
    cy.api<{ status: string; error_code: string | null }>("GET", `/api/jobs/${jobId}`).then((job) => {
      if (job.status === "done") return;
      if (job.status === "failed") throw new Error(`job failed: ${job.error_code}`);
      if (!left) throw new Error("job did not finish");
      return cy.wait(500, { log: false }).then(() => poll(left - 1));
    }) as unknown as Cypress.Chainable<void>;
  return poll(120);
});

Cypress.Commands.add("grantFreeExposes", (email: string, n: number) => {
  cy.api("POST", "/api/e2e/free-exposes", { email, n });
});

Cypress.Commands.add("downloaded", (ext: string) => {
  const dir = Cypress.config("downloadsFolder");
  const attempt = (left: number): Cypress.Chainable<string> =>
    cy.task<string[]>("listFiles", { dir, ext }, { log: false }).then((files) => {
      if (files.length) return cy.wrap(files[0], { log: false });
      if (!left) throw new Error(`no ${ext} file was downloaded`);
      return cy.wait(500, { log: false }).then(() => attempt(left - 1));
    });
  return attempt(60);
});

Cypress.Commands.add("payOnStripe", () => {
  if (Cypress.expose("stripe") !== "real") return;
  cy.origin("https://checkout.stripe.com", () => {
    const fill = (selector: string, value: string) =>
      cy.get("body").then(($body) => {
        if ($body.find(selector).length) cy.get(selector).first().clear().type(value);
      });
    cy.get("#cardNumber", { timeout: 60000 }).type("4242424242424242");
    cy.get("#cardExpiry").type("1234");
    cy.get("#cardCvc").type("123");
    // which of these exist depends on the Checkout settings of the Stripe account
    fill("#billingName", "E2E Test");
    fill("#billingAddressLine1", "Musterstraße 1");
    fill("#billingPostalCode", "10115");
    fill("#billingLocality", "Berlin");
    cy.get("body").then(($body) => {
      if ($body.find("#termsOfServiceConsentCheckbox").length) cy.get("#termsOfServiceConsentCheckbox").check({ force: true });
    });
    cy.get("[data-testid='hosted-payment-submit-button']").click();
  });
});

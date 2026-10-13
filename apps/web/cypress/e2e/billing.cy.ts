import { t, until } from "../support/commands";

type Me = { free_exposes_remaining: number; plan: { name: string; quota_total: number; quota_used: number } | null };
const me = () => cy.api<Me>("GET", "/api/auth/me");
const origin = () => Cypress.config("baseUrl") as string;

/** Billing is exercised at the API level: the deck wizard's download handles the free/quota case, and the paid
    checkout flow (Stripe) is the same generic endpoints the brochure product used. */
describe("paying", () => {
  beforeEach(() => cy.declineCookies());

  it("charges for the second deck and issues an invoice", () => {
    cy.signUp();
    cy.createDeck({ generate: false }).then(({ id }) => cy.api("POST", `/api/exposes/${id}/deck/generate`, { mode: "brief", text: "x" }).then(() => cy.api("POST", `/api/exposes/${id}/checkout`))); // free one
    me().its("free_exposes_remaining").should("eq", 0);

    cy.createDeck().then(({ id }) => {
      cy.api<{ url: string | null }>("POST", `/api/exposes/${id}/checkout`).then((r) => {
        expect(r.url, "a checkout session was created").to.be.a("string");
        // local stack: the fake gateway's URL confirms the payment when opened
        cy.request({ url: r.url as string, failOnStatusCode: false });
      });
      cy.api<{ status: string }>("GET", `/api/exposes/${id}`).its("status").should("eq", "purchased");
      cy.api<{ amount_net: number; amount_gross: number; tax: number }[]>("GET", "/api/billing/invoices").should((inv) => {
        expect(inv).to.have.length(1);
        expect(inv[0].amount_gross).to.eq(inv[0].amount_net + inv[0].tax);
      });
    });
  });

  it("does not let an unpaid deck be downloaded", () => {
    cy.signUp();
    cy.createDeck({ generate: false }).then(({ id }) => cy.api("POST", `/api/exposes/${id}/deck/generate`, { mode: "brief", text: "x" }).then(() => cy.api("POST", `/api/exposes/${id}/checkout`)));
    cy.createDeck().then(({ id }) => {
      cy.request({ method: "POST", url: `/api/exposes/${id}/download`, headers: { Origin: origin() }, failOnStatusCode: false })
        .its("status")
        .should("be.oneOf", [402, 403]);
    });
  });

  it("starts a plan and takes decks from its allowance", () => {
    cy.signUp();
    cy.visit("/en/billing");
    cy.contains("button", t.billing.subscribe).first().click();
    cy.location("pathname", { timeout: 90000 }).should("contain", "/billing");
    until(me, (u) => u.plan !== null);

    cy.createDeck().then(({ id }) => {
      cy.api("POST", `/api/exposes/${id}/checkout`).its("paid_with_plan").should("eq", true);
      me().its("plan.quota_used").should("eq", 1);
      me().its("free_exposes_remaining").should("eq", 1); // the plan is used before the free deck
    });
  });
});

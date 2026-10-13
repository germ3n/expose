import { t, until } from "../support/commands";

const buy = t.wizard.review.buy;
type Me = { free_exposes_remaining: number; plan: { name: string; quota_total: number; quota_used: number } | null };
const me = () => cy.api<Me>("GET", "/api/auth/me");

describe("paying", () => {
  beforeEach(() => cy.declineCookies());

  it("charges for the second brochure and issues an invoice", () => {
    cy.signUp();
    cy.createExpose().then(({ id }) => cy.api("POST", `/api/exposes/${id}/checkout`)); // uses the free one
    me().its("free_exposes_remaining").should("eq", 0);

    cy.createExpose().then(({ id }) => {
      cy.visit(`/en/wizard/${id}/6`);
      cy.contains("button", buy.pay).should("be.enabled").click();
      // the fake Stripe checkout confirms the payment and sends the browser back
      cy.location("search", { timeout: 30000 }).should("contain", "checkout=success");
      cy.contains(buy.paid).should("be.visible");
      cy.api<{ status: string; can_download: boolean }>("GET", `/api/exposes/${id}`).should((e) => {
        expect(e.status).to.eq("purchased");
        expect(e.can_download).to.eq(true);
      });
      cy.api<{ amount_net: number; tax: number; amount_gross: number }[]>("GET", "/api/billing/invoices").should((invoices) => {
        expect(invoices).to.have.length(1);
        expect(invoices[0].amount_net).to.eq(3000);
        expect(invoices[0].amount_gross).to.eq(invoices[0].amount_net + invoices[0].tax);
      });
      cy.visit("/en/billing");
      cy.get("a[href*='/api/billing/invoices/']").should("have.length", 1);
    });
  });

  it("does not let an unpaid brochure be downloaded", () => {
    cy.signUp();
    cy.createExpose().then(({ id }) => cy.api("POST", `/api/exposes/${id}/checkout`));
    cy.createExpose().then(({ id }) => {
      cy.request({ method: "POST", url: `/api/exposes/${id}/download`, headers: { Origin: Cypress.config("baseUrl") as string }, failOnStatusCode: false })
        .its("status")
        .should("be.oneOf", [402, 403]);
    });
  });

  it("starts a plan and takes brochures from its allowance", () => {
    cy.signUp();
    cy.visit("/en/billing");
    cy.contains("button", t.billing.subscribe).first().click();
    cy.location("pathname", { timeout: 30000 }).should("contain", "/billing");
    until(me, (user) => user.plan !== null).then((user) => {
      expect(user.plan?.quota_used).to.eq(0);
      expect(user.plan?.quota_total).to.be.greaterThan(0);
    });

    cy.createExpose().then(({ id }) => {
      cy.visit(`/en/wizard/${id}/6`);
      cy.contains("button", buy.useQuota).should("be.enabled").click();
      cy.contains(buy.paid).should("be.visible");
      me().its("plan.quota_used").should("eq", 1);
      me().its("free_exposes_remaining").should("eq", 1); // the plan is used before the free brochure
    });
  });
});

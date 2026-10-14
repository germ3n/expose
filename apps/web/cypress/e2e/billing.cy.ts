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
      cy.contains("button", buy.pay).should("be.disabled"); // consumers first give up the right of withdrawal
      cy.get("label[for='waiver']").click();
      cy.contains("button", buy.pay).should("be.enabled").click();
      cy.passCheckout();
      cy.location("search", { timeout: 90000 }).should("contain", "checkout=success");
      // the payment arrives by webhook, which can be a moment after the browser is back
      until(() => cy.api<{ status: string; can_download: boolean }>("GET", `/api/exposes/${id}`), (e) => e.status === "purchased").its("can_download").should("eq", true);
      cy.reload();
      cy.contains(buy.paid).should("be.visible");
      type Invoice = { amount_net: number; tax: number; amount_gross: number };
      until(() => cy.api<Invoice[]>("GET", "/api/billing/invoices"), (invoices) => invoices.length === 1).then((invoices) => {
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
    cy.get("label[for='waiver']").click();
    cy.contains("button", t.billing.subscribe).first().click();
    cy.passCheckout();
    cy.location("pathname", { timeout: 90000 }).should("contain", "/billing");
    until(me, (user) => user.plan !== null, 120).then((user) => {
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

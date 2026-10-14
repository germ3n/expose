import { t, until } from "../support/commands";

type Me = { free_exposes_remaining: number; plan: { name: string; quota_total: number; quota_used: number } | null };
const me = () => cy.api<Me>("GET", "/api/auth/me");
const origin = () => Cypress.config("baseUrl") as string;

/** Mostly exercised at the API level; the last test pays for a CV from the editor. */
describe("paying", () => {
  beforeEach(() => cy.declineCookies());

  it("charges for the second CV and issues an invoice", () => {
    cy.signUp();
    cy.createCv({ generate: false }).then(({ id }) => cy.api("POST", `/api/exposes/${id}/cv/generate`, { mode: "brief", text: "x" }).then(() => cy.api("POST", `/api/exposes/${id}/checkout`))); // free one
    me().its("free_exposes_remaining").should("eq", 0);

    cy.createCv().then(({ id }) => {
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

  it("does not let an unpaid CV be downloaded", () => {
    cy.signUp();
    cy.createCv({ generate: false }).then(({ id }) => cy.api("POST", `/api/exposes/${id}/cv/generate`, { mode: "brief", text: "x" }).then(() => cy.api("POST", `/api/exposes/${id}/checkout`)));
    cy.createCv().then(({ id }) => {
      cy.request({ method: "POST", url: `/api/exposes/${id}/download`, headers: { Origin: origin() }, failOnStatusCode: false })
        .its("status")
        .should("be.oneOf", [402, 403]);
    });
  });

  it("starts a plan and takes CVs from its allowance", () => {
    cy.signUp();
    cy.visit("/en/billing");
    cy.contains("button", t.billing.subscribe).first().click();
    cy.location("pathname", { timeout: 90000 }).should("contain", "/billing");
    until(me, (u) => u.plan !== null);

    cy.createCv().then(({ id }) => {
      cy.api("POST", `/api/exposes/${id}/checkout`).its("paid_with_plan").should("eq", true);
      me().its("plan.quota_used").should("eq", 1);
      me().its("free_exposes_remaining").should("eq", 1); // the plan is used before the free CV
    });
  });

  it("pays for a second CV from the editor and downloads it", () => {
    cy.task("clearDir", Cypress.config("downloadsFolder"));
    cy.signUp();
    cy.createCv().then(({ id }) => cy.api("POST", `/api/exposes/${id}/checkout`)); // uses up the free one
    cy.createCv().then(({ id }) => {
      cy.visit(`/en/cv/${id}`);
      cy.contains("header button", t.cv.wizard.download).click();
      cy.contains("[role='alertdialog'] button", t.download.confirm).click();
      // no allowance left: the editor offers to buy this CV
      cy.contains("[role='alertdialog']", t.cv.wizard.payTitle).should("be.visible");
      cy.contains("[role='alertdialog'] button", t.cv.wizard.pay).click();
      cy.passCheckout();
      cy.location("pathname", { timeout: 30000 }).should("eq", `/en/cv/${id}`);
      cy.contains(t.cv.wizard.paid).should("be.visible");
      cy.api<{ status: string }>("GET", `/api/exposes/${id}`).its("status").should("eq", "purchased");
      cy.contains("header button", t.cv.wizard.download).click();
      cy.contains("[role='alertdialog'] button", t.download.confirm).click();
      cy.downloaded(".pdf");
      cy.contains(t.cv.wizard.locked).should("be.visible");
    });
  });
});

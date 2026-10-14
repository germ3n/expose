import { PASSWORD, t, uniqueEmail } from "../support/commands";

describe("accounts", () => {
  beforeEach(() => cy.declineCookies());

  it("signs up, is held back until the e-mail is confirmed, then reaches the CV editor", () => {
    const email = uniqueEmail("signup");
    cy.visit("/en/register?next=%2Fcv%2Fnew");
    cy.get("#email").type(email);
    cy.get("#password").type(PASSWORD);
    cy.contains("button", t.auth.register.submit).click();

    // signed in, but nothing can be created yet
    cy.contains("button", t.auth.verifyRequired.resend).should("be.visible");
    cy.request({ method: "POST", url: "/api/exposes", body: {}, headers: { Origin: Cypress.config("baseUrl") as string }, failOnStatusCode: false })
      .its("status")
      .should("eq", 403);

    cy.mailLink(email, "verify-email").then((link) => cy.visit(link));
    cy.contains(t.auth.verify.done).should("be.visible");
    cy.visit("/en/cv/new");
    cy.contains("h1", t.cv.start.title).should("be.visible");
  });

  it("rejects a short password and a taken address", () => {
    cy.signUp().then((existing) => {
      cy.clearCookies();
      cy.visit("/en/register");
      cy.get("#email").type(existing.email);
      cy.get("#password").type("short");
      cy.contains("button", t.auth.register.submit).click();
      cy.get("#password").should("have.attr", "aria-invalid", "true");
      cy.get("#password").clear().type(PASSWORD);
      cy.contains("button", t.auth.register.submit).click();
      cy.get("[role='alert']").should("be.visible");
      cy.location("pathname").should("eq", "/en/register");
    });
  });

  it("signs in and out, and refuses a wrong password", () => {
    cy.signUp().then((account) => {
      cy.clearCookies();
      cy.visit("/en/login"); // no ?next: a returning user lands on the dashboard
      cy.get("#email").type(account.email);
      cy.get("#password").type("not-my-password");
      cy.contains("button", t.auth.login.submit).click();
      cy.contains(t.errors.invalid_credentials).should("be.visible");

      cy.get("#password").clear().type(account.password);
      cy.contains("button", t.auth.login.submit).click();
      cy.location("pathname").should("eq", "/en/dashboard");
      cy.contains("h1", t.dashboard.title).should("be.visible");

      cy.get(`button[aria-label='${t.nav.account}']`).click();
      cy.contains("[role='menuitem']", t.nav.logout).click();
      cy.location("pathname").should("not.contain", "dashboard");
      cy.visit("/en/dashboard");
      cy.location("pathname").should("eq", "/en/login");
    });
  });

  it("resets a forgotten password through the mailed link", () => {
    cy.signUp().then((account) => {
      cy.clearCookies();
      cy.visit("/en/forgot-password");
      cy.get("#email").type(account.email);
      cy.contains("button", t.auth.forgot.submit).click();
      cy.contains(t.auth.forgot.sent).should("be.visible");

      cy.mailLink(account.email, "reset-password").then((link) => cy.visit(link));
      cy.get("#password").type("a-new-password-2");
      cy.contains("button", t.auth.reset.submit).click();
      cy.contains(t.auth.reset.done).should("be.visible");
      cy.location("pathname", { timeout: 10000 }).should("eq", "/en/login");

      cy.visit("/en/login"); // no ?next: a returning user lands on the dashboard
      cy.get("#email").type(account.email);
      cy.get("#password").type("a-new-password-2");
      cy.contains("button", t.auth.login.submit).click();
      cy.location("pathname").should("eq", "/en/dashboard");
    });
  });

  it("does not say whether an address is registered when a reset is requested", () => {
    cy.visit("/en/forgot-password");
    cy.get("#email").type(uniqueEmail("nobody"));
    cy.contains("button", t.auth.forgot.submit).click();
    cy.contains(t.auth.forgot.sent).should("be.visible");
  });
});

import { PROPERTY, t, uniqueEmail } from "../support/commands";

describe("account area", () => {
  beforeEach(() => {
    cy.declineCookies();
    cy.task("clearDir", Cypress.config("downloadsFolder"));
  });

  it("saves the organiser details and uses them in a planning packet", () => {
    cy.signUp();
    cy.visit("/en/profile");
    cy.get("#company").type("Nordlicht Ferienwohnungen");
    cy.get("#name").type("Jana Petersen");
    cy.get("#phone").type("+49 30 1234567");
    cy.contains("button", t.profile.save).click();
    cy.contains(t.profile.saved).should("be.visible");
    cy.reload();
    cy.get("#company").should("have.value", "Nordlicht Ferienwohnungen");

    cy.createExpose().then(({ id }) => {
      cy.visit(`/en/wizard/${id}/6`);
      cy.get("main").contains("Nordlicht Ferienwohnungen").should("exist");
    });
  });

  it("lists, finds, duplicates and deletes planning packets on the dashboard", () => {
    cy.signUp();
    cy.createExpose({ data: { title: "Townhouse by the canal" } });
    cy.createExpose({ data: { title: "Loft above the harbour" } });
    cy.visit("/en/dashboard");
    cy.get("a[aria-label='Townhouse by the canal']").should("exist");
    cy.get("a[aria-label='Loft above the harbour']").should("exist");

    cy.get("#dash-search").type("loft");
    cy.get("a[aria-label='Townhouse by the canal']").should("not.exist");
    cy.get("a[aria-label='Loft above the harbour']").should("exist");
    cy.get("#dash-search").clear();

    cy.get(`button[aria-label='${t.dashboard.moreActions}']`).first().click();
    cy.contains("[role='menuitem']", t.dashboard.duplicate).click();
    cy.contains(t.dashboard.duplicated).should("be.visible");
    cy.api<unknown[]>("GET", "/api/exposes").should("have.length", 3);

    cy.visit("/en/dashboard");
    cy.get(`button[aria-label='${t.dashboard.moreActions}']`).first().click();
    cy.contains("[role='menuitem']", t.dashboard.delete).click();
    cy.get("[role='alertdialog'], [role='dialog']").contains("button", t.dashboard.delete).click();
    cy.contains(t.dashboard.deleted).should("be.visible");
    cy.api<unknown[]>("GET", "/api/exposes").should("have.length", 2);
  });

  it("hands out a copy of the stored data", () => {
    cy.signUp().then((account) => {
      cy.createExpose();
      cy.visit("/en/profile");
      cy.contains("button", t.profile.exportDataButton).click();
      cy.downloaded(".json").then((file) => {
        cy.readFile(file).then((dump) => {
          const text = JSON.stringify(dump);
          expect(text).to.contain(account.email);
          expect(text).to.contain(PROPERTY.title);
          expect(text).not.to.contain("password_hash");
        });
      });
    });
  });

  it("deletes the account for good", () => {
    cy.signUp().then((account) => {
      cy.createExpose();
      cy.visit("/en/profile");
      cy.contains("button", t.profile.deleteAccount).click();
      cy.get("[role='alertdialog'], [role='dialog']").contains("button", t.profile.deleteAccount).click();
      cy.location("pathname", { timeout: 20000 }).should("not.contain", "profile");
      cy.request({ method: "POST", url: "/api/auth/login", body: account, headers: { Origin: Cypress.config("baseUrl") as string }, failOnStatusCode: false })
        .its("status")
        .should("eq", 401);
    });
  });

  it("accepts a support request from a guest", () => {
    cy.visit("/en/support");
    cy.get("#support-name").type("Jana Petersen");
    cy.get("#support-email").type(uniqueEmail("support")); // a test address: stored, not mailed to the inbox
    cy.get("#support-message").type("How do I change the cover photo after the first download?");
    cy.contains("button", t.support.submit).click();
    cy.contains(t.support.sentTitle).should("be.visible");
  });
});

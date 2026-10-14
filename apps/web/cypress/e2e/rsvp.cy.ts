import { PROPERTY, t, until } from "../support/commands";

type Guest = { name: string; rsvp: string; plus_ones: number; dietary: string | null; source: string };

describe("guest link (RSVP)", () => {
  beforeEach(() => cy.declineCookies());

  it("is part of the plans and brings guests' answers into the list", () => {
    cy.signUp().then((account) => {
      cy.createExpose({ data: PROPERTY }).then(({ id }) => {
        // without a plan the link is not offered
        cy.visit(`/en/wizard/${id}/3`);
        cy.contains("button", t.wizard.guests.rsvpCreate).click();
        cy.contains(t.wizard.guests.rsvpNeedsPlan).should("be.visible");

        // with a plan
        cy.visit("/en/billing");
        cy.contains("button", t.billing.subscribe).first().click();
        cy.passCheckout();
        until(() => cy.api<{ plan: unknown }>("GET", "/api/auth/me"), (me) => me.plan !== null, 120);
        cy.visit(`/en/wizard/${id}/3`);
        cy.contains("button", t.wizard.guests.rsvpCreate).click();
        cy.get(`input[aria-label='${t.wizard.guests.rsvpLink}']`)
          .invoke("val")
          .then((link) => {
            const path = new URL(String(link)).pathname;
            // a guest answers, without an account
            cy.clearCookies();
            cy.declineCookies();
            cy.visit(path);
            cy.contains("h1", PROPERTY.title).should("be.visible");
            cy.contains("button", t.rsvp.yes).click();
            cy.get("#rsvp-name").type("Clara Wolf");
            cy.get("#rsvp-plus").type("{selectall}1");
            cy.get("#rsvp-diet").type("vegan");
            cy.contains("button", t.rsvp.send).should("be.disabled"); // dietary needs only with consent
            cy.contains("label", t.rsvp.dietaryConsent).click();
            cy.contains("button", t.rsvp.send).click();
            cy.contains(t.rsvp.thanksYes).should("be.visible");
          });

        // the organiser sees the answer in the guest list
        cy.login(account);
        cy.api<Guest[]>("GET", `/api/exposes/${id}/guests`).then((guests) => {
          expect(guests).to.have.length(1);
          expect(guests[0]).to.include({ name: "Clara Wolf", rsvp: "yes", plus_ones: 1, dietary: "vegan", source: "rsvp" });
        });
      });
    });
  });
});

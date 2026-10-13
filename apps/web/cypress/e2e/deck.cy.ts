import { t, until } from "../support/commands";

const w = t.deck.wizard;

describe("pitch deck", () => {
  beforeEach(() => {
    cy.declineCookies();
    cy.task("clearDir", Cypress.config("downloadsFolder"));
  });

  it("takes a new customer from a blank start to a downloaded PDF", () => {
    cy.signUp();
    cy.visit("/en/deck/new");
    // the start panel: describe the company -> AI drafts the whole deck
    cy.contains("h1", t.deck.start.title).should("be.visible");
    cy.get("textarea").first().type("We automate invoicing for small businesses. $480K ARR, raising $2M.");
    cy.contains("button", t.deck.start.generate).click();

    // the editor appears with the company filled and all 12 slide tabs
    cy.get("header input", { timeout: 30000 }).should("not.have.value", "");
    cy.contains("button", "Traction").click();
    cy.contains(w.saved).should("be.visible");

    cy.location("pathname").then((pathname) => {
      const id = pathname.split("/")[3];
      const deck = () => cy.api<{ company: string; slides: { type: string; headline: string | null }[] }>("GET", `/api/exposes/${id}/deck`);
      deck().its("slides").should("have.length", 12);

      // edit the company name -> autosaves
      cy.get("header input").clear().type("Acme Inc");
      cy.contains(w.saved, { timeout: 10000 }).should("be.visible");
      until(deck, (d) => d.company === "Acme Inc");

      // pick a theme
      cy.get('header [role=radio][aria-label="Paper"]').click().should("have.attr", "aria-checked", "true");
      until(() => cy.api<{ theme: string }>("GET", `/api/exposes/${id}/deck`), (d) => d.theme === "paper");

      // the first deck is free; download produces a PDF
      cy.contains("button", w.download).click();
      cy.downloaded(".pdf").then((file) => {
        cy.task<{ pages: number }>("pdfInfo", file).then((pdf) => expect(pdf.pages).to.be.at.least(5));
      });
    });
  });

  it("drafts a single slide from notes", () => {
    cy.signUp();
    cy.createDeck().then(({ id }) => {
      cy.api("POST", `/api/exposes/${id}/deck/slide`, { slide_type: "ask", notes: "Raising 2M for GTM and hiring" });
      cy.api<{ slides: { type: string; headline: string | null; bullets: string[] | null }[] }>("GET", `/api/exposes/${id}/deck`).then((d) => {
        const ask = d.slides.find((s) => s.type === "ask")!;
        expect(ask.headline || ask.bullets).to.be.ok;
      });
    });
  });

  it("builds a deck from an uploaded PDF", () => {
    cy.signUp();
    cy.createDeck({ generate: false }).then(({ id }) => {
      cy.visit(`/en/deck/${id}`);
      cy.contains("button", t.deck.start.paste).click();
      cy.get("input[type=file]").selectFile("cypress/fixtures/property.pdf", { force: true });
      cy.get("header input", { timeout: 60000 }).should("not.have.value", "");
    });
  });

  it("keeps one customer's deck away from another", () => {
    cy.signUp();
    cy.createDeck().then(({ id }) => {
      cy.clearCookies();
      cy.signUp();
      cy.request({ url: `/api/exposes/${id}/deck`, failOnStatusCode: false }).its("status").should("eq", 404);
    });
  });
});

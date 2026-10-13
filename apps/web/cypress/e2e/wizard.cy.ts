import { PROPERTY, t, until } from "../support/commands";

const buy = t.wizard.review.buy;

describe("brochure wizard", () => {
  beforeEach(() => {
    cy.declineCookies();
    cy.task("clearDir", Cypress.config("downloadsFolder"));
  });

  it("takes a new customer from the first click to the downloaded PDF", () => {
    cy.signUp();

    // colours first, then one of six designs in those colours
    cy.visit("/en/wizard/new");
    cy.contains("h1", t.wizard.new.paletteTitle).should("be.visible");
    cy.get("[role='radiogroup'] [role='radio']").eq(2).click().should("have.attr", "aria-checked", "true");
    cy.contains("button", t.wizard.new.paletteContinue).click();
    cy.contains("h1", t.wizard.new.layoutTitle).should("be.visible");
    cy.get("[role='radiogroup'] [role='radio']").should("have.length", 6);
    cy.get("[role='radiogroup'] [role='radio']").eq(1).click().should("have.attr", "aria-checked", "true");
    cy.get("[role='radiogroup'] [role='radio'][aria-checked='true']").should("have.length", 1);
    cy.contains("button", t.wizard.new.pickContinue).should("be.enabled").click();
    cy.location("pathname").should("match", /\/en\/wizard\/[0-9a-f-]{36}\/1$/);

    cy.location("pathname").then((pathname) => {
      const id = pathname.split("/")[3];
      const expose = () => cy.api<{ data: Record<string, unknown>; files: unknown[]; texts: { object: string | null }; status: string; style: { design: unknown } }>("GET", `/api/exposes/${id}`);
      expose().its("style.design").should("not.be.null");

      // step 1: a typed value is saved without a save button
      cy.get("#f-title").type(PROPERTY.title);
      cy.get("#f-price").type("489000");
      cy.get("#f-city").type("Berlin").blur();
      cy.get("aside").contains(PROPERTY.title).should("exist"); // live preview next to the form
      until(expose, (e) => e.data.title === PROPERTY.title);
      // the remaining required fields (selects, energy certificate) are filled through the API to keep this short
      cy.api("PATCH", `/api/exposes/${id}`, { data: PROPERTY });

      // step 3: photo upload
      cy.visit(`/en/wizard/${id}/3`);
      cy.get("main input[type='file']").first().selectFile("cypress/fixtures/house.jpg", { force: true });
      cy.get("main img[src*='/api/files/']").should("be.visible");
      expose().its("files").should("have.length", 1);

      // step 4: generated description
      cy.visit(`/en/wizard/${id}/4`);
      cy.contains("button", "Generate text").first().click();
      cy.get("#text-object", { timeout: 30000 }).should(($el) => expect(($el.val() as string).length).to.be.greaterThan(20));

      // step 6: the first brochure is free; downloading locks it
      cy.visit(`/en/wizard/${id}/6`);
      cy.contains("button", buy.useFree).should("be.enabled").click();
      cy.contains(buy.paid).should("be.visible");
      cy.contains("button", t.download.button).click();
      cy.contains("button", t.download.confirm).click();
      cy.downloaded(".pdf").then((file) => {
        cy.task<{ pages: number; text: string }>("pdfInfo", file).then((pdf) => {
          expect(pdf.pages).to.be.greaterThan(0);
          if (Cypress.expose("pdfRenderer") === "playwright") {
            expect(pdf.pages).to.be.at.least(4);
            expect(pdf.text).to.contain("Berlin");
          }
        });
      });
      cy.contains(buy.lockedTitle).should("be.visible");
      expose().its("status").should("eq", "downloaded");

      // a locked brochure can no longer be changed
      cy.request({ method: "PATCH", url: `/api/exposes/${id}`, body: { data: { title: "changed" } }, headers: { Origin: Cypress.config("baseUrl") as string }, failOnStatusCode: false })
        .its("status")
        .should("be.oneOf", [403, 409, 423]);

      cy.visit("/en/dashboard");
      cy.get(`a[aria-label='${PROPERTY.title}']`).should("exist");
      cy.contains(t.dashboard.locked).should("be.visible");
    });
  });

  it("reads an uploaded PDF into the form", () => {
    cy.signUp();
    cy.createExpose({ complete: false }).then(({ id }) => {
      cy.visit(`/en/wizard/${id}/1`);
      cy.get("#f-title").should("have.value", "");
      cy.get("main input[type='file']").first().selectFile("cypress/fixtures/property.pdf", { force: true });
      // which fields come back depends on the model behind the import; a handful of them must be filled
      const fields = ["title", "price", "area_living", "rooms", "year_built", "city"];
      cy.get("main", { timeout: 90000 }).should(($main) => {
        const filled = fields.filter((f) => ($main.find(`#f-${f}`).val() as string | undefined)?.length);
        expect(filled.length, `filled of ${fields.join(", ")}`).to.be.at.least(3);
      });
    });
  });

  it("names what is missing and blocks the purchase until it is there", () => {
    cy.signUp();
    cy.createExpose({ complete: false, data: { title: "Half-finished" } }).then(({ id }) => {
      cy.visit(`/en/wizard/${id}/6`);
      cy.contains(buy.blocked).should("be.visible");
      cy.contains("button", buy.useFree).should("be.disabled");
      cy.api("PATCH", `/api/exposes/${id}`, { data: PROPERTY });
      cy.reload();
      cy.contains("button", buy.useFree).should("be.enabled");
    });
  });

  it("keeps one customer's brochure away from another", () => {
    cy.signUp();
    cy.createExpose().then(({ id }) => {
      cy.clearCookies();
      cy.signUp();
      cy.request({ url: `/api/exposes/${id}`, failOnStatusCode: false }).its("status").should("eq", 404);
      cy.request({ method: "POST", url: `/api/exposes/${id}/download`, headers: { Origin: Cypress.config("baseUrl") as string }, failOnStatusCode: false })
        .its("status")
        .should("eq", 404);
    });
  });
});

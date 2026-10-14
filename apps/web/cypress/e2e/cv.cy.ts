import { t, until } from "../support/commands";

const w = t.cv.wizard;
type Cv = { full_name: string | null; theme: string | null; accent: string | null; font: string | null; summary: string | null; experience: { role: string | null }[]; skills: { items: string[] }[] };

describe("cv", () => {
  beforeEach(() => {
    cy.declineCookies();
    cy.task("clearDir", Cypress.config("downloadsFolder"));
  });

  it("takes a new customer from a few notes to a downloaded PDF", () => {
    cy.signUp();
    cy.visit("/en/cv/new");
    // the start panel: describe the career -> AI writes the whole CV
    cy.contains("h1", t.cv.start.title).should("be.visible");
    cy.get("textarea").first().type("Alex Morgan, product designer in Berlin, eight years of experience.");
    cy.contains("button", t.cv.start.generate).click();

    // the editor appears with the name filled and all sections listed
    cy.get("header input", { timeout: 30000 }).should("not.have.value", "");
    cy.contains("nav button", t.cv.sections.experience.label).click();
    cy.contains("h1", t.cv.sections.experience.label).should("be.visible");
    cy.contains(w.saved).should("be.visible");

    cy.location("pathname").then((pathname) => {
      const id = pathname.split("/")[3];
      const cv = () => cy.api<Cv>("GET", `/api/exposes/${id}/cv`);
      cv().its("experience").should("have.length.at.least", 1);

      // edit the name -> autosaves, and the preview follows
      cy.get("header input").clear().type("Sam Lee");
      cy.get(".cv-name").should("have.text", "Sam Lee");
      until(cv, (d) => d.full_name === "Sam Lee");

      // pick a design
      cy.get('[role=radio][aria-label="Sidebar"]').click().should("have.attr", "aria-checked", "true");
      cy.get(".cv-page").should("have.attr", "data-layout", "sidebar");
      until(cv, (d) => d.theme === "sidebar");

      // and a colour of one's own
      cy.get('[role=radio][aria-label="#0F766E"]').click().should("have.attr", "aria-checked", "true");
      cy.get(".cv-frame").should("have.attr", "style").and("contain", "#0F766E");
      until(cv, (d) => d.accent === "#0F766E");
      cy.contains("[role=radio]", "Lora").click().should("have.attr", "aria-checked", "true");
      until(cv, (d) => d.font === "serif");

      // the first CV is free; the download asks first, produces a PDF and makes the CV final
      cy.contains("header button", w.download).click();
      cy.contains("[role='alertdialog'] button", t.download.confirm).click();
      cy.downloaded(".pdf").then((file) => {
        cy.task<{ pages: number }>("pdfInfo", file).then((pdf) => expect(pdf.pages).to.be.at.least(1));
      });
      cy.contains(w.locked).should("be.visible");
      cy.get("header input").should("be.disabled");
    });
  });

  it("edits a section by hand and rewrites one with AI", () => {
    cy.signUp();
    cy.createCv({ generate: false }).then(({ id }) => {
      const cv = () => cy.api<Cv>("GET", `/api/exposes/${id}/cv`);
      cy.visit(`/en/cv/${id}`);
      cy.contains("button", t.cv.start.blank).click();
      cy.contains("button", t.cv.start.blankCta).click();

      cy.get(`input[placeholder="${t.cv.editor.full_namePh}"]`).type("Sam Lee");
      cy.contains("nav button", t.cv.sections.skills.label).click();
      cy.contains("button", t.cv.editor.addGroup).click();
      cy.get(`input[aria-label="${t.cv.editor.items}"]`).type("Figma, User research, ");
      cy.get(".cv-skills dd").should("have.text", "Figma, User research");
      until(cv, (d) => d.full_name === "Sam Lee" && d.skills[0]?.items.join("|") === "Figma|User research");

      // AI writes the profile; what was typed by hand stays
      cy.contains("nav button", t.cv.sections.summary.label).click();
      cy.get("#cv-ai-notes").type("Designer for eight years, mostly B2B software.");
      cy.contains("button", t.cv.editor.draft).click();
      cy.get(".cv-summary", { timeout: 30000 }).should("not.be.empty");
      until(cv, (d) => !!d.summary && d.full_name === "Sam Lee" && d.skills[0]?.items.length === 2);
    });
  });

  it("adds a photo to the CV and removes it again", () => {
    cy.signUp();
    cy.createCv().then(({ id }) => {
      const photo = () => cy.api<{ photo: string | null }>("GET", `/api/exposes/${id}/cv`).its("photo");
      cy.visit(`/en/cv/${id}`);
      cy.get("input[type=file][accept^='image/']").selectFile("cypress/fixtures/house.jpg", { force: true });
      cy.get(".cv-photo", { timeout: 20000 }).should("be.visible").and(($img) => {
        expect(($img[0] as HTMLImageElement).naturalWidth, "the image really loads").to.be.greaterThan(0);
      });
      photo().should("be.a", "string");
      cy.contains("button", t.cv.editor.photoRemove).click();
      cy.get(".cv-photo").should("not.exist");
      photo().should("eq", null);
    });
  });

  it("refuses to download a CV without a name", () => {
    cy.signUp();
    cy.createCv({ generate: false }).then(({ id }) => {
      cy.visit(`/en/cv/${id}`);
      cy.contains("button", t.cv.start.blank).click();
      cy.contains("button", t.cv.start.blankCta).click();
      cy.contains("header button", w.download).click();
      cy.contains("[role='alertdialog'] button", t.download.confirm).click();
      cy.contains(w.notReady).should("be.visible");
    });
  });

  it("builds a CV from an uploaded PDF", () => {
    cy.signUp();
    cy.createCv({ generate: false }).then(({ id }) => {
      cy.visit(`/en/cv/${id}`);
      cy.contains("button", t.cv.start.paste).click();
      cy.get("input[type=file]").selectFile("cypress/fixtures/old-cv.pdf", { force: true });
      cy.get("header input", { timeout: 60000 }).should("not.have.value", "");
    });
  });

  it("keeps one customer's CV away from another", () => {
    cy.signUp();
    cy.createCv().then(({ id }) => {
      cy.clearCookies();
      cy.signUp();
      cy.request({ url: `/api/exposes/${id}/cv`, failOnStatusCode: false }).its("status").should("eq", 404);
    });
  });
});

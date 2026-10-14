import { t, until } from "../support/commands";

const k = t.kit;
type Kit = { role: string | null; tone: string; cv: { full_name: string | null } | null; letter: { paragraphs: string[] }; outreach: { connection_note: string | null } };

describe("application kit", () => {
  beforeEach(() => {
    cy.declineCookies();
    cy.task("clearDir", Cypress.config("downloadsFolder"));
  });

  it("turns a CV and a job ad into a cover letter, a plan and LinkedIn messages", () => {
    cy.signUp().then((account) => {
      cy.grantFreeExposes(account.email, 1); // the CV and the kit are one free document each
      cy.createCv({ generate: true }).then(({ id: cvId }) => {
        // from the CV editor's header
        cy.visit(`/en/cv/${cvId}`);
        cy.contains("a", t.cv.wizard.kit).click();
        cy.location("pathname", { timeout: 20000 }).should("match", /\/en\/kit\/[0-9a-f-]{36}$/);
        cy.contains("h1", k.step.job.label).should("be.visible");
        cy.contains(k.job.cvCurrent.split("{")[0]).should("be.visible"); // the CV was taken over

        cy.location("pathname").then((pathname) => {
          const id = pathname.split("/")[3];
          const kit = () => cy.api<Kit>("GET", `/api/exposes/${id}/kit`);
          cy.get("#kit-role").type("Senior Product Designer");
          cy.get("#kit-company").type("Fabrikam");
          cy.get("#kit-job").type("We are looking for a Senior Product Designer to own our design system.");
          cy.get(`[role=radio]`).contains(k.job.tones.technical.name).click();
          until(kit, (d) => d.role === "Senior Product Designer" && d.tone === "technical");

          // the AI writes everything at once and the editor moves on to the letter
          cy.contains("button", k.write).click();
          cy.contains("h1", k.step.letter.label, { timeout: 30000 }).should("be.visible");
          cy.get(".kit-page[data-kit=letter] .kit-letter p").should("have.length.at.least", 2);
          kit().its("letter.paragraphs").should("have.length.at.least", 2);

          // the messages: the connection note fits LinkedIn's limit
          cy.contains("nav button", k.step.outreach.label).click();
          cy.get("#kit-connection_note").invoke("val").its("length").should("be.within", 1, 300);

          // download makes the kit final; the messages can still be read
          cy.contains("button", k.download).first().click();
          cy.contains("button", t.download.confirm).click();
          cy.downloaded(".pdf").then((file) => {
            cy.task<{ pages: number; text: string }>("pdfInfo", file).then((pdf) => {
              expect(pdf.pages).to.be.at.least(Cypress.expose("pdfRenderer") === "playwright" ? 3 : 1);
            });
          });
          cy.contains(k.locked).should("be.visible");
          cy.get("#kit-connection_note").should("have.attr", "readonly");
        });
      });

      // the dashboard lists the kit beside the CV
      cy.visit("/en/dashboard");
      cy.contains(t.dashboard.kitLabel).should("be.visible");
    });
  });
});

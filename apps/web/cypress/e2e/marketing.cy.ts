import { t } from "../support/commands";

describe("public pages", () => {
  for (const locale of ["de", "en"]) {
    it(`renders the landing page in ${locale}`, () => {
      cy.declineCookies();
      cy.visit(`/${locale}`);
      cy.get("html").should("have.attr", "lang", locale);
      cy.get("h1").should("be.visible");
      for (const id of ["how", "features", "styles", "compare", "pricing", "faq"]) cy.get(`#${id}`).should("exist");
      cy.get("footer a[href*='/legal/imprint']").should("exist");
    });
  }

  it("shows the four offers with a price each", () => {
    cy.declineCookies();
    cy.visit("/en");
    cy.get("#pricing article").should("have.length", 4);
    // plan prices come from the API, the single brochure price from the site config
    cy.get("#pricing article").each(($card) => cy.wrap($card).contains(/[€£$]\s?\d|\d\s?[€£$]/));
    cy.get("#pricing").contains("button", t.pricing.yearly).click();
    cy.get("#pricing").contains(t.pricing.perYear);
  });

  it("serves every legal page and the examples", () => {
    cy.declineCookies();
    for (const doc of ["imprint", "privacy", "terms", "withdrawal"] as const) {
      cy.visit(`/en/legal/${doc}`);
      cy.get("h1").should("contain.text", t.legal[doc].title);
    }
    cy.visit("/en/examples");
    cy.get("h1").should("contain.text", t.examples.title);
    // the real example brochures: page images and their PDFs
    cy.get("main img[src*='/examples/']").should("have.length.at.least", 20);
    cy.get("main a[href$='/brochure.pdf']").first().invoke("attr", "href").then((href) => cy.request(href as string).its("headers.content-type").should("contain", "pdf"));
  });

  it("lets anyone cancel a contract without signing in (§ 312k BGB)", () => {
    cy.declineCookies();
    cy.visit("/de");
    cy.get("footer").contains("a", "Verträge hier kündigen").click();
    cy.location("pathname").should("eq", "/de/kuendigen");
    cy.get("#cancel-name").type("Erika Muster");
    cy.get("#cancel-email").type(`cancel-${Date.now()}@example.com`);
    cy.contains("button", "Jetzt kündigen").click();
    cy.contains("Ihre Kündigung ist eingegangen").should("be.visible");
  });

  it("answers unknown addresses with 404", () => {
    cy.request({ url: "/en/does-not-exist", failOnStatusCode: false }).its("status").should("eq", 404);
  });

  it("sends a guest from the call to action to the sign-up, and from the app to the sign-in", () => {
    cy.declineCookies();
    cy.visit("/en");
    cy.get("header").contains("a", t.nav.cta).click();
    cy.location("pathname").should("eq", "/en/register");
    cy.location("search").should("contain", "next=");
    cy.visit("/en/dashboard");
    cy.location("pathname").should("eq", "/en/login");
  });
});

describe("cookie banner", () => {
  it("asks once, stores a refusal and sets no analytics cookie", () => {
    cy.visit("/en");
    cy.contains("button", "Decline all").should("be.visible").click();
    cy.contains("button", "Decline all").should("not.exist");
    cy.window().should((win) => {
      expect(win.localStorage.getItem("xp-analytics-consent")).to.match(/^denied\|\d+$/);
    });
    cy.reload();
    cy.get("h1").should("be.visible");
    cy.contains("button", "Decline all").should("not.exist");
    cy.getCookies().then((cookies) => expect(cookies.filter((c) => c.name.startsWith("_ga"))).to.have.length(0));
    // the choice can be reopened from the footer
    cy.get("footer").contains("button", "Cookie settings").click();
    cy.contains("button", "Accept all").should("be.visible");
  });
});

describe("phone layout", () => {
  beforeEach(() => {
    cy.viewport(375, 800);
    cy.declineCookies();
  });

  it("keeps the header on one line and has the theme switch in the menu", () => {
    cy.visit("/en");
    cy.get("header a").first().invoke("outerHeight").should("be.lessThan", 40); // the logo does not wrap
    cy.get("header").contains("a", t.nav.ctaShort).should("be.visible");
    // the test browser may start in either theme (it follows the system), so the switch has to flip it
    const anySwitch = new RegExp(`${t.common.themeToDark}|${t.common.themeToLight}`);
    cy.get("header button").filter((_, el) => anySwitch.test(el.getAttribute("aria-label") ?? "")).should("not.be.visible");
    cy.get("html").then(($html) => {
      const wasDark = $html.hasClass("dark");
      cy.get("header").find(`button[aria-label='${t.nav.menu}']`).click();
      cy.contains("[role='menuitem']", wasDark ? t.common.themeToLight : t.common.themeToDark).click();
      cy.get("html").should(wasDark ? "not.have.class" : "have.class", "dark");
    });
  });

  it("has no sideways scrolling on the landing page", () => {
    cy.visit("/en");
    cy.get("#compare table").first().should("be.visible"); // the symbol table, not the wide one
    cy.document().then((doc) => expect(doc.documentElement.scrollWidth).to.be.at.most(375));
  });
});

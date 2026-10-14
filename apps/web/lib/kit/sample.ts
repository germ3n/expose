import type { KitData } from "./types";
import { SAMPLE_CV } from "../cv/sample";

/** The example application kit shown on the marketing pages (invented person, company and contact). */
export const SAMPLE_KIT: KitData = {
  kind: "kit",
  cv: { ...SAMPLE_CV, theme: "modern" },
  source_cv_id: null,
  role: "Senior Product Designer",
  company: "Fabrikam",
  hiring_manager: "Anna Weber",
  tone: "confident",
  letter: {
    recipient: "Anna Weber\nFabrikam",
    date: "14 October 2026",
    subject: "Application for the Senior Product Designer role",
    greeting: "Dear Ms Weber,",
    paragraphs: [
      "Your posting asks for someone to own the design system and work closely with engineering. That is what I have done for the last four years at Northwind.",
      "There I redesigned the invoicing onboarding and raised activation from 41% to 63%, and I built the design system six product teams use today.",
      "I would welcome the chance to talk about how I can help your team ship faster with fewer surprises.",
    ],
    closing: "Kind regards",
  },
  plan: {
    focus: "Learn the product and the people first, then deliver one visible improvement by day 90.",
    days30: ["Meet every product team and its engineers", "Review research and analytics of the core flows"],
    days60: ["Agree on design priorities with product management", "Ship the first small UX fixes"],
    days90: ["Present a design-system roadmap", "Measure the first improvement against its baseline"],
  },
  outreach: {
    connection_note: "Hi Anna, I just applied for the Senior Product Designer role at Fabrikam. I have built design systems for B2B products and would love to connect.",
    hiring_manager: "Hi Anna, I applied for the Senior Product Designer role today. At Northwind I raised onboarding activation from 41% to 63%. Could we talk for 15 minutes?",
    referral: "Hi, I saw you work at Fabrikam. I am applying for the Senior Product Designer role and would value your view of the team. Would you be open to referring me?",
    follow_up: "Hi Anna, a short follow-up on my application for the Senior Product Designer role. I am still very interested and happy to share more work samples.",
  },
};

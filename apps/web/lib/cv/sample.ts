import type { CvData } from "./types";

/** The example CV shown on the marketing pages (invented person and employers). */
export const SAMPLE_CV: CvData = {
  full_name: "Alex Morgan",
  title: "Senior Product Designer",
  email: "alex.morgan@example.com",
  phone: "+49 30 1234567",
  location: "Berlin",
  website: "alexmorgan.example",
  summary:
    "Product designer with eight years of experience shipping B2B software. Leads design from research to launch and has built two design systems used by more than forty engineers.",
  experience: [
    {
      role: "Senior Product Designer",
      company: "Northwind",
      location: "Berlin",
      start: "03/2021",
      end: "Present",
      bullets: [
        "Redesigned invoicing onboarding, raising activation from 41% to 63%",
        "Built the design system now used by six product teams",
        "Mentors three designers",
      ],
    },
    {
      role: "Product Designer",
      company: "Contoso",
      location: "Hamburg",
      start: "06/2017",
      end: "02/2021",
      bullets: ["Designed the mobile app from first prototype to 120,000 monthly users", "Ran 60+ customer interviews to shape the roadmap"],
    },
  ],
  education: [{ degree: "B.A. Communication Design", school: "University of Applied Sciences Potsdam", start: "2013", end: "2017" }],
  skills: [
    { name: "Design", items: ["Product design", "Design systems", "Prototyping", "User research"] },
    { name: "Tools", items: ["Figma", "Framer", "HTML & CSS"] },
  ],
  languages: [
    { name: "German", level: "Native" },
    { name: "English", level: "C1" },
  ],
  extras: [{ title: "Google UX Design Certificate", detail: "2020" }],
};

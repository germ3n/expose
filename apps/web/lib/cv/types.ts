/** CV content types — mirror of apps/api/app/cv.py. The page renderer and the wizard both use these. */

export const SECTIONS = ["contact", "summary", "experience", "education", "skills", "languages", "extras"] as const;

export type Section = (typeof SECTIONS)[number];

/** Limits enforced by the API (apps/api/app/cv.py); the editor keeps inputs inside them. */
export const LIMITS = { text: 200, line: 400, summary: 2000, bullets: 8, skillItems: 20 } as const;

export interface Experience {
  role?: string | null;
  company?: string | null;
  location?: string | null;
  start?: string | null;
  end?: string | null;
  bullets?: string[] | null;
}

export interface Education {
  degree?: string | null;
  school?: string | null;
  location?: string | null;
  start?: string | null;
  end?: string | null;
  details?: string | null;
}

export interface SkillGroup {
  name?: string | null;
  items: string[];
}

export interface Language {
  name: string;
  level?: string | null;
}

export interface Extra {
  title: string;
  detail?: string | null;
}

export interface CvData {
  kind?: "cv";
  full_name?: string | null;
  title?: string | null;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  website?: string | null;
  linkedin?: string | null;
  summary?: string | null;
  experience: Experience[];
  education: Education[];
  skills: SkillGroup[];
  languages: Language[];
  extras: Extra[];
  theme?: string | null;
  /** Own accent colour as #rrggbb; empty = the design's colour. */
  accent?: string | null;
  /** Own font pairing (id from FONTS in lib/cv/themes); empty = the design's fonts. */
  font?: string | null;
  /** File id of the uploaded portrait (set by the server; shown from /api/files/{id}). */
  photo?: string | null;
}

const has = (s?: string | null) => !!s?.trim();

/** Whether a section has anything worth showing (drives the wizard's progress and what the page draws). */
export function sectionFilled(cv: CvData, section: Section): boolean {
  switch (section) {
    case "contact":
      return has(cv.full_name) && (has(cv.email) || has(cv.phone));
    case "summary":
      return has(cv.summary);
    case "experience":
      return cv.experience.some((e) => has(e.role) || has(e.company));
    case "education":
      return cv.education.some((e) => has(e.degree) || has(e.school));
    case "skills":
      return cv.skills.some((g) => g.items.some(has));
    case "languages":
      return cv.languages.some((l) => has(l.name));
    case "extras":
      return cv.extras.some((x) => has(x.title));
  }
}

export const cvIsEmpty = (cv: CvData) => !has(cv.full_name) && SECTIONS.every((s) => !sectionFilled(cv, s));

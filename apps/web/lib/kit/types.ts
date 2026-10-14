/** Application kit types — mirror of apps/api/app/kit.py. */
import type { CvData } from "../cv/types";

export const TONES = ["confident", "concise", "technical"] as const;
export type Tone = (typeof TONES)[number];

/** Limits enforced by the API (apps/api/app/kit.py); the editor keeps inputs inside them. */
export const KIT_LIMITS = { text: 200, line: 400, paragraph: 1500, paragraphs: 8, planItems: 6, jobText: 15000, url: 500, connectionNote: 300, message: 2000, followUp: 1500 } as const;

export interface Letter {
  /** Address block: contact person, company, address lines. */
  recipient?: string | null;
  date?: string | null;
  subject?: string | null;
  greeting?: string | null;
  paragraphs: string[];
  closing?: string | null;
}

export interface Plan {
  focus?: string | null;
  days30: string[];
  days60: string[];
  days90: string[];
}

export interface Outreach {
  connection_note?: string | null;
  hiring_manager?: string | null;
  referral?: string | null;
  follow_up?: string | null;
}

export interface KitData {
  kind: "kit";
  /** Copy of the CV the kit is made from (also its design); set by the server. */
  cv: CvData | null;
  source_cv_id: string | null;
  role?: string | null;
  company?: string | null;
  hiring_manager?: string | null;
  job_text?: string | null;
  company_url?: string | null;
  tone: Tone;
  letter: Letter;
  plan: Plan;
  outreach: Outreach;
}

/** The part of a kit the editor saves (PUT); the CV copy is changed through its own endpoints. */
export type KitInput = Omit<KitData, "kind" | "cv" | "source_cv_id">;

export function kitInput(k: KitData): KitInput {
  return { role: k.role, company: k.company, hiring_manager: k.hiring_manager, job_text: k.job_text, company_url: k.company_url, tone: k.tone, letter: k.letter, plan: k.plan, outreach: k.outreach };
}

/** The kit's pages, in editor order. */
export const KIT_STEPS = ["job", "letter", "plan", "outreach"] as const;
export type KitStep = (typeof KIT_STEPS)[number];

export const OUTREACH_KEYS = ["connection_note", "hiring_manager", "referral", "follow_up"] as const;
export type OutreachKey = (typeof OUTREACH_KEYS)[number];

export const OUTREACH_MAX: Record<OutreachKey, number> = {
  connection_note: KIT_LIMITS.connectionNote,
  hiring_manager: KIT_LIMITS.message,
  referral: KIT_LIMITS.message,
  follow_up: KIT_LIMITS.followUp,
};

export function kitWritten(k: KitData): boolean {
  return k.letter.paragraphs.some((p) => p.trim());
}

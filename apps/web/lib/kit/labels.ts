/** Headings printed in the application kit itself, in the kit's language (not the interface language). */

export interface KitLabels {
  plan: string;
  planFor: (role: string, company: string) => string;
  phases: [string, string, string];
  phaseNames: [string, string, string];
  outreach: string;
  outreachNote: string;
  messages: Record<"connection_note" | "hiring_manager" | "referral" | "follow_up", string>;
}

const LABELS: Record<string, KitLabels> = {
  en: {
    plan: "30-60-90 day plan",
    planFor: (role, company) => [role, company].filter(Boolean).join(" · "),
    phases: ["Days 1–30", "Days 31–60", "Days 61–90"],
    phaseNames: ["Learn", "Contribute", "Lead"],
    outreach: "LinkedIn messages",
    outreachNote: "Ready to copy. Adjust the names before sending.",
    messages: {
      connection_note: "Connection request",
      hiring_manager: "To the hiring manager",
      referral: "Asking for a referral",
      follow_up: "Follow-up after a week",
    },
  },
  de: {
    plan: "30-60-90-Tage-Plan",
    planFor: (role, company) => [role, company].filter(Boolean).join(" · "),
    phases: ["Tag 1–30", "Tag 31–60", "Tag 61–90"],
    phaseNames: ["Ankommen", "Beitragen", "Gestalten"],
    outreach: "LinkedIn-Nachrichten",
    outreachNote: "Zum Kopieren. Namen vor dem Senden anpassen.",
    messages: {
      connection_note: "Kontaktanfrage",
      hiring_manager: "An die einstellende Führungskraft",
      referral: "Bitte um Empfehlung",
      follow_up: "Nachfassen nach einer Woche",
    },
  },
  es: {
    plan: "Plan de 30-60-90 días",
    planFor: (role, company) => [role, company].filter(Boolean).join(" · "),
    phases: ["Días 1–30", "Días 31–60", "Días 61–90"],
    phaseNames: ["Aprender", "Aportar", "Liderar"],
    outreach: "Mensajes de LinkedIn",
    outreachNote: "Listos para copiar. Ajuste los nombres antes de enviarlos.",
    messages: {
      connection_note: "Solicitud de contacto",
      hiring_manager: "A la persona responsable de la contratación",
      referral: "Pedir una recomendación",
      follow_up: "Seguimiento tras una semana",
    },
  },
};

export function kitLabels(language: string | null | undefined): KitLabels {
  return LABELS[(language ?? "en").slice(0, 2)] ?? LABELS.en;
}

/** Section headings printed on the CV itself, in the CV's language (not the interface language). */

export type CvLabels = Record<"summary" | "experience" | "education" | "skills" | "languages" | "extras" | "contact", string>;

const LABELS: Record<string, CvLabels> = {
  en: { summary: "Profile", experience: "Experience", education: "Education", skills: "Skills", languages: "Languages", extras: "Additional", contact: "Contact" },
  de: { summary: "Profil", experience: "Berufserfahrung", education: "Ausbildung", skills: "Kenntnisse", languages: "Sprachen", extras: "Weiteres", contact: "Kontakt" },
  es: { summary: "Perfil", experience: "Experiencia", education: "Formación", skills: "Competencias", languages: "Idiomas", extras: "Otros datos", contact: "Contacto" },
};

export function cvLabels(language: string | null | undefined): CvLabels {
  return LABELS[(language ?? "en").slice(0, 2)] ?? LABELS.en;
}

import { notFound } from "next/navigation";
import { setLocale } from "@/lib/set-locale";
import { StepContent } from "@/components/wizard/StepContent";

export default async function WizardStepPage({ params }: { params: Promise<{ locale: string; step: string }> }) {
  const { locale, step } = await params;
  setLocale(locale);
  const n = Number(step);
  if (!Number.isInteger(n) || n < 1 || n > 6) notFound();
  return <StepContent step={n} />;
}

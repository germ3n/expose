import type { ReactNode } from "react";
import { setLocale } from "@/lib/set-locale";
import { WizardShell } from "@/components/wizard/WizardShell";

export const metadata = { robots: { index: false, follow: false } };

export default async function WizardLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setLocale(locale);
  return <WizardShell id={id}>{children}</WizardShell>;
}

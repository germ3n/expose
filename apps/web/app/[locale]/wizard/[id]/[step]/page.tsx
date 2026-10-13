import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
export default async function LegacyWizardStep({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  redirect({ href: `/deck/${id}`, locale: locale as Locale });
}

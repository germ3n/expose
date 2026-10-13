import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
export default async function LegacyWizardNew({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect({ href: "/deck/new", locale: locale as Locale });
}

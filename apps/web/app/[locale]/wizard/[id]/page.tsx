import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

/** Stripe return URL: /{locale}/wizard/{id}?step=6&checkout=success|cancel */
export default async function WizardIndex({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale; id: string }>;
  searchParams: Promise<{ step?: string; checkout?: string }>;
}) {
  const { locale, id } = await params;
  const { step, checkout } = await searchParams;
  const n = Number(step);
  const s = Number.isInteger(n) && n >= 1 && n <= 6 ? n : 1;
  redirect({ href: `/wizard/${id}/${s}${checkout ? `?checkout=${encodeURIComponent(checkout)}` : ""}`, locale });
}

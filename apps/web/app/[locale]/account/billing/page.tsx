import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

/** Stripe return URL: /{locale}/account/billing?checkout=success|cancel */
export default async function AccountBillingRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ checkout?: string }>;
}) {
  const { locale } = await params;
  const { checkout } = await searchParams;
  redirect({ href: `/billing${checkout ? `?checkout=${encodeURIComponent(checkout)}` : ""}`, locale });
}

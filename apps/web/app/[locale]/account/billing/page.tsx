import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

/** Parameters passed on to the billing page: the Stripe result, and the outcome of an invite link (InviteNotice). */
const KEEP = ["checkout", "invite_status", "invite_error"] as const;

/** Stripe return URL (/{locale}/account/billing?checkout=success|cancel) and where invite links land. */
export default async function AccountBillingRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Partial<Record<(typeof KEEP)[number], string | string[]>>>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const query = new URLSearchParams();
  for (const key of KEEP) {
    const value = sp[key];
    if (typeof value === "string") query.set(key, value);
  }
  const qs = query.toString();
  redirect({ href: `/billing${qs ? `?${qs}` : ""}`, locale });
}

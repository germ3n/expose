import { cookies } from "next/headers";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

export const metadata = { robots: { index: false } };

/**
 * Target of every "Create a CV" button. Signed-in users go straight to the
 * wizard, everyone else to registration (which continues into the wizard afterwards).
 */
export default async function StartPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  const jar = await cookies();
  if (jar.has("session")) redirect({ href: "/cv/new", locale });
  redirect({ href: `/register?next=${encodeURIComponent("/cv/new")}`, locale });
}

import { cookies } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { LAYOUT_STYLES } from "@/lib/types";
import type { Locale } from "@/i18n/routing";

export const metadata = { robots: { index: false } };

/**
 * Target of every "Jetzt Exposé erstellen" button. Signed-in users go straight to the
 * wizard, everyone else to registration (which continues into the wizard afterwards).
 */
export default async function StartPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ style?: string }>;
}) {
  const { locale } = await params;
  const { style } = await searchParams;
  const jar = await cookies();
  const wizard = style && (LAYOUT_STYLES as string[]).includes(style) ? `/wizard/new?style=${style}` : "/wizard/new";
  if (jar.has("session")) redirect({ href: wizard, locale });
  redirect({ href: `/register?next=${encodeURIComponent(wizard)}`, locale });
}

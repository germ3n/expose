import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { CookieSettingsButton } from "./Analytics";

const LEGAL = ["imprint", "privacy", "terms", "withdrawal"] as const;

/**
 * One small line with the legal links, for every area that has no marketing footer (signed-in pages, sign-in
 * pages, the wizard): the legal notice and the privacy policy must be reachable from every page.
 */
export function LegalLine({ className }: { className?: string }) {
  const t = useTranslations("legal");
  const tf = useTranslations("footer");
  return (
    <nav aria-label={tf("legal")} className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground", className)}>
      {LEGAL.map((d) => (
        <Link key={d} href={`/legal/${d}`} className="hover:text-foreground hover:underline">
          {t(`${d}.title`)}
        </Link>
      ))}
      <Link href="/support" className="hover:text-foreground hover:underline">
        {tf("support")}
      </Link>
      {/* § 312k BGB: on every page, reachable without signing in */}
      <Link href="/kuendigen" className="hover:text-foreground hover:underline">
        {tf("cancel")}
      </Link>
      <CookieSettingsButton className="hover:text-foreground hover:underline" />
    </nav>
  );
}

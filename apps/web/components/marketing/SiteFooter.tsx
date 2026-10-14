import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CookieSettingsButton } from "@/components/common/Analytics";
import { Logo } from "@/components/common/Logo";
import { LocaleSwitcher } from "@/components/common/LocaleSwitcher";
import { siteConfig } from "@/lib/site-config";

const LEGAL = ["imprint", "privacy", "terms", "withdrawal", "dpa"] as const;

export function SiteFooter() {
  const t = useTranslations("footer");
  const tn = useTranslations("nav");
  const tl = useTranslations("legal");
  const locale = useLocale();
  return (
    <footer className="border-t border-border py-10 text-sm sm:py-14 text-neutral-600">
      <div className="mx-auto grid w-full max-w-[var(--container-max)] grid-cols-2 gap-x-6 gap-y-8 px-5 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr] md:gap-10 lg:px-10">
        <div className="col-span-2 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 md:col-span-1 md:flex md:flex-col md:items-start md:gap-3">
          <Logo />
          <LocaleSwitcher className="w-fit md:order-last md:-ml-2.5" />
          <p className="col-span-2 max-w-xs">{t("tagline")}</p>
        </div>
        <nav aria-label={t("product")}>
          <h2 className="mb-3 font-mono text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase">{t("product")}</h2>
          <ul className="flex flex-col gap-2">
            <li><Link href="/#features" className="hover:text-neutral-950">{t("features")}</Link></li>
            <li><Link href="/examples" className="hover:text-neutral-950">{tn("examples")}</Link></li>
            <li><Link href="/#pricing" className="hover:text-neutral-950">{tn("pricing")}</Link></li>
            <li><Link href="/#faq" className="hover:text-neutral-950">{tn("faq")}</Link></li>
            {/* the guide exists in German only */}
            {locale === "de" ? (
              <li><Link href="/ratgeber/expose-erstellen" className="hover:text-neutral-950">Ratgeber: Exposé erstellen</Link></li>
            ) : null}
          </ul>
        </nav>
        <nav aria-label={t("legal")}>
          <h2 className="mb-3 font-mono text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase">{t("legal")}</h2>
          <ul className="flex flex-col gap-2">
            {LEGAL.map((d) => (
              <li key={d}>
                <Link href={`/legal/${d}`} className="hover:text-neutral-950">
                  {tl(`${d}.title`)}
                </Link>
              </li>
            ))}
            <li><Link href="/support" className="hover:text-neutral-950">{t("support")}</Link></li>
            {/* § 312k BGB: on every page, reachable without signing in */}
            <li><Link href="/kuendigen" className="font-medium hover:text-neutral-950">{t("cancel")}</Link></li>
            <li><CookieSettingsButton className="hover:text-neutral-950" /></li>
          </ul>
        </nav>
      </div>
      <div className="mx-auto mt-8 flex w-full max-w-[var(--container-max)] flex-wrap justify-between gap-x-3 gap-y-1 border-t border-border px-5 pt-5 sm:mt-10 sm:pt-6 text-[13px] sm:px-8 lg:px-10">
        <span>© {new Date().getFullYear()} {siteConfig.name}</span>
        <span>{t("vatNote", { vat: siteConfig.vatPercent })}</span>
      </div>
    </footer>
  );
}

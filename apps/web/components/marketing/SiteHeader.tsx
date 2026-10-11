"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Menu } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useMe } from "@/lib/queries";
import { Logo } from "@/components/common/Logo";
import { LocaleSwitcher } from "@/components/common/LocaleSwitcher";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StartCta } from "./StartCta";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/#how", key: "how" },
  { href: "/examples", key: "examples" },
  { href: "/#pricing", key: "pricing" },
  { href: "/#faq", key: "faq" },
] as const;

/** Sticky navigation: four anchor links, login/dashboard, and the always-visible CTA. */
export function SiteHeader() {
  const t = useTranslations("nav");
  const me = useMe();
  const [scrolled, setScrolled] = useState(false);
  const signedIn = !!me.data;

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b bg-background/85 backdrop-blur-md transition-colors",
        scrolled ? "border-border" : "border-transparent",
      )}
    >
      <div className="mx-auto flex h-[60px] w-full max-w-[var(--container-max)] items-center gap-4 px-5 sm:px-8 lg:px-10">
        <Logo />
        <nav aria-label={t("main")} className="mx-auto hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link key={l.key} href={l.href} className="rounded-md px-3 py-1.5 text-sm font-medium hover:bg-neutral-50">
              {t(l.key)}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <LocaleSwitcher className="hidden sm:inline-flex" />
          <ThemeToggle />
          <Link
            href={signedIn ? "/dashboard" : "/login"}
            className="hidden rounded-md px-3 py-1.5 text-sm font-medium hover:bg-neutral-50 sm:block"
          >
            {signedIn ? t("dashboard") : t("login")}
          </Link>
          <StartCta label={t("cta")} size="default" arrow={false} className="ml-1" />
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon" className="md:hidden" aria-label={t("menu")}>
                  <Menu aria-hidden="true" />
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="w-52">
              {LINKS.map((l) => (
                <DropdownMenuItem key={l.key} render={<Link href={l.href} />}>
                  {t(l.key)}
                </DropdownMenuItem>
              ))}
              <DropdownMenuItem render={<Link href={signedIn ? "/dashboard" : "/login"} />}>
                {signedIn ? t("dashboard") : t("login")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

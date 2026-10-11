"use client";

import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, User as UserIcon } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { useMe } from "@/lib/queries";
import { Logo } from "./Logo";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { LinkButton } from "./LinkButton";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/dashboard", key: "dashboard" },
  { href: "/profile", key: "profile" },
  { href: "/billing", key: "billing" },
] as const;

/** Header of the signed-in area: navigation, "create exposé" CTA, language and account menu. */
export function AppHeader() {
  const t = useTranslations("nav");
  const me = useMe();
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();

  const logout = async () => {
    try {
      await api.logout();
    } finally {
      qc.clear();
      router.push("/");
    }
  };

  return (
    <header data-app-chrome className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[var(--container-max)] items-center gap-4 px-4 sm:px-6">
        <Logo />
        <nav aria-label={t("main")} className="ml-4 hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname.startsWith(l.href) ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium hover:bg-neutral-50",
                pathname.startsWith(l.href) ? "text-neutral-950" : "text-neutral-600",
              )}
            >
              {t(l.key)}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <LinkButton href="/wizard/new" size="default" className="hidden sm:inline-flex">
            {t("createExpose")}
          </LinkButton>
          <LocaleSwitcher />
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon" aria-label={t("account")}>
                  <UserIcon aria-hidden="true" />
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="truncate">{me.data?.email}</DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              {LINKS.map((l) => (
                <DropdownMenuItem key={l.href} onClick={() => router.push(l.href)} className="md:hidden">
                  {t(l.key)}
                </DropdownMenuItem>
              ))}
              <DropdownMenuItem onClick={() => router.push("/wizard/new")} className="sm:hidden">
                {t("createExpose")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={logout}>
                <LogOut aria-hidden="true" />
                {t("logout")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

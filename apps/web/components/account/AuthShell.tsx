import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { Check } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { LocaleSwitcher } from "@/components/common/LocaleSwitcher";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { AuthShowcase } from "./AuthShowcase";
import { LegalLine } from "@/components/common/LegalLine";

/** Two-column frame for login/register: form on the left, product promise on the right. */
export async function AuthShell({ children }: { children: ReactNode }) {
  const t = await getTranslations("auth.side");
  const points = [t("point1"), t("point2"), t("point3")];
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <LocaleSwitcher />
          </div>
        </div>
        <main id="main" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 py-10">
          {children}
        </main>
        <LegalLine className="mx-auto w-full max-w-sm" />
      </div>
      <aside className="relative hidden flex-col justify-center gap-10 overflow-hidden bg-sand-100 px-16 py-10 lg:flex">
        <div className="absolute top-0 right-0 size-28 bg-ziegel-500 [clip-path:polygon(0_0,100%_100%,100%_0)]" aria-hidden="true" />
        <h2 className="max-w-md text-4xl leading-[1.08] tracking-[-0.03em]">{t("title")}</h2>
        <ul className="flex flex-col gap-3 text-[15px]">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-3">
              <Check className="mt-0.5 size-4 shrink-0 text-ziegel-600" aria-hidden="true" />
              {p}
            </li>
          ))}
        </ul>
        <AuthShowcase />
      </aside>
    </div>
  );
}

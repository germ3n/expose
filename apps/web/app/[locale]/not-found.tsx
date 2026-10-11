import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/common/Logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");
  return { title: t("notFoundTitle"), robots: { index: false } };
}

/** 404 inside a locale: translated, with a way back (the default Next page is English). */
export default async function NotFound() {
  const t = await getTranslations("common");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-5 text-center">
      <Logo />
      <h1 className="text-3xl tracking-[-0.02em]">{t("notFoundTitle")}</h1>
      <p className="text-muted-foreground">{t("notFoundText")}</p>
      <Link href="/" className={cn(buttonVariants({ size: "lg" }))}>
        {t("notFoundHome")}
      </Link>
    </main>
  );
}

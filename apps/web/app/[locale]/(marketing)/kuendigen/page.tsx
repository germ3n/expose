import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { setLocale } from "@/lib/set-locale";
import { localizedMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/routing";
import { Section } from "@/components/marketing/Section";
import { CancellationForm } from "@/components/common/CancellationForm";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "cancel" });
  return localizedMetadata({ locale, path: "/kuendigen", title: t("title"), description: t("subtitle"), noindex: true });
}

/** "Verträge hier kündigen" (§ 312k BGB): reachable without signing in, linked from every footer. */
export default async function CancelPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setLocale(locale);
  const t = await getTranslations("cancel");
  return (
    <Section className="min-h-[60dvh]">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <div className="flex flex-col gap-3">
          <h1 className="text-4xl tracking-[-0.025em]">{t("title")}</h1>
          <p className="text-neutral-600">{t("subtitle")}</p>
        </div>
        <CancellationForm />
      </div>
    </Section>
  );
}

"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatCurrency } from "@/lib/format";
import { usePlans } from "@/lib/queries";
import { grossPrice, siteConfig } from "@/lib/site-config";
import type { BillingInterval, Locale } from "@/lib/types";
import { BillingToggle } from "@/components/common/BillingToggle";
import { PlanCard } from "@/components/common/PlanCard";
import { StartCta } from "./StartCta";
import { Section, SectionHead } from "./Section";

const PLANS = ["starter", "pro", "ultra"] as const;

/** Pricing: single exposé (30 EUR net, shown with VAT) plus Starter/Pro/Ultra (prices from `GET /billing/plans`) with interval toggle. */
export function PricingSection() {
  const t = useTranslations("pricing");
  const locale = useLocale() as Locale;
  const [interval, setInterval] = useState<BillingInterval>("month");
  const vat = { vat: siteConfig.vatPercent };
  const plans = usePlans();

  return (
    <Section id="pricing">
      <SectionHead eyebrow={t("eyebrow")} title={t("title")} lead={t("subtitle")} />
      <BillingToggle
        className="mb-5 sm:mb-8"
        value={interval}
        onChange={setInterval}
        labels={{ month: t("monthly"), year: t("yearly"), yearHint: t("yearlyHint"), group: t("intervalLabel") }}
      />
      <div className="grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-4">
        <PlanCard
          name={t("single.name")}
          audience={t("single.audience")}
          price={formatCurrency(grossPrice(siteConfig.singlePriceNet), "EUR", locale)}
          priceNote={t("single.note")}
          netNote={t("netNote", { price: formatCurrency(siteConfig.singlePriceNet, "EUR", locale) })}
          perExpose={t("single.per")}
          features={[t("single.f1"), t("single.f2"), t("featuresCommon"), t("single.f3")]}
          cta={<StartCta label={t("single.cta")} variant="outline" arrow={false} />}
        />
        {PLANS.map((p) => {
          const plan = plans.data?.find((x) => x.name === p);
          const price = plan?.prices[interval];
          const quota = plan?.monthly_quota ?? null;
          const net = price?.amount != null ? price.amount / 100 : null;
          const amount = net != null ? grossPrice(net) : null;
          const perBrochure =
            amount != null && quota
              ? formatCurrency(interval === "month" ? amount / quota : amount / (quota * 12), price!.currency, locale)
              : null;
          return (
            <PlanCard
              key={p}
              name={t(`plans.${p}.name`)}
              audience={t(`plans.${p}.audience`)}
              price={amount != null ? formatCurrency(amount, price!.currency, locale) : t("tbd")}
              priceNote={interval === "month" ? t("perMonth") : t("perYear")}
              netNote={net != null ? t("netNote", { price: formatCurrency(net, price!.currency, locale) }) : undefined}
              perExpose={perBrochure ? t("perExpose", { price: perBrochure }) : t("perExposeTbd")}
              features={[
                quota != null ? t("quota", { n: quota }) : t("quotaTbd"),
                t("expiresNote"),
                t("storageSub"),
                t("featuresCommon"),
              ]}
              featured={p === "pro"}
              badge={p === "pro" ? t("recommended") : undefined}
              cta={<StartCta label={t("planCta")} variant={p === "pro" ? "secondary" : "default"} arrow={false} />}
            />
          );
        })}
      </div>
      <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-neutral-600">
        <li>{t("below1")}</li>
        <li>{t("below2")}</li>
        <li>{t("below3")}</li>
      </ul>
      <p className="mt-3 text-sm font-medium">{t("vatNote", vat)}</p>
    </Section>
  );
}

"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/format";
import type { Locale, User } from "@/lib/types";
import { Progress } from "@/components/ui/progress";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Plan and monthly quota summary (or the single-purchase hint when there is no plan). */
export function PlanQuota({ user }: { user: User }) {
  const t = useTranslations("dashboard.plan");
  const tp = useTranslations("pricing.plans");
  const locale = useLocale() as Locale;
  const plan = user.plan;

  if (!plan && (user.free_exposes_remaining ?? 0) > 0) {
    return (
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-sand-100 p-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg">{t("freeTitle")}</h2>
          <p className="max-w-xl text-sm text-neutral-700">{t("freeText")}</p>
        </div>
        <Link href="/billing" className={cn(buttonVariants({ variant: "outline" }))}>
          {t("compare")}
        </Link>
      </section>
    );
  }

  if (!plan) {
    return (
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-sand-100 p-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg">{t("noneTitle")}</h2>
          <p className="max-w-xl text-sm text-neutral-700">{t("noneText")}</p>
        </div>
        <Link href="/billing" className={cn(buttonVariants({ variant: "outline" }))}>
          {t("compare")}
        </Link>
      </section>
    );
  }
  const left = Math.max(0, plan.quota_total - plan.quota_used);
  const pct = plan.quota_total > 0 ? Math.min(100, (plan.quota_used / plan.quota_total) * 100) : 0;
  return (
    <section className="flex flex-col gap-3 rounded-xl bg-neutral-50 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg">
          {t("title", { plan: tp(`${plan.name}.name`) })}
        </h2>
        <span className="font-mono text-xs text-muted-foreground">
          {t("renews", { date: formatDate(plan.current_period_end, locale) })}
        </span>
      </div>
      <Progress value={pct} aria-label={t("quotaLabel")} />
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>{t("quota", { left, total: plan.quota_total })}</span>
        <span className="text-muted-foreground">{t("expires")}</span>
      </div>
    </section>
  );
}

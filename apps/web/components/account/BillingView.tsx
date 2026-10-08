"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { qk, useErrorMessage, useInvoices, useMe, usePlans } from "@/lib/queries";
import { formatCurrency, formatDate } from "@/lib/format";
import { siteConfig } from "@/lib/site-config";
import type { BillingInterval, Locale, PlanName } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/common/PageHeader";
import { PlanCard } from "@/components/common/PlanCard";
import { BillingToggle } from "@/components/common/BillingToggle";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Spinner } from "@/components/common/Spinner";

function go(url: string) {
  window.location.assign(url);
}

/** Plans, subscribe, customer portal and invoices. */
export function BillingView() {
  const t = useTranslations("billing");
  const tp = useTranslations("pricing");
  const locale = useLocale() as Locale;
  const qc = useQueryClient();
  const errMsg = useErrorMessage();
  const me = useMe();
  const plans = usePlans();
  const invoices = useInvoices();
  const params = useSearchParams();
  const [interval, setInterval] = useState<BillingInterval>("month");

  useEffect(() => {
    const c = params.get("checkout");
    if (c === "success") {
      toast.success(t("checkoutSuccess"));
      qc.invalidateQueries({ queryKey: qk.me });
      qc.invalidateQueries({ queryKey: qk.invoices });
    } else if (c === "cancel") toast.info(t("checkoutCancel"));
  }, [params, qc, t]);

  const subscribe = useMutation({
    mutationFn: (plan: PlanName) => api.subscribe(plan, interval),
    onSuccess: (r) => go(r.url),
    onError: (e) => toast.error(errMsg(e)),
  });
  const portal = useMutation({
    mutationFn: () => api.portal(),
    onSuccess: (r) => go(r.url),
    onError: (e) => toast.error(errMsg(e)),
  });

  const current = me.data?.plan ?? null;

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={
          current ? (
            <Button variant="outline" onClick={() => portal.mutate()} disabled={portal.isPending}>
              {portal.isPending ? <Spinner /> : null}
              {t("manage")}
            </Button>
          ) : null
        }
      />

      {current ? (
        <section className="rounded-xl bg-neutral-50 p-5 text-sm">
          <h2 className="mb-1 text-lg">{t("currentPlan", { plan: tp(`plans.${current.name}.name`) })}</h2>
          <p className="text-muted-foreground">
            {t("currentDetails", {
              left: Math.max(0, current.quota_total - current.quota_used),
              total: current.quota_total,
              date: formatDate(current.current_period_end, locale),
            })}
          </p>
        </section>
      ) : null}

      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-2xl">{t("plans")}</h2>
          <BillingToggle
            value={interval}
            onChange={setInterval}
            labels={{ month: tp("monthly"), year: tp("yearly"), yearHint: tp("yearlyHint"), group: tp("intervalLabel") }}
          />
        </div>
        {plans.isError ? <ErrorBanner message={errMsg(plans.error)} /> : null}
        {plans.isLoading ? (
          <Skeleton className="h-80 w-full" />
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {plans.data?.map((p) => {
              const price = p.prices[interval];
              const isCurrent = current?.name === p.name && current.interval === interval;
              return (
                <PlanCard
                  key={p.name}
                  name={tp(`plans.${p.name}.name`)}
                  audience={tp(`plans.${p.name}.audience`)}
                  price={price?.amount != null ? formatCurrency(price.amount / 100, price.currency, locale) : tp("tbd")}
                  priceNote={interval === "month" ? tp("perMonth") : tp("perYear")}
                  features={[
                    p.monthly_quota != null ? tp("quota", { n: p.monthly_quota }) : tp("quotaTbd"),
                    tp("expiresNote"),
                    tp("storageSub"),
                    tp("vatNote", { vat: siteConfig.vatPercent }),
                  ]}
                  featured={p.name === "pro"}
                  badge={p.name === "pro" ? tp("recommended") : undefined}
                  cta={
                    <Button
                      variant={p.name === "pro" ? "secondary" : "default"}
                      disabled={isCurrent || subscribe.isPending || price?.amount == null}
                      onClick={() => subscribe.mutate(p.name)}
                    >
                      {isCurrent ? t("active") : price?.amount == null ? t("unavailable") : t("subscribe")}
                    </Button>
                  }
                />
              );
            })}
          </div>
        )}
        <p className="text-xs text-muted-foreground">{tp("vatNote", { vat: siteConfig.vatPercent })}</p>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl">{t("invoices")}</h2>
        {invoices.isError ? <ErrorBanner message={errMsg(invoices.error)} /> : null}
        {invoices.data && invoices.data.length === 0 ? <p className="text-muted-foreground">{t("noInvoices")}</p> : null}
        {invoices.data && invoices.data.length > 0 ? (
          <div className="overflow-x-auto rounded-xl shadow-sm">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-neutral-50 font-mono text-xs text-muted-foreground uppercase">
                <tr>
                  {(["number", "date", "net", "tax", "gross"] as const).map((c) => (
                    <th key={c} scope="col" className="px-4 py-3 font-medium">
                      {t(`col.${c}`)}
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">{t("col.pdf")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoices.data.map((i) => (
                  <tr key={i.id} className="border-t border-border">
                    <td className="px-4 py-3 font-mono">{i.number}</td>
                    <td className="px-4 py-3">{formatDate(i.issued_at, locale)}</td>
                    <td className="px-4 py-3">{formatCurrency(i.amount_net, i.currency, locale)}</td>
                    <td className="px-4 py-3">{formatCurrency(i.tax, i.currency, locale)}</td>
                    <td className="px-4 py-3">{formatCurrency(i.amount_gross, i.currency, locale)}</td>
                    <td className="px-4 py-3 text-right">
                      <a href={i.pdf_url} className="font-medium underline underline-offset-2" target="_blank" rel="noreferrer">
                        {t("col.pdf")}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </div>
  );
}

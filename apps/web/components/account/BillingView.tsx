"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { qk, useErrorMessage, useInvoices, useMe, usePlans } from "@/lib/queries";
import { formatCurrency, formatDate } from "@/lib/format";
import { grossPrice, siteConfig } from "@/lib/site-config";
import type { BillingInterval, Locale, PlanName } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { PlanCard } from "@/components/common/PlanCard";
import { BillingToggle } from "@/components/common/BillingToggle";
import { WaiverCheckbox } from "@/components/common/WaiverCheckbox";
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
  // Show the user's own billing period until they pick another one, so their plan is visible right away.
  const [picked, setPicked] = useState<BillingInterval | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [waiver, setWaiver] = useState(false); // consumer consent before a new subscription
  const [target, setTarget] = useState<{ plan: PlanName; upgrade: boolean } | null>(null);

  useEffect(() => {
    const c = params.get("checkout");
    if (c === "success") {
      toast.success(t("checkoutSuccess"));
      qc.invalidateQueries({ queryKey: qk.me });
      qc.invalidateQueries({ queryKey: qk.invoices });
    } else if (c === "cancel") toast.info(t("checkoutCancel"));
  }, [params, qc, t]);

  const subscribe = useMutation({
    mutationFn: (plan: PlanName) => api.subscribe(plan, interval, waiver),
    onSuccess: (r) => go(r.url),
    onError: (e) => toast.error(errMsg(e)),
  });
  const changePlan = useMutation({
    mutationFn: (v: { plan: PlanName; interval: BillingInterval }) => api.changePlan(v.plan, v.interval),
    onSuccess: (r) => {
      toast.success(r.pending ? t("planScheduled", { date: formatDate(r.current_period_end, locale) }) : t("planChanged"));
      qc.invalidateQueries({ queryKey: qk.me });
      qc.invalidateQueries({ queryKey: qk.invoices });
      setTarget(null);
    },
    onError: (e) => {
      toast.error(errMsg(e));
      setTarget(null);
    },
  });
  const cancel = useMutation({
    mutationFn: (stop: boolean) => (stop ? api.cancelPlan() : api.resumePlan()),
    onSuccess: (r) => {
      toast.success(r.cancel_at_period_end ? t("canceledToast", { date: formatDate(r.current_period_end, locale) }) : t("resumedToast"));
      qc.invalidateQueries({ queryKey: qk.me });
      setConfirmCancel(false);
    },
    onError: (e) => {
      toast.error(errMsg(e));
      setConfirmCancel(false);
    },
  });
  const portal = useMutation({
    mutationFn: () => api.portal(),
    onSuccess: (r) => go(r.url),
    onError: (e) => toast.error(errMsg(e)),
  });

  const current = me.data?.plan ?? null;
  // A free plan from an invite has nothing at Stripe: no portal, no change or cancellation. For choosing a plan the
  // account counts as having none: subscribing goes through checkout, and the paid plan replaces the free one.
  const comp = !!current?.complimentary;
  const paid = comp ? null : current;
  const interval: BillingInterval = picked ?? current?.interval ?? "month";

  /** A higher tier applies now (and is charged right away); anything else waits for the end of the period. */
  const isUpgrade = (name: PlanName): boolean => {
    const order = plans.data?.map((p) => p.name) ?? [];
    return !!current && order.indexOf(name) > order.indexOf(current.name);
  };
  const endDate = current ? formatDate(current.current_period_end, locale) : "";

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={
          paid ? (
            <Button variant="outline" onClick={() => portal.mutate()} disabled={portal.isPending}>
              {portal.isPending ? <Spinner /> : null}
              {t("manage")}
            </Button>
          ) : null
        }
      />

      {current && comp ? (
        <section className="rounded-xl bg-neutral-50 p-5 text-sm">
          <h2 className="mb-1 text-lg">{t("currentPlan", { plan: tp(`plans.${current.name}.name`) })}</h2>
          <p className="text-muted-foreground">
            {t("compDetails", {
              left: Math.max(0, current.quota_total - current.quota_used),
              total: current.quota_total,
              date: endDate,
            })}
          </p>
          <p className="mt-3">{t("compNotice", { date: endDate })}</p>
        </section>
      ) : current ? (
        <section className="rounded-xl bg-neutral-50 p-5 text-sm">
          <h2 className="mb-1 text-lg">{t("currentPlan", { plan: tp(`plans.${current.name}.name`) })}</h2>
          <p className="text-muted-foreground">
            {t("currentDetails", {
              left: Math.max(0, current.quota_total - current.quota_used),
              total: current.quota_total,
              date: formatDate(current.current_period_end, locale),
            })}
          </p>
          {current.cancel_at_period_end ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <p>{t("cancelNotice", { date: endDate })}</p>
              <Button variant="outline" size="sm" disabled={cancel.isPending} onClick={() => cancel.mutate(false)}>
                {t("resume")}
              </Button>
            </div>
          ) : (
            <div className="mt-3">
              <Button variant="outline" size="sm" disabled={cancel.isPending} onClick={() => setConfirmCancel(true)}>
                {t("cancelSubscription")}
              </Button>
            </div>
          )}
          {current.pending ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <p>
                {t("pendingNotice", {
                  plan: tp(`plans.${current.pending.name}.name`),
                  interval: t(current.pending.interval === "year" ? "yearly" : "monthly"),
                  date: endDate,
                })}
              </p>
              <Button
                variant="outline"
                size="sm"
                disabled={changePlan.isPending}
                onClick={() => changePlan.mutate({ plan: current.name, interval: current.interval })}
              >
                {t("keepCurrent")}
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-2xl">{t("plans")}</h2>
          <BillingToggle
            value={interval}
            onChange={setPicked}
            labels={{ month: tp("monthly"), year: tp("yearly"), yearHint: tp("yearlyHint"), group: tp("intervalLabel") }}
          />
        </div>
        {!paid ? (
          <WaiverCheckbox id="waiver" text={t("waiver")} linkLabel={t("waiverLink")} checked={waiver} onChange={setWaiver} />
        ) : null}
        {plans.isError ? <ErrorBanner message={errMsg(plans.error)} /> : null}
        {plans.isLoading ? (
          <Skeleton className="h-80 w-full" />
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {plans.data?.map((p) => {
              const price = p.prices[interval];
              const isCurrent = paid?.name === p.name && paid.interval === interval;
              const isScheduled = paid?.pending?.name === p.name && paid.pending.interval === interval;
              return (
                <PlanCard
                  key={p.name}
                  name={tp(`plans.${p.name}.name`)}
                  audience={tp(`plans.${p.name}.audience`)}
                  price={price?.amount != null ? formatCurrency(grossPrice(price.amount / 100), price.currency, locale) : tp("tbd")}
                  priceNote={interval === "month" ? tp("perMonth") : tp("perYear")}
                  netNote={price?.amount != null ? tp("netNote", { price: formatCurrency(price.amount / 100, price.currency, locale) }) : undefined}
                  features={[
                    p.monthly_quota != null ? tp("quota", { n: p.monthly_quota }) : tp("quotaTbd"),
                    tp("expiresNote"),
                    tp("storageSub"),
                  ]}
                  featured={p.name === "pro"}
                  badge={p.name === "pro" ? tp("recommended") : undefined}
                  cta={
                    <Button
                      variant={p.name === "pro" ? "secondary" : "default"}
                      disabled={isCurrent || isScheduled || subscribe.isPending || changePlan.isPending || price?.amount == null || (!paid && !waiver)}
                      onClick={() => (paid ? setTarget({ plan: p.name, upgrade: isUpgrade(p.name) }) : subscribe.mutate(p.name))}
                    >
                      {isCurrent
                        ? t("active")
                        : isScheduled
                          ? t("scheduled", { date: endDate })
                          : price?.amount == null
                            ? t("unavailable")
                            : paid
                              ? isUpgrade(p.name)
                                ? t("upgrade")
                                : t("switch")
                              : t("subscribe")}
                    </Button>
                  }
                />
              );
            })}
          </div>
        )}
        <p className="text-xs text-muted-foreground">{tp("vatNote", { vat: siteConfig.vatPercent })}</p>
      </section>

      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={(open) => !open && !cancel.isPending && setConfirmCancel(false)}
        title={t("confirmCancelTitle")}
        description={t("confirmCancelBody", { date: endDate })}
        confirmLabel={t("confirmCancelCta")}
        cancelLabel={t("keepIt")}
        destructive
        busy={cancel.isPending}
        onConfirm={() => cancel.mutate(true)}
      />

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(open) => !open && !changePlan.isPending && setTarget(null)}
        title={target ? t(target.upgrade ? "confirmUpgradeTitle" : "confirmSwitchTitle", { plan: tp(`plans.${target.plan}.name`) }) : ""}
        description={target ? t(target.upgrade ? "confirmUpgradeBody" : "confirmSwitchBody", { date: endDate }) : undefined}
        confirmLabel={t("confirmCta")}
        cancelLabel={t("cancelCta")}
        busy={changePlan.isPending}
        onConfirm={() => target && changePlan.mutate({ plan: target.plan, interval })}
      />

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
                    <td className="px-4 py-3">{formatCurrency(i.amount_net / 100, i.currency, locale)}</td>
                    <td className="px-4 py-3">{formatCurrency(i.tax / 100, i.currency, locale)}</td>
                    <td className="px-4 py-3">{formatCurrency(i.amount_gross / 100, i.currency, locale)}</td>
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

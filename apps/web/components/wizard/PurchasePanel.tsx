"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, CreditCard, Lock, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { qk, useErrorMessage, useMe } from "@/lib/queries";
import { useWizard } from "@/lib/wizard/context";
import { computeMissing } from "@/lib/expose/fields";
import { formatCurrency } from "@/lib/format";
import { siteConfig } from "@/lib/site-config";
import type { Locale } from "@/i18n/routing";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { DownloadButton } from "@/components/common/DownloadButton";
import { ExportHtmlButton } from "@/components/common/ExportHtmlButton";
import { Spinner } from "@/components/common/Spinner";

/** Pay (30 EUR net + VAT) or use plan quota, then download. Shows the "no edits after download" warning. */
export function PurchasePanel() {
  const t = useTranslations("wizard.review.buy");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const qc = useQueryClient();
  const errMsg = useErrorMessage();
  const me = useMe();
  const params = useSearchParams();
  const { expose, required, refresh } = useWizard();

  const net = siteConfig.singlePriceNet;
  const gross = net * (1 + siteConfig.vatPercent / 100);
  const plan = me.data?.plan;
  const quotaLeft = plan ? plan.quota_total - plan.quota_used : 0;
  const useQuota = !!plan && quotaLeft > 0;
  const useFree = !useQuota && (me.data?.free_exposes_remaining ?? 0) > 0;
  const missing = computeMissing(expose.data, required);
  const blocked = missing.length > 0;
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    const c = params.get("checkout");
    if (c === "success") {
      toast.success(t("paidToast"));
      void refresh();
      qc.invalidateQueries({ queryKey: qk.me });
    } else if (c === "cancel") toast.info(t("cancelledToast"));
    // run once for the return from checkout
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkout = useMutation({
    mutationFn: async () => {
      // make sure the latest edits are saved before paying
      await refresh();
      return api.checkout(expose.id);
    },
    onSuccess: async (r) => {
      if (r.url) {
        setRedirecting(true);
        window.location.assign(r.url);
        return;
      }
      await refresh();
      qc.invalidateQueries({ queryKey: qk.me });
      toast.success(r.free ? t("freeUsed") : t("quotaUsed"));
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  const duplicate = useMutation({
    mutationFn: () => api.duplicateExpose(expose.id),
    onSuccess: (copy) => {
      qc.invalidateQueries({ queryKey: qk.exposes });
      toast.success(t("duplicated"));
      router.push(`/wizard/${copy.id}/1`);
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  const warning = (
    <Alert variant="destructive">
      <TriangleAlert aria-hidden="true" />
      <AlertTitle>{t("lockWarningTitle")}</AlertTitle>
      <AlertDescription>{t("lockWarningText")}</AlertDescription>
    </Alert>
  );

  if (expose.status === "downloaded") {
    return (
      <div className="flex flex-col gap-4">
        <Alert>
          <Lock aria-hidden="true" />
          <AlertTitle>{t("lockedTitle")}</AlertTitle>
          <AlertDescription>{t("lockedText")}</AlertDescription>
        </Alert>
        <DownloadButton exposeId={expose.id} status="downloaded" title={expose.title} size="lg" />
        <ExportHtmlButton exposeId={expose.id} title={expose.title} size="lg" />
        <Button variant="outline" size="lg" onClick={() => duplicate.mutate()} disabled={duplicate.isPending}>
          {duplicate.isPending ? <Spinner /> : <Copy aria-hidden="true" />}
          {t("duplicate")}
        </Button>
        <p className="text-xs text-muted-foreground">{t("duplicateHint")}</p>
      </div>
    );
  }

  if (expose.status === "purchased") {
    return (
      <div className="flex flex-col gap-4">
        <p className="rounded-lg bg-status-success-bg p-3 text-sm text-status-success" role="status">
          {t("paid")}
        </p>
        {warning}
        <DownloadButton exposeId={expose.id} status="purchased" title={expose.title} size="lg" onDownloaded={refresh} />
        <ExportHtmlButton exposeId={expose.id} title={expose.title} size="lg" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 rounded-xl bg-neutral-50 p-5">
        {useQuota ? (
          <>
            <h3 className="text-lg">{t("quotaTitle")}</h3>
            <p className="text-sm text-muted-foreground">{t("quotaText", { left: quotaLeft, total: plan!.quota_total })}</p>
          </>
        ) : useFree ? (
          <>
            <h3 className="text-lg">{t("freeTitle")}</h3>
            <p className="text-sm text-muted-foreground">{t("freeText")}</p>
          </>
        ) : (
          <>
            <h3 className="text-lg">{t("title")}</h3>
            <p className="font-heading text-4xl font-light tracking-[-0.03em]">
              {formatCurrency(net, "EUR", locale)}{" "}
              <span className="font-sans text-sm tracking-normal text-muted-foreground">{t("net")}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              {t("vat", { vat: siteConfig.vatPercent, gross: formatCurrency(gross, "EUR", locale) })}
            </p>
          </>
        )}
      </div>
      {warning}
      {blocked ? <p className="text-sm text-status-warning">{t("blocked")}</p> : null}
      <Button size="lg" disabled={blocked || checkout.isPending || redirecting} onClick={() => checkout.mutate()}>
        {checkout.isPending || redirecting ? <Spinner /> : <CreditCard aria-hidden="true" />}
        {useQuota ? t("useQuota") : useFree ? t("useFree") : t("pay")}
      </Button>
      <p className="text-xs text-muted-foreground">{t("watermarkNote")}</p>
    </div>
  );
}

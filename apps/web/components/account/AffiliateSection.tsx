"use client";

import { useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { qk, useAffiliate, useErrorMessage } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/common/Spinner";

/** Profile: create the personal referral link, copy it, and see what it brought in. */
export function AffiliateSection() {
  const t = useTranslations("profile.affiliate");
  const qc = useQueryClient();
  const errMsg = useErrorMessage();
  const affiliate = useAffiliate();
  const create = useMutation({
    mutationFn: api.createAffiliateCode,
    onSuccess: (a) => qc.setQueryData(qk.affiliate, a),
    onError: (e) => toast.error(errMsg(e)),
  });
  const a = affiliate.data;
  // the API builds the link from its configured public URL; in the browser the current origin is always right
  const link = a?.code ? `${typeof window === "undefined" ? "" : window.location.origin}/?ref=${a.code}` : "";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success(t("copied"));
    } catch {
      toast.error(errMsg(null));
    }
  };

  return (
    <section className="flex flex-col gap-4 rounded-xl bg-card p-6 shadow-sm">
      <h2 className="text-xl">{t("title")}</h2>
      <p className="text-sm text-muted-foreground">{t("text")}</p>
      {a && (a.reward_inviter > 0 || a.reward_invitee > 0) ? (
        <p className="rounded-lg bg-neutral-50 p-3 text-sm">
          {a.reward_inviter > 0 ? t(a.reward_after === "payment" ? "rewardInviterPaid" : "rewardInviter", { n: a.reward_inviter }) : null}{" "}
          {a.reward_invitee > 0 ? t("rewardInvitee", { n: a.reward_invitee }) : null}{" "}
          {a.reward_inviter > 0 && a.reward_cap > 0 ? t("rewardCap", { done: a.rewarded_signups, cap: a.reward_cap }) : null}
        </p>
      ) : null}
      {affiliate.isLoading ? (
        <Skeleton className="h-10 w-full" />
      ) : a?.code ? (
        <>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input readOnly value={link} aria-label={t("link")} onFocus={(e) => e.target.select()} className="font-mono text-sm" />
            <Button type="button" variant="outline" onClick={copy}>
              <Copy aria-hidden="true" />
              {t("copy")}
            </Button>
          </div>
          <dl className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <dt className="text-muted-foreground">{t("code")}</dt>
              <dd className="font-mono text-lg">{a.code}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t("signups")}</dt>
              <dd className="text-lg">{a.signups}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t("customers")}</dt>
              <dd className="text-lg">{a.customers}</dd>
            </div>
          </dl>
        </>
      ) : (
        <div>
          <Button type="button" variant="outline" onClick={() => create.mutate()} disabled={create.isPending}>
            {create.isPending ? <Spinner /> : null}
            {t("create")}
          </Button>
        </div>
      )}
    </section>
  );
}

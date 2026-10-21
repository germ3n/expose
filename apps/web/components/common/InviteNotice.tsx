"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { qk } from "@/lib/queries";

/**
 * Feedback for invite links. /?invite=CODE goes to the API (next.config.ts), which sends the visitor on with
 * `invite_status=redeemed|pending` (billing or sign-up page) or `invite_error=<error code>` (e.g. an expired link).
 * Shown once as a toast; the parameters are then taken out of the address so a reload or a copied URL does not repeat it.
 */
export function InviteNotice() {
  const t = useTranslations("invite");
  const te = useTranslations("errors");
  const qc = useQueryClient();

  useEffect(() => {
    const url = new URL(window.location.href);
    const status = url.searchParams.get("invite_status");
    const error = url.searchParams.get("invite_error");
    if (!status && !error) return;
    if (status === "redeemed") {
      toast.success(t("redeemed"));
      qc.invalidateQueries({ queryKey: qk.me }); // the free plan is new: show it
    } else if (status === "pending") {
      toast.info(t("pending"));
    }
    if (error) toast.error(te.has(error as never) ? te(error as never) : te("unknown_error"));
    url.searchParams.delete("invite_status");
    url.searchParams.delete("invite_error");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [qc, t, te]);

  return null;
}

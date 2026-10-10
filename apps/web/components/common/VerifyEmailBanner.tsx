"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Mail } from "lucide-react";
import { api } from "@/lib/api";
import { useErrorMessage, useMe } from "@/lib/queries";
import { Button } from "@/components/ui/button";

/** Reminder for signed-in users who have not confirmed their e-mail address yet. Nothing is blocked. */
export function VerifyEmailBanner() {
  const t = useTranslations("auth.verifyBanner");
  const errMsg = useErrorMessage();
  const me = useMe();
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | string>("idle");

  if (!me.data || me.data.email_verified) return null;

  const resend = async () => {
    setStatus("sending");
    try {
      await api.resendVerification();
      setStatus("sent");
    } catch (e) {
      setStatus(`error:${errMsg(e)}`);
    }
  };

  return (
    <div role="status" className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-status-warning-bg p-4 text-sm text-status-warning">
      <Mail className="size-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">{t("text", { email: me.data.email })}</span>
      {status === "sent" ? (
        <span>{t("sent")}</span>
      ) : (
        <Button size="sm" variant="outline" onClick={resend} disabled={status === "sending"}>
          {t("resend")}
        </Button>
      )}
      {status.startsWith("error:") ? <span className="basis-full">{status.slice("error:".length)}</span> : null}
    </div>
  );
}

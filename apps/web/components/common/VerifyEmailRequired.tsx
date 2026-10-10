"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { api } from "@/lib/api";
import { qk, useErrorMessage } from "@/lib/queries";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/common/ErrorBanner";

/** Shown instead of the signed-in area until the user has confirmed their e-mail address. */
export function VerifyEmailRequired({ email }: { email: string }) {
  const t = useTranslations("auth.verifyRequired");
  const errMsg = useErrorMessage();
  const qc = useQueryClient();
  const router = useRouter();
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<string | null>) => {
    setBusy(true);
    try {
      const text = await fn();
      setMsg(text ? { kind: "ok", text } : null);
    } catch (e) {
      setMsg({ kind: "error", text: errMsg(e) });
    } finally {
      setBusy(false);
    }
  };

  const resend = () =>
    run(async () => {
      await api.resendVerification();
      return t("sent");
    });
  const check = () =>
    run(async () => {
      const me = await qc.fetchQuery({ queryKey: qk.me, queryFn: api.me, staleTime: 0 });
      return me.email_verified ? null : t("notYet");
    });
  const logout = async () => {
    await api.logout().catch(() => undefined);
    qc.clear();
    router.replace("/login");
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted">
        <Mail className="size-6" aria-hidden />
      </span>
      <h1 className="text-2xl tracking-[-0.03em]">{t("title")}</h1>
      <p className="text-muted-foreground">{t("text", { email })}</p>
      {msg?.kind === "error" ? <ErrorBanner message={msg.text} /> : null}
      {msg?.kind === "ok" ? (
        <p role="status" className="text-sm text-muted-foreground">
          {msg.text}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={check} disabled={busy}>
          {t("check")}
        </Button>
        <Button variant="outline" onClick={resend} disabled={busy}>
          {t("resend")}
        </Button>
        <Button variant="ghost" onClick={logout}>
          {t("logout")}
        </Button>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { qk, useErrorMessage } from "@/lib/queries";
import { LinkButton } from "@/components/common/LinkButton";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Spinner } from "@/components/common/Spinner";

/** Landing page of the confirmation link: sends the token to the API once and shows the result. */
export function VerifyEmail({ token }: { token?: string }) {
  const t = useTranslations("auth.verify");
  const errMsg = useErrorMessage();
  const qc = useQueryClient();
  const [state, setState] = useState<"pending" | "done" | string>("pending");
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true; // the token is checked once; React strict mode runs effects twice in dev
    api
      .verifyEmail(token)
      .then(() => {
        setState("done");
        void qc.invalidateQueries({ queryKey: qk.me });
      })
      .catch((e) => setState(`error:${errMsg(e)}`));
  }, [token, qc, errMsg]);

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl leading-tight tracking-[-0.03em]">{t("title")}</h1>
        {state === "pending" && token ? <p className="text-muted-foreground">{t("subtitle")}</p> : null}
      </div>
      {!token ? (
        <ErrorBanner message={t("missingToken")} />
      ) : state === "pending" ? (
        <Spinner />
      ) : state === "done" ? (
        <>
          <p role="status" className="rounded-lg bg-status-success-bg p-4 text-sm text-status-success">
            {t("done")}
          </p>
          <LinkButton href="/dashboard">{t("toApp")}</LinkButton>
        </>
      ) : (
        <>
          <ErrorBanner message={state.slice("error:".length)} />
          <LinkButton href="/login" variant="outline">
            {t("retry")}
          </LinkButton>
        </>
      )}
    </>
  );
}

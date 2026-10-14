"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Printer } from "lucide-react";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useErrorMessage, useFieldErrorMessage, useMe } from "@/lib/queries";
import type { Locale } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "./FormField";
import { SelectField } from "./SelectField";
import { ErrorBanner } from "./ErrorBanner";
import { Spinner } from "./Spinner";
import { useCaptcha } from "@/lib/captcha";
import { CaptchaWidget } from "./CaptchaWidget";

const schema = z
  .object({
    name: z.string().trim().min(1, { error: "required" }).max(255),
    email: z.email({ error: "invalid_email" }),
    contract: z.string().trim().max(255),
    kind: z.enum(["ordinary", "extraordinary"]),
    reason: z.string().trim().max(2000),
    website: z.string(), // honeypot, hidden from people
  })
  .refine((v) => v.kind === "ordinary" || v.reason.length > 0, { path: ["reason"], error: "required" });
type Values = z.infer<typeof schema>;
type Done = Values & { id: string; receivedAt: string; endsAt: string | null };

/**
 * "Verträge hier kündigen" (§ 312k BGB): cancel without signing in. The confirmation shows what was sent, with date and
 * time, and can be printed or saved as PDF; the same goes out by email at once.
 */
export function CancellationForm() {
  const t = useTranslations("cancel");
  const locale = useLocale() as Locale;
  const errMsg = useErrorMessage();
  const fieldMsg = useFieldErrorMessage();
  const me = useMe();
  const [done, setDone] = useState<Done | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const captcha = useCaptcha("cancel");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", contract: "", kind: "ordinary", reason: "", website: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const kind = useWatch({ control: form.control, name: "kind" });

  const email = me.data?.email;
  useEffect(() => {
    if (email && !form.getValues("email")) form.setValue("email", email);
  }, [email, form]);

  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    try {
      const r = await api.cancel({
        name: v.name,
        email: v.email,
        contract: v.contract || undefined,
        kind: v.kind,
        reason: v.kind === "extraordinary" ? v.reason : undefined,
        locale,
        website: v.website || undefined,
        captcha: await captcha.getToken(),
      });
      setDone({ ...v, id: r.id, receivedAt: r.received_at, endsAt: r.ends_at });
    } catch (e) {
      setFormError(errMsg(e));
    }
  });

  if (done) {
    const when = new Intl.DateTimeFormat(locale === "de" ? "de-DE" : "en-GB", { dateStyle: "long", timeStyle: "short" }).format(new Date(done.receivedAt));
    const rows: [string, string][] = [
      [t("name"), done.name],
      [t("email"), done.email],
      [t("contract"), done.contract || "–"],
      [t("kind"), t(`kinds.${done.kind}`)],
      ...(done.kind === "extraordinary" ? ([[t("reason"), done.reason]] as [string, string][]) : []),
      [t("receivedAt"), when],
      [t("reference"), done.id],
    ];
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl bg-card p-6 shadow-sm" role="status">
        <CheckCircle2 className="size-8 text-status-success" aria-hidden="true" />
        <h2 className="text-xl">{t("doneTitle")}</h2>
        <p className="text-muted-foreground">
          {done.endsAt ? t("doneEnds", { date: formatDate(done.endsAt, locale) }) : t("doneUnknown")} {t("doneMail")}
        </p>
        <dl className="grid w-full grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="break-words">{v}</dd>
            </div>
          ))}
        </dl>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer aria-hidden="true" />
          {t("print")}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-xl bg-card p-6 shadow-sm">
      {formError ? <ErrorBanner message={formError} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t("name")} htmlFor="cancel-name" required error={fieldMsg(errors.name?.message)}>
          <Input id="cancel-name" autoComplete="name" aria-invalid={!!errors.name} {...form.register("name")} />
        </FormField>
        <FormField label={t("email")} htmlFor="cancel-email" required hint={t("emailHint")} error={fieldMsg(errors.email?.message)}>
          <Input id="cancel-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
        </FormField>
      </div>
      <FormField label={t("contract")} htmlFor="cancel-contract" hint={t("contractHint")}>
        <Input id="cancel-contract" {...form.register("contract")} />
      </FormField>
      <FormField label={t("kind")} htmlFor="cancel-kind">
        <Controller
          control={form.control}
          name="kind"
          render={({ field }) => (
            <SelectField
              id="cancel-kind"
              value={field.value}
              onChange={field.onChange as (v: string) => void}
              options={(["ordinary", "extraordinary"] as const).map((k) => ({ value: k, label: t(`kinds.${k}`) }))}
            />
          )}
        />
      </FormField>
      {kind === "extraordinary" ? (
        <FormField label={t("reason")} htmlFor="cancel-reason" required error={fieldMsg(errors.reason?.message)}>
          <Textarea id="cancel-reason" rows={4} aria-invalid={!!errors.reason} {...form.register("reason")} />
        </FormField>
      ) : null}
      {/* honeypot: off-screen and skipped by keyboard and screen readers; bots fill it in */}
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label>
          Website
          <input type="text" tabIndex={-1} autoComplete="off" {...form.register("website")} />
        </label>
      </div>
      <CaptchaWidget container={captcha.container} />
      <div>
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? <Spinner /> : null}
          {t("submit")}
        </Button>
      </div>
    </form>
  );
}

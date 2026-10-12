"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api";
import { useErrorMessage, useFieldErrorMessage, useMe } from "@/lib/queries";
import { SUPPORT_TOPICS, type Locale } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "./FormField";
import { SelectField } from "./SelectField";
import { ErrorBanner } from "./ErrorBanner";
import { Spinner } from "./Spinner";
import { Link } from "@/i18n/navigation";
import { useCaptcha } from "@/lib/captcha";
import { CaptchaWidget } from "./CaptchaWidget";

const schema = z.object({
  name: z.string().trim().max(255),
  email: z.email({ error: "invalid_email" }),
  topic: z.enum(["general", "billing", "technical", "privacy", "feedback"]),
  message: z.string().trim().min(10, { error: "too_short" }).max(5000, { error: "too_long" }),
  website: z.string(), // honeypot, hidden from people
});
type Values = z.infer<typeof schema>;

/** Support contact form (works signed in or not; the e-mail is prefilled for signed-in users). */
export function SupportForm() {
  const t = useTranslations("support");
  const locale = useLocale() as Locale;
  const errMsg = useErrorMessage();
  const fieldMsg = useFieldErrorMessage();
  const me = useMe();
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const captcha = useCaptcha("support");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", topic: "general", message: "", website: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const email = me.data?.email;
  useEffect(() => {
    if (email && !form.getValues("email")) form.setValue("email", email);
  }, [email, form]);

  const onSubmit = form.handleSubmit(async (v) => {
    setFormError(null);
    try {
      await api.support({
        name: v.name || undefined,
        email: v.email,
        topic: v.topic,
        message: v.message,
        locale,
        website: v.website || undefined,
        captcha: await captcha.getToken(),
      });
      setSent(true);
      form.reset({ name: v.name, email: v.email, topic: "general", message: "", website: "" });
    } catch (e) {
      setFormError(errMsg(e));
    }
  });

  if (sent) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl bg-card p-6 shadow-sm" role="status">
        <CheckCircle2 className="size-8 text-status-success" aria-hidden="true" />
        <h2 className="text-xl">{t("sentTitle")}</h2>
        <p className="text-muted-foreground">{t("sentText")}</p>
        <Button variant="outline" onClick={() => setSent(false)}>
          {t("another")}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-xl bg-card p-6 shadow-sm">
      {formError ? <ErrorBanner message={formError} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t("name")} htmlFor="support-name">
          <Input id="support-name" autoComplete="name" {...form.register("name")} />
        </FormField>
        <FormField label={t("email")} htmlFor="support-email" required error={fieldMsg(errors.email?.message)}>
          <Input id="support-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
        </FormField>
      </div>
      <FormField label={t("topic")} htmlFor="support-topic">
        <Controller
          control={form.control}
          name="topic"
          render={({ field }) => (
            <SelectField
              id="support-topic"
              value={field.value}
              onChange={field.onChange as (v: string) => void}
              options={SUPPORT_TOPICS.map((k) => ({ value: k, label: t(`topics.${k}`) }))}
            />
          )}
        />
      </FormField>
      <FormField label={t("message")} htmlFor="support-message" required hint={t("messageHint")} error={fieldMsg(errors.message?.message)}>
        <Textarea id="support-message" rows={7} aria-invalid={!!errors.message} {...form.register("message")} />
      </FormField>
      {/* honeypot: off-screen and skipped by keyboard and screen readers; bots fill it in */}
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label>
          Website
          <input type="text" tabIndex={-1} autoComplete="off" {...form.register("website")} />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">
        {t("privacy")}{" "}
        <Link href="/legal/privacy" className="underline underline-offset-2">
          {t("privacyLink")}
        </Link>
      </p>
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

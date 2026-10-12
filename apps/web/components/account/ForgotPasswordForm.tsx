"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { useCaptcha } from "@/lib/captcha";
import { useErrorMessage, useFieldErrorMessage } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/common/FormField";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Spinner } from "@/components/common/Spinner";
import { CaptchaWidget } from "@/components/common/CaptchaWidget";

const schema = z.object({ email: z.email({ error: "invalid_email" }) });
type Values = z.infer<typeof schema>;

export function ForgotPasswordForm() {
  const t = useTranslations("auth.forgot");
  const ta = useTranslations("auth");
  const errMsg = useErrorMessage();
  const fieldMsg = useFieldErrorMessage();
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const captcha = useCaptcha("forgot");
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "" } });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setFormError(null);
    try {
      await api.forgotPassword(email, await captcha.getToken());
      setSent(true);
    } catch (e) {
      setFormError(errMsg(e));
    }
  });

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl leading-tight tracking-[-0.03em]">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>
      {sent ? (
        <p role="status" className="rounded-lg bg-status-success-bg p-4 text-sm text-status-success">
          {t("sent")}
        </p>
      ) : (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          {formError ? <ErrorBanner message={formError} /> : null}
          <FormField label={ta("email")} htmlFor="email" error={fieldMsg(errors.email?.message)}>
            <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
          </FormField>
          <CaptchaWidget container={captcha.container} />
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? <Spinner /> : null}
            {t("submit")}
          </Button>
        </form>
      )}
      <Link href="/login" className="text-sm font-medium underline underline-offset-2">
        {t("back")}
      </Link>
    </>
  );
}

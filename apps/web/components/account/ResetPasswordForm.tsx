"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { useErrorMessage, useFieldErrorMessage } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/common/FormField";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Spinner } from "@/components/common/Spinner";

const schema = z.object({ password: z.string().min(8, { error: "password_too_short" }) });
type Values = z.infer<typeof schema>;

export function ResetPasswordForm({ token }: { token?: string }) {
  const t = useTranslations("auth.reset");
  const ta = useTranslations("auth");
  const errMsg = useErrorMessage();
  const fieldMsg = useFieldErrorMessage();
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { password: "" } });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ password }) => {
    setFormError(null);
    try {
      await api.resetPassword({ token: token ?? "", password });
      setDone(true);
      setTimeout(() => router.replace("/login"), 1500);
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
      {!token ? (
        <ErrorBanner message={t("missingToken")} />
      ) : done ? (
        <p role="status" className="rounded-lg bg-status-success-bg p-4 text-sm text-status-success">
          {t("done")}
        </p>
      ) : (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          {formError ? <ErrorBanner message={formError} /> : null}
          <FormField label={t("newPassword")} htmlFor="password" hint={ta("passwordHint")} error={fieldMsg(errors.password?.message)}>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              aria-invalid={!!errors.password}
              {...form.register("password")}
            />
          </FormField>
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? <Spinner /> : null}
            {t("submit")}
          </Button>
        </form>
      )}
      <Link href="/login" className="text-sm font-medium underline underline-offset-2">
        {ta("forgot.back")}
      </Link>
    </>
  );
}

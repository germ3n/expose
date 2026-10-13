"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useRouter } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import { useCaptcha } from "@/lib/captcha";
import { qk, useErrorMessage, useFieldErrorMessage } from "@/lib/queries";
import { safeNext } from "@/lib/safe-path";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/common/FormField";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Spinner } from "@/components/common/Spinner";
import { AppleButton } from "./AppleButton";
import { FacebookButton } from "./FacebookButton";
import { GoogleButton } from "./GoogleButton";
import { CaptchaWidget } from "@/components/common/CaptchaWidget";

const schema = z.object({
  email: z.email({ error: "invalid_email" }),
  password: z.string().min(1, { error: "required" }),
});
type Values = z.infer<typeof schema>;

export function LoginForm({ next, error }: { next?: string; error?: string }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const qc = useQueryClient();
  const errMsg = useErrorMessage();
  const fieldMsg = useFieldErrorMessage();
  const captcha = useCaptcha("login");
  // `error` is set when the Google sign-in was refused (e.g. too many new accounts from one network)
  const [formError, setFormError] = useState<string | null>(error ? errMsg(new ApiError(0, error)) : null);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });
  const { errors, isSubmitting } = form.formState;
  const target = safeNext(next);

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const user = await api.login({ ...values, captcha: await captcha.getToken() });
      qc.setQueryData(qk.me, user);
      router.replace(target, { locale: user.locale });
    } catch (e) {
      setFormError(errMsg(e));
    }
  });

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl leading-tight tracking-[-0.03em]">{t("login.title")}</h1>
        <p className="text-muted-foreground">{t("login.subtitle")}</p>
      </div>
      <GoogleButton next={target} />
      <AppleButton next={target} />
      <FacebookButton next={target} />
      <div className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        {t("or")}
      </div>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError ? <ErrorBanner message={formError} /> : null}
        <FormField label={t("email")} htmlFor="email" error={fieldMsg(errors.email?.message)}>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
        </FormField>
        <FormField
          label={t("password")}
          htmlFor="password"
          error={fieldMsg(errors.password?.message)}
          adornment={
            <Link href="/forgot-password" className="text-xs text-muted-foreground underline underline-offset-2">
              {t("login.forgot")}
            </Link>
          }
        >
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...form.register("password")}
          />
        </FormField>
        <CaptchaWidget container={captcha.container} />
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? <Spinner /> : null}
          {t("login.submit")}
        </Button>
      </form>
      <p className="text-sm">
        {t("login.noAccount")}{" "}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="font-medium underline underline-offset-2">
          {t("register.title")}
        </Link>
      </p>
    </>
  );
}

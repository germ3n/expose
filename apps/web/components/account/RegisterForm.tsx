"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useRouter } from "@/i18n/navigation";
import { getReferral } from "@/lib/referral";
import { api, isApiError } from "@/lib/api";
import { qk, useErrorMessage, useFieldErrorMessage } from "@/lib/queries";
import { guessRegion } from "@/lib/region-guess";
import { useCaptcha } from "@/lib/captcha";
import { safeNext } from "@/lib/safe-path";
import { REGION_CODES, type Locale, type RegionCode } from "@/lib/types";
import { locales } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/common/FormField";
import { SelectField } from "@/components/common/SelectField";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Spinner } from "@/components/common/Spinner";
import { CaptchaWidget } from "@/components/common/CaptchaWidget";
import { AppleButton } from "./AppleButton";
import { FacebookButton } from "./FacebookButton";
import { GoogleButton } from "./GoogleButton";

const schema = z.object({
  email: z.email({ error: "invalid_email" }),
  password: z.string().min(8, { error: "password_too_short" }),
  locale: z.enum(["de", "en", "es"]),
  region: z.enum(["DE", "ES", "GB", "US", "AU"]),
});
type Values = z.infer<typeof schema>;

/** Registration: e-mail + password (+ UI language and region), then straight into the wizard. */
export function RegisterForm({ next }: { next?: string }) {
  const t = useTranslations("auth");
  const tl = useTranslations("locales");
  const tr = useTranslations("regions");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const qc = useQueryClient();
  const errMsg = useErrorMessage();
  const fieldMsg = useFieldErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);
  const captcha = useCaptcha("register");

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: "",
      locale,
      region: guessRegion(typeof navigator === "undefined" ? undefined : navigator.language, locale),
    },
  });
  const { errors, isSubmitting } = form.formState;
  const target = safeNext(next, "/cv/new");

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const user = await api.register({ ...values, ref: getReferral() ?? undefined, captcha: await captcha.getToken() });
      qc.setQueryData(qk.me, user);
      router.replace(target, { locale: values.locale });
    } catch (e) {
      if (isApiError(e) && Object.keys(e.fields).length) {
        for (const [name, code] of Object.entries(e.fields)) {
          if (name in values) form.setError(name as keyof Values, { message: code });
        }
      } else {
        setFormError(errMsg(e));
      }
    }
  });

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl leading-tight tracking-[-0.03em]">{t("register.title")}</h1>
        <p className="text-muted-foreground">{t("register.subtitle")}</p>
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
        <FormField label={t("password")} htmlFor="password" hint={t("passwordHint")} error={fieldMsg(errors.password?.message)}>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...form.register("password")}
          />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label={t("language")} htmlFor="locale">
            <Controller
              control={form.control}
              name="locale"
              render={({ field }) => (
                <SelectField
                  id="locale"
                  value={field.value}
                  onChange={field.onChange}
                  options={locales.map((l) => ({ value: l, label: tl(l) }))}
                />
              )}
            />
          </FormField>
          <FormField label={t("region")} htmlFor="region" hint={t("regionHint")}>
            <Controller
              control={form.control}
              name="region"
              render={({ field }) => (
                <SelectField
                  id="region"
                  value={field.value}
                  onChange={(v) => field.onChange(v as RegionCode)}
                  options={REGION_CODES.map((r) => ({ value: r, label: tr(r) }))}
                />
              )}
            />
          </FormField>
        </div>
        <CaptchaWidget container={captcha.container} />
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? <Spinner /> : null}
          {t("register.submit")}
        </Button>
      </form>
      <p className="text-xs text-muted-foreground">
        {t.rich("register.legal", {
          terms: (chunks) => (
            <Link href="/legal/terms" className="underline underline-offset-2">
              {chunks}
            </Link>
          ),
          privacy: (chunks) => (
            <Link href="/legal/privacy" className="underline underline-offset-2">
              {chunks}
            </Link>
          ),
        })}
      </p>
      <p className="text-sm">
        {t("register.haveAccount")}{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-medium underline underline-offset-2">
          {t("login.title")}
        </Link>
      </p>
    </>
  );
}

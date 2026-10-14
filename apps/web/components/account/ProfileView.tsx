"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { usePathname, useRouter } from "@/i18n/navigation";
import { api, saveBlob } from "@/lib/api";
import { qk, useErrorMessage, useProfile } from "@/lib/queries";
import { REGION_CODES, type Profile } from "@/lib/types";
import { locales } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { FormField } from "@/components/common/FormField";
import { SelectField } from "@/components/common/SelectField";
import { PageHeader } from "@/components/common/PageHeader";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Spinner } from "@/components/common/Spinner";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { CookieSettingsButton } from "@/components/common/Analytics";
import { AffiliateSection } from "./AffiliateSection";

const optionalText = z.string().trim().max(2000);
const schema = z.object({
  company: optionalText,
  name: optionalText,
  address: optionalText,
  locale: z.enum(["de", "en", "es"]),
  region: z.enum(["DE", "ES", "GB", "US", "AU"]),
});
type Values = z.infer<typeof schema>;

function toValues(p: Profile): Values {
  return { company: p.company ?? "", name: p.name ?? "", address: p.address ?? "", locale: p.locale, region: p.region };
}

/** Account settings: the details printed on invoices, UI language and country, referral link, data export. */
export function ProfileView() {
  const t = useTranslations("profile");
  const tl = useTranslations("locales");
  const tr = useTranslations("regions");
  const currentLocale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const errMsg = useErrorMessage();
  const profile = useProfile();
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const loaded = useRef(false);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { company: "", name: "", address: "", locale: "de", region: "DE" },
  });
  
  useEffect(() => {
    if (profile.data && !loaded.current) {
      loaded.current = true;
      form.reset(toValues(profile.data));
    }
  }, [profile.data, form]);

  const onSubmit = form.handleSubmit(async (v) => {
    setSaving(true);
    try {
      const saved = await api.updateProfile({
        company: v.company || null,
        name: v.name || null,
        address: v.address || null,
        locale: v.locale,
        region: v.region,
      });
      qc.setQueryData(qk.profile, saved);
      qc.invalidateQueries({ queryKey: qk.me });
      toast.success(t("saved"));
      if (v.locale !== currentLocale) router.replace(pathname, { locale: v.locale });
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  });

  const exportData = async () => {
    setExporting(true);
    try {
      saveBlob(await api.exportAccount(), "account-data.json");
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setExporting(false);
    }
  };

  const deleteAccount = async () => {
    try {
      await api.deleteAccount();
      qc.clear();
      router.replace("/");
    } catch (e) {
      setConfirmDeleteAccount(false);
      toast.error(errMsg(e));
    }
  };

  if (profile.isLoading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }
  if (profile.isError) return <ErrorBanner message={errMsg(profile.error)} />;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={t("title")} description={t("subtitle")} />
      <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-8">
          <section className="flex flex-col gap-4 rounded-xl bg-card p-6 shadow-sm">
            <h2 className="text-xl">{t("brokerData")}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t("company")} htmlFor="company">
                <Input id="company" autoComplete="organization" {...form.register("company")} />
              </FormField>
              <FormField label={t("name")} htmlFor="name">
                <Input id="name" autoComplete="name" {...form.register("name")} />
              </FormField>
              <FormField label={t("address")} htmlFor="address" className="sm:col-span-2">
                <Textarea id="address" rows={2} {...form.register("address")} />
              </FormField>
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-4 self-start rounded-xl bg-card p-6 shadow-sm lg:sticky lg:top-24">
          <h2 className="text-xl">{t("preferences")}</h2>
          <FormField label={t("uiLanguage")} htmlFor="locale">
            <Controller
              control={form.control}
              name="locale"
              render={({ field }) => (
                <SelectField id="locale" value={field.value} onChange={field.onChange} options={locales.map((l) => ({ value: l, label: tl(l) }))} />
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
                  onChange={field.onChange as (v: string) => void}
                  options={REGION_CODES.map((r) => ({ value: r, label: tr(r) }))}
                />
              )}
            />
          </FormField>
          <Button type="submit" size="lg" disabled={saving}>
            {saving ? <Spinner /> : null}
            {t("save")}
          </Button>
        </aside>
      </form>
      <AffiliateSection />
      <section className="flex flex-col gap-3 rounded-xl border border-border p-6">
        <h2 className="text-xl">{t("exportData")}</h2>
        <p className="text-sm text-muted-foreground">{t("exportDataText")}</p>
        <div>
          <Button type="button" variant="outline" onClick={exportData} disabled={exporting}>
            {exporting ? <Spinner /> : null}
            {t("exportDataButton")}
          </Button>
        </div>
        <CookieSettingsButton className="w-fit text-sm underline underline-offset-2" />
      </section>
      <section className="flex flex-col gap-3 rounded-xl border border-status-error/30 p-6">
        <h2 className="text-xl">{t("dangerZone")}</h2>
        <p className="text-sm text-muted-foreground">{t("deleteAccountText")}</p>
        <div>
          <Button type="button" variant="destructive" onClick={() => setConfirmDeleteAccount(true)}>
            {t("deleteAccount")}
          </Button>
        </div>
      </section>
      <ConfirmDialog
        open={confirmDeleteAccount}
        onOpenChange={setConfirmDeleteAccount}
        title={t("deleteAccountTitle")}
        description={t("deleteAccountText")}
        confirmLabel={t("deleteAccount")}
        cancelLabel={t("cancel")}
        destructive
        onConfirm={deleteAccount}
      />
    </div>
  );
}

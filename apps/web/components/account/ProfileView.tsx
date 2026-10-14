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
import { qk, useErrorMessage, useFieldErrorMessage, useProfile } from "@/lib/queries";
import { isHexColor } from "@/lib/expose/palette";
import { getFontPair } from "@/lib/expose/font-pairs";
import { REGION_CODES, type Profile } from "@/lib/types";
import { locales } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { FormField } from "@/components/common/FormField";
import { SelectField } from "@/components/common/SelectField";
import { ColorField } from "@/components/common/ColorField";
import { PageHeader } from "@/components/common/PageHeader";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { FileDropzone } from "@/components/common/FileDropzone";
import { Spinner } from "@/components/common/Spinner";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { CookieSettingsButton } from "@/components/common/Analytics";
import { AffiliateSection } from "./AffiliateSection";

const optionalText = z.string().trim().max(2000);
const schema = z.object({
  company: optionalText,
  name: optionalText,
  phone: optionalText,
  email_public: z.union([z.literal(""), z.email({ error: "invalid_email" })]),
  website: optionalText,
  address: optionalText,
  imprint: optionalText,
  brand_color: z.string().refine((v) => v === "" || isHexColor(v), { error: "invalid_color" }),
  locale: z.enum(["de", "en"]),
  region: z.enum(["DE", "ES", "GB", "US", "AU"]),
});
type Values = z.infer<typeof schema>;

function toValues(p: Profile): Values {
  return {
    company: p.company ?? "",
    name: p.name ?? "",
    phone: p.phone ?? "",
    email_public: p.email_public ?? "",
    website: p.website ?? "",
    address: p.address ?? "",
    imprint: p.imprint ?? "",
    brand_color: p.brand_color ?? "",
    locale: p.locale,
    region: p.region,
  };
}

/** Broker profile: contact data, brand color, logo/photo, house style, UI language and region, referral link. */
export function ProfileView() {
  const t = useTranslations("profile");
  const tl = useTranslations("locales");
  const tr = useTranslations("regions");
  const tf = useTranslations("wizard.design");
  const currentLocale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const errMsg = useErrorMessage();
  const fieldMsg = useFieldErrorMessage();
  const profile = useProfile();
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState<"logo" | "photo" | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const loaded = useRef(false);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { company: "", name: "", phone: "", email_public: "", website: "", address: "", imprint: "", brand_color: "", locale: "de", region: "DE" },
  });
  const { errors } = form.formState;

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
        phone: v.phone || null,
        email_public: v.email_public || null,
        website: v.website || null,
        address: v.address || null,
        imprint: v.imprint || null,
        brand_color: v.brand_color || null,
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

  const upload = async (kind: "logo" | "photo", files: File[]) => {
    setProgress(0);
    setUploading(kind);
    try {
      const saved = await api.uploadProfileFile(kind, files[0], setProgress);
      qc.setQueryData(qk.profile, saved);
      toast.success(t("uploaded"));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setUploading(null);
    }
  };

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

  const clearHouseStyle = async () => {
    try {
      const saved = await api.updateProfile({ house_style: null });
      qc.setQueryData(qk.profile, saved);
      setConfirmClear(false);
      toast.success(t("houseStyleCleared"));
    } catch (e) {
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
  const p = profile.data!;
  const hs = p.house_style;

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
              <FormField label={t("phone")} htmlFor="phone">
                <Input id="phone" type="tel" autoComplete="tel" {...form.register("phone")} />
              </FormField>
              <FormField label={t("emailPublic")} htmlFor="email_public" error={fieldMsg(errors.email_public?.message)}>
                <Input id="email_public" type="email" aria-invalid={!!errors.email_public} {...form.register("email_public")} />
              </FormField>
              <FormField label={t("website")} htmlFor="website" className="sm:col-span-2">
                <Input id="website" {...form.register("website")} />
              </FormField>
              <FormField label={t("address")} htmlFor="address" className="sm:col-span-2">
                <Textarea id="address" rows={2} {...form.register("address")} />
              </FormField>
              <FormField label={t("imprint")} htmlFor="imprint" hint={t("imprintHint")} className="sm:col-span-2">
                <Textarea id="imprint" rows={4} {...form.register("imprint")} />
              </FormField>
            </div>
          </section>

          <section className="flex flex-col gap-4 rounded-xl bg-card p-6 shadow-sm">
            <h2 className="text-xl">{t("branding")}</h2>
            <FormField label={t("brandColor")} htmlFor="brand_color" hint={t("brandColorHint")} error={fieldMsg(errors.brand_color?.message)}>
              <Controller
                control={form.control}
                name="brand_color"
                render={({ field }) => (
                  <ColorField id="brand_color" value={field.value || "#000000"} onChange={field.onChange} aria-label={t("brandColor")} />
                )}
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              {(["logo", "photo"] as const).map((kind) => {
                const url = kind === "logo" ? p.logo_url : p.photo_url;
                return (
                  <div key={kind} className="flex flex-col gap-2">
                    <span className="text-[13px] font-medium">{t(kind)}</span>
                    {url ? (
                      <div className="grid h-28 place-items-center rounded-lg bg-neutral-50 p-3">
                        { }
                        <img src={url} alt={t(`${kind}Alt`)} className="max-h-full max-w-full object-contain" />
                      </div>
                    ) : null}
                    <FileDropzone
                      compact
                      accept="image/*"
                      busy={uploading === kind}
                      progress={progress}
                      label={url ? t("replace") : t("upload")}
                      hint={t("imageHint")}
                      onFiles={(files) => upload(kind, files)}
                    />
                  </div>
                );
              })}
            </div>
          </section>

          <section className="flex flex-col gap-4 rounded-xl bg-card p-6 shadow-sm">
            <h2 className="text-xl">{t("houseStyle")}</h2>
            {hs ? (
              <div className="flex flex-wrap items-center gap-5">
                <div className="flex overflow-hidden rounded-lg shadow-sm" aria-hidden="true">
                  {Object.values(hs.palette).map((c, i) => (
                    <span key={i} className="size-10" style={{ background: c }} />
                  ))}
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  <dt className="text-muted-foreground">{t("layout")}</dt>
                  <dd>{tf(`layouts.${hs.layout}.name`)}</dd>
                  <dt className="text-muted-foreground">{t("fonts")}</dt>
                  <dd>
                    {getFontPair(hs.fonts).heading} / {getFontPair(hs.fonts).body}
                  </dd>
                </dl>
                <Button type="button" variant="outline" size="sm" onClick={() => setConfirmClear(true)}>
                  {t("clearHouseStyle")}
                </Button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t("noHouseStyle")}</p>
            )}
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
          {REGION_CODES.length > 1 ? (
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
          ) : null}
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
      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title={t("clearHouseStyleTitle")}
        description={t("clearHouseStyleText")}
        confirmLabel={t("clearHouseStyle")}
        cancelLabel={t("cancel")}
        onConfirm={clearHouseStyle}
      />
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { flashPreview } from "@/lib/preview-flash";
import { useWizard } from "@/lib/wizard/context";
import { qk, useErrorMessage } from "@/lib/queries";
import type { Profile } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/common/FormField";
import { FileDropzone } from "@/components/common/FileDropzone";
import { Link } from "@/i18n/navigation";

type Key = "company" | "name" | "phone" | "email_public" | "website";
const KEYS: Key[] = ["company", "name", "phone", "email_public", "website"];

/** Logo and contact block of the exposé. Edits are written to the broker profile (debounced). */
export function BrandingForm({ profile, disabled }: { profile: Profile; disabled?: boolean }) {
  const t = useTranslations("wizard.design.branding");
  const tp = useTranslations("profile");
  const qc = useQueryClient();
  const errMsg = useErrorMessage();
  const [values, setValues] = useState<Record<Key, string>>(() =>
    Object.fromEntries(KEYS.map((k) => [k, profile[k] ?? ""])) as Record<Key, string>,
  );
  const [busy, setBusy] = useState(false);
  const [footerBusy, setFooterBusy] = useState(false);
  const { expose, refresh } = useWizard();
  const [progress, setProgress] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const change = (k: Key, v: string) => {
    setValues((cur) => ({ ...cur, [k]: v }));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const saved = await api.updateProfile({ [k]: v || null });
        qc.setQueryData(qk.profile, saved);
      } catch (e) {
        toast.error(errMsg(e));
      }
    }, 700);
  };

  const upload = async (files: File[]) => {
    setProgress(0);
    setBusy(true);
    try {
      qc.setQueryData(qk.profile, await api.uploadProfileFile("logo", files[0], setProgress));
      flashPreview("logo-cover");
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const uploadFooter = async (files: File[]) => {
    setFooterBusy(true);
    try {
      await api.setFooterLogo(expose.id, files[0]);
      await refresh();
      flashPreview("logo-footer");
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setFooterBusy(false);
    }
  };
  const removeFooter = async () => {
    setFooterBusy(true);
    try {
      await api.removeFooterLogo(expose.id);
      await refresh();
      flashPreview("logo-footer");
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setFooterBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium">{t("logo")}</span>
          <p className="text-xs text-muted-foreground">{t("logoHint")}</p>
          {profile.logo_url ? (
            <div className="grid h-20 place-items-center rounded-lg bg-neutral-50 p-2">
              { }
              <img src={profile.logo_url} alt={tp("logoAlt")} className="max-h-full max-w-full object-contain" />
            </div>
          ) : null}
          <FileDropzone compact accept="image/*" busy={busy} progress={progress} disabled={disabled} label={profile.logo_url ? tp("replace") : tp("upload")} onFiles={upload} />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium">{t("footerLogo")}</span>
          <p className="text-xs text-muted-foreground">{t("footerLogoHint")}</p>
          {expose.footer_logo_url ? (
            <div className="grid h-20 place-items-center rounded-lg bg-neutral-50 p-2">
              <img src={expose.footer_logo_url} alt={t("footerLogo")} className="max-h-full max-w-full object-contain" />
            </div>
          ) : null}
          <FileDropzone compact accept="image/*" busy={footerBusy} disabled={disabled} label={expose.footer_logo_url ? tp("replace") : tp("upload")} onFiles={uploadFooter} />
          {expose.footer_logo_url && !disabled ? (
            <button type="button" className="w-fit text-xs text-muted-foreground underline underline-offset-2" onClick={removeFooter} disabled={footerBusy}>
              {t("footerLogoRemove")}
            </button>
          ) : null}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-3 sm:col-span-2 sm:grid-cols-2">
          {KEYS.map((k) => (
            <FormField key={k} label={tp(k === "email_public" ? "emailPublic" : k)} htmlFor={`brand-${k}`}>
              <Input id={`brand-${k}`} value={values[k]} disabled={disabled} onChange={(e) => change(k, e.target.value)} />
            </FormField>
          ))}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        {t("profileHint")}{" "}
        <Link href="/profile" className="underline underline-offset-2">
          {t("toProfile")}
        </Link>
      </p>
    </div>
  );
}

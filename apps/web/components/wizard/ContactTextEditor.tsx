"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api, isApiError } from "@/lib/api";
import { waitForJob } from "@/lib/job";
import { useErrorMessage } from "@/lib/queries";
import { useWizard } from "@/lib/wizard/context";
import { useExposeStrings } from "@/lib/use-expose-strings";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Spinner } from "@/components/common/Spinner";

const MAX = 600;

/**
 * The line on the contact page. Empty = the standard sentence in the exposé language; it can be written by hand
 * or generated (one or two sentences, no contact details).
 */
export function ContactTextEditor() {
  const t = useTranslations("wizard.texts");
  const tx = useExposeStrings();
  const errMsg = useErrorMessage();
  const { expose, readOnly, update, flush, refresh } = useWizard();
  const [busy, setBusy] = useState(false);
  const [confirmForce, setConfirmForce] = useState(false);
  const value = expose.texts.contact ?? "";

  const generate = async (force: boolean) => {
    setBusy(true);
    try {
      await flush();
      const { job_id } = await api.generateText(expose.id, "contact", force);
      await waitForJob(job_id);
      await refresh();
      toast.success(t("generated"));
    } catch (e) {
      if (isApiError(e) && e.code === "text_manually_edited") setConfirmForce(true);
      else toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor="text-contact" className="text-[13px]">
          {t("contactLabel")}
        </Label>
        <div className="flex items-center gap-2">
          {value ? (
            <Button type="button" variant="ghost" size="sm" disabled={readOnly || busy} onClick={() => update({ texts: { contact: null } })}>
              {t("contactReset")}
            </Button>
          ) : null}
          <Button type="button" variant="outline" size="sm" disabled={busy || readOnly} onClick={() => generate(false)}>
            {busy ? <Spinner /> : value ? <RefreshCw aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
            {value ? t("regenerate") : t("generate")}
          </Button>
        </div>
      </div>
      <Textarea
        id="text-contact"
        rows={3}
        maxLength={MAX}
        value={value}
        disabled={readOnly}
        placeholder={tx("misc.contact_intro")}
        onChange={(e) => update({ texts: { contact: e.target.value || null } })}
        className="leading-relaxed"
      />
      <p className="text-xs text-muted-foreground">{t("contactHint", { max: MAX })}</p>
      <ConfirmDialog
        open={confirmForce}
        onOpenChange={setConfirmForce}
        title={t("overwriteTitle")}
        description={t("overwriteText")}
        confirmLabel={t("overwrite")}
        cancelLabel={t("cancel")}
        onConfirm={() => {
          setConfirmForce(false);
          void generate(true);
        }}
      />
    </div>
  );
}

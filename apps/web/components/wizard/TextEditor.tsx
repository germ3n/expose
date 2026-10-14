"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api, isApiError } from "@/lib/api";
import { waitForJob } from "@/lib/job";
import { useErrorMessage } from "@/lib/queries";
import { useWizard } from "@/lib/wizard/context";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Spinner } from "@/components/common/Spinner";
import { SourceBadge } from "./SourceBadge";

/** Editable text with a generate / regenerate button (welcome message or neighbourhood guide). */
export function TextEditor({
  kind,
  disabledReason,
}: {
  kind: "welcome" | "location";
  /** When set, generation is unavailable (e.g. no neighbourhood analysis and no favourites yet). */
  disabledReason?: string;
}) {
  const t = useTranslations("wizard.texts");
  const errMsg = useErrorMessage();
  const { expose, readOnly, update, flush, refresh } = useWizard();
  const [busy, setBusy] = useState(false);
  const [confirmForce, setConfirmForce] = useState(false);
  const value = expose.texts[kind] ?? "";

  const generate = async (force: boolean) => {
    setBusy(true);
    try {
      await flush();
      const { job_id } = await api.generateText(expose.id, kind, force);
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

  // a dropped text file replaces the text; plain text dropped onto the field is handled by the browser
  const onDrop = async (e: React.DragEvent<HTMLTextAreaElement>) => {
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    e.preventDefault();
    if (!/\.(txt|md|markdown)$/i.test(file.name) && !file.type.startsWith("text/")) {
      toast.error(t("dropBad"));
      return;
    }
    const text = (await file.text()).replace(/\r\n/g, "\n").trim().slice(0, 8000);
    if (text) update({ texts: { [kind]: text } });
  };

  const id = `text-${kind}`;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor={id} className="text-[13px]">
          {t(`${kind}.label`)}
        </Label>
        <div className="flex items-center gap-2">
          <SourceBadge source={expose.field_sources[`texts.${kind}`]} />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy || readOnly || !!disabledReason}
            onClick={() => generate(false)}
          >
            {busy ? <Spinner /> : value ? <RefreshCw aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
            {value ? t("regenerate") : t("generate")}
          </Button>
        </div>
      </div>
      <Textarea
        id={id}
        rows={9}
        value={value}
        disabled={readOnly}
        placeholder={t(`${kind}.placeholder`)}
        onChange={(e) => update({ texts: { [kind]: e.target.value || null } })}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) e.preventDefault();
        }}
        onDrop={onDrop}
        className="min-h-48 leading-relaxed"
      />
      <p className="text-xs text-muted-foreground">{disabledReason ?? `${t("editHint")} ${t("drop")}`}</p>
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

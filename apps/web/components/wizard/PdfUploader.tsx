"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { waitForJob } from "@/lib/job";
import { useErrorMessage } from "@/lib/queries";
import { useWizard } from "@/lib/wizard/context";
import { FileDropzone } from "@/components/common/FileDropzone";
import { ErrorBanner } from "@/components/common/ErrorBanner";

/** Upload the source PDF, poll the extraction job, then reload the exposé data. */
export function PdfUploader() {
  const t = useTranslations("wizard.data.pdf");
  const errMsg = useErrorMessage();
  const { expose, readOnly, flush, refresh } = useWizard();
  const [phase, setPhase] = useState<"idle" | "uploading" | "reading" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const found = Object.values(expose.field_sources).filter((s) => s === "pdf").length;

  const onFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      setPhase("uploading");
      setProgress(0);
      await flush();
      const { job_id } = await api.uploadSourcePdf(expose.id, file, setProgress);
      setPhase("reading");
      await waitForJob(job_id);
      await refresh();
      setPhase("done");
      toast.success(t("done"));
    } catch (e) {
      setPhase("idle");
      setError(errMsg(e));
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <FileDropzone
        accept="application/pdf,.pdf"
        busy={phase === "uploading" || phase === "reading"}
        progress={phase === "uploading" ? progress : null}
        disabled={readOnly}
        label={phase === "reading" ? t("reading") : phase === "uploading" ? t("uploading") : t("label")}
        hint={t("hint")}
        onFiles={onFiles}
      />
      {error ? <ErrorBanner message={error} /> : null}
      {phase === "done" || found > 0 ? (
        <p className="flex items-center gap-2 text-sm text-status-success" role="status">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          {t("found", { n: found })}
        </p>
      ) : null}
    </div>
  );
}

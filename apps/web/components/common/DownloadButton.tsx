"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { api, saveBlob } from "@/lib/api";
import { qk, useErrorMessage } from "@/lib/queries";
import type { ExposeStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "./ConfirmDialog";
import { Spinner } from "./Spinner";

/**
 * PDF download. The first download (status "purchased") locks the exposé, so it asks for
 * confirmation with a clear warning; repeated downloads ("downloaded") start immediately.
 */
export function DownloadButton({
  exposeId,
  status,
  title,
  variant = "default",
  size = "default",
  className,
  onDownloaded,
}: {
  exposeId: string;
  status: ExposeStatus;
  /** Called after the file was handed to the browser (the wizard reloads its working copy: the brochure is locked now). */
  onDownloaded?: () => void | Promise<unknown>;
  title?: string | null;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "default" | "sm" | "lg";
  className?: string;
}) {
  const t = useTranslations("download");
  const errMsg = useErrorMessage();
  const qc = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const blob = status === "downloaded" ? await api.redownload(exposeId) : await api.download(exposeId);
      const name = `${(title ?? "expose").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "expose"}.pdf`;
      saveBlob(blob, name);
      setConfirm(false);
      toast.success(t("started"));
      await Promise.all([
        qc.invalidateQueries({ queryKey: qk.expose(exposeId) }),
        qc.invalidateQueries({ queryKey: qk.exposes }),
        onDownloaded?.(),
      ]);
    } catch (e) {
      setConfirm(false);
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        disabled={busy}
        onClick={() => (status === "downloaded" ? run() : setConfirm(true))}
      >
        {busy ? <Spinner /> : <Download aria-hidden="true" />}
        {t("button")}
      </Button>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t("confirmTitle")}
        description={t("confirmText")}
        confirmLabel={t("confirm")}
        cancelLabel={t("cancel")}
        onConfirm={run}
        busy={busy}
      />
    </>
  );
}

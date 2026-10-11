"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Code } from "lucide-react";
import { toast } from "sonner";
import { exportExposeHtml } from "@/lib/expose/export-html";
import { useErrorMessage } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Spinner } from "./Spinner";

/** "Export as HTML": one self-contained file of the finished exposé. Only shown for paid / downloaded exposés. */
export function ExportHtmlButton({
  exposeId,
  title,
  variant = "outline",
  size = "default",
  className,
}: {
  exposeId: string;
  title?: string | null;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "default" | "sm" | "lg";
  className?: string;
}) {
  const t = useTranslations("download");
  const errMsg = useErrorMessage();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      await exportExposeHtml(exposeId, title);
      toast.success(t("htmlStarted"));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant={variant} size={size} className={className} disabled={busy} onClick={run}>
      {busy ? <Spinner /> : <Code aria-hidden="true" />}
      {t("htmlButton")}
    </Button>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, Link2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { waitForJob } from "@/lib/job";
import { useErrorMessage } from "@/lib/queries";
import { useWizard } from "@/lib/wizard/context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Spinner } from "@/components/common/Spinner";

/** Import key data and photos from the public page of the user's own listing, then reload the exposé. */
export function UrlImporter() {
  const t = useTranslations("wizard.data.url");
  const errMsg = useErrorMessage();
  const { expose, readOnly, flush, refresh } = useWizard();
  const [url, setUrl] = useState("");
  const [images, setImages] = useState(true);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!url.trim() || busy) return;
    setError(null);
    setDone(false);
    setBusy(true);
    try {
      await flush();
      const { job_id } = await api.importUrl(expose.id, url.trim(), images);
      // fetching the page, reading it and copying the photos takes longer than a PDF
      await waitForJob(job_id, { timeoutMs: 240_000 });
      await refresh();
      setDone(true);
      toast.success(t("done"));
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Link2 className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="url"
            inputMode="url"
            autoComplete="off"
            aria-label={t("label")}
            placeholder={t("placeholder")}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={readOnly || busy}
            className="pl-9"
          />
        </div>
        <Button type="submit" variant="outline" disabled={readOnly || busy || !url.trim()}>
          {busy ? <Spinner /> : null}
          {busy ? t("reading") : t("submit")}
        </Button>
      </div>
      <label className="flex w-fit items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-neutral-950"
          checked={images}
          onChange={(e) => setImages(e.target.checked)}
          disabled={readOnly || busy}
        />
        {t("images")}
      </label>
      <p className="text-xs text-muted-foreground">{t("hint")}</p>
      {error ? <ErrorBanner message={error} /> : null}
      {done ? (
        <p className="flex items-center gap-2 text-sm text-status-success" role="status">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          {t("done")}
        </p>
      ) : null}
    </form>
  );
}

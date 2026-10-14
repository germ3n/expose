"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Download, Loader2, Mail } from "lucide-react";
import { api, isApiError, saveBlob } from "@/lib/api";
import { SECTIONS, cvIsEmpty, sectionFilled, type CvData, type Section } from "@/lib/cv/types";
import { ACCENTS, CV_THEMES, FONTS, accentOf, themeById } from "@/lib/cv/themes";
import { CvPage } from "@/components/cv/CvPage";
import { StartPanel } from "@/components/cv/StartPanel";
import { SectionEditor } from "@/components/cv/SectionEditor";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/common/Spinner";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Logo } from "@/components/common/Logo";
import { LinkButton } from "@/components/common/LinkButton";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import { siteConfig } from "@/lib/site-config";
import type { Locale } from "@/i18n/routing";

/**
 * The CV editor. Three columns on desktop: the numbered section list (with done / to-do status), the editor for
 * the selected section (with a one-line brief of what belongs in it), and the design and colour choice above a live
 * preview of the finished page.
 */
export function CvWizard({ id }: { id: string }) {
  const t = useTranslations("cv.wizard");
  const ts = useTranslations("cv.sections");
  const td = useTranslations("download");
  const locale = useLocale();
  const [cv, setCv] = useState<CvData | null>(null);
  const [started, setStarted] = useState(false);
  const [current, setCurrent] = useState<Section>("contact");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  /** A downloaded CV is final (the API rejects further edits), so the editor turns read-only. */
  const [locked, setLocked] = useState(false);
  const [confirming, setConfirming] = useState(false);
  /** The free CV and the plan allowance are used up: this CV has to be bought before it can be downloaded. */
  const [paying, setPaying] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const params = useSearchParams();
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navRef = useRef<HTMLOListElement | null>(null);

  // keep the selected section visible in the (horizontally scrolling, on mobile) section list
  useEffect(() => {
    navRef.current?.querySelector("[aria-current=step]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [current]);

  useEffect(() => {
    api.cv(id).then(setCv).catch(() => setError(t("loadError")));
    api.expose(id).then((e) => setLocked(e.status === "downloaded")).catch(() => {});
  }, [id, t]);

  // back from the payment page
  const returned = params.get("checkout");
  const shownNotice = notice ?? (returned === "success" ? t("paid") : returned === "cancel" ? t("payCancelled") : null);

  const scheduleSave = useCallback(
    (next: CvData) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        saveTimer.current = null;
        setSaving(true);
        api.cvSave(id, next).catch(() => {}).finally(() => setSaving(false));
      }, 700);
    },
    [id],
  );

  /** Writes a pending edit now, so a server-side step (AI draft, download) works on what is on screen. */
  const flush = async (latest: CvData) => {
    if (!saveTimer.current) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = null;
    await api.cvSave(id, latest);
  };

  const update = (next: CvData) => {
    setCv(next);
    scheduleSave(next);
  };

  const run = async (fn: () => Promise<CvData>, failure: string) => {
    setBusy(true);
    setError(null);
    try {
      setCv(await fn());
      setStarted(true);
    } catch {
      setError(failure);
    } finally {
      setBusy(false);
    }
  };

  const draft = async (notes: string) => {
    if (!cv) return;
    setDrafting(true);
    setError(null);
    try {
      await flush(cv);
      setCv(await api.cvDraftSection(id, { section: current, notes }));
    } catch {
      setError(t("genError"));
    } finally {
      setDrafting(false);
    }
  };


  const download = async () => {
    if (!cv) return;
    setDownloading(true);
    setError(null);
    try {
      await flush(cv);
      const blob = await (locked ? api.redownload(id) : api.download(id));
      saveBlob(blob, `${(cv.full_name || "cv").trim().replace(/[^\p{L}\p{N}]+/gu, "-")}.pdf`);
      setLocked(true);
    } catch (e) {
      const status = isApiError(e) ? e.status : 0;
      if (status === 402) setPaying(true);
      else setError(t(status === 422 ? "notReady" : "downloadError"));
    } finally {
      setDownloading(false);
      setConfirming(false);
    }
  };
  /** Sends the customer to the payment page; they come back to this editor with the CV unlocked for download. */
  const pay = async () => {
    setRedirecting(true);
    try {
      const r = await api.checkout(id);
      if (r.url) window.location.assign(r.url);
      else {
        // an allowance turned up in the meantime (plan renewed, free CV granted): nothing to pay
        setPaying(false);
        setRedirecting(false);
        setNotice(t("paid"));
      }
    } catch (e) {
      setPaying(false);
      setRedirecting(false);
      setError(t(isApiError(e) && e.status === 422 ? "notReady" : "payError"));
    }
  };

  const setPhoto = async (file: File | null) => {
    if (!cv) return;
    setPhotoBusy(true);
    setError(null);
    try {
      const saved = file ? await api.cvPhoto(id, file) : await api.cvPhotoRemove(id);
      setCv((now) => (now ? { ...now, photo: saved.photo } : now));
    } catch {
      setError(t("photoError"));
    } finally {
      setPhotoBusy(false);
    }
  };

  /** The first download makes the CV final, so it asks first; a locked CV just downloads again. */
  const askDownload = () => (locked ? void download() : setConfirming(true));

  if (error && !cv) {
    return (
      <div className="mx-auto max-w-md p-10">
        <ErrorBanner message={error} />
      </div>
    );
  }
  if (!cv) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-muted-foreground">
        <Spinner className="size-5" />
      </div>
    );
  }

  if (cvIsEmpty(cv) && !started) {
    return (
      <>
        {error ? (
          <div className="mx-auto max-w-2xl px-5 pt-6">
            <ErrorBanner message={error} />
          </div>
        ) : null}
        <StartPanel
          onGenerate={(mode, text) => run(() => api.cvGenerate(id, { mode, text }), t("genError"))}
          onUpload={(file) => run(() => api.cvUpload(id, file), t("uploadError"))}
          onBlank={() => setStarted(true)}
          busy={busy}
        />
      </>
    );
  }

  const photoUrl = cv.photo ? api.cvPhotoUrl(cv.photo) : null;
  const theme = themeById(cv.theme);
  const total = SECTIONS.length;
  const index = SECTIONS.indexOf(current);
  const filled = SECTIONS.filter((s) => sectionFilled(cv, s)).length;
  const go = (i: number) => setCurrent(SECTIONS[Math.min(total - 1, Math.max(0, i))]);
  const label = (s: Section) => ts(`${s}.label` as never);

  return (
    <div className="flex min-h-dvh flex-col bg-neutral-50">
      {/* header: name, save state, export */}
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="flex h-16 items-center gap-3 px-4 sm:gap-5 sm:px-6">
          <Logo className="hidden shrink-0 md:inline-flex" />
          <span className="hidden h-6 w-px bg-border md:block" aria-hidden="true" />
          <input
            className="min-w-0 flex-1 bg-transparent font-heading text-lg font-medium outline-none placeholder:text-neutral-400 sm:max-w-sm"
            value={cv.full_name ?? ""}
            maxLength={200}
            disabled={locked}
            onChange={(e) => update({ ...cv, full_name: e.target.value })}
            placeholder={t("name")}
            aria-label={t("name")}
          />
          <span className="ml-auto hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
            {saving ? t("saving") : t("saved")}
          </span>
          <LinkButton href={`/kit/new?cv=${id}`} variant="outline" className="shrink-0" title={t("kitHint")}>
            <Mail aria-hidden="true" />
            <span className="hidden sm:inline">{t("kit")}</span>
          </LinkButton>
          <Button onClick={askDownload} disabled={downloading} className="shrink-0">
            {downloading ? <Spinner /> : <Download aria-hidden="true" />}
            <span className="hidden sm:inline">{t("download")}</span>
          </Button>
        </div>
        {/* progress */}
        <div className="flex items-center gap-3 px-4 pb-2 sm:px-6">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-neutral-200">
            <div className="h-full rounded-full bg-ziegel-500 transition-all" style={{ width: `${(filled / total) * 100}%` }} />
          </div>
          <span className="shrink-0 text-xs text-muted-foreground">{t("progress", { n: filled, total })}</span>
        </div>
      </header>

      {error ? (
        <div className="px-4 pt-3 sm:px-6">
          <ErrorBanner message={error} />
        </div>
      ) : null}
      {locked ? (
        <p role="status" className="mx-4 mt-3 rounded-lg border border-border bg-background px-4 py-3 text-sm text-neutral-700 sm:mx-6">
          {t("locked")}
        </p>
      ) : null}
      {shownNotice && !locked ? (
        <p role="status" className="mx-4 mt-3 rounded-lg bg-status-success-bg px-4 py-3 text-sm text-status-success sm:mx-6">
          {shownNotice}
        </p>
      ) : null}
      <ConfirmDialog
        open={paying}
        onOpenChange={setPaying}
        title={t("payTitle")}
        description={t("payText", {
          net: formatCurrency(siteConfig.singlePriceNet, "EUR", locale as Locale),
          gross: formatCurrency(siteConfig.singlePriceNet * (1 + siteConfig.vatPercent / 100), "EUR", locale as Locale),
        })}
        confirmLabel={t("pay")}
        cancelLabel={td("cancel")}
        onConfirm={pay}
        busy={redirecting}
      />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={td("confirmTitle")}
        description={td("confirmText")}
        confirmLabel={td("confirm")}
        cancelLabel={td("cancel")}
        onConfirm={download}
        busy={downloading}
      />

      <div className="flex-1 lg:grid lg:grid-cols-[230px_minmax(0,1fr)_minmax(0,1fr)]">
        {/* section list */}
        <nav aria-label={t("sections")} className="border-b border-border bg-background lg:border-r lg:border-b-0">
          <p className="hidden px-5 pt-5 pb-2 font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase lg:block">{t("sections")}</p>
          <ol ref={navRef} className="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-3 lg:pb-5">
            {SECTIONS.map((s, i) => {
              const active = s === current;
              const done = sectionFilled(cv, s);
              return (
                <li key={s} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setCurrent(s)}
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                      active ? "bg-emph text-emph-foreground" : "text-neutral-700 hover:bg-neutral-100",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-medium",
                        active
                          ? "bg-emph-foreground/15 text-emph-foreground"
                          : done
                            ? "bg-status-success-bg text-status-success"
                            : "bg-neutral-100 text-neutral-500",
                      )}
                    >
                      {done && !active ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}
                    </span>
                    <span className="whitespace-nowrap lg:truncate">{label(s)}</span>
                    <span className="sr-only">{done ? t("filled") : t("empty")}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* editor */}
        <main className="flex flex-col gap-6 px-4 py-6 sm:px-8 lg:py-8">
          <div className="flex flex-col gap-1.5">
            <p className="font-mono text-xs text-neutral-500">{t("stepOf", { n: index + 1, total })}</p>
            <h1 className="text-[28px] leading-tight tracking-[-0.025em]">{label(current)}</h1>
            <p className="text-muted-foreground">{ts(`${current}.brief` as never)}</p>
          </div>
          <fieldset disabled={locked} className="min-w-0 disabled:opacity-60">
            <SectionEditor key={current} cv={cv} section={current} onChange={update} onDraft={draft} drafting={drafting} photoUrl={photoUrl} onPhoto={setPhoto} photoBusy={photoBusy} />
          </fieldset>
          <div className="mt-2 flex items-center justify-between border-t border-border pt-5">
            <Button variant="outline" onClick={() => go(index - 1)} disabled={index === 0}>
              <ChevronLeft aria-hidden="true" /> {t("previous")}
            </Button>
            {index === total - 1 ? (
              <Button onClick={askDownload} disabled={downloading}>
                {downloading ? <Spinner /> : <Download aria-hidden="true" />} {t("download")}
              </Button>
            ) : (
              <Button onClick={() => go(index + 1)}>
                {t("next")} <ChevronRight aria-hidden="true" />
              </Button>
            )}
          </div>
        </main>

        {/* preview */}
        <aside aria-label={t("preview")} className="border-t border-border bg-neutral-100 px-4 py-6 sm:px-8 lg:border-t-0 lg:border-l">
          <div className="mx-auto flex max-w-[640px] flex-col gap-4 lg:sticky lg:top-28">
            <fieldset disabled={locked} className="flex min-w-0 flex-col gap-3 disabled:opacity-60">
              <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label={t("theme")}>
                <span className="mr-1.5 font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase">{t("theme")}</span>
                {CV_THEMES.map((th) => {
                  const active = theme.id === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={th.name}
                      onClick={() => update({ ...cv, theme: th.id })}
                      className={cn(
                        "rounded-full border px-3 py-1 text-[13px] font-medium transition-colors",
                        active ? "border-neutral-950 bg-emph text-emph-foreground" : "border-border bg-background text-neutral-700 hover:text-neutral-950",
                      )}
                    >
                      {th.name}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={t("color")}>
                <span className="mr-1 font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase">{t("color")}</span>
                {[null, ...ACCENTS.filter((c) => c.toLowerCase() !== theme.accent.toLowerCase())].map((c) => {
                  const active = c === null ? !cv.accent || accentOf(theme, cv.accent) === theme.accent : cv.accent?.toLowerCase() === c.toLowerCase();
                  const label = c === null ? t("colorDefault") : c;
                  return (
                    <button
                      key={c ?? "default"}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={label}
                      title={label}
                      onClick={() => update({ ...cv, accent: c })}
                      className={cn(
                        "size-6 rounded-full border border-black/10 transition",
                        active ? "ring-2 ring-neutral-950 ring-offset-2 ring-offset-neutral-100" : "hover:scale-110",
                      )}
                      style={{ background: c ?? theme.accent }}
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label={t("font")}>
                <span className="mr-1.5 font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase">{t("font")}</span>
                {[null, ...FONTS].map((f) => {
                  const active = f === null ? !FONTS.some((x) => x.id === cv.font) : cv.font === f.id;
                  return (
                    <button
                      key={f?.id ?? "default"}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => update({ ...cv, font: f?.id ?? null })}
                      className={cn(
                        "rounded-full border px-3 py-1 text-[13px] transition-colors",
                        active ? "border-neutral-950 bg-emph text-emph-foreground" : "border-border bg-background text-neutral-700 hover:text-neutral-950",
                      )}
                      style={f ? { fontFamily: f.heading } : undefined}
                    >
                      {f?.name ?? t("fontDefault")}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <div className="lg:max-h-[calc(100dvh-16rem)] lg:overflow-y-auto lg:rounded-md">
              <CvPage cv={cv} themeId={cv.theme} language={locale} photoUrl={photoUrl} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

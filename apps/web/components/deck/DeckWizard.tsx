"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronLeft, ChevronRight, Download, Loader2 } from "lucide-react";
import { api, saveBlob } from "@/lib/api";
import type { DeckData, Slide, SlideType } from "@/lib/deck/types";
import { DECK_THEMES } from "@/lib/deck/themes";
import { DeckView } from "@/components/deck/DeckView";
import { StartPanel } from "@/components/deck/StartPanel";
import { SlideEditor } from "@/components/deck/SlideEditor";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/common/Spinner";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Logo } from "@/components/common/Logo";
import { cn } from "@/lib/utils";

const isFilled = (s: Slide) => !!(s.headline?.trim() || s.bullets?.some((b) => b.trim()) || s.metrics?.length);
const isEmpty = (d: DeckData) => !d.company && d.slides.every((s) => !isFilled(s));

/**
 * The deck editor. Three columns on desktop: the numbered slide list (with done / to-do status), the editor for
 * the selected slide (with a one-line brief of what belongs on it), and a live preview with previous / next.
 */
export function DeckWizard({ id }: { id: string }) {
  const t = useTranslations("deck.wizard");
  const ts = useTranslations("deck.slides");
  const [deck, setDeck] = useState<DeckData | null>(null);
  const [started, setStarted] = useState(false);
  const [current, setCurrent] = useState<SlideType>("cover");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navRef = useRef<HTMLOListElement | null>(null);

  // keep the selected slide visible in the (horizontally scrolling, on mobile) slide list
  useEffect(() => {
    navRef.current?.querySelector("[aria-current=step]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [current]);

  useEffect(() => {
    api.deck(id).then(setDeck).catch(() => setError(t("loadError")));
  }, [id, t]);

  const scheduleSave = useCallback(
    (next: DeckData) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        setSaving(true);
        api.deckSave(id, next).catch(() => {}).finally(() => setSaving(false));
      }, 700);
    },
    [id],
  );

  const update = (next: DeckData) => {
    setDeck(next);
    scheduleSave(next);
  };

  const setSlide = (next: Slide) => {
    if (!deck) return;
    update({ ...deck, slides: deck.slides.map((s) => (s.type === next.type ? next : s)) });
  };

  const run = async (fn: () => Promise<DeckData>, failure: string) => {
    setBusy(true);
    setError(null);
    try {
      setDeck(await fn());
      setStarted(true);
    } catch {
      setError(failure);
    } finally {
      setBusy(false);
    }
  };

  const draft = async (notes: string) => {
    setDrafting(true);
    try {
      setDeck(await api.deckDraftSlide(id, { slide_type: current, notes }));
    } catch {
      setError(t("genError"));
    } finally {
      setDrafting(false);
    }
  };

  const setTheme = (theme: string) => {
    if (!deck) return;
    setDeck({ ...deck, theme });
    api.deckTheme(id, theme).catch(() => {});
  };

  const download = async () => {
    setDownloading(true);
    setError(null);
    try {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (deck) await api.deckSave(id, deck);
      const blob = await api.deckDownload(id);
      saveBlob(blob, `${(deck?.company || "deck").replace(/[^\p{L}\p{N}]+/gu, "-")}.pdf`);
    } catch {
      setError(t("notReady"));
    } finally {
      setDownloading(false);
    }
  };

  if (error && !deck) {
    return (
      <div className="mx-auto max-w-md p-10">
        <ErrorBanner message={error} />
      </div>
    );
  }
  if (!deck) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-muted-foreground">
        <Spinner className="size-5" />
      </div>
    );
  }

  if (isEmpty(deck) && !started) {
    return (
      <StartPanel
        onGenerate={(mode, text) => run(() => api.deckGenerate(id, { mode, text }), t("genError"))}
        onUpload={(file) => run(() => api.deckUpload(id, file), t("uploadError"))}
        onBlank={() => {
          setStarted(true);
          void api.deckSave(id, deck).catch(() => {});
        }}
        busy={busy}
      />
    );
  }

  const total = deck.slides.length;
  const index = Math.max(0, deck.slides.findIndex((s) => s.type === current));
  const slide = deck.slides[index];
  const filled = deck.slides.filter(isFilled).length;
  const go = (i: number) => setCurrent(deck.slides[Math.min(total - 1, Math.max(0, i))].type);
  const label = (type: SlideType) => ts(`${type}.label` as never);

  return (
    <div className="flex min-h-dvh flex-col bg-neutral-50">
      {/* header: company, save state, theme, export */}
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="flex h-16 items-center gap-3 px-4 sm:gap-5 sm:px-6">
          <Logo className="hidden shrink-0 md:inline-flex" />
          <span className="hidden h-6 w-px bg-border md:block" aria-hidden="true" />
          <input
            className="min-w-0 flex-1 bg-transparent font-heading text-lg font-medium outline-none placeholder:text-neutral-400 sm:max-w-sm"
            value={deck.company ?? ""}
            onChange={(e) => update({ ...deck, company: e.target.value })}
            placeholder={t("company")}
            aria-label={t("company")}
          />
          <span className="ml-auto hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
            {saving ? t("saving") : t("saved")}
          </span>
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label={t("theme")}>
            {DECK_THEMES.map((th) => {
              const active = (deck.theme ?? "midnight") === th.id;
              return (
                <button
                  key={th.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={th.name}
                  title={th.name}
                  onClick={() => setTheme(th.id)}
                  className={cn(
                    "grid size-7 place-items-center rounded-full border transition",
                    active ? "border-neutral-950 ring-2 ring-neutral-950 ring-offset-2" : "border-black/10 hover:scale-110",
                  )}
                  style={{ background: th.coverBg }}
                >
                  <span className="size-2.5 rounded-full" style={{ background: th.accent }} />
                </button>
              );
            })}
          </div>
          <Button onClick={download} disabled={downloading} className="shrink-0">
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

      <div className="flex-1 lg:grid lg:grid-cols-[240px_minmax(0,1fr)_minmax(0,1.2fr)]">
        {/* slide list */}
        <nav aria-label={t("slides")} className="border-b border-border bg-background lg:border-r lg:border-b-0">
          <p className="hidden px-5 pt-5 pb-2 font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase lg:block">{t("slides")}</p>
          <ol ref={navRef} className="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-3 lg:pb-5">
            {deck.slides.map((s, i) => {
              const active = s.type === current;
              const done = isFilled(s);
              return (
                <li key={s.type} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setCurrent(s.type)}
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
                    <span className="whitespace-nowrap lg:truncate">{label(s.type)}</span>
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
            <p className="font-mono text-xs text-neutral-500">{t("slideOf", { n: index + 1, total })}</p>
            <h1 className="text-[28px] leading-tight tracking-[-0.025em]">{label(slide.type)}</h1>
            <p className="text-muted-foreground">{ts(`${slide.type}.brief` as never)}</p>
          </div>
          <SlideEditor key={slide.type} slide={slide} onChange={setSlide} onDraft={draft} drafting={drafting} />
        </main>

        {/* preview */}
        <aside aria-label={t("preview")} className="border-t border-border bg-neutral-100 px-4 py-6 sm:px-8 lg:border-t-0 lg:border-l">
          <div className="flex flex-col gap-4 lg:sticky lg:top-28">
            <p className="font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase">{t("preview")}</p>
            <DeckView deck={deck} themeId={deck.theme} only={index} />
            <div className="flex items-center justify-between">
              <Button variant="outline" size="sm" onClick={() => go(index - 1)} disabled={index === 0}>
                <ChevronLeft aria-hidden="true" /> {t("previous")}
              </Button>
              <span className="text-xs text-muted-foreground">
                {index + 1} / {total}
              </span>
              <Button variant="outline" size="sm" onClick={() => go(index + 1)} disabled={index === total - 1}>
                {t("next")} <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

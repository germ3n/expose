"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Copy, Download, FileUp, Loader2, Plus, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { api, isApiError, saveBlob } from "@/lib/api";
import type { ExposeSummary, Locale } from "@/lib/types";
import {
  KIT_LIMITS,
  KIT_STEPS,
  OUTREACH_KEYS,
  OUTREACH_MAX,
  TONES,
  kitInput,
  kitWritten,
  type KitData,
  type KitStep,
  type Plan,
} from "@/lib/kit/types";
import { KitPages, type KitPageId } from "@/components/kit/KitPages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/common/Spinner";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { SelectField } from "@/components/common/SelectField";
import { Logo } from "@/components/common/Logo";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import { siteConfig } from "@/lib/site-config";

const PREVIEW: Record<KitStep, KitPageId> = { job: "letter", letter: "letter", plan: "plan", outreach: "outreach" };
const PHASES = ["days30", "days60", "days90"] as const;

/** Error codes of the kit endpoints that have their own message. */
const KNOWN_ERRORS = ["kit_needs_cv", "kit_needs_job", "url_invalid", "url_blocked", "url_unreachable", "url_empty", "ai_failed", "ai_rate_limited"];

/**
 * The application-kit editor: the job (CV, ad, company page, tone) and the three things the AI writes from it (cover
 * letter, 30-60-90 day plan, LinkedIn messages), each editable, with a live preview of the printed page. Download,
 * payment and the lock after the first download work as for a CV.
 */
export function KitEditor({ id }: { id: string }) {
  const t = useTranslations("kit");
  const td = useTranslations("download");
  const locale = useLocale();
  const params = useSearchParams();
  const [kit, setKit] = useState<KitData | null>(null);
  const [language, setLanguage] = useState<string>(locale);
  const [cvs, setCvs] = useState<ExposeSummary[]>([]);
  const [step, setStep] = useState<KitStep>("job");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [writing, setWriting] = useState(false);
  const [confirmRewrite, setConfirmRewrite] = useState(false);
  const [sourceBusy, setSourceBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [locked, setLocked] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [paying, setPaying] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    api.kit(id).then(setKit).catch(() => setError(t("loadError")));
    api
      .expose(id)
      .then((e) => {
        setLocked(e.status === "downloaded");
        setLanguage(e.language);
      })
      .catch(() => {});
    api.exposes().then((all) => setCvs(all.filter((e) => e.kind === "cv"))).catch(() => {});
  }, [id, t]);

  const returned = params.get("checkout");
  const shownNotice = notice ?? (returned === "success" ? t("paid") : returned === "cancel" ? t("payCancelled") : null);

  const scheduleSave = useCallback(
    (next: KitData) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        saveTimer.current = null;
        setSaving(true);
        api.kitSave(id, kitInput(next)).catch(() => {}).finally(() => setSaving(false));
      }, 700);
    },
    [id],
  );
  /** Writes a pending edit now, so a server-side step (writing, download) works on what is on screen. */
  const flush = async (latest: KitData) => {
    if (!saveTimer.current) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = null;
    await api.kitSave(id, kitInput(latest));
  };
  const update = (next: KitData) => {
    setKit(next);
    scheduleSave(next);
  };
  const errorText = (e: unknown, fallback: string) => {
    const code = isApiError(e) ? e.code : "";
    return KNOWN_ERRORS.includes(code) ? t(`errors.${code}` as never) : fallback;
  };

  const write = async () => {
    if (!kit) return;
    setConfirmRewrite(false);
    setWriting(true);
    setError(null);
    try {
      await flush(kit);
      setKit(await api.kitGenerate(id));
      setStep("letter");
      toast.success(t("written"));
    } catch (e) {
      setError(errorText(e, t("errors.ai_failed")));
    } finally {
      setWriting(false);
    }
  };

  const takeSource = async (fn: () => Promise<KitData>) => {
    if (!kit) return;
    setSourceBusy(true);
    setError(null);
    try {
      await flush(kit);
      setKit(await fn());
    } catch (e) {
      setError(errorText(e, t("sourceError")));
    } finally {
      setSourceBusy(false);
    }
  };

  const download = async () => {
    if (!kit) return;
    setDownloading(true);
    setError(null);
    try {
      await flush(kit);
      const blob = await (locked ? api.redownload(id) : api.download(id));
      const name = [kit.company, kit.role].filter(Boolean).join("-") || "application";
      saveBlob(blob, `${name.trim().replace(/[^\p{L}\p{N}]+/gu, "-")}.pdf`);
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
  const pay = async () => {
    setRedirecting(true);
    try {
      const r = await api.checkout(id);
      if (r.url) window.location.assign(r.url);
      else {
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
  const askDownload = () => (locked ? void download() : setConfirming(true));

  if (error && !kit) {
    return (
      <div className="mx-auto max-w-md p-10">
        <ErrorBanner message={error} />
      </div>
    );
  }
  if (!kit) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-muted-foreground">
        <Spinner className="size-5" />
      </div>
    );
  }

  const index = KIT_STEPS.indexOf(step);
  const written = kitWritten(kit);
  const done: Record<KitStep, boolean> = {
    job: !!kit.cv && !!(kit.job_text?.trim() || kit.company_url?.trim()),
    letter: written,
    plan: kit.plan.days30.length + kit.plan.days60.length + kit.plan.days90.length > 0,
    outreach: OUTREACH_KEYS.some((k) => kit.outreach[k]?.trim()),
  };
  const net = siteConfig.kitPriceNet;
  const title = [kit.company, kit.role].filter(Boolean).join(" · ");

  return (
    <div className="flex min-h-dvh flex-col bg-neutral-50">
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="flex h-16 items-center gap-3 px-4 sm:gap-5 sm:px-6">
          <Logo className="hidden shrink-0 md:inline-flex" />
          <span className="hidden h-6 w-px bg-border md:block" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase">{t("label")}</p>
            <p className="truncate font-heading text-lg font-medium">{title || t("untitled")}</p>
          </div>
          <span className="ml-auto hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
            {saving ? t("saving") : t("saved")}
          </span>
          <Button onClick={askDownload} disabled={downloading || !written} className="shrink-0">
            {downloading ? <Spinner /> : <Download aria-hidden="true" />}
            <span className="hidden sm:inline">{t("download")}</span>
          </Button>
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
          net: formatCurrency(net, "EUR", locale as Locale),
          gross: formatCurrency(net * (1 + siteConfig.vatPercent / 100), "EUR", locale as Locale),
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
        description={t("confirmText")}
        confirmLabel={td("confirm")}
        cancelLabel={td("cancel")}
        onConfirm={download}
        busy={downloading}
      />
      <ConfirmDialog
        open={confirmRewrite}
        onOpenChange={setConfirmRewrite}
        title={t("rewriteTitle")}
        description={t("rewriteText")}
        confirmLabel={t("rewrite")}
        cancelLabel={td("cancel")}
        onConfirm={write}
        busy={writing}
      />

      <div className="flex-1 lg:grid lg:grid-cols-[230px_minmax(0,1fr)_minmax(0,1fr)]">
        <nav aria-label={t("steps")} className="border-b border-border bg-background lg:border-r lg:border-b-0">
          <p className="hidden px-5 pt-5 pb-2 font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase lg:block">{t("steps")}</p>
          <ol className="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-3 lg:pb-5">
            {KIT_STEPS.map((s, i) => {
              const active = s === step;
              return (
                <li key={s} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setStep(s)}
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                      active ? "bg-emph text-emph-foreground" : "text-neutral-700 hover:bg-neutral-100",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-medium",
                        active ? "bg-emph-foreground/15 text-emph-foreground" : done[s] ? "bg-status-success-bg text-status-success" : "bg-neutral-100 text-neutral-500",
                      )}
                    >
                      {done[s] && !active ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}
                    </span>
                    <span className="whitespace-nowrap lg:truncate">{t(`step.${s}.label` as never)}</span>
                    <span className="sr-only">{done[s] ? t("filled") : t("empty")}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <main className="flex flex-col gap-6 px-4 py-6 sm:px-8 lg:py-8">
          <div className="flex flex-col gap-1.5">
            <p className="font-mono text-xs text-neutral-500">{t("stepOf", { n: index + 1, total: KIT_STEPS.length })}</p>
            <h1 className="text-[28px] leading-tight tracking-[-0.025em]">{t(`step.${step}.label` as never)}</h1>
            <p className="text-muted-foreground">{t(`step.${step}.brief` as never)}</p>
          </div>
          <fieldset disabled={locked} className="flex min-w-0 flex-col gap-5 disabled:opacity-60">
            {step === "job" ? (
              <JobStep
                kit={kit}
                cvs={cvs}
                onChange={update}
                busy={sourceBusy}
                onPickCv={(cvId) => takeSource(() => api.kitSource(id, cvId))}
                onUpload={(file) => takeSource(() => api.kitResume(id, file))}
              />
            ) : null}
            {step === "letter" ? <LetterStep kit={kit} onChange={update} /> : null}
            {step === "plan" ? <PlanStep kit={kit} onChange={update} /> : null}
            {step !== "job" && !written ? <p className="text-sm text-muted-foreground">{t("notWritten")}</p> : null}
          </fieldset>
          {/* outside the fieldset: the messages are copied after the download too, when the kit is read-only */}
          {step === "outreach" ? <OutreachStep kit={kit} onChange={update} readOnly={locked} /> : null}
          {!locked ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background p-4">
              <Button onClick={() => (written ? setConfirmRewrite(true) : void write())} disabled={writing || !done.job}>
                {writing ? <Spinner /> : <Sparkles aria-hidden="true" />}
                {writing ? t("writing") : written ? t("rewrite") : t("write")}
              </Button>
              <p className="min-w-0 flex-1 text-sm text-muted-foreground">{done.job ? t("writeHint") : t("writeNeeds")}</p>
            </div>
          ) : null}
          <div className="mt-2 flex items-center justify-between border-t border-border pt-5">
            <Button variant="outline" onClick={() => setStep(KIT_STEPS[Math.max(0, index - 1)])} disabled={index === 0}>
              <ChevronLeft aria-hidden="true" /> {t("previous")}
            </Button>
            {index === KIT_STEPS.length - 1 ? (
              <Button onClick={askDownload} disabled={downloading || !written}>
                {downloading ? <Spinner /> : <Download aria-hidden="true" />} {t("download")}
              </Button>
            ) : (
              <Button onClick={() => setStep(KIT_STEPS[index + 1])}>
                {t("next")} <ChevronRight aria-hidden="true" />
              </Button>
            )}
          </div>
        </main>

        <aside aria-label={t("preview")} className="border-t border-border bg-neutral-100 px-4 py-6 sm:px-8 lg:border-t-0 lg:border-l">
          <div className="mx-auto flex max-w-[640px] flex-col gap-3 lg:sticky lg:top-24">
            <p className="font-mono text-[11px] tracking-[0.08em] text-neutral-500 uppercase">{t(`page.${PREVIEW[step]}` as never)}</p>
            <div className="lg:max-h-[calc(100dvh-9rem)] lg:overflow-y-auto">
              {kit.cv ? (
                <KitPages kit={kit} language={language} pages={[PREVIEW[step]]} />
              ) : (
                <p className="rounded-lg border border-dashed border-border bg-background p-6 text-sm text-muted-foreground">{t("previewNeedsCv")}</p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Field({ id, label, hint, count, children }: { id: string; label: string; hint?: string; count?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        {count ? <span className="font-mono text-xs text-muted-foreground">{count}</span> : null}
      </div>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function JobStep({
  kit,
  cvs,
  onChange,
  busy,
  onPickCv,
  onUpload,
}: {
  kit: KitData;
  cvs: ExposeSummary[];
  onChange: (k: KitData) => void;
  busy: boolean;
  onPickCv: (cvId: string) => void;
  onUpload: (file: File) => void;
}) {
  const t = useTranslations("kit.job");
  const fileRef = useRef<HTMLInputElement | null>(null);
  const set = (patch: Partial<KitData>) => onChange({ ...kit, ...patch });
  const cvName = kit.cv ? [kit.cv.full_name, kit.cv.title].filter(Boolean).join(" · ") : null;
  return (
    <>
      <section className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[15px] font-medium">{t("cvTitle")}</h2>
          <p className="text-sm text-muted-foreground">{cvName ? t("cvCurrent", { name: cvName }) : t("cvNone")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {cvs.length ? (
            <SelectField
              value={kit.source_cv_id}
              onChange={(v) => v && onPickCv(v)}
              options={cvs.map((c) => ({ value: c.id, label: c.title?.trim() || t("untitledCv") }))}
              placeholder={t("cvPick")}
              aria-label={t("cvPick")}
              className="min-w-56 flex-1"
            />
          ) : null}
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUpload(f);
              e.target.value = "";
            }}
          />
          <Button type="button" variant="outline" onClick={() => fileRef.current?.click()} disabled={busy}>
            {busy ? <Spinner /> : <FileUp aria-hidden="true" />}
            {t("upload")}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {t("cvHint")}{" "}
          <Link href="/cv/new" className="underline underline-offset-2">
            {t("cvNew")}
          </Link>
        </p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="kit-role" label={t("role")}>
          <Input id="kit-role" value={kit.role ?? ""} maxLength={KIT_LIMITS.text} onChange={(e) => set({ role: e.target.value })} placeholder={t("rolePlaceholder")} />
        </Field>
        <Field id="kit-company" label={t("company")}>
          <Input id="kit-company" value={kit.company ?? ""} maxLength={KIT_LIMITS.text} onChange={(e) => set({ company: e.target.value })} placeholder={t("companyPlaceholder")} />
        </Field>
        <Field id="kit-manager" label={t("manager")} hint={t("managerHint")}>
          <Input id="kit-manager" value={kit.hiring_manager ?? ""} maxLength={KIT_LIMITS.text} onChange={(e) => set({ hiring_manager: e.target.value })} />
        </Field>
        <Field id="kit-url" label={t("url")} hint={t("urlHint")}>
          <Input id="kit-url" type="url" inputMode="url" value={kit.company_url ?? ""} maxLength={KIT_LIMITS.url} onChange={(e) => set({ company_url: e.target.value })} placeholder="https://" />
        </Field>
      </div>
      <Field id="kit-job" label={t("ad")} hint={t("adHint")} count={`${(kit.job_text ?? "").length} / ${KIT_LIMITS.jobText}`}>
        <Textarea
          id="kit-job"
          value={kit.job_text ?? ""}
          maxLength={KIT_LIMITS.jobText}
          rows={10}
          onChange={(e) => set({ job_text: e.target.value })}
          placeholder={t("adPlaceholder")}
          className="min-h-48"
        />
      </Field>
      <div className="flex flex-col gap-2" role="radiogroup" aria-label={t("tone")}>
        <span className="text-[13px] font-medium">{t("tone")}</span>
        <div className="grid gap-2 sm:grid-cols-3">
          {TONES.map((tone) => {
            const active = kit.tone === tone;
            return (
              <button
                key={tone}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => set({ tone })}
                className={cn(
                  "flex flex-col gap-0.5 rounded-lg border px-3 py-2.5 text-left transition-colors",
                  active ? "border-neutral-950 bg-emph text-emph-foreground" : "border-border bg-background hover:border-neutral-400",
                )}
              >
                <span className="text-sm font-medium">{t(`tones.${tone}.name` as never)}</span>
                <span className={cn("text-xs", active ? "text-emph-foreground/75" : "text-muted-foreground")}>{t(`tones.${tone}.text` as never)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

function LetterStep({ kit, onChange }: { kit: KitData; onChange: (k: KitData) => void }) {
  const t = useTranslations("kit.letter");
  const l = kit.letter;
  const set = (patch: Partial<KitData["letter"]>) => onChange({ ...kit, letter: { ...l, ...patch } });
  const setPara = (i: number, v: string) => set({ paragraphs: l.paragraphs.map((p, k) => (k === i ? v : p)) });
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <Field id="kit-recipient" label={t("recipient")}>
          <Textarea id="kit-recipient" rows={3} maxLength={400} value={l.recipient ?? ""} onChange={(e) => set({ recipient: e.target.value })} className="min-h-20" />
        </Field>
        <Field id="kit-date" label={t("date")}>
          <Input id="kit-date" maxLength={KIT_LIMITS.text} value={l.date ?? ""} onChange={(e) => set({ date: e.target.value })} />
        </Field>
      </div>
      <Field id="kit-subject" label={t("subject")}>
        <Input id="kit-subject" maxLength={KIT_LIMITS.line} value={l.subject ?? ""} onChange={(e) => set({ subject: e.target.value })} />
      </Field>
      <Field id="kit-greeting" label={t("greeting")}>
        <Input id="kit-greeting" maxLength={KIT_LIMITS.text} value={l.greeting ?? ""} onChange={(e) => set({ greeting: e.target.value })} />
      </Field>
      <div className="flex flex-col gap-3">
        <span className="text-[13px] font-medium">{t("paragraphs")}</span>
        {l.paragraphs.map((p, i) => (
          <div key={i} className="flex items-start gap-2">
            <Textarea
              value={p}
              rows={4}
              maxLength={KIT_LIMITS.paragraph}
              onChange={(e) => setPara(i, e.target.value)}
              aria-label={t("paragraph", { n: i + 1 })}
              className="min-h-24 flex-1"
            />
            <button
              type="button"
              onClick={() => set({ paragraphs: l.paragraphs.filter((_, k) => k !== i) })}
              aria-label={t("removeParagraph", { n: i + 1 })}
              className="grid size-8 shrink-0 place-items-center rounded-md hover:bg-neutral-100"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        ))}
        <div>
          <Button type="button" variant="outline" size="sm" disabled={l.paragraphs.length >= KIT_LIMITS.paragraphs} onClick={() => set({ paragraphs: [...l.paragraphs, ""] })}>
            <Plus aria-hidden="true" /> {t("addParagraph")}
          </Button>
        </div>
      </div>
      <Field id="kit-closing" label={t("closing")}>
        <Input id="kit-closing" maxLength={KIT_LIMITS.text} value={l.closing ?? ""} onChange={(e) => set({ closing: e.target.value })} />
      </Field>
    </>
  );
}

function PlanStep({ kit, onChange }: { kit: KitData; onChange: (k: KitData) => void }) {
  const t = useTranslations("kit.plan");
  const p = kit.plan;
  const set = (patch: Partial<Plan>) => onChange({ ...kit, plan: { ...p, ...patch } });
  return (
    <>
      <Field id="kit-focus" label={t("focus")}>
        <Input id="kit-focus" maxLength={KIT_LIMITS.line} value={p.focus ?? ""} onChange={(e) => set({ focus: e.target.value })} />
      </Field>
      {PHASES.map((phase) => (
        <div key={phase} className="flex flex-col gap-2">
          <span className="text-[13px] font-medium">{t(phase)}</span>
          {p[phase].map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input
                value={item}
                maxLength={KIT_LIMITS.line}
                onChange={(e) => set({ [phase]: p[phase].map((x, k) => (k === i ? e.target.value : x)) })}
                aria-label={t("item", { phase: t(phase), n: i + 1 })}
              />
              <button
                type="button"
                onClick={() => set({ [phase]: p[phase].filter((_, k) => k !== i) })}
                aria-label={t("removeItem", { phase: t(phase), n: i + 1 })}
                className="grid size-8 shrink-0 place-items-center rounded-md hover:bg-neutral-100"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          ))}
          <div>
            <Button type="button" variant="outline" size="sm" disabled={p[phase].length >= KIT_LIMITS.planItems} onClick={() => set({ [phase]: [...p[phase], ""] })}>
              <Plus aria-hidden="true" /> {t("addItem")}
            </Button>
          </div>
        </div>
      ))}
    </>
  );
}

function OutreachStep({ kit, onChange, readOnly }: { kit: KitData; onChange: (k: KitData) => void; readOnly: boolean }) {
  const t = useTranslations("kit.outreach");
  const o = kit.outreach;
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t("copied"));
    } catch {
      toast.error(t("copyFailed"));
    }
  };
  return (
    <div className="flex flex-col gap-5">
      {OUTREACH_KEYS.map((k) => {
        const value = o[k] ?? "";
        const max = OUTREACH_MAX[k];
        return (
          <Field key={k} id={`kit-${k}`} label={t(`${k}.label` as never)} hint={t(`${k}.hint` as never)} count={`${value.length} / ${max}`}>
            <div className="flex flex-col gap-2">
              <Textarea
                id={`kit-${k}`}
                value={value}
                maxLength={max}
                rows={k === "connection_note" ? 3 : 6}
                readOnly={readOnly}
                onChange={(e) => onChange({ ...kit, outreach: { ...o, [k]: e.target.value } })}
                className={k === "connection_note" ? "min-h-20" : "min-h-32"}
              />
              <div>
                <Button type="button" variant="outline" size="sm" disabled={!value.trim()} onClick={() => copy(value)}>
                  <Copy aria-hidden="true" /> {t("copy")}
                </Button>
              </div>
            </div>
          </Field>
        );
      })}
    </div>
  );
}

"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { waitForJob } from "@/lib/job";
import { useErrorMessage } from "@/lib/queries";
import { useWizard } from "@/lib/wizard/context";
import { useExposeStrings } from "@/lib/use-expose-strings";
import { optionLabel } from "@/lib/expose/strings";
import { shortDate } from "@/lib/expose/model";
import type { BudgetLine, DayPlan, PackItem, Phrase, TripPlace } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { SelectField } from "@/components/common/SelectField";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Spinner } from "@/components/common/Spinner";
import { RowsEditor } from "./RowsEditor";
import { SourceBadge } from "./SourceBadge";
import { StepSection } from "./StepSection";

export const PACK_CATEGORIES = ["documents", "clothes", "toiletries", "health", "tech", "other"] as const;

/**
 * Step 3: the plan. The AI writes a plan for every day, the places, phrases, safety tips, a packing list and a
 * budget split in one go; every line stays editable.
 */
export function StepPlan() {
  const t = useTranslations("wizard.plan");
  const tt = useTranslations("wizard.texts");
  const tx = useExposeStrings();
  const errMsg = useErrorMessage();
  const { expose, readOnly, update, flush, refresh } = useWizard();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const d = expose.data;
  const days = d.day_plans ?? [];
  const places = d.places ?? [];
  const phrases = d.phrases ?? [];
  const safety = d.safety ?? [];
  const packing = d.packing ?? [];
  const budget = d.budget_split ?? [];
  const hasPlan = days.length + places.length + phrases.length + safety.length + packing.length + budget.length > 0;
  const ready = !!d.destination?.trim() && !!d.days;
  const sum = budget.reduce((n, b) => n + (Number(b.percent) || 0), 0);

  const generate = async () => {
    setConfirm(false);
    setError(null);
    setBusy(true);
    try {
      await flush();
      const { job_id } = await api.generatePlan(expose.id);
      await waitForJob(job_id);
      await refresh();
      toast.success(t("done"));
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <StepSection title={t("aiTitle")} description={t("aiText")}>
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => (hasPlan ? setConfirm(true) : void generate())} disabled={busy || readOnly || !ready}>
            {busy ? <Spinner /> : <Sparkles aria-hidden="true" />}
            {busy ? t("generating") : hasPlan ? t("regenerate") : t("generate")}
          </Button>
          {!ready ? <span className="text-sm text-status-warning">{t("needBasics")}</span> : null}
        </div>
        {error ? <ErrorBanner message={error} /> : null}
        <ConfirmDialog
          open={confirm}
          onOpenChange={setConfirm}
          title={t("overwriteTitle")}
          description={t("overwriteText")}
          confirmLabel={t("regenerate")}
          cancelLabel={tt("cancel")}
          onConfirm={generate}
          busy={busy}
        />
      </StepSection>

      <StepSection title={t("daysTitle")} description={t("daysText")}>
        <div className="flex justify-end">
          <SourceBadge source={expose.field_sources["day_plans"]} />
        </div>
        <RowsEditor<DayPlan>
          rows={days}
          onChange={(next) => update({ data: { day_plans: next } })}
          blank={() => ({ title: "", date: "", plan: "", tip: null })}
          max={60}
          disabled={readOnly}
          addLabel={t("addDay")}
          emptyText={t("empty")}
          row={(x, set, i) => (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="shrink-0 font-mono text-xs text-muted-foreground">
                  {t("dayNo", { n: i + 1 })}
                  {x.date ? ` · ${shortDate(x.date, expose.language)}` : ""}
                </span>
                <Input value={x.title} maxLength={120} disabled={readOnly} onChange={(e) => set({ title: e.target.value })} placeholder={t("dayTitle")} aria-label={t("dayTitle")} />
              </div>
              <Textarea value={x.plan} rows={6} maxLength={2000} disabled={readOnly} onChange={(e) => set({ plan: e.target.value })} placeholder={t("planPlaceholder")} aria-label={t("dayPlan", { n: i + 1 })} className="min-h-32 font-mono text-sm" />
              <Input value={x.tip ?? ""} maxLength={400} disabled={readOnly} onChange={(e) => set({ tip: e.target.value })} placeholder={t("tip")} aria-label={t("tip")} />
            </div>
          )}
        />
      </StepSection>

      <StepSection title={t("placesTitle")} description={t("placesText")}>
        <RowsEditor<TripPlace>
          rows={places}
          onChange={(next) => update({ data: { places: next } })}
          blank={() => ({ name: "", day: null, note: null })}
          max={80}
          dense
          disabled={readOnly}
          addLabel={t("addPlace")}
          emptyText={t("empty")}
          row={(x, set, i) => (
            <div className="grid gap-2 sm:grid-cols-[1fr_5rem_1fr]">
              <Input value={x.name} maxLength={120} disabled={readOnly} onChange={(e) => set({ name: e.target.value })} aria-label={t("placeName", { n: i + 1 })} />
              <Input
                type="number"
                min={1}
                max={60}
                value={x.day ?? ""}
                disabled={readOnly}
                onChange={(e) => set({ day: e.target.value ? Math.max(1, Math.min(60, Number(e.target.value))) : null })}
                placeholder={t("day")}
                aria-label={t("placeDay", { n: i + 1 })}
              />
              <Input value={x.note ?? ""} maxLength={300} disabled={readOnly} onChange={(e) => set({ note: e.target.value })} placeholder={t("note")} aria-label={t("note")} />
            </div>
          )}
        />
      </StepSection>

      <StepSection title={t("phrasesTitle")} description={t("phrasesText")}>
        <RowsEditor<Phrase>
          rows={phrases}
          onChange={(next) => update({ data: { phrases: next } })}
          blank={() => ({ phrase: "", translation: "", pronunciation: null })}
          max={40}
          dense
          disabled={readOnly}
          addLabel={t("addPhrase")}
          emptyText={t("empty")}
          row={(x, set, i) => (
            <div className="grid gap-2 sm:grid-cols-3">
              <Input value={x.phrase} maxLength={200} disabled={readOnly} onChange={(e) => set({ phrase: e.target.value })} placeholder={t("phrase")} aria-label={t("phraseN", { n: i + 1 })} />
              <Input value={x.translation} maxLength={200} disabled={readOnly} onChange={(e) => set({ translation: e.target.value })} placeholder={t("translation")} aria-label={t("translation")} />
              <Input value={x.pronunciation ?? ""} maxLength={200} disabled={readOnly} onChange={(e) => set({ pronunciation: e.target.value })} placeholder={t("pronunciation")} aria-label={t("pronunciation")} />
            </div>
          )}
        />
      </StepSection>

      <StepSection title={t("safetyTitle")} description={t("safetyText")}>
        <RowsEditor<{ text: string }>
          rows={safety.map((text) => ({ text }))}
          onChange={(next) => update({ data: { safety: next.map((x) => x.text) } })}
          blank={() => ({ text: "" })}
          max={20}
          dense
          disabled={readOnly}
          addLabel={t("addSafety")}
          emptyText={t("empty")}
          row={(x, set, i) => <Input value={x.text} maxLength={300} disabled={readOnly} onChange={(e) => set({ text: e.target.value })} aria-label={t("safetyN", { n: i + 1 })} />}
        />
      </StepSection>

      <StepSection title={t("packingTitle")} description={t("packingText")}>
        <RowsEditor<PackItem>
          rows={packing}
          onChange={(next) => update({ data: { packing: next } })}
          blank={() => ({ item: "", category: "other", packed: false })}
          max={80}
          dense
          disabled={readOnly}
          addLabel={t("addItem")}
          emptyText={t("empty")}
          row={(x, set, i) => (
            <div className="grid items-center gap-2 sm:grid-cols-[auto_1fr_10rem]">
              <Checkbox checked={x.packed} disabled={readOnly} onCheckedChange={(on) => set({ packed: !!on })} aria-label={t("packed", { n: i + 1 })} />
              <Input value={x.item} maxLength={120} disabled={readOnly} onChange={(e) => set({ item: e.target.value })} aria-label={t("item", { n: i + 1 })} />
              <SelectField
                value={(PACK_CATEGORIES as readonly string[]).includes(x.category) ? x.category : "other"}
                onChange={(c) => set({ category: c ?? "other" })}
                options={PACK_CATEGORIES.map((c) => ({ value: c, label: optionLabel(tx, "packCategories", c) }))}
                disabled={readOnly}
                aria-label={t("category", { n: i + 1 })}
              />
            </div>
          )}
        />
      </StepSection>

      <StepSection title={t("budgetTitle")} description={t("budgetText")}>
        <RowsEditor<BudgetLine>
          rows={budget}
          onChange={(next) => update({ data: { budget_split: next } })}
          blank={() => ({ category: "", percent: 5, note: null })}
          max={16}
          dense
          disabled={readOnly}
          addLabel={t("addBudget")}
          emptyText={t("empty")}
          row={(x, set, i) => (
            <div className="grid gap-2 sm:grid-cols-[1fr_6rem_1fr]">
              <Input value={x.category} maxLength={80} disabled={readOnly} onChange={(e) => set({ category: e.target.value })} aria-label={t("budgetCategory", { n: i + 1 })} />
              <Input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={x.percent}
                disabled={readOnly}
                onChange={(e) => set({ percent: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
                aria-label={t("percent", { n: i + 1 })}
              />
              <Input value={x.note ?? ""} maxLength={300} disabled={readOnly} onChange={(e) => set({ note: e.target.value })} placeholder={t("note")} aria-label={t("note")} />
            </div>
          )}
        />
        {budget.length ? (
          <p className={Math.round(sum) === 100 ? "text-sm text-muted-foreground" : "text-sm text-status-warning"}>{t("sum", { sum: Math.round(sum * 10) / 10 })}</p>
        ) : null}
      </StepSection>
    </div>
  );
}

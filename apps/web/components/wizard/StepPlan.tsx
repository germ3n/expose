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
import { VENDOR_CATEGORIES, type BudgetLine, type Inquiry, type ScheduleItem, type TimelineItem } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { SelectField } from "@/components/common/SelectField";
import { FormField } from "@/components/common/FormField";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { Spinner } from "@/components/common/Spinner";
import { locales, type Locale } from "@/i18n/routing";
import { RowsEditor } from "./RowsEditor";
import { SourceBadge } from "./SourceBadge";
import { StepSection } from "./StepSection";
import { TextEditor } from "./TextEditor";
import { ContactTextEditor } from "./ContactTextEditor";

/**
 * Step 4: the plan. The AI writes the planning timeline, the run-of-show, the budget split and the vendor
 * inquiries in one go; every line stays editable. Below: the packet's language and its texts.
 */
export function StepPlan() {
  const t = useTranslations("wizard.plan");
  const tt = useTranslations("wizard.texts");
  const tl = useTranslations("locales");
  const tx = useExposeStrings();
  const errMsg = useErrorMessage();
  const { expose, readOnly, update, flush, refresh } = useWizard();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const d = expose.data;
  const timeline = d.timeline ?? [];
  const schedule = d.schedule ?? [];
  const budget = d.budget_split ?? [];
  const inquiries = d.inquiries ?? [];
  const hasPlan = timeline.length + schedule.length + budget.length + inquiries.length > 0;
  const ready = !!d.event_type && !!d.date;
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

      <StepSection title={t("timelineTitle")} description={t("timelineText")}>
        <div className="flex justify-end">
          <SourceBadge source={expose.field_sources["timeline"]} />
        </div>
        <RowsEditor<TimelineItem>
          rows={timeline}
          onChange={(next) => update({ data: { timeline: next } })}
          blank={() => ({ when: "", task: "", done: false })}
          max={60}
          dense
          disabled={readOnly}
          addLabel={t("addTask")}
          emptyText={t("empty")}
          row={(x, set, i) => (
            <div className="grid items-center gap-2 sm:grid-cols-[auto_10rem_1fr]">
              <Checkbox checked={x.done} disabled={readOnly} onCheckedChange={(on) => set({ done: !!on })} aria-label={t("taskDone", { n: i + 1 })} />
              <Input value={x.when} maxLength={60} disabled={readOnly} onChange={(e) => set({ when: e.target.value })} placeholder={t("whenPlaceholder")} aria-label={t("when")} />
              <Input value={x.task} maxLength={300} disabled={readOnly} onChange={(e) => set({ task: e.target.value })} aria-label={t("task", { n: i + 1 })} />
            </div>
          )}
        />
      </StepSection>

      <StepSection title={t("scheduleTitle")} description={t("scheduleText")}>
        <RowsEditor<ScheduleItem>
          rows={schedule}
          onChange={(next) => update({ data: { schedule: next } })}
          blank={() => ({ time: "", item: "", who: null })}
          max={60}
          dense
          disabled={readOnly}
          addLabel={t("addItem")}
          emptyText={t("empty")}
          row={(x, set, i) => (
            <div className="grid gap-2 sm:grid-cols-[6rem_1fr_9rem]">
              <Input value={x.time} maxLength={32} disabled={readOnly} onChange={(e) => set({ time: e.target.value })} placeholder="14:00" aria-label={t("time", { n: i + 1 })} />
              <Input value={x.item} maxLength={300} disabled={readOnly} onChange={(e) => set({ item: e.target.value })} aria-label={t("item", { n: i + 1 })} />
              <Input value={x.who ?? ""} maxLength={120} disabled={readOnly} onChange={(e) => set({ who: e.target.value })} placeholder={t("who")} aria-label={t("who")} />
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
              <Input value={x.category} maxLength={80} disabled={readOnly} onChange={(e) => set({ category: e.target.value })} aria-label={t("category", { n: i + 1 })} />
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

      <StepSection title={t("inquiriesTitle")} description={t("inquiriesText")}>
        <RowsEditor<Inquiry>
          rows={inquiries}
          onChange={(next) => update({ data: { inquiries: next } })}
          blank={() => ({ category: "other", subject: "", body: "" })}
          max={12}
          disabled={readOnly}
          addLabel={t("addInquiry")}
          emptyText={t("empty")}
          row={(x, set, i) => (
            <div className="flex flex-col gap-2">
              <div className="grid gap-2 sm:grid-cols-[11rem_1fr]">
                <SelectField
                  value={x.category}
                  onChange={(c) => set({ category: c ?? "other" })}
                  options={VENDOR_CATEGORIES.map((c) => ({ value: c, label: optionLabel(tx, "vendorCategories", c) }))}
                  disabled={readOnly}
                  aria-label={t("inquiryCategory", { n: i + 1 })}
                />
                <Input value={x.subject} maxLength={200} disabled={readOnly} onChange={(e) => set({ subject: e.target.value })} placeholder={t("subject")} aria-label={t("subject")} />
              </div>
              <Textarea value={x.body} rows={6} maxLength={3000} disabled={readOnly} onChange={(e) => set({ body: e.target.value })} aria-label={t("body", { n: i + 1 })} className="min-h-32" />
            </div>
          )}
        />
      </StepSection>

      <StepSection title={tt("languageTitle")} description={tt("languageText")}>
        <FormField label={tt("language")} htmlFor="expose-language" className="max-w-xs">
          <SelectField
            id="expose-language"
            value={expose.language}
            disabled={readOnly}
            onChange={(v) => update({ language: v as Locale })}
            options={locales.map((l) => ({ value: l, label: tl(l) }))}
          />
        </FormField>
      </StepSection>
      <StepSection title={tt("welcomeTitle")} description={tt("welcomeText")}>
        <TextEditor kind="welcome" />
      </StepSection>
      <StepSection title={tt("locationTitle")} description={tt("locationText")}>
        <TextEditor kind="location" disabledReason={expose.location ? undefined : tt("needLocation")} />
      </StepSection>
      <StepSection title={tt("contactTitle")}>
        <ContactTextEditor />
      </StepSection>
    </div>
  );
}

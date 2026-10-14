"use client";

import { useTranslations } from "next-intl";
import { FIELD_DEFS as F } from "@/lib/wizard/fields";
import { useWizard } from "@/lib/wizard/context";
import type { KeyDate } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { DataFieldGroup } from "./DataFieldGroup";
import { PdfUploader } from "./PdfUploader";
import { RowsEditor } from "./RowsEditor";
import { SourceBadge } from "./SourceBadge";
import { StepSection } from "./StepSection";

const BASICS = [F.title, F.destination, F.start_date, F.days, F.travellers, F.style, F.pace, F.budget, F.currency];

/** Step 1: the trip. Import bookings as PDF, or fill in the form: basics, interests, needs, bookings. */
export function StepData() {
  const t = useTranslations("wizard.data");
  const { expose, readOnly, update } = useWizard();
  const keyDates = expose.data.key_dates ?? [];
  return (
    <div className="flex flex-col gap-8">
      <StepSection title={t("pdfTitle")} description={t("pdfText")}>
        <PdfUploader />
      </StepSection>
      <StepSection title={t("basics")}>
        <DataFieldGroup defs={BASICS} columns={3} />
      </StepSection>
      <StepSection title={t("interestsTitle")} description={t("interestsText")}>
        <DataFieldGroup defs={[F.interests]} columns={1} />
      </StepSection>
      <StepSection title={t("needsTitle")} description={t("needsText")}>
        {/* health-related (Art. 9 GDPR): stored and used for the plan (also by the AI) only with explicit consent,
            so the fields open only once it is given, and taking it back clears them (the API enforces the same) */}
        <label className="flex items-start gap-2.5 rounded-lg bg-neutral-50 p-3 text-sm">
          <Checkbox
            checked={!!expose.data.sensitive_consent}
            disabled={readOnly}
            onCheckedChange={(on) => update({ data: on ? { sensitive_consent: true } : { sensitive_consent: false, dietary: null, mobility: null } })}
            className="mt-0.5"
          />
          <span>{t("needsConsent")}</span>
        </label>
        {expose.data.sensitive_consent ? <DataFieldGroup defs={[F.dietary, F.mobility]} columns={1} /> : null}
      </StepSection>
      <StepSection title={t("bookingsTitle")} description={t("bookingsText")}>
        <div className="flex justify-end">
          <SourceBadge source={expose.field_sources["key_dates"]} />
        </div>
        <RowsEditor<KeyDate>
          rows={keyDates}
          onChange={(next) => update({ data: { key_dates: next } })}
          blank={() => ({ date: "", label: "" })}
          max={20}
          dense
          disabled={readOnly}
          addLabel={t("addBooking")}
          emptyText={t("bookingsEmpty")}
          row={(k, set, i) => (
            <div className="grid gap-2 sm:grid-cols-[11rem_1fr]">
              <Input type="date" value={k.date} disabled={readOnly} onChange={(e) => set({ date: e.target.value })} aria-label={t("bookingDate", { n: i + 1 })} />
              <Input value={k.label} maxLength={200} disabled={readOnly} onChange={(e) => set({ label: e.target.value })} placeholder={t("bookingPlaceholder")} aria-label={t("bookingLabel", { n: i + 1 })} />
            </div>
          )}
        />
      </StepSection>
    </div>
  );
}

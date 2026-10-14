"use client";

import { useTranslations } from "next-intl";
import { FIELD_DEFS as F } from "@/lib/wizard/fields";
import { useWizard } from "@/lib/wizard/context";
import { useExposeStrings } from "@/lib/use-expose-strings";
import { optionLabel } from "@/lib/expose/strings";
import { VENDOR_CATEGORIES, type KeyDate, type VendorPref } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { SelectField } from "@/components/common/SelectField";
import { DataFieldGroup } from "./DataFieldGroup";
import { PdfUploader } from "./PdfUploader";
import { RowsEditor } from "./RowsEditor";
import { SourceBadge } from "./SourceBadge";
import { StepSection } from "./StepSection";

const BASICS = [F.title, F.event_type, F.hosts, F.date, F.start_time, F.end_time, F.guests, F.budget, F.currency];

/** Step 1: the event. Import a brief or offer as PDF, or fill in the form: basics, vibe, key dates, vendor wishes. */
export function StepData() {
  const t = useTranslations("wizard.data");
  const tx = useExposeStrings();
  const { expose, readOnly, update } = useWizard();
  const keyDates = expose.data.key_dates ?? [];
  const vendors = expose.data.vendors ?? [];
  return (
    <div className="flex flex-col gap-8">
      <StepSection title={t("pdfTitle")} description={t("pdfText")}>
        <PdfUploader />
      </StepSection>
      <StepSection title={t("basics")}>
        <DataFieldGroup defs={BASICS} columns={3} />
      </StepSection>
      <StepSection title={t("vibeTitle")} description={t("vibeText")}>
        <DataFieldGroup defs={[F.vibe]} columns={1} />
      </StepSection>
      <StepSection title={t("keyDatesTitle")} description={t("keyDatesText")}>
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
          addLabel={t("addKeyDate")}
          emptyText={t("keyDatesEmpty")}
          row={(k, set, i) => (
            <div className="grid gap-2 sm:grid-cols-[11rem_1fr]">
              <Input type="date" value={k.date} disabled={readOnly} onChange={(e) => set({ date: e.target.value })} aria-label={t("keyDateDate", { n: i + 1 })} />
              <Input value={k.label} maxLength={200} disabled={readOnly} onChange={(e) => set({ label: e.target.value })} placeholder={t("keyDatePlaceholder")} aria-label={t("keyDateLabel", { n: i + 1 })} />
            </div>
          )}
        />
      </StepSection>
      <StepSection title={t("vendorsTitle")} description={t("vendorsText")}>
        <div className="flex justify-end">
          <SourceBadge source={expose.field_sources["vendors"]} />
        </div>
        <RowsEditor<VendorPref>
          rows={vendors}
          onChange={(next) => update({ data: { vendors: next } })}
          blank={() => ({ category: "photo", name: "", note: null, booked: false })}
          max={30}
          disabled={readOnly}
          addLabel={t("addVendor")}
          emptyText={t("vendorsEmpty")}
          row={(v, set, i) => (
            <div className="flex flex-col gap-2">
              <div className="grid gap-2 sm:grid-cols-[11rem_1fr]">
                <SelectField
                  value={v.category}
                  onChange={(c) => set({ category: (c ?? "other") as VendorPref["category"] })}
                  options={VENDOR_CATEGORIES.map((c) => ({ value: c, label: optionLabel(tx, "vendorCategories", c) }))}
                  disabled={readOnly}
                  aria-label={t("vendorCategory", { n: i + 1 })}
                />
                <Input value={v.name} maxLength={120} disabled={readOnly} onChange={(e) => set({ name: e.target.value })} placeholder={t("vendorName")} aria-label={t("vendorName")} />
              </div>
              <Input value={v.note ?? ""} maxLength={400} disabled={readOnly} onChange={(e) => set({ note: e.target.value })} placeholder={t("vendorNote")} aria-label={t("vendorNote")} />
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={v.booked} disabled={readOnly} onCheckedChange={(on) => set({ booked: on })} />
                {t("vendorBooked")}
              </label>
            </div>
          )}
        />
      </StepSection>
    </div>
  );
}

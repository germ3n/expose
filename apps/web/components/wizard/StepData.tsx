"use client";

import { useTranslations } from "next-intl";
import { FIELD_DEFS as F } from "@/lib/wizard/fields";
import { DataFieldGroup } from "./DataFieldGroup";
import { PdfUploader } from "./PdfUploader";
import { UrlImporter } from "./UrlImporter";
import { RuleTagInput } from "./RuleTagInput";
import { ExtraFields } from "./ExtraFields";
import { StepSection } from "./StepSection";

const BASICS = [F.title, F.property_type, F.guests, F.bedrooms, F.bathrooms];
const ARRIVAL = [F.checkin_from, F.checkin_until, F.checkout_by, F.checkin_notes, F.checkout_notes];
const ESSENTIALS = [F.wifi_name, F.wifi_password, F.parking, F.emergency];

/** Step 1: the facts of the book. Import from a house manual or the listing first, then the form. */
export function StepData() {
  const t = useTranslations("wizard.data");
  return (
    <div className="flex flex-col gap-8">
      <StepSection title={t("pdfTitle")} description={t("pdfText")}>
        <PdfUploader />
      </StepSection>
      <StepSection title={t("urlTitle")} description={t("urlText")}>
        <UrlImporter />
      </StepSection>
      <StepSection title={t("basics")}>
        <DataFieldGroup defs={BASICS} />
      </StepSection>
      <StepSection title={t("arrivalTitle")} description={t("arrivalText")}>
        <DataFieldGroup defs={ARRIVAL} columns={3} />
      </StepSection>
      <StepSection title={t("essentialsTitle")} description={t("essentialsText")}>
        <DataFieldGroup defs={ESSENTIALS} />
      </StepSection>
      <StepSection title={t("rulesTitle")} description={t("rulesText")}>
        <RuleTagInput />
      </StepSection>
      <StepSection title={t("extraTitle")} description={t("extraText")}>
        <ExtraFields />
      </StepSection>
    </div>
  );
}

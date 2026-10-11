"use client";

import { useTranslations } from "next-intl";
import { FIELD_DEFS as F, fieldShown } from "@/lib/wizard/fields";
import { useWizard } from "@/lib/wizard/context";
import { DataFieldGroup } from "./DataFieldGroup";
import { PdfUploader } from "./PdfUploader";
import { UrlImporter } from "./UrlImporter";
import { FeatureTagInput } from "./FeatureTagInput";
import { ExtraFields } from "./ExtraFields";
import { StepSection } from "./StepSection";

const BASICS = [F.title, F.property_type, F.marketing_type, F.price, F.currency];
const SIZES = [F.area_living, F.area_unit, F.area_plot, F.rooms, F.bedrooms, F.bathrooms, F.floor, F.year_built];
const CONDITION = [F.condition, F.heating, F.available_from];
const ADDRESS = [F.street, F.number, F.zip, F.city, F.country];
const ENERGY = [F.energy_certificate_type, F.energy_value, F.energy_carrier, F.energy_class];
const COSTS = [F.commission, F.additional_costs, F.service_charge];

/** Step 1: key data. PDF or listing-URL import first, then the form with source badges and missing markers. */
export function StepData() {
  const t = useTranslations("wizard.data");
  const { required, optional, expose } = useWizard();
  const showEnergy = ENERGY.some((d) => fieldShown(d, required, optional, expose.data));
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
      <StepSection title={t("sizes")}>
        <DataFieldGroup defs={SIZES} columns={2} />
      </StepSection>
      <StepSection title={t("conditionTitle")}>
        <DataFieldGroup defs={CONDITION} />
      </StepSection>
      <StepSection title={t("addressTitle")}>
        <DataFieldGroup defs={ADDRESS} />
      </StepSection>
      {showEnergy ? (
        <StepSection title={t("energyTitle")}>
          <DataFieldGroup defs={ENERGY} />
        </StepSection>
      ) : null}
      <StepSection title={t("costsTitle")}>
        <DataFieldGroup defs={COSTS} />
      </StepSection>
      <StepSection title={t("moreTitle")}>
        <FeatureTagInput />
        <ExtraFields />
      </StepSection>
    </div>
  );
}

"use client";

import { useTranslations } from "next-intl";
import { useWizard } from "@/lib/wizard/context";
import { SelectField } from "@/components/common/SelectField";
import { FormField } from "@/components/common/FormField";
import { locales, type Locale } from "@/i18n/routing";
import { StepSection } from "./StepSection";
import { TextEditor } from "./TextEditor";
import { ContactTextEditor } from "./ContactTextEditor";

/** Step 4: the book's language, the generated welcome message and neighbourhood guide (editable), the host note. */
export function StepTexts() {
  const t = useTranslations("wizard.texts");
  const tl = useTranslations("locales");
  const { expose, readOnly, update } = useWizard();
  return (
    <div className="flex flex-col gap-8">
      <StepSection title={t("languageTitle")} description={t("languageText")}>
        <FormField label={t("language")} htmlFor="expose-language" className="max-w-xs">
          <SelectField
            id="expose-language"
            value={expose.language}
            disabled={readOnly}
            onChange={(v) => update({ language: v as Locale })}
            options={locales.map((l) => ({ value: l, label: tl(l) }))}
          />
        </FormField>
      </StepSection>
      <StepSection title={t("welcomeTitle")} description={t("welcomeText")}>
        <TextEditor kind="welcome" />
      </StepSection>
      <StepSection title={t("locationTitle")} description={t("locationText")}>
        <TextEditor
          kind="location"
          disabledReason={expose.location || (expose.data.favourites ?? []).some((f) => f.name.trim()) ? undefined : t("needLocation")}
        />
      </StepSection>
      <StepSection title={t("contactTitle")}>
        <ContactTextEditor />
      </StepSection>
    </div>
  );
}

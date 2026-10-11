"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { qk, useErrorMessage } from "@/lib/queries";
import { useWizard } from "@/lib/wizard/context";
import { suggestStyle } from "@/lib/expose/suggest";
import { LAYOUT_STYLES } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/common/Spinner";
import { StepSection } from "./StepSection";
import { DesignPicker } from "./DesignPicker";
import { StyleCard } from "./StyleCard";
import { PalettePicker } from "./PalettePicker";
import { FontPairPicker } from "./FontPairPicker";
import { BrandingForm } from "./BrandingForm";
import { DesignTweaks } from "./DesignTweaks";
import { PageOrder } from "./PageOrder";

/** Step 5: layout style (with suggestion), colors, fonts, branding, save as house style. */
export function StepDesign() {
  const t = useTranslations("wizard.design");
  const errMsg = useErrorMessage();
  const qc = useQueryClient();
  const { expose, brand, readOnly, update, refresh } = useWizard();
  const [saving, setSaving] = useState(false);
  const [designing, setDesigning] = useState(false);
  const suggestion = suggestStyle(expose.data);
  const style = expose.style;

  const saveHouseStyle = async () => {
    setSaving(true);
    try {
      qc.setQueryData(qk.profile, await api.updateProfile({ house_style: style }));
      toast.success(t("houseStyleSaved"));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const newDesign = async () => {
    setDesigning(true);
    try {
      await api.generateDesign(expose.id);
      await refresh();
      toast.success(t("designDone"));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setDesigning(false);
    }
  };

  const design = style.design ?? null;

  return (
    <div className="flex flex-col gap-8">
      <StepSection title={t("designTitle")} description={t("designText")}>
        <DesignPicker
          expose={expose}
          brand={brand}
          current={design}
          disabled={readOnly}
          onSelected={() => void refresh()}
        />
        {!readOnly ? (
          <div>
            <Button variant="ghost" onClick={newDesign} disabled={designing}>
              {designing ? <Spinner /> : null}
              {designing ? t("designBusy") : t("designNew")}
            </Button>
          </div>
        ) : null}
      </StepSection>

      {design ? (
        <StepSection title={t("tweaks.title")} description={t("tweaks.text")}>
          <DesignTweaks design={design} disabled={readOnly} onChange={(next) => update({ style: { design: next } })} />
        </StepSection>
      ) : null}

      {design ? (
        <StepSection title={t("arrange.title")} description={t("arrange.text")}>
          <PageOrder />
        </StepSection>
      ) : null}

      {/* Legacy preset pickers: only for exposés that predate generated designs. */}
      {!design ? (
        <>
      <StepSection title={t("layoutTitle")} description={t("layoutText")}>
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t("layoutTitle")}>
          {LAYOUT_STYLES.map((l) => (
            <StyleCard
              key={l}
              layout={l}
              palette={style.palette}
              fonts={style.fonts}
              selected={style.layout === l}
              suggested={suggestion === l}
              disabled={readOnly}
              onSelect={() => update({ style: { layout: l } })}
            />
          ))}
        </div>
        {suggestion !== style.layout && !readOnly ? (
          <p className="text-sm text-muted-foreground">
            {t("suggestionNote", { style: t(`layouts.${suggestion}.name`) })}{" "}
            <button type="button" className="font-medium underline underline-offset-2" onClick={() => update({ style: { layout: suggestion } })}>
              {t("applySuggestion")}
            </button>
          </p>
        ) : null}
      </StepSection>

      <StepSection title={t("colorsTitle")}>
        <PalettePicker
          palette={style.palette}
          brandColor={brand?.brand_color}
          disabled={readOnly}
          onChange={(palette) => update({ style: { palette } })}
        />
      </StepSection>

      <StepSection title={t("fontsTitle")} description={t("fontsText")}>
        <FontPairPicker value={style.fonts} disabled={readOnly} onChange={(fonts) => update({ style: { fonts } })} />
      </StepSection>
        </>
      ) : null}

      <StepSection title={t("brandingTitle")}>
        {brand ? <BrandingForm profile={brand} disabled={readOnly} /> : null}
      </StepSection>

      <StepSection title={t("houseStyleTitle")} description={t("houseStyleText")}>
        <div>
          <Button variant="outline" onClick={saveHouseStyle} disabled={saving}>
            {saving ? <Spinner /> : null}
            {t("saveHouseStyle")}
          </Button>
        </div>
      </StepSection>
    </div>
  );
}

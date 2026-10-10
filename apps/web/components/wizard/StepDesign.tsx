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
import { catalogFont } from "@/lib/expose/font-catalog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/common/Spinner";
import { StepSection } from "./StepSection";
import { StyleCard } from "./StyleCard";
import { PalettePicker } from "./PalettePicker";
import { FontPairPicker } from "./FontPairPicker";
import { BrandingForm } from "./BrandingForm";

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
        {design ? (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-neutral-50 p-4">
            <div className="flex overflow-hidden rounded-md shadow-sm" aria-hidden="true">
              {Object.values(design.palette).map((c, i) => (
                <span key={i} className="h-8 w-8" style={{ background: c }} />
              ))}
            </div>
            <div className="flex flex-col">
              <span className="font-medium">{design.name}</span>
              <span className="text-xs text-muted-foreground">
                {t("designFonts", { heading: catalogFont(design.type.heading).family, body: catalogFont(design.type.body).family })}
              </span>
            </div>
          </div>
        ) : null}
        {!readOnly ? (
          <div>
            <Button variant="outline" onClick={newDesign} disabled={designing}>
              {designing ? <Spinner /> : null}
              {designing ? t("designBusy") : t("designNew")}
            </Button>
          </div>
        ) : null}
      </StepSection>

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

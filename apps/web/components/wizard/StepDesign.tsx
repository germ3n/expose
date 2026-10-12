"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { qk, useErrorMessage } from "@/lib/queries";
import { useWizard } from "@/lib/wizard/context";
import { suggestStyle } from "@/lib/expose/suggest";
import { LAYOUT_STYLES } from "@/lib/types";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/common/Spinner";
import { StepSection } from "./StepSection";
import { StyleCard } from "./StyleCard";
import { PalettePicker } from "./PalettePicker";
import { FontPairPicker } from "./FontPairPicker";
import { BrandingForm } from "./BrandingForm";
import { DesignTweaks, TWEAK_SECTIONS } from "./DesignTweaks";
import { PageOrder } from "./PageOrder";

function Group({ value, title, hint, children }: { value: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <AccordionItem value={value}>
      <AccordionTrigger className="py-4 text-[15px]">
        <span className="flex flex-col gap-0.5">
          <span>{title}</span>
          {hint ? <span className="text-xs font-normal text-muted-foreground">{hint}</span> : null}
        </span>
      </AccordionTrigger>
      <AccordionContent className="pt-1 pb-5">{children}</AccordionContent>
    </AccordionItem>
  );
}

/**
 * Step 5, "Layout": fine-tuning of the design chosen at the start (it cannot be swapped here). Every group of
 * settings is closed until the user opens it; nothing has to be touched.
 */
export function StepDesign() {
  const t = useTranslations("wizard.design");
  const errMsg = useErrorMessage();
  const qc = useQueryClient();
  const { expose, brand, readOnly, update } = useWizard();
  const [saving, setSaving] = useState(false);
  const suggestion = suggestStyle(expose.data);
  const style = expose.style;
  const design = style.design ?? null;
  const [original] = useState(design);
  const changed =
    !!design && !!original && JSON.stringify({ ...design, arrange: null }) !== JSON.stringify({ ...original, arrange: null });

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

  return (
    <div className="flex flex-col gap-6">
      <Accordion className="rounded-xl border border-border px-4">
        {design
          ? TWEAK_SECTIONS.map((section) => (
              <Group key={section} value={section} title={t(`groups.${section}.title`)} hint={t(`groups.${section}.hint`)}>
                <DesignTweaks
                  design={design}
                  section={section}
                  disabled={readOnly}
                  onChange={(next) => update({ style: { design: next } })}
                />
              </Group>
            ))
          : null}
        {design ? (
          <Group value="order" title={t("groups.order.title")} hint={t("groups.order.hint")}>
            <PageOrder />
          </Group>
        ) : null}
        <Group value="branding" title={t("groups.branding.title")} hint={t("groups.branding.hint")}>
          {brand ? <BrandingForm profile={brand} disabled={readOnly} /> : null}
        </Group>
        <Group value="house" title={t("groups.house.title")} hint={t("groups.house.hint")}>
          <Button variant="outline" onClick={saveHouseStyle} disabled={saving}>
            {saving ? <Spinner /> : null}
            {t("saveHouseStyle")}
          </Button>
        </Group>
      </Accordion>

      {changed && original && !readOnly ? (
        <div>
          <Button variant="ghost" onClick={() => update({ style: { design: { ...original, arrange: design?.arrange } } })}>
            {t("tweaks.reset")}
          </Button>
        </div>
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
    </div>
  );
}

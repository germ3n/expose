"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWizard } from "@/lib/wizard/context";
import { FEATURE_KEYS, optionLabel } from "@/lib/expose/strings";
import { useExposeStrings } from "@/lib/use-expose-strings";
import { cn } from "@/lib/utils";
import { SourceBadge } from "./SourceBadge";

/** Choose known features as toggle chips and add free-text ones. */
export function FeatureTagInput() {
  const t = useTranslations("wizard.data");
  const tx = useExposeStrings();
  const { expose, readOnly, update } = useWizard();
  const [custom, setCustom] = useState("");
  const features = expose.data.features ?? [];
  const known = new Set<string>(FEATURE_KEYS);
  const customOnes = features.filter((f) => !known.has(f));

  const set = (next: string[]) => update({ data: { features: next } });
  const toggle = (key: string) => set(features.includes(key) ? features.filter((f) => f !== key) : [...features, key]);
  const add = () => {
    const v = custom.trim();
    if (v && !features.includes(v)) set([...features, v]);
    setCustom("");
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium">{t("features")}</span>
        <SourceBadge source={expose.field_sources["features"]} />
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("features")}>
        {FEATURE_KEYS.map((k) => {
          const on = features.includes(k);
          return (
            <button
              key={k}
              type="button"
              aria-pressed={on}
              disabled={readOnly}
              onClick={() => toggle(k)}
              className={cn(
                "h-8 rounded-full px-3 text-[13px] font-medium shadow-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60",
                on ? "bg-neutral-950 text-neutral-0 shadow-none" : "bg-background text-neutral-700 hover:bg-neutral-50",
              )}
            >
              {optionLabel(tx, "features", k)}
            </button>
          );
        })}
        {customOnes.map((f) => (
          <span key={f} className="inline-flex h-8 items-center gap-1 rounded-full bg-neutral-950 pr-1 pl-3 text-[13px] font-medium text-neutral-0">
            {f}
            <button
              type="button"
              disabled={readOnly}
              onClick={() => toggle(f)}
              aria-label={t("removeFeature", { name: f })}
              className="grid size-6 place-items-center rounded-full hover:bg-neutral-800"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <Input
          value={custom}
          disabled={readOnly}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={t("addFeaturePlaceholder")}
          aria-label={t("addFeature")}
        />
        <Button type="button" variant="outline" onClick={add} disabled={readOnly || !custom.trim()}>
          <Plus aria-hidden="true" />
          {t("addFeature")}
        </Button>
      </div>
    </div>
  );
}

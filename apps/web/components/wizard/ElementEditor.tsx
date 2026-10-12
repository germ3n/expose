"use client";

import { useTranslations } from "next-intl";
import { AlignCenter, AlignLeft, AlignRight, X } from "lucide-react";
import type { DesignPalette, ElementStyle } from "@/lib/types";
import { editableKind } from "@/lib/expose/arrange";
import { ColorField } from "@/components/common/ColorField";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const WEIGHTS = [300, 400, 500, 700] as const;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium">{label}</span>
      {children}
    </div>
  );
}

/** Colour of one element: "as designed" until a colour is picked; the design's own colours are one click away. */
function Colour({
  id,
  value,
  fallback,
  palette,
  onChange,
}: {
  id: string;
  value: string | null | undefined;
  fallback: string;
  palette: DesignPalette;
  onChange: (hex: string | null) => void;
}) {
  const t = useTranslations("wizard.element");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ColorField id={id} value={value ?? fallback} onChange={onChange} className="w-40" />
      <span className="flex gap-1">
        {[palette.ink, palette.accent, palette.dark, palette.panel, palette.paper].map((c) => (
          <button
            key={c}
            type="button"
            aria-label={c}
            onClick={() => onChange(c)}
            className="size-6 rounded-md border border-black/10"
            style={{ background: c }}
          />
        ))}
      </span>
      {value ? (
        <button type="button" className="text-xs text-muted-foreground underline underline-offset-2" onClick={() => onChange(null)}>
          {t("asDesigned")}
        </button>
      ) : null}
    </div>
  );
}

/**
 * Properties of the one element picked in the preview. Only what makes sense for it is offered: every text can
 * change size, weight, colour, alignment and case; elements made of items (chips, cards, figures) also the
 * background and corner radius of those items; pictures have nothing to set and cannot be picked.
 */
export function ElementEditor({
  block,
  value,
  palette,
  currentColor,
  onChange,
  onReset,
  onClose,
}: {
  block: string;
  value: ElementStyle;
  palette: DesignPalette;
  /** The element's text colour on the page when it was picked. */
  currentColor?: string | null;
  onChange: (next: ElementStyle) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("wizard.element");
  const tb = useTranslations("wizard.element.blocks");
  const kind = editableKind(block);
  const set = (patch: ElementStyle) => onChange({ ...value, ...patch });
  const size = Math.round((value.size ?? 1) * 100);
  const touched = Object.values(value).some((v) => v !== null && v !== undefined);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-background p-4" role="group" aria-label={t("title")}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">
          {t("title")}: {tb.has(block as never) ? tb(block as never) : block}
        </h3>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label={t("close")}>
          <X aria-hidden="true" />
        </Button>
      </div>

      <Row label={`${t("size")} (${size} %)`}>
        <input
          type="range"
          min={60}
          max={180}
          step={5}
          value={size}
          aria-label={t("size")}
          onChange={(e) => set({ size: Number(e.target.value) / 100 })}
          className="w-full accent-neutral-950"
        />
      </Row>
      <div className="grid gap-4 sm:grid-cols-2">
        <Row label={t("weight")}>
          <ToggleGroup
            value={value.weight ? [String(value.weight)] : []}
            onValueChange={(v) => set({ weight: v[0] ? Number(v[0]) : null })}
            variant="outline"
            aria-label={t("weight")}
            className="flex-wrap"
          >
            {WEIGHTS.map((w) => (
              <ToggleGroupItem key={w} value={String(w)}>
                {t(`weights.${w}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Row>
        <Row label={t("align")}>
          <ToggleGroup
            value={value.align ? [value.align] : []}
            onValueChange={(v) => set({ align: (v[0] as ElementStyle["align"]) ?? null })}
            variant="outline"
            aria-label={t("align")}
          >
            <ToggleGroupItem value="left" aria-label={t("aligns.left")}>
              <AlignLeft aria-hidden="true" />
            </ToggleGroupItem>
            <ToggleGroupItem value="center" aria-label={t("aligns.center")}>
              <AlignCenter aria-hidden="true" />
            </ToggleGroupItem>
            <ToggleGroupItem value="right" aria-label={t("aligns.right")}>
              <AlignRight aria-hidden="true" />
            </ToggleGroupItem>
          </ToggleGroup>
        </Row>
      </div>
      <Row label={t("case")}>
        <ToggleGroup
          value={value.case ? [value.case] : []}
          onValueChange={(v) => set({ case: (v[0] as ElementStyle["case"]) ?? null })}
          variant="outline"
          aria-label={t("case")}
        >
          <ToggleGroupItem value="none">{t("cases.none")}</ToggleGroupItem>
          <ToggleGroupItem value="upper">{t("cases.upper")}</ToggleGroupItem>
        </ToggleGroup>
      </Row>
      <Row label={t("color")}>
        <Colour id="el-color" value={value.color} fallback={currentColor ?? palette.ink} palette={palette} onChange={(hex) => set({ color: hex })} />
      </Row>

      {kind === "boxes" ? (
        <>
          <Row label={t("bg")}>
            <Colour id="el-bg" value={value.bg} fallback={palette.panel} palette={palette} onChange={(hex) => set({ bg: hex })} />
          </Row>
          <Row label={`${t("radius")} (${value.radius ?? 0} mm)`}>
            <input
              type="range"
              min={0}
              max={8}
              step={0.5}
              value={value.radius ?? 0}
              aria-label={t("radius")}
              onChange={(e) => set({ radius: Number(e.target.value) })}
              className="w-full accent-neutral-950"
            />
          </Row>
        </>
      ) : null}

      {touched ? (
        <div>
          <Button variant="ghost" size="sm" onClick={onReset}>
            {t("reset")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

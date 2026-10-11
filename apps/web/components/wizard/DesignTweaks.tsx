"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { DesignSpec } from "@/lib/types";
import { FONT_CATALOG, FONT_PAIRINGS, fontStack } from "@/lib/expose/font-catalog";
import { ColorField } from "@/components/common/ColorField";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

const COLOR_KEYS = ["accent", "ink", "paper", "panel", "dark"] as const;

type Frame = DesignSpec["frame"];
type Pages = DesignSpec["pages"];
type Cover = DesignSpec["cover"];

/** Every discrete choice of a design, grouped like the panel: [group, field id, path, values]. */
const CHOICES = [
  ["frame", "frame_title", "frame", "title", ["plain", "rule", "tag", "number", "bar"]],
  ["frame", "frame_head", "frame", "head", ["none", "minimal", "rule"]],
  ["frame", "frame_foot", "frame", "foot", ["none", "number", "rule"]],
  ["frame", "frame_device", "frame", "device", ["none", "bar", "edge", "corner", "frame", "dots"]],
  ["frame", "frame_device_tone", "frame", "device_tone", ["accent", "dark", "panel"]],
  ["frame", "frame_density", "frame", "density", ["airy", "regular", "tight"]],
  ["frame", "frame_image", "frame", "image", ["flush", "inset"]],
  ["frame", "frame_background", "frame", "background", ["paper", "panel"]],
  ["families", "pages_compose", "pages", "compose", ["hero", "split", "statement", "overlay"]],
  ["families", "pages_rhythm", "pages", "rhythm", ["dense", "paced", "editorial"]],
  ["families", "pages_facts", "pages", "facts", ["list", "cards", "columns"]],
  ["families", "pages_features", "pages", "features", ["list", "chips", "columns"]],
  ["families", "pages_gallery", "pages", "gallery", ["grid", "mosaic", "strip"]],
  ["cover", "cover_variant", "cover", "variant", ["bleed", "split", "band", "frame", "type"]],
  ["cover", "cover_tone", "cover", "tone", ["dark", "paper", "accent", "panel"]],
  ["cover", "cover_align", "cover", "align", ["left", "center"]],
] as const;

function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex justify-between text-[13px] font-medium">
        <span>{label}</span>
        <span className="font-mono text-xs text-neutral-500">{Number(value.toFixed(2))}</span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-neutral-950"
      />
    </div>
  );
}

function Choice({
  label,
  value,
  values,
  names,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  values: readonly string[];
  names: (v: string) => string;
  disabled?: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium">{label}</span>
      <ToggleGroup
        value={[value]}
        onValueChange={(v) => v[0] && onChange(v[0])}
        variant="outline"
        aria-label={label}
        className="flex-wrap"
      >
        {values.map((v) => (
          <ToggleGroupItem key={v} value={v} disabled={disabled}>
            {names(v)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h3 className="font-mono text-[11px] font-medium tracking-[0.08em] text-neutral-500 uppercase">{title}</h3>
      {children}
    </section>
  );
}

/**
 * Everything about a generated design can be adjusted by hand: colours, typefaces and sizes, margins, the page
 * furniture, the page families and the cover. The server repairs the result (contrast, weights, pairing), so
 * no combination can make the brochure unreadable.
 */
export function DesignTweaks({
  design,
  disabled,
  onChange,
}: {
  design: DesignSpec;
  disabled?: boolean;
  onChange: (next: DesignSpec) => void;
}) {
  const t = useTranslations("wizard.design.tweaks");
  const [original] = useState(design);
  const heading = FONT_CATALOG[design.type.heading];
  const bodies = (FONT_PAIRINGS[design.type.heading] ?? []).filter((id) => FONT_CATALOG[id]);
  const changed = JSON.stringify({ ...design, arrange: null }) !== JSON.stringify({ ...original, arrange: null });

  const setType = (patch: Partial<DesignSpec["type"]>) => onChange({ ...design, type: { ...design.type, ...patch } });
  const setFrame = (patch: Partial<Frame>) => onChange({ ...design, frame: { ...design.frame, ...patch } });
  const setHeading = (id: string) => {
    const allowed = FONT_PAIRINGS[id] ?? [];
    const body = allowed.includes(design.type.body) ? design.type.body : (allowed.find((b) => b === id) ?? allowed[0] ?? design.type.body);
    const f = FONT_CATALOG[id];
    const weight = f.weights.reduce((a, b) => (Math.abs(b - design.type.weight) < Math.abs(a - design.type.weight) ? b : a), f.weights[0]);
    onChange({
      ...design,
      type: {
        ...design.type,
        heading: id,
        body,
        weight,
        case: f.caps === "only" ? "upper" : f.caps === "no" ? "none" : design.type.case,
        italic: f.italic ? design.type.italic : false,
      },
    });
  };
  const choose = (path: "frame" | "pages" | "cover", key: string, v: string) =>
    onChange({ ...design, [path]: { ...(design[path] as Frame | Pages | Cover), [key]: v } });

  const groups: Array<[string, string]> = [
    ["frame", t("groups.frame")],
    ["families", t("groups.families")],
    ["cover", t("groups.cover")],
  ];

  return (
    <div className="flex flex-col gap-8">
      <Group title={t("groups.colors")}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {COLOR_KEYS.map((k) => (
            <div key={k} className="flex flex-col gap-1.5">
              <label htmlFor={`dz-${k}`} className="text-[13px] font-medium">
                {t(`colors.${k}`)}
              </label>
              <ColorField
                id={`dz-${k}`}
                value={design.palette[k]}
                disabled={disabled}
                aria-label={t(`colors.${k}`)}
                onChange={(hex) => onChange({ ...design, palette: { ...design.palette, [k]: hex } })}
              />
            </div>
          ))}
        </div>
      </Group>

      <Group title={t("groups.type")}>
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium">{t("heading")}</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup" aria-label={t("heading")}>
            {Object.entries(FONT_CATALOG).map(([id, f]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={id === design.type.heading}
                disabled={disabled}
                onClick={() => setHeading(id)}
                className={cn(
                  "truncate rounded-lg px-3 py-2 text-left text-lg leading-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  id === design.type.heading ? "shadow-[0_0_0_2px_var(--neutral-950)]" : "shadow-sm hover:shadow-md",
                )}
                style={{ fontFamily: fontStack(f) }}
              >
                {f.family}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium">{t("body")}</span>
          <p className="text-xs text-muted-foreground">{t("bodyHint")}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup" aria-label={t("body")}>
            {bodies.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={id === design.type.body}
                disabled={disabled}
                onClick={() => setType({ body: id })}
                className={cn(
                  "truncate rounded-lg px-3 py-2 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  id === design.type.body ? "shadow-[0_0_0_2px_var(--neutral-950)]" : "shadow-sm hover:shadow-md",
                )}
                style={{ fontFamily: fontStack(FONT_CATALOG[id]) }}
              >
                {FONT_CATALOG[id].family}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Slider id="dz-scale" label={t("fields.type_scale")} value={design.type.scale} min={1.16} max={1.48} step={0.02} disabled={disabled} onChange={(v) => setType({ scale: v })} />
          <Slider id="dz-body" label={t("fields.type_body")} value={design.type.body_pt} min={9} max={10.6} step={0.1} disabled={disabled} onChange={(v) => setType({ body_pt: v })} />
          <Slider id="dz-leading" label={t("fields.type_leading")} value={design.type.leading} min={1.4} max={1.72} step={0.02} disabled={disabled} onChange={(v) => setType({ leading: v })} />
          <Slider id="dz-tracking" label={t("fields.type_tracking")} value={design.type.tracking} min={-0.03} max={0.14} step={0.01} disabled={disabled} onChange={(v) => setType({ tracking: v })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {heading && heading.weights.length > 1 ? (
            <Choice
              label={t("fields.type_weight")}
              value={String(design.type.weight)}
              values={heading.weights.map(String)}
              names={(v) => v}
              disabled={disabled}
              onChange={(v) => setType({ weight: Number(v) })}
            />
          ) : null}
          {heading && heading.caps === "ok" ? (
            <Choice
              label={t("fields.type_case")}
              value={design.type.case}
              values={["none", "upper"]}
              names={(v) => t(`values.type_case.${v}` as never)}
              disabled={disabled}
              onChange={(v) => setType({ case: v as "none" | "upper", italic: v === "upper" ? false : design.type.italic })}
            />
          ) : null}
          {heading?.italic && design.type.case !== "upper" ? (
            <label className="flex items-center gap-3 text-[13px] font-medium">
              <Switch checked={design.type.italic} disabled={disabled} onCheckedChange={(v) => setType({ italic: v })} />
              {t("fields.type_italic")}
            </label>
          ) : null}
        </div>
      </Group>

      {groups.map(([g, title]) => (
        <Group key={g} title={title}>
          {g === "frame" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Slider id="dz-margin" label={t("fields.frame_margin")} value={design.frame.margin_mm} min={14} max={26} step={0.5} disabled={disabled} onChange={(v) => setFrame({ margin_mm: v })} />
              <Slider id="dz-radius" label={t("fields.frame_radius")} value={design.frame.radius_mm} min={0} max={4} step={0.5} disabled={disabled} onChange={(v) => setFrame({ radius_mm: v })} />
              {design.frame.device !== "none" ? (
                <Slider id="dz-dev" label={t("fields.frame_device_size")} value={design.frame.device_size} min={0.3} max={1} step={0.05} disabled={disabled} onChange={(v) => setFrame({ device_size: v })} />
              ) : null}
            </div>
          ) : null}
          {g === "cover" ? (
            <label className="flex items-center gap-3 text-[13px] font-medium">
              <Switch
                checked={design.cover.mark !== false}
                disabled={disabled}
                onCheckedChange={(v) => onChange({ ...design, cover: { ...design.cover, mark: v } })}
              />
              {t("fields.cover_mark")}
            </label>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            {CHOICES.filter((c) => c[0] === g).map(([, id, path, key, values]) => (
              <Choice
                key={id}
                label={t(`fields.${id}`)}
                value={String((design[path] as Record<string, unknown>)[key])}
                values={values}
                names={(v) => t(`values.${id}.${v}` as never)}
                disabled={disabled}
                onChange={(v) => choose(path, key, v)}
              />
            ))}
          </div>
        </Group>
      ))}

      {changed && !disabled ? (
        <div>
          <Button variant="ghost" onClick={() => onChange({ ...original, arrange: design.arrange })}>
            {t("reset")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

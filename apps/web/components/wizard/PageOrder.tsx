"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, RotateCcw, Wand2 } from "lucide-react";
import { useWizard } from "@/lib/wizard/context";
import { buildExposeModel } from "@/lib/expose/model";
import { allowedComposes, canHide, suggestLayout } from "@/lib/expose/arrange";
import { blocksOf } from "@/components/expose/d2/helpers";
import type { DesignArrange, PageLayout } from "@/lib/types";
import { SelectField } from "@/components/common/SelectField";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PHOTO_PAGES = new Set(["facts", "description", "features"]);

/**
 * The pages of a generated design: reorder them (drag or arrows), hide the optional ones, and change how a page
 * is laid out: its block order, or a fresh automatic arrangement that stays inside the document's design.
 */
export function PageOrder() {
  const t = useTranslations("wizard.design.arrange");
  const tc = useTranslations("wizard.design.tweaks.values.pages_compose");
  const { expose, region, brand, readOnly, update } = useWizard();
  const design = expose.style.design ?? null;
  // the full page list, hidden pages included
  const model = useMemo(() => {
    if (!design) return null;
    const full = { ...expose, style: { ...expose.style, design: { ...design, arrange: { order: design.arrange?.order ?? [], offsets: {}, hidden: [], layouts: {} } } } };
    return buildExposeModel(full, { region, brand });
  }, [expose, region, brand, design]);
  const [over, setOver] = useState<number | null>(null);
  const [from, setFrom] = useState<number | null>(null);
  if (!design || !model) return null;

  const arrange: DesignArrange = { order: [], offsets: {}, hidden: [], layouts: {}, ...(design.arrange ?? {}) };
  const ids = model.pageIds;
  const kinds = model.pages.map((p) => p.kind);
  const fixed = (i: number) => i === 0 || i === ids.length - 1;
  const hidden = new Set(arrange.hidden ?? []);

  const save = (patch: Partial<DesignArrange>) => update({ style: { design: { ...design, arrange: { ...arrange, ...patch } } } });
  const setLayout = (id: string, layout: PageLayout | null) => {
    const layouts = { ...(arrange.layouts ?? {}) };
    if (layout) layouts[id] = layout;
    else delete layouts[id];
    save({ layouts });
  };
  const move = (a: number, b: number) => {
    if (a === b || fixed(a) || b < 1 || b > ids.length - 2) return;
    const next = [...ids];
    const [x] = next.splice(a, 1);
    next.splice(b, 0, x);
    save({ order: next });
  };
  const toggleHidden = (id: string) => {
    const set = new Set(hidden);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    save({ hidden: [...set] });
  };
  const blocksFor = (i: number) => {
    const spec = model.pages[i];
    const compose = arrange.layouts?.[ids[i]]?.compose ?? design.pages.compose;
    return blocksOf(model, spec.kind, spec.kind === "description" ? spec.text : undefined, compose);
  };
  const orderedBlocks = (i: number) => {
    const blocks = blocksFor(i);
    const o = (arrange.layouts?.[ids[i]]?.order ?? []).filter((b) => blocks.includes(b));
    return [...o, ...blocks.filter((b) => !o.includes(b))];
  };
  const moveBlock = (i: number, key: string, dir: -1 | 1) => {
    const ord = orderedBlocks(i);
    const at = ord.indexOf(key);
    const to = at + dir;
    if (at < 0 || to < 0 || to >= ord.length) return;
    [ord[at], ord[to]] = [ord[to], ord[at]];
    setLayout(ids[i], { ...(arrange.layouts?.[ids[i]] ?? {}), order: ord });
  };
  const redesign = (i: number) => {
    const next = suggestLayout(kinds[i], design.pages.compose, blocksFor(i), arrange.layouts?.[ids[i]]);
    setLayout(ids[i], next);
  };

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-1.5">
        {ids.map((id, i) => {
          const layout = arrange.layouts?.[id];
          const isHidden = hidden.has(id) && canHide(kinds[i]);
          const blocks = blocksFor(i);
          return (
            <li key={id} className="flex flex-col gap-1">
              <div
                draggable={!readOnly && !fixed(i)}
                onDragStart={(e) => {
                  setFrom(i);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  if (from === null || fixed(i)) return;
                  e.preventDefault();
                  setOver(i);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (from !== null) move(from, i);
                  setFrom(null);
                  setOver(null);
                }}
                onDragEnd={() => {
                  setFrom(null);
                  setOver(null);
                }}
                className={cn(
                  "flex flex-wrap items-center gap-2 rounded-lg bg-neutral-0 px-3 py-2 text-sm shadow-sm",
                  fixed(i) ? "opacity-60" : "cursor-grab",
                  isHidden && "opacity-50",
                  over === i && "shadow-[0_0_0_2px_var(--neutral-950)]",
                )}
              >
                <GripVertical className="size-4 shrink-0 text-neutral-400" aria-hidden="true" />
                <span className="w-6 font-mono text-xs text-neutral-500">{i + 1}</span>
                <span className={cn("min-w-0 flex-1 truncate", isHidden && "line-through")}>
                  {t(`kinds.${kinds[i]}` as never)}
                  {isHidden ? <span className="ml-2 text-xs text-muted-foreground no-underline">{t("hiddenTag")}</span> : null}
                </span>
                {!readOnly ? (
                  <span className="flex items-center gap-1">
                    {PHOTO_PAGES.has(kinds[i]) && !isHidden ? (
                      <SelectField
                        value={layout?.compose ?? "default"}
                        onChange={(v) => setLayout(id, { ...(layout ?? {}), compose: v === "default" ? null : (v as PageLayout["compose"]) })}
                        options={[
                          { value: "default", label: t("layoutDefault") },
                          ...allowedComposes(design.pages.compose).map((c) => ({ value: c, label: tc(c as never) })),
                        ]}
                        className="h-8 w-40 text-xs"
                        aria-label={t("layout")}
                      />
                    ) : null}
                    {!isHidden && (blocks.length > 1 || PHOTO_PAGES.has(kinds[i]) || kinds[i] === "gallery") ? (
                      <Button variant="ghost" size="icon-sm" onClick={() => redesign(i)} aria-label={t("auto")} title={t("auto")}>
                        <Wand2 />
                      </Button>
                    ) : null}
                    {layout ? (
                      <Button variant="ghost" size="icon-sm" onClick={() => setLayout(id, null)} aria-label={t("resetLayout")} title={t("resetLayout")}>
                        <RotateCcw />
                      </Button>
                    ) : null}
                    {canHide(kinds[i]) ? (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => toggleHidden(id)}
                        aria-label={isHidden ? t("show") : t("hide")}
                        title={isHidden ? t("show") : t("hide")}
                        aria-pressed={isHidden}
                      >
                        {isHidden ? <EyeOff /> : <Eye />}
                      </Button>
                    ) : null}
                    {!fixed(i) ? (
                      <>
                        <Button variant="ghost" size="icon-sm" onClick={() => move(i, i - 1)} disabled={i <= 1} aria-label={t("up")}>
                          <ArrowUp />
                        </Button>
                        <Button variant="ghost" size="icon-sm" onClick={() => move(i, i + 1)} disabled={i >= ids.length - 2} aria-label={t("down")}>
                          <ArrowDown />
                        </Button>
                      </>
                    ) : null}
                  </span>
                ) : null}
              </div>
              {!isHidden && !readOnly && blocks.length > 1 ? (
                <ul className="ml-10 flex flex-col gap-1">
                  {orderedBlocks(i).map((b, n, all) => (
                    <li key={b} className="flex items-center gap-2 rounded-md bg-neutral-50 px-3 py-1 text-xs">
                      <span className="flex-1 truncate">{t(`blocks.${b}` as never)}</span>
                      <Button variant="ghost" size="icon-sm" onClick={() => moveBlock(i, b, -1)} disabled={n === 0} aria-label={t("up")}>
                        <ArrowUp />
                      </Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => moveBlock(i, b, 1)} disabled={n === all.length - 1} aria-label={t("down")}>
                        <ArrowDown />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ol>
      {(design.arrange?.order?.length || arrange.hidden?.length || Object.keys(arrange.layouts ?? {}).length) && !readOnly ? (
        <div>
          <Button variant="ghost" size="sm" onClick={() => save({ order: [], hidden: [], layouts: {} })}>
            {t("resetOrder")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

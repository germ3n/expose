"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { useWizard } from "@/lib/wizard/context";
import { buildExposeModel } from "@/lib/expose/model";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Reorder the pages of a generated design by dragging (or the arrow buttons). Cover and contact stay put. */
export function PageOrder() {
  const t = useTranslations("wizard.design.arrange");
  const { expose, region, brand, readOnly, update } = useWizard();
  const design = expose.style.design ?? null;
  const model = useMemo(() => buildExposeModel(expose, { region, brand }), [expose, region, brand]);
  const [over, setOver] = useState<number | null>(null);
  const [from, setFrom] = useState<number | null>(null);
  if (!design) return null;

  const ids = model.pageIds;
  const kinds = model.pages.map((p) => p.kind);
  const fixed = (i: number) => i === 0 || i === ids.length - 1;

  const commit = (next: string[]) => {
    const prev = design.arrange ?? { order: [], offsets: {} };
    update({ style: { design: { ...design, arrange: { ...prev, order: next } } } });
  };
  const move = (a: number, b: number) => {
    if (a === b || fixed(a) || b < 1 || b > ids.length - 2) return;
    const next = [...ids];
    const [x] = next.splice(a, 1);
    next.splice(b, 0, x);
    commit(next);
  };

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-1.5">
        {ids.map((id, i) => (
          <li
            key={id}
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
              "flex items-center gap-2 rounded-lg bg-neutral-0 px-3 py-2 text-sm shadow-sm",
              fixed(i) ? "opacity-60" : "cursor-grab",
              over === i && "shadow-[0_0_0_2px_var(--neutral-950)]",
            )}
          >
            <GripVertical className="size-4 shrink-0 text-neutral-400" aria-hidden="true" />
            <span className="w-6 font-mono text-xs text-neutral-500">{i + 1}</span>
            <span className="flex-1 truncate">{t(`kinds.${kinds[i]}` as never)}</span>
            {!readOnly && !fixed(i) ? (
              <span className="flex gap-1">
                <Button variant="ghost" size="icon-sm" onClick={() => move(i, i - 1)} disabled={i <= 1} aria-label={t("up")}>
                  <ArrowUp />
                </Button>
                <Button variant="ghost" size="icon-sm" onClick={() => move(i, i + 1)} disabled={i >= ids.length - 2} aria-label={t("down")}>
                  <ArrowDown />
                </Button>
              </span>
            ) : null}
          </li>
        ))}
      </ol>
      {design.arrange?.order.length && !readOnly ? (
        <div>
          <Button variant="ghost" size="sm" onClick={() => commit([])}>
            {t("resetOrder")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * An editable list of rows of a packet (key dates, vendors, timeline, run-of-show, budget, inquiries): each row is
 * rendered by `row`, and can be moved and removed; `blank` is what "Add" appends. Saving is the caller's (it writes
 * the whole list into the draft, which autosaves).
 */
export function RowsEditor<T>({
  rows,
  onChange,
  blank,
  max,
  addLabel,
  emptyText,
  disabled,
  row,
  dense,
}: {
  rows: T[];
  onChange: (rows: T[]) => void;
  blank: () => T;
  max: number;
  addLabel: string;
  emptyText?: string;
  disabled?: boolean;
  row: (item: T, set: (patch: Partial<T>) => void, index: number) => ReactNode;
  /** One line per row (no card around it). */
  dense?: boolean;
}) {
  const t = useTranslations("wizard.rows");
  const set = (i: number, patch: Partial<T>) => onChange(rows.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const move = (i: number, by: -1 | 1) => {
    const next = [...rows];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  const iconButton = "grid size-7 shrink-0 place-items-center rounded-md hover:bg-neutral-100 disabled:opacity-40";
  return (
    <div className="flex flex-col gap-2">
      {rows.length ? (
        <ol className={cn("flex flex-col", dense ? "gap-1.5" : "gap-2.5")}>
          {rows.map((item, i) => (
            <li key={i} className={cn("flex items-start gap-2", dense ? "" : "rounded-lg bg-neutral-50 p-3")}>
              <div className="min-w-0 flex-1">{row(item, (p) => set(i, p), i)}</div>
              <div className={cn("flex shrink-0", dense ? "items-center" : "flex-col")}>
                <button type="button" disabled={disabled || i === 0} onClick={() => move(i, -1)} aria-label={t("up", { n: i + 1 })} className={iconButton}>
                  <ArrowUp className="size-4" aria-hidden="true" />
                </button>
                <button type="button" disabled={disabled || i === rows.length - 1} onClick={() => move(i, 1)} aria-label={t("down", { n: i + 1 })} className={iconButton}>
                  <ArrowDown className="size-4" aria-hidden="true" />
                </button>
                <button type="button" disabled={disabled} onClick={() => onChange(rows.filter((_, k) => k !== i))} aria-label={t("remove", { n: i + 1 })} className={iconButton}>
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      ) : emptyText ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : null}
      <div>
        <Button type="button" variant="outline" size="sm" disabled={disabled || rows.length >= max} onClick={() => onChange([...rows, blank()])}>
          <Plus aria-hidden="true" />
          {addLabel}
        </Button>
        {rows.length >= max ? <span className="ml-3 text-xs text-muted-foreground">{t("max", { max })}</span> : null}
      </div>
    </div>
  );
}

"use client";

import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/common/SelectField";
import { useWizard } from "@/lib/wizard/context";
import { useExposeStrings } from "@/lib/use-expose-strings";
import { optionLabel } from "@/lib/expose/strings";
import { FAVOURITE_CATEGORIES, type Favourite } from "@/lib/types";
import { SourceBadge } from "./SourceBadge";

const MAX = 10;

/** The host's own tips (restaurants, beaches, walks...): they get a page of their own in the book. */
export function FavouritesEditor() {
  const t = useTranslations("wizard.location");
  const tx = useExposeStrings();
  const { expose, readOnly, update } = useWizard();
  const list = expose.data.favourites ?? [];

  const write = (next: Favourite[]) => update({ data: { favourites: next } });
  const change = (i: number, patch: Partial<Favourite>) => write(list.map((f, k) => (k === i ? { ...f, ...patch } : f)));
  const move = (i: number, by: -1 | 1) => {
    const next = [...list];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    write(next);
  };
  const options = FAVOURITE_CATEGORIES.map((c) => ({ value: c, label: optionLabel(tx, "favouriteCategories", c) }));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <SourceBadge source={expose.field_sources["favourites"]} />
      </div>
      {list.length > 0 ? (
        <ol className="flex flex-col gap-3">
          {list.map((f, i) => (
            <li key={i} className="flex flex-col gap-2 rounded-lg bg-neutral-50 p-3">
              <div className="flex items-center gap-2">
                <span className="w-6 shrink-0 font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                <Input
                  value={f.name}
                  disabled={readOnly}
                  maxLength={120}
                  onChange={(e) => change(i, { name: e.target.value })}
                  placeholder={t("favouriteName")}
                  aria-label={t("favouriteName")}
                  className="flex-1"
                />
                <SelectField
                  value={f.category}
                  onChange={(v) => change(i, { category: (v ?? "other") as Favourite["category"] })}
                  options={options}
                  disabled={readOnly}
                  aria-label={t("favouriteCategory")}
                  className="w-40 shrink-0"
                />
              </div>
              <div className="flex items-start gap-2 pl-8">
                <Textarea
                  value={f.note ?? ""}
                  disabled={readOnly}
                  rows={2}
                  maxLength={400}
                  onChange={(e) => change(i, { note: e.target.value })}
                  placeholder={t("favouriteNote")}
                  aria-label={t("favouriteNote")}
                  className="min-h-14 flex-1"
                />
                <div className="flex shrink-0 flex-col gap-1">
                  <button
                    type="button"
                    disabled={readOnly || i === 0}
                    onClick={() => move(i, -1)}
                    aria-label={t("favouriteUp", { name: f.name })}
                    className="grid size-7 place-items-center rounded-md hover:bg-neutral-100 disabled:opacity-40"
                  >
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={readOnly || i === list.length - 1}
                    onClick={() => move(i, 1)}
                    aria-label={t("favouriteDown", { name: f.name })}
                    className="grid size-7 place-items-center rounded-md hover:bg-neutral-100 disabled:opacity-40"
                  >
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => write(list.filter((_, k) => k !== i))}
                    aria-label={t("favouriteRemove", { name: f.name })}
                    className="grid size-7 place-items-center rounded-md hover:bg-neutral-100"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">{t("favouritesEmpty")}</p>
      )}
      <div>
        <Button
          type="button"
          variant="outline"
          disabled={readOnly || list.length >= MAX}
          onClick={() => write([...list, { name: "", category: "food", note: null }])}
        >
          <Plus aria-hidden="true" />
          {t("favouriteAdd")}
        </Button>
        {list.length >= MAX ? <p className="mt-2 text-xs text-muted-foreground">{t("favouritesMax", { max: MAX })}</p> : null}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Plus, X } from "lucide-react";
import type { LocationCategoryKey, LocationResult } from "@/lib/types";
import { LOCATION_CATEGORY_KEYS } from "@/lib/types";
import { CATEGORY_COLOR_VAR } from "@/lib/categories";
import { formatDistance } from "@/lib/format";
import { parseNumber } from "@/lib/numbers";
import { useExposeStrings } from "@/lib/use-expose-strings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/common/SelectField";
import { cn } from "@/lib/utils";

/**
 * Facilities per category with distances. Hovering a row highlights its pin on the map; places can be removed,
 * and places the analysis missed can be added by hand (they have no map pin).
 */
export function LocationList({
  location,
  highlight,
  onHighlight,
  editable = false,
  busy = false,
  onRemove,
  onAdd,
}: {
  location: LocationResult;
  highlight: string | null;
  onHighlight: (key: string | null) => void;
  editable?: boolean;
  busy?: boolean;
  onRemove?: (id: string) => void;
  onAdd?: (item: { category: LocationCategoryKey; name: string; distance_m: number }) => Promise<void> | void;
}) {
  const t = useTranslations("wizard.location");
  const tx = useExposeStrings();
  const groups = location.categories.filter((c) => c.items.length > 0);
  return (
    <div className="flex flex-col gap-6">
      {groups.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("nothingFound")}</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {groups.map((c) => (
            <section key={c.key} aria-labelledby={`cat-${c.key}`}>
              <h4 id={`cat-${c.key}`} className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                <span className="size-2.5 rounded-full" style={{ background: CATEGORY_COLOR_VAR[c.key] }} aria-hidden="true" />
                {tx(`categories.${c.key}`)}
              </h4>
              <ul>
                {c.items.map((i, idx) => {
                  const key = `${c.key}-${idx}`;
                  const itemId = i.id;
                  return (
                    <li
                      key={i.id || key}
                      onMouseEnter={() => onHighlight(key)}
                      onMouseLeave={() => onHighlight(null)}
                      className={cn(
                        "group flex items-center justify-between gap-3 rounded-md px-2 py-1 text-sm",
                        highlight === key && "bg-neutral-100",
                      )}
                    >
                      <span className="truncate">
                        {i.name}
                        {i.custom ? <span className="ml-2 text-[11px] text-muted-foreground">{t("addedByHand")}</span> : null}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                          {formatDistance(i.distance_m, tx.lang)}
                        </span>
                        {editable && itemId ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={busy}
                            onClick={() => onRemove?.(itemId)}
                            aria-label={t("removePlace", { name: i.name })}
                            className="opacity-60 hover:opacity-100 focus-visible:opacity-100"
                          >
                            <X />
                          </Button>
                        ) : null}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
      {editable && onAdd ? <AddPlace busy={busy} onAdd={onAdd} /> : null}
    </div>
  );
}

function AddPlace({
  busy,
  onAdd,
}: {
  busy: boolean;
  onAdd: (item: { category: LocationCategoryKey; name: string; distance_m: number }) => Promise<void> | void;
}) {
  const t = useTranslations("wizard.location");
  const tx = useExposeStrings();
  const [category, setCategory] = useState<LocationCategoryKey>("groceries");
  const [name, setName] = useState("");
  const [dist, setDist] = useState("");
  const [unit, setUnit] = useState<"m" | "km">("m");
  const n = parseNumber(dist);
  const valid = name.trim().length > 0 && typeof n === "number" && n >= 0 && n <= (unit === "km" ? 50 : 50000);

  const submit = async () => {
    if (!valid || typeof n !== "number") return;
    await onAdd({ category, name: name.trim(), distance_m: Math.round(unit === "km" ? n * 1000 : n) });
    setName("");
    setDist("");
  };

  return (
    <form
      className="flex flex-col gap-3 rounded-lg bg-neutral-50 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <h4 className="text-sm font-medium">{t("addTitle")}</h4>
      <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto_auto] sm:items-end">
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          {t("addCategory")}
          <SelectField
            value={category}
            onChange={(v) => setCategory(v as LocationCategoryKey)}
            options={LOCATION_CATEGORY_KEYS.map((k) => ({ value: k, label: tx(`categories.${k}`) }))}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          {t("addName")}
          <Input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder={t("addNamePlaceholder")} />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          {t("addDistance")}
          <Input value={dist} inputMode="decimal" className="w-28" onChange={(e) => setDist(e.target.value)} />
        </label>
        <div className="flex flex-col gap-1.5">
          <SelectField
            value={unit}
            onChange={(v) => setUnit(v === "km" ? "km" : "m")}
            options={[
              { value: "m", label: "m" },
              { value: "km", label: "km" },
            ]}
            className="w-20"
            aria-label={t("addUnit")}
          />
        </div>
      </div>
      <div>
        <Button type="submit" size="sm" disabled={!valid || busy}>
          <Plus aria-hidden="true" />
          {t("addButton")}
        </Button>
      </div>
    </form>
  );
}

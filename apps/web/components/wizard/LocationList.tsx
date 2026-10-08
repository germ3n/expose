"use client";

import { useTranslations } from "next-intl";
import type { LocationResult } from "@/lib/types";
import { CATEGORY_COLOR_VAR } from "@/lib/categories";
import { formatDistance } from "@/lib/format";
import { useExposeStrings } from "@/lib/use-expose-strings";
import { cn } from "@/lib/utils";

/** Facilities per category with distances. Hovering a row highlights its pin on the map. */
export function LocationList({
  location,
  highlight,
  onHighlight,
}: {
  location: LocationResult;
  highlight: string | null;
  onHighlight: (key: string | null) => void;
}) {
  const t = useTranslations("wizard.location");
  const tx = useExposeStrings();
  const groups = location.categories.filter((c) => c.items.length > 0);
  if (groups.length === 0) return <p className="text-sm text-muted-foreground">{t("nothingFound")}</p>;
  return (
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
              return (
                <li
                  key={key}
                  onMouseEnter={() => onHighlight(key)}
                  onMouseLeave={() => onHighlight(null)}
                  className={cn(
                    "flex justify-between gap-3 rounded-md px-2 py-1.5 text-sm",
                    highlight === key && "bg-neutral-100",
                  )}
                >
                  <span className="truncate">{i.name}</span>
                  <span className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                    {formatDistance(i.distance_m, tx.lang)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

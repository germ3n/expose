"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ListFilter, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField, type SelectOption } from "@/components/common/SelectField";
import { EMPTY_FILTERS, activeFilterCount, type ExposeFilters, type SortKey } from "@/lib/dashboard/filter";
import { optionLabel, PROPERTY_TYPES } from "@/lib/expose/strings";
import { useExposeStrings } from "@/lib/use-expose-strings";
import type { ExposeStatus, MarketingType, RegionCode } from "@/lib/types";

const ALL = "__all__";
const SORTS: SortKey[] = ["updated", "newest", "oldest", "title"];
const STATUSES: ExposeStatus[] = ["draft", "purchased", "downloaded"];

/** Search + filters + sorting above the dashboard list. Options only list values that exist in the user's brochures. */
export function DashboardFilters({
  value,
  onChange,
  cities,
  regions,
  propertyTypes,
}: {
  value: ExposeFilters;
  onChange: (next: ExposeFilters) => void;
  cities: string[];
  regions: RegionCode[];
  propertyTypes: string[];
}) {
  const t = useTranslations("dashboard.filters");
  const ts = useTranslations("status");
  const tr = useTranslations("regions");
  const tx = useExposeStrings();
  const count = activeFilterCount(value);
  const [open, setOpen] = useState(count > 0);
  const set = <K extends keyof ExposeFilters>(key: K, v: ExposeFilters[K]) => onChange({ ...value, [key]: v });

  const all = (label: string): SelectOption => ({ value: ALL, label });
  const pick = (v: string) => (v === ALL ? "" : v);
  const types = PROPERTY_TYPES.filter((p) => propertyTypes.includes(p)).concat(
    propertyTypes.filter((p) => !(PROPERTY_TYPES as readonly string[]).includes(p)) as never[],
  );

  return (
    <section aria-label={t("title")} className="flex flex-col gap-4 rounded-xl bg-neutral-50 p-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="relative min-w-56 flex-1">
          <Label htmlFor="dash-search" className="sr-only">
            {t("search")}
          </Label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="dash-search"
            type="search"
            value={value.query}
            onChange={(e) => set("query", e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="pl-9"
          />
        </div>
        <div className="w-full sm:w-52">
          <Label htmlFor="dash-sort" className="sr-only">
            {t("sort")}
          </Label>
          <SelectField
            id="dash-sort"
            aria-label={t("sort")}
            value={value.sort}
            onChange={(v) => set("sort", v as SortKey)}
            options={SORTS.map((s) => ({ value: s, label: t(`sorts.${s}`) }))}
          />
        </div>
        <Button variant="outline" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <ListFilter aria-hidden="true" />
          {t("filters")}
          {count > 0 ? <span className="rounded-full bg-neutral-950 px-1.5 text-xs text-neutral-0">{count}</span> : null}
        </Button>
        {count > 0 ? (
          <Button variant="ghost" onClick={() => onChange({ ...EMPTY_FILTERS, sort: value.sort })}>
            <X aria-hidden="true" />
            {t("clear")}
          </Button>
        ) : null}
      </div>

      {open ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field id="dash-status" label={t("status")}>
            <SelectField
              id="dash-status"
              value={value.status || ALL}
              onChange={(v) => set("status", pick(v) as ExposeStatus | "")}
              options={[all(t("allStatuses")), ...STATUSES.map((s) => ({ value: s, label: ts(s) }))]}
            />
          </Field>
          <Field id="dash-type" label={t("propertyType")}>
            <SelectField
              id="dash-type"
              value={value.propertyType || ALL}
              onChange={(v) => set("propertyType", pick(v))}
              options={[all(t("allTypes")), ...types.map((p) => ({ value: p, label: optionLabel(tx, "propertyTypes", p) }))]}
            />
          </Field>
          <Field id="dash-marketing" label={t("marketing")}>
            <SelectField
              id="dash-marketing"
              value={value.marketing || ALL}
              onChange={(v) => set("marketing", pick(v) as MarketingType | "")}
              options={[all(t("allMarketing")), { value: "sale", label: t("sale") }, { value: "rent", label: t("rent") }]}
            />
          </Field>
          <Field id="dash-city" label={t("city")}>
            <SelectField
              id="dash-city"
              value={value.city || ALL}
              onChange={(v) => set("city", pick(v))}
              options={[all(t("allCities")), ...cities.map((c) => ({ value: c, label: c }))]}
            />
          </Field>
          {regions.length > 1 ? (
            <Field id="dash-region" label={t("country")}>
              <SelectField
                id="dash-region"
                value={value.region || ALL}
                onChange={(v) => set("region", pick(v) as RegionCode | "")}
                options={[all(t("allCountries")), ...regions.map((r) => ({ value: r, label: tr(r) }))]}
              />
            </Field>
          ) : null}
          <Field id="dash-from" label={t("createdFrom")}>
            <Input id="dash-from" type="date" value={value.createdFrom} max={value.createdTo || undefined} onChange={(e) => set("createdFrom", e.target.value)} />
          </Field>
          <Field id="dash-to" label={t("createdTo")}>
            <Input id="dash-to" type="date" value={value.createdTo} min={value.createdFrom || undefined} onChange={(e) => set("createdTo", e.target.value)} />
          </Field>
        </div>
      ) : null}
    </section>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

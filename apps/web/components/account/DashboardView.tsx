"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { FilePlus2, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useExposes, useMe } from "@/lib/queries";
import { EMPTY_FILTERS, activeFilterCount, distinct, filterExposes, type ExposeFilters } from "@/lib/dashboard/filter";
import { optionLabel } from "@/lib/expose/strings";
import { useExposeStrings } from "@/lib/use-expose-strings";
import type { RegionCode } from "@/lib/types";
import { useErrorMessage } from "@/lib/queries";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { LinkButton } from "@/components/common/LinkButton";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardFilters } from "./DashboardFilters";
import { ExposeCard } from "./ExposeCard";
import { PlanQuota } from "./PlanQuota";

export function DashboardView() {
  const t = useTranslations("dashboard");
  const me = useMe();
  const list = useExposes();
  const errMsg = useErrorMessage();
  const tf = useTranslations("dashboard.filters");
  const tx = useExposeStrings();
  const [filters, setFilters] = useState<ExposeFilters>(EMPTY_FILTERS);
  const all = useMemo(() => list.data ?? [], [list.data]);
  const visible = useMemo(
    () => filterExposes(all, filters, (code) => optionLabel(tx, "propertyTypes", code)),
    [all, filters, tx],
  );
  const options = useMemo(
    () => ({
      cities: distinct(all.map((e) => e.city)),
      regions: distinct(all.map((e) => e.region)) as RegionCode[],
      propertyTypes: distinct(all.map((e) => e.property_type)),
    }),
    [all],
  );

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={
          <LinkButton href="/wizard/new">
            <FilePlus2 aria-hidden="true" />
            {t("new")}
          </LinkButton>
        }
      />
      {me.data ? <PlanQuota user={me.data} /> : null}
      {list.isError ? <ErrorBanner message={errMsg(list.error)} /> : null}
      {list.isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : list.data && list.data.length === 0 ? (
        <EmptyState
          icon={<FilePlus2 className="size-8" aria-hidden="true" />}
          title={t("emptyTitle")}
          description={t("emptyText")}
          action={<LinkButton href="/wizard/new">{t("new")}</LinkButton>}
        />
      ) : (
        <>
          {all.length > 1 ? (
            <DashboardFilters value={filters} onChange={setFilters} {...options} />
          ) : null}
          {all.length > 1 && activeFilterCount(filters) > 0 ? (
            <p className="text-sm text-muted-foreground" role="status">
              {tf("results", { shown: visible.length, total: all.length })}
            </p>
          ) : null}
          {visible.length === 0 && all.length > 0 ? (
            <EmptyState
              icon={<SearchX className="size-8" aria-hidden="true" />}
              title={tf("noResultsTitle")}
              description={tf("noResultsText")}
              action={<Button variant="outline" onClick={() => setFilters({ ...EMPTY_FILTERS, sort: filters.sort })}>{tf("clear")}</Button>}
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((e) => <ExposeCard key={e.id} expose={e} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}

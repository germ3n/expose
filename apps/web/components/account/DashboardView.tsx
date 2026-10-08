"use client";

import { useTranslations } from "next-intl";
import { FilePlus2 } from "lucide-react";
import { useExposes, useMe } from "@/lib/queries";
import { useErrorMessage } from "@/lib/queries";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorBanner } from "@/components/common/ErrorBanner";
import { LinkButton } from "@/components/common/LinkButton";
import { Skeleton } from "@/components/ui/skeleton";
import { ExposeCard } from "./ExposeCard";
import { PlanQuota } from "./PlanQuota";

export function DashboardView() {
  const t = useTranslations("dashboard");
  const me = useMe();
  const list = useExposes();
  const errMsg = useErrorMessage();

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
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.data?.map((e) => <ExposeCard key={e.id} expose={e} />)}
        </div>
      )}
    </div>
  );
}

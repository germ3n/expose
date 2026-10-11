"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Code, Copy, Lock, MoreHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { qk, useErrorMessage } from "@/lib/queries";
import { exportExposeHtml } from "@/lib/expose/export-html";
import { formatDateTime } from "@/lib/format";
import type { ExposeSummary, Locale } from "@/lib/types";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { CardPreview } from "./CardPreview";
import { DownloadButton } from "@/components/common/DownloadButton";
import { EXPOSE_STATUS_TONE, StatusBadge } from "@/components/common/StatusBadge";
import { cn } from "@/lib/utils";

/** One exposé in the dashboard list: cover, title, status, and actions. */
export function ExposeCard({ expose }: { expose: ExposeSummary }) {
  const t = useTranslations("dashboard");
  const ts = useTranslations("status");
  const td = useTranslations("download");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const qc = useQueryClient();
  const errMsg = useErrorMessage();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const duplicate = useMutation({
    mutationFn: () => api.duplicateExpose(expose.id),
    onSuccess: (copy) => {
      qc.invalidateQueries({ queryKey: qk.exposes });
      toast.success(t("duplicated"));
      router.push(`/wizard/${copy.id}/1`);
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: () => api.deleteExpose(expose.id),
    onSuccess: () => {
      setConfirmDelete(false);
      qc.invalidateQueries({ queryKey: qk.exposes });
      toast.success(t("deleted"));
    },
    onError: (e) => {
      setConfirmDelete(false);
      toast.error(errMsg(e));
    },
  });

  const title = expose.title?.trim() || t("untitled");
  const isDraft = expose.status === "draft";
  const href = expose.locked ? `/wizard/${expose.id}/6` : `/wizard/${expose.id}/1`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl bg-card shadow-sm">
      <Link href={href} className="relative block aspect-[16/10] overflow-hidden bg-neutral-100" aria-label={title}>
        {expose.cover_url ? (
           
          <img src={expose.cover_url} alt="" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        ) : expose.design ? (
          <div className="size-full bg-sand-100">
            <CardPreview summary={expose} />
          </div>
        ) : (
          <div className="grid size-full place-items-center bg-sand-100 font-mono text-xs text-neutral-500">{t("noCover")}</div>
        )}
        {expose.locked ? (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-emph px-2.5 py-1 text-xs font-medium text-emph-foreground">
            <Lock className="size-3" aria-hidden="true" />
            {t("locked")}
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-lg">{title}</h3>
            <p className="font-mono text-xs text-muted-foreground">
              {t("updated", { date: formatDateTime(expose.updated_at, locale) })}
            </p>
          </div>
          <StatusBadge tone={EXPOSE_STATUS_TONE[expose.status]}>{ts(expose.status)}</StatusBadge>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-2">
          <Link href={href} className={cn(buttonVariants({ variant: isDraft ? "default" : "outline", size: "sm" }))}>
            {isDraft ? t("continue") : expose.locked ? t("view") : t("edit")}
          </Link>
          {!isDraft ? <DownloadButton exposeId={expose.id} status={expose.status} title={expose.title} size="sm" variant="outline" /> : null}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon-sm" className="ml-auto" aria-label={t("moreActions")}>
                  <MoreHorizontal aria-hidden="true" />
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={() => duplicate.mutate()} disabled={duplicate.isPending}>
                <Copy aria-hidden="true" />
                {t("duplicate")}
              </DropdownMenuItem>
              {!isDraft ? (
                <DropdownMenuItem
                  onClick={() =>
                    exportExposeHtml(expose.id, expose.title)
                      .then(() => toast.success(td("htmlStarted")))
                      .catch((e) => toast.error(errMsg(e)))
                  }
                >
                  <Code aria-hidden="true" />
                  {td("htmlButton")}
                </DropdownMenuItem>
              ) : null}
              {isDraft ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setConfirmDelete(true)} className="text-status-error">
                    <Trash2 aria-hidden="true" />
                    {t("delete")}
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t("deleteTitle")}
        description={t("deleteText")}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        destructive
        busy={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
    </article>
  );
}

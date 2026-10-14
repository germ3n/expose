"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, Lock, MoreHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { qk, useErrorMessage } from "@/lib/queries";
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
import { DownloadButton } from "@/components/common/DownloadButton";
import { EXPOSE_STATUS_TONE, StatusBadge } from "@/components/common/StatusBadge";
import { cn } from "@/lib/utils";

/** A small sheet of paper standing in for the CV: the name on top, grey lines for the text. */
function CvThumb({ name }: { name: string }) {
  return (
    <div className="grid size-full place-items-center bg-sand-100 transition-transform duration-300 group-hover:scale-[1.03]" aria-hidden="true">
      <div className="flex h-[86%] aspect-[210/297] flex-col gap-[5%] rounded-[3px] bg-white px-[7%] py-[8%] shadow-sm">
        <span className="truncate font-heading text-[11px] leading-none font-semibold text-neutral-950">{name}</span>
        <span className="h-px w-full bg-ziegel-500" />
        {[92, 78, 85, 40, 88, 70, 80, 55].map((w, i) => (
          <span key={i} className="h-[3px] rounded-full bg-neutral-200" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}

/** An application kit: a letter with a subject line and paragraphs. */
function KitThumb({ name }: { name: string }) {
  return (
    <div className="grid size-full place-items-center bg-neutral-100 transition-transform duration-300 group-hover:scale-[1.03]" aria-hidden="true">
      <div className="flex h-[86%] aspect-[210/297] flex-col gap-[5%] rounded-[3px] bg-white px-[7%] py-[8%] shadow-sm">
        <span className="h-[3px] w-[45%] rounded-full bg-neutral-300" />
        <span className="mt-[6%] truncate font-heading text-[10px] leading-none font-semibold text-neutral-950">{name}</span>
        {[30, 0, 92, 88, 70, 0, 90, 84, 40].map((w, i) => (
          <span key={i} className={cn("h-[3px] rounded-full", w ? "bg-neutral-200" : "bg-transparent")} style={{ width: `${w || 10}%` }} />
        ))}
        <span className="mt-auto h-px w-[35%] bg-ziegel-500" />
      </div>
    </div>
  );
}

/** One document in the dashboard list (a CV or an application kit): thumbnail, title, status, and actions. */
export function ExposeCard({ expose }: { expose: ExposeSummary }) {
  const t = useTranslations("dashboard");
  const ts = useTranslations("status");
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
      router.push(`/${expose.kind === "kit" ? "kit" : "cv"}/${copy.id}`);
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
  const kit = expose.kind === "kit";
  const href = `/${kit ? "kit" : "cv"}/${expose.id}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl bg-card shadow-sm">
      <Link href={href} className="relative block aspect-[16/10] overflow-hidden bg-neutral-100" aria-label={title}>
        {kit ? <KitThumb name={title} /> : <CvThumb name={title} />}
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
            {kit ? <p className="font-mono text-[11px] tracking-[0.08em] text-ziegel-600 uppercase">{t("kitLabel")}</p> : null}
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

"use client";

import { useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, Lock } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { qk, useErrorMessage } from "@/lib/queries";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/common/Spinner";

/** Shown for locked (downloaded) exposés: read-only, with a Duplicate action. */
export function ReadOnlyBanner({ exposeId }: { exposeId: string }) {
  const t = useTranslations("wizard.locked");
  const router = useRouter();
  const qc = useQueryClient();
  const errMsg = useErrorMessage();
  const dup = useMutation({
    mutationFn: () => api.duplicateExpose(exposeId),
    onSuccess: (copy) => {
      qc.invalidateQueries({ queryKey: qk.exposes });
      router.push(`/wizard/${copy.id}/1`);
    },
    onError: (e) => toast.error(errMsg(e)),
  });
  return (
    <div role="status" className="band flex flex-wrap items-center gap-3 bg-emph px-4 py-3 text-sm text-emph-foreground sm:px-6">
      <Lock className="size-4 shrink-0" aria-hidden="true" />
      <p className="flex-1">{t("text")}</p>
      <Button variant="secondary" size="sm" onClick={() => dup.mutate()} disabled={dup.isPending}>
        {dup.isPending ? <Spinner /> : <Copy aria-hidden="true" />}
        {t("duplicate")}
      </Button>
    </div>
  );
}

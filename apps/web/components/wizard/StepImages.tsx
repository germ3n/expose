"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useErrorMessage } from "@/lib/queries";
import { useWizard } from "@/lib/wizard/context";
import type { ExposeFile } from "@/lib/types";
import { FileDropzone } from "@/components/common/FileDropzone";
import { ImageManager } from "./ImageManager";
import { StepSection } from "./StepSection";

/** Step 3: photos and floor plans: upload, order, cover, delete. */
export function StepImages() {
  const t = useTranslations("wizard.images");
  const errMsg = useErrorMessage();
  const { expose, readOnly, flush, setFiles } = useWizard();
  const [busy, setBusy] = useState<"photo" | "floorplan" | null>(null);
  const [progress, setProgress] = useState(0);

  const photos = expose.files.filter((f) => f.kind === "photo").sort((a, b) => a.position - b.position);
  const plans = expose.files.filter((f) => f.kind === "floorplan").sort((a, b) => a.position - b.position);

  const upload = async (kind: "photo" | "floorplan", list: File[]) => {
    setProgress(0);
    setBusy(kind);
    await flush();
    let current = expose.files;
    // one percentage for the whole batch, by bytes
    const total = list.reduce((sum, f) => sum + f.size, 0) || 1;
    let done = 0;
    for (const file of list) {
      try {
        const created = await api.uploadFile(expose.id, file, kind, (p) => setProgress((done + p * file.size) / total));
        current = [...current, created];
        setFiles(current);
      } catch (e) {
        toast.error(`${file.name}: ${errMsg(e)}`);
      }
      done += file.size;
      setProgress(done / total);
    }
    setBusy(null);
  };

  const persist = async (files: ExposeFile[]) => {
    // the first photo is always the cover (the API applies the same rule)
    const first = files.find((f) => f.kind === "photo")?.id;
    const next = files.map((f) => ({ ...f, is_cover: f.id === first }));
    setFiles(next);
    try {
      const saved = await api.reorderFiles(
        expose.id,
        next.map((f) => f.id),
        next.find((f) => f.is_cover)?.id ?? null,
      );
      if (Array.isArray(saved)) setFiles(saved);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const reorder = (kind: "photo" | "floorplan", ids: string[]) => {
    const group = (kind === "photo" ? photos : plans);
    const byId = new Map(group.map((f) => [f.id, f]));
    const ordered = ids.map((id, i) => ({ ...byId.get(id)!, position: i + (kind === "photo" ? 0 : 1000) }));
    const others = expose.files.filter((f) => f.kind !== kind);
    void persist([...(kind === "photo" ? ordered : others), ...(kind === "photo" ? others : ordered)]);
  };

  /** Making a photo the cover moves it to the front of the photos. */
  const setCover = (id: string) => reorder("photo", [id, ...photos.map((f) => f.id).filter((x) => x !== id)]);

  const remove = async (id: string) => {
    const next = expose.files.filter((f) => f.id !== id);
    const removed = expose.files.find((f) => f.id === id);
    if (removed?.is_cover) {
      const first = next.find((f) => f.kind === "photo");
      if (first) first.is_cover = true;
    }
    setFiles(next);
    try {
      await api.deleteFile(expose.id, id);
    } catch (e) {
      toast.error(errMsg(e));
      setFiles(expose.files);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <StepSection title={t("photosTitle")} description={t("photosText")}>
        {!readOnly ? (
          <FileDropzone
            multiple
            accept="image/*"
            busy={busy === "photo"}
            progress={progress}
            label={t("uploadPhotos")}
            hint={t("hint")}
            onFiles={(f) => upload("photo", f)}
          />
        ) : null}
        {photos.length > 0 ? (
          <ImageManager
            files={photos}
            disabled={readOnly}
            onReorder={(ids) => reorder("photo", ids)}
            onCover={setCover}
            onDelete={remove}
          />
        ) : (
          <p className="text-sm text-muted-foreground">{t("noPhotos")}</p>
        )}
      </StepSection>
      <StepSection title={t("plansTitle")} description={t("plansText")}>
        {!readOnly ? (
          <FileDropzone
            multiple
            accept="image/*"
            busy={busy === "floorplan"}
            progress={progress}
            label={t("uploadPlans")}
            hint={t("hint")}
            onFiles={(f) => upload("floorplan", f)}
          />
        ) : null}
        {plans.length > 0 ? (
          <ImageManager files={plans} disabled={readOnly} onReorder={(ids) => reorder("floorplan", ids)} onDelete={remove} />
        ) : null}
      </StepSection>
    </div>
  );
}

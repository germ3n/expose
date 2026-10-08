"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft, ArrowRight, Star, Trash2 } from "lucide-react";
import type { ExposeFile } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Grid of uploaded images with reorder (drag & drop or arrow buttons), cover selection
 * (photos only) and delete.
 */
export function ImageManager({
  files,
  disabled,
  onReorder,
  onCover,
  onDelete,
}: {
  files: ExposeFile[];
  disabled?: boolean;
  onReorder: (orderedIds: string[]) => void;
  onCover?: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const t = useTranslations("wizard.images");
  const [dragId, setDragId] = useState<string | null>(null);

  const move = (id: string, delta: number) => {
    const ids = files.map((f) => f.id);
    const i = ids.indexOf(id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    onReorder(ids);
  };

  const drop = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const ids = files.map((f) => f.id).filter((x) => x !== dragId);
    ids.splice(ids.indexOf(targetId), 0, dragId);
    onReorder(ids);
    setDragId(null);
  };

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {files.map((f, i) => (
        <li
          key={f.id}
          draggable={!disabled}
          onDragStart={() => setDragId(f.id)}
          onDragEnd={() => setDragId(null)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => drop(f.id)}
          className={cn(
            "group relative overflow-hidden rounded-lg bg-neutral-100 shadow-sm",
            dragId === f.id && "opacity-50",
          )}
        >
          <div className="aspect-[4/3]">
            { }
            <img src={f.url} alt="" className="size-full object-cover" draggable={false} />
          </div>
          <span className="absolute top-1.5 left-1.5 rounded bg-neutral-950 px-1.5 py-0.5 font-mono text-[10px] font-medium text-neutral-0">
            {f.is_cover ? t("cover") : i + 1}
          </span>
          {!disabled ? (
            <div className="flex items-center justify-between gap-1 bg-background/95 p-1">
              <div className="flex">
                <Button type="button" variant="ghost" size="icon-xs" onClick={() => move(f.id, -1)} disabled={i === 0} aria-label={t("moveBack")}>
                  <ArrowLeft />
                </Button>
                <Button type="button" variant="ghost" size="icon-xs" onClick={() => move(f.id, 1)} disabled={i === files.length - 1} aria-label={t("moveForward")}>
                  <ArrowRight />
                </Button>
              </div>
              <div className="flex">
                {onCover ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onCover(f.id)}
                    aria-pressed={f.is_cover}
                    aria-label={t("setCover")}
                    className={f.is_cover ? "text-ziegel-600" : undefined}
                  >
                    <Star className={f.is_cover ? "fill-current" : undefined} />
                  </Button>
                ) : null}
                <Button type="button" variant="ghost" size="icon-xs" onClick={() => onDelete(f.id)} aria-label={t("delete")}>
                  <Trash2 />
                </Button>
              </div>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

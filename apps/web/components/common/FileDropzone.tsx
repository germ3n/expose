"use client";

import { useRef, useState } from "react";
import { useLocale } from "next-intl";
import { UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";
import { Spinner } from "./Spinner";

/** Drag & drop / click file chooser. Label texts are passed in by the caller. */
export function FileDropzone({
  onFiles,
  accept,
  multiple,
  busy,
  progress,
  disabled,
  label,
  hint,
  className,
  compact,
}: {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  busy?: boolean;
  /** Sent fraction (0..1) of the running upload; shown as a percentage and a bar while `busy`. */
  progress?: number | null;
  disabled?: boolean;
  label: string;
  hint?: string;
  className?: string;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const locale = useLocale();
  const inactive = busy || disabled;
  const sent = busy && typeof progress === "number" ? Math.min(Math.max(progress, 0), 1) : null;

  const take = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    onFiles(Array.from(list));
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!inactive) setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (!inactive) take(e.dataTransfer.files);
      }}
      className={cn(
        "relative rounded-xl border-[1.5px] border-dashed border-border-strong bg-background text-center transition-colors",
        over && "border-neutral-950 bg-neutral-50",
        inactive && "opacity-60",
        className,
      )}
    >
      <button
        type="button"
        disabled={inactive}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex w-full flex-col items-center gap-2 rounded-xl px-4 text-sm text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          compact ? "py-4" : "py-8",
        )}
      >
        {busy ? <Spinner className="size-6" /> : <UploadCloud className="size-6" aria-hidden="true" />}
        <span className="font-medium text-foreground">
          {label}
          {sent !== null ? (
            <span className="ml-2 tabular-nums">
              {new Intl.NumberFormat(locale, { style: "percent" }).format(sent)}
            </span>
          ) : null}
        </span>
        {hint ? <span className="text-xs">{hint}</span> : null}
        {sent !== null ? (
          <span
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(sent * 100)}
            className="mt-1 block h-1 w-full max-w-xs overflow-hidden rounded-full bg-neutral-200"
          >
            <span className="block h-full rounded-full bg-neutral-950 transition-[width]" style={{ width: `${sent * 100}%` }} />
          </span>
        ) : null}
      </button>
      <input
        ref={inputRef}
        type="file"
        hidden
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          take(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

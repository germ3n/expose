"use client";

import { useMemo } from "react";
import type { Expose, ExposeSummary } from "@/lib/types";
import { sampleExpose } from "@/lib/demo/sample";
import { DesignThumb } from "@/components/expose/DesignThumb";

/**
 * Dashboard card without a cover photo: the cover page of the guide itself, rendered with its own design and the few
 * facts the list knows (title, destination, style, dates). A draft with no data yet shows the design on demo content.
 */
export function CardPreview({ summary }: { summary: ExposeSummary }) {
  const design = summary.design ?? null;
  const expose = useMemo<Expose>(() => {
    const base = sampleExpose({ language: summary.language, region: summary.region });
    const data: Expose["data"] = {
      title: summary.title,
      destination: summary.destination ?? null,
      style: summary.travel_style ?? null,
      start_date: summary.start_date ?? null,
      days: summary.days ?? null,
    };
    return {
      ...base,
      id: summary.id,
      title: summary.title,
      data,
      files: [],
      cover_url: null,
      location: null,
      texts: { welcome: "", location: "" },
      style: { ...base.style, design },
    };
  }, [summary, design]);
  if (!design) return null;
  return (
    <div className="absolute inset-y-[5%] left-1/2 aspect-[210/297] -translate-x-1/2 overflow-hidden rounded-[3px] shadow-md ring-1 ring-black/5">
      <DesignThumb design={design} kind="cover" expose={expose} />
    </div>
  );
}

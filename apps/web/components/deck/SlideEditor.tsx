"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Sparkles, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/common/Spinner";
import type { Slide } from "@/lib/deck/types";

/** Edit one slide: headline, subhead, bullets, metrics — plus "draft with AI" from a line of notes. */
export function SlideEditor({
  slide,
  onChange,
  onDraft,
  drafting,
}: {
  slide: Slide;
  onChange: (next: Slide) => void;
  onDraft: (notes: string) => void;
  drafting: boolean;
}) {
  const t = useTranslations("deck.editor");
  const [notes, setNotes] = useState("");
  const set = (patch: Partial<Slide>) => onChange({ ...slide, ...patch });
  const bullets = slide.bullets ?? [];
  const metrics = slide.metrics ?? [];

  return (
    <div className="flex flex-col gap-5">
      <Field label={t("headline")}>
        <Input value={slide.headline ?? ""} onChange={(e) => set({ headline: e.target.value })} placeholder={t("headlinePh")} />
      </Field>
      {slide.type !== "cover" ? (
        <Field label={t("subhead")}>
          <Input value={slide.subhead ?? ""} onChange={(e) => set({ subhead: e.target.value })} placeholder={t("subheadPh")} />
        </Field>
      ) : (
        <Field label={t("tagline")}>
          <Input value={slide.subhead ?? ""} onChange={(e) => set({ subhead: e.target.value })} placeholder={t("taglinePh")} />
        </Field>
      )}

      {slide.type !== "cover" ? (
        <Field label={t("bullets")}>
          <div className="flex flex-col gap-2">
            {bullets.map((b, i) => (
              <div key={i} className="flex gap-2">
                <Input value={b} onChange={(e) => set({ bullets: bullets.map((x, j) => (j === i ? e.target.value : x)) })} />
                <Button variant="ghost" size="icon" aria-label={t("remove")} onClick={() => set({ bullets: bullets.filter((_, j) => j !== i) })}>
                  <X aria-hidden="true" />
                </Button>
              </div>
            ))}
            {bullets.length < 6 ? (
              <Button variant="outline" size="sm" className="w-fit" onClick={() => set({ bullets: [...bullets, ""] })}>
                <Plus aria-hidden="true" /> {t("addBullet")}
              </Button>
            ) : null}
          </div>
        </Field>
      ) : null}

      {slide.type !== "cover" ? (
        <Field label={t("metrics")}>
          <div className="flex flex-col gap-2">
            {metrics.map((m, i) => (
              <div key={i} className="flex gap-2">
                <Input className="w-28" value={m.value} placeholder="$1.2M" onChange={(e) => set({ metrics: metrics.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} />
                <Input value={m.label} placeholder="ARR" onChange={(e) => set({ metrics: metrics.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                <Button variant="ghost" size="icon" aria-label={t("remove")} onClick={() => set({ metrics: metrics.filter((_, j) => j !== i) })}>
                  <X aria-hidden="true" />
                </Button>
              </div>
            ))}
            {metrics.length < 6 ? (
              <Button variant="outline" size="sm" className="w-fit" onClick={() => set({ metrics: [...metrics, { label: "", value: "" }] })}>
                <Plus aria-hidden="true" /> {t("addMetric")}
              </Button>
            ) : null}
          </div>
        </Field>
      ) : null}

      <div className="flex flex-col gap-2 rounded-xl bg-neutral-50 p-4">
        <label className="text-sm font-medium">{t("aiTitle")}</label>
        <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("aiPlaceholder")} />
        <div>
          <Button size="sm" disabled={drafting || notes.trim().length < 3} onClick={() => onDraft(notes)}>
            {drafting ? <Spinner /> : <Sparkles aria-hidden="true" />} {t("draft")}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium">{label}</label>
      {children}
    </div>
  );
}

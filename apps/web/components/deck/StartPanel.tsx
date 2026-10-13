"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Sparkles, Upload, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/common/Spinner";

type Mode = "brief" | "document" | null;

/** First screen of a new deck: describe the company for an AI draft, paste an existing doc, or start blank. */
export function StartPanel({
  onGenerate,
  onUpload,
  onBlank,
  busy,
}: {
  onGenerate: (mode: "brief" | "document", text: string) => Promise<void>;
  onUpload: (file: File) => Promise<void>;
  onBlank: () => void;
  busy: boolean;
}) {
  const t = useTranslations("deck.start");
  const [mode, setMode] = useState<Mode>("brief");
  const [text, setText] = useState("");

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-5 py-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl tracking-[-0.02em]">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="flex gap-2">
        <Chip active={mode === "brief"} onClick={() => setMode("brief")} icon={<Sparkles className="size-4" />}>
          {t("describe")}
        </Chip>
        <Chip active={mode === "document"} onClick={() => setMode("document")} icon={<Upload className="size-4" />}>
          {t("paste")}
        </Chip>
        <Chip active={mode === null} onClick={() => setMode(null)} icon={<FileText className="size-4" />}>
          {t("blank")}
        </Chip>
      </div>

      {mode ? (
        <div className="flex flex-col gap-3">
          {mode === "document" ? (
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border px-4 py-3 text-sm text-neutral-600 hover:text-neutral-950">
              <Upload className="size-4" aria-hidden="true" />
              {t("upload")}
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                disabled={busy}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void onUpload(f);
                }}
              />
            </label>
          ) : null}
          <Textarea
            rows={mode === "brief" ? 5 : 10}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={mode === "brief" ? t("briefPlaceholder") : t("docPlaceholder")}
          />
          <div>
            <Button size="lg" disabled={busy || text.trim().length < 10} onClick={() => onGenerate(mode, text)}>
              {busy ? <Spinner /> : <Sparkles aria-hidden="true" />}
              {mode === "brief" ? t("generate") : t("build")}
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button size="lg" variant="outline" disabled={busy} onClick={onBlank}>
            {t("blankCta")}
          </Button>
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
        active ? "border-neutral-950 bg-emph text-emph-foreground" : "border-border text-neutral-600 hover:text-neutral-950"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWizard } from "@/lib/wizard/context";

/** Free label/value pairs for additional details ("Ausstattung", "Lage-Hinweis"...). */
export function ExtraFields() {
  const t = useTranslations("wizard.data");
  const { expose, readOnly, update } = useWizard();
  const extra = expose.data.extra ?? {};
  const [label, setLabel] = useState("");
  const [value, setValue] = useState("");
  const entries = Object.entries(extra);

  const write = (next: Record<string, string | number>) => update({ data: { extra: next } });
  const add = () => {
    const l = label.trim();
    if (!l || !value.trim()) return;
    write({ ...extra, [l]: value.trim() });
    setLabel("");
    setValue("");
  };

  return (
    <div className="flex flex-col gap-3">
      <span className="text-[13px] font-medium">{t("extra")}</span>
      {entries.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {entries.map(([k, v]) => (
            <li key={k} className="flex items-center gap-2 rounded-lg bg-neutral-50 px-3 py-2 text-sm">
              <span className="font-medium">{k}</span>
              <span className="flex-1 text-muted-foreground">{String(v)}</span>
              <button
                type="button"
                disabled={readOnly}
                aria-label={t("removeExtra", { name: k })}
                className="grid size-7 place-items-center rounded-md hover:bg-neutral-100"
                onClick={() => {
                  const rest = { ...extra };
                  delete rest[k];
                  write(rest);
                }}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Input value={label} disabled={readOnly} onChange={(e) => setLabel(e.target.value)} placeholder={t("extraLabel")} aria-label={t("extraLabel")} />
        <Input value={value} disabled={readOnly} onChange={(e) => setValue(e.target.value)} placeholder={t("extraValue")} aria-label={t("extraValue")} />
        <Button type="button" variant="outline" onClick={add} disabled={readOnly || !label.trim() || !value.trim()}>
          <Plus aria-hidden="true" />
          {t("addExtra")}
        </Button>
      </div>
    </div>
  );
}

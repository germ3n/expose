"use client";

import { useTranslations } from "next-intl";
import { useWizard } from "@/lib/wizard/context";
import { useExposeStrings } from "@/lib/use-expose-strings";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const MAX = 600;

/** The line on the contact page. Empty = the standard sentence in the exposé language. */
export function ContactTextEditor() {
  const t = useTranslations("wizard.texts");
  const tx = useExposeStrings();
  const { expose, readOnly, update } = useWizard();
  const value = expose.texts.contact ?? "";
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor="text-contact" className="text-[13px]">
          {t("contactLabel")}
        </Label>
        {value ? (
          <Button type="button" variant="ghost" size="sm" disabled={readOnly} onClick={() => update({ texts: { contact: null } })}>
            {t("contactReset")}
          </Button>
        ) : null}
      </div>
      <Textarea
        id="text-contact"
        rows={3}
        maxLength={MAX}
        value={value}
        disabled={readOnly}
        placeholder={tx("misc.contact_intro")}
        onChange={(e) => update({ texts: { contact: e.target.value || null } })}
        className="leading-relaxed"
      />
      <p className="text-xs text-muted-foreground">{t("contactHint", { max: MAX })}</p>
    </div>
  );
}

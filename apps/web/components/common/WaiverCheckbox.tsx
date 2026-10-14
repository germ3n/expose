"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Link } from "@/i18n/navigation";

/**
 * The consumer's consent to start before the withdrawal period ends (required before paying). The wording must stay
 * identical to apps/api/app/services/consents.py WAIVER, which is stored as proof.
 */
export function WaiverCheckbox({
  id,
  text,
  linkLabel,
  checked,
  onChange,
  disabled,
}: {
  id: string;
  text: string;
  linkLabel: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg bg-neutral-50 p-3">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} disabled={disabled} className="mt-0.5" />
      <label htmlFor={id} className="text-xs leading-relaxed text-neutral-700">
        {text}{" "}
        <Link href="/legal/withdrawal" target="_blank" className="underline underline-offset-2">
          {linkLabel}
        </Link>
      </label>
    </div>
  );
}

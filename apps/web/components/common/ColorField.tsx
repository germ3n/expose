"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { isHexColor, normalizeHex } from "@/lib/expose/palette";
import { cn } from "@/lib/utils";

/** Color swatch (native color picker) plus hex text input. Emits only valid "#rrggbb" values. */
export function ColorField({
  id,
  value,
  onChange,
  disabled,
  className,
  "aria-label": ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (hex: string) => void;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    // value changed from outside: show it (state adjustment during render)
    setSeen(value);
    setText(value);
  }
  const valid = isHexColor(text);

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <label
        className="relative size-10 shrink-0 cursor-pointer overflow-hidden rounded-lg shadow-sm"
        style={{ background: valid ? (normalizeHex(text) ?? value) : value }}
      >
        <input
          type="color"
          aria-label={ariaLabel}
          value={normalizeHex(value) ?? "#000000"}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
      <Input
        id={id}
        value={text}
        disabled={disabled}
        aria-invalid={!valid || undefined}
        maxLength={7}
        spellCheck={false}
        className="font-mono uppercase"
        onChange={(e) => {
          setText(e.target.value);
          const hex = normalizeHex(e.target.value);
          if (hex) onChange(hex);
        }}
        onBlur={() => setText(normalizeHex(text) ?? value)}
      />
    </div>
  );
}

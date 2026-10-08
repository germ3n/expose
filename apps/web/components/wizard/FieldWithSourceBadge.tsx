"use client";

import { useTranslations } from "next-intl";
import type { FieldSource } from "@/lib/types";
import { FormField } from "@/components/common/FormField";
import { SourceBadge } from "./SourceBadge";

/**
 * FormField that shows the value's source (PDF / AI) next to the label and highlights
 * missing required values with a hint.
 */
export function FieldWithSourceBadge({
  source,
  missing,
  error,
  hint,
  ...props
}: {
  source?: FieldSource;
  missing?: boolean;
  label: React.ReactNode;
  htmlFor: string;
  required?: boolean;
  error?: React.ReactNode;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const t = useTranslations("wizard.source");
  return (
    <FormField
      {...props}
      adornment={<SourceBadge source={source} />}
      error={error}
      hint={!error && missing ? <span className="text-status-warning">{t("missing")}</span> : hint}
    />
  );
}

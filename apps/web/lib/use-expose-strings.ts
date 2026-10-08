"use client";

import { useMemo } from "react";
import { useLocale } from "next-intl";
import { exposeTranslator } from "./expose/strings";
import type { Locale } from "./types";

/** Translator for the exposé's coded options (property types, features...) in the UI language. */
export function useExposeStrings() {
  const locale = useLocale() as Locale;
  return useMemo(() => exposeTranslator(locale), [locale]);
}

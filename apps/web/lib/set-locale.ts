import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";

/** Validate the route's locale param and enable static rendering for it. */
export function setLocale(locale: string) {
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
}

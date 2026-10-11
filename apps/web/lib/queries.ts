"use client";

import { useQuery, type QueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { api, isApiError } from "./api";
import type { RegionCode } from "./types";
import { regionConfigFor } from "./demo/regions";

export const qk = {
  me: ["me"] as const,
  profile: ["profile"] as const,
  exposes: ["exposes"] as const,
  expose: (id: string) => ["expose", id] as const,
  region: (code: RegionCode) => ["region", code] as const,
  plans: ["plans"] as const,
  invoices: ["invoices"] as const,
  affiliate: ["affiliate"] as const,
};

/** Current user, or null when not signed in (401 is not an error here). */
export function useMe() {
  return useQuery({
    queryKey: qk.me,
    queryFn: async () => {
      try {
        return await api.me();
      } catch (e) {
        if (isApiError(e) && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 60_000,
    retry: false,
  });
}

export function useProfile(enabled = true) {
  return useQuery({ queryKey: qk.profile, queryFn: api.profile, enabled });
}

export function useExposes() {
  return useQuery({ queryKey: qk.exposes, queryFn: api.exposes });
}

/** Region config; falls back to the built-in defaults when the endpoint is unavailable. */
export function useRegion(code: RegionCode | undefined) {
  return useQuery({
    queryKey: qk.region(code ?? "DE"),
    enabled: !!code,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      try {
        return await api.region(code!);
      } catch {
        return regionConfigFor(code);
      }
    },
  });
}

export function usePlans() {
  return useQuery({ queryKey: qk.plans, queryFn: api.plans, staleTime: 5 * 60_000 });
}

export function useInvoices() {
  return useQuery({ queryKey: qk.invoices, queryFn: api.invoices });
}

export function useAffiliate() {
  return useQuery({ queryKey: qk.affiliate, queryFn: api.affiliate });
}

/** Translate any thrown value into a user-facing message (API error code -> i18n). */
export function useErrorMessage() {
  const t = useTranslations("errors");
  return (e: unknown): string => {
    const code = isApiError(e) ? e.code : e instanceof Error && e.name === "AbortError" ? "aborted" : "unknown_error";
    return t.has(code as never) ? t(code as never) : t("unknown_error");
  };
}

/** Translate a field-level error code from `error.fields`. */
export function useFieldErrorMessage() {
  const t = useTranslations("errors.fields");
  return (code: string | undefined): string | undefined => {
    if (!code) return undefined;
    return t.has(code as never) ? t(code as never) : t("invalid");
  };
}

export function invalidateExposeLists(qc: QueryClient) {
  return qc.invalidateQueries({ queryKey: qk.exposes });
}

"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, isApiError } from "../api";
import { deepMerge, computeMissing } from "../expose/fields";
import { qk, useProfile, useRegion } from "../queries";
import type { Expose, ExposePatch, Profile, RegionConfig } from "../types";

export type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";

interface WizardContextValue {
  expose: Expose;
  region: RegionConfig | undefined;
  brand: Profile | undefined;
  required: string[];
  optional: string[];
  /** true when the exposé is locked (downloaded): everything is read-only. */
  readOnly: boolean;
  saveState: SaveState;
  /** Increases whenever server data replaced the local draft (forms reset from it). */
  version: number;
  /** Apply a change locally right away and save it (debounced). */
  update: (patch: ExposePatch) => void;
  /** Save pending changes immediately. */
  flush: () => Promise<void>;
  /** Flush, then reload the exposé from the server (after jobs finished). */
  refresh: () => Promise<Expose | undefined>;
  /** Replace the local exposé with a server result (e.g. after file operations). */
  setServerExpose: (e: Expose) => void;
  setFiles: (files: Expose["files"]) => void;
}

const Ctx = createContext<WizardContextValue | null>(null);

export function useWizard(): WizardContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useWizard must be used inside <WizardProvider>");
  return v;
}

const DEBOUNCE_MS = 700;

function applyPatch(e: Expose, patch: ExposePatch, required: string[]): Expose {
  const next: Expose = { ...e };
  if (patch.data) next.data = deepMerge(e.data, patch.data);
  if (patch.style) next.style = { ...e.style, ...patch.style, palette: { ...e.style.palette, ...(patch.style.palette ?? {}) } };
  if (patch.texts) next.texts = { ...e.texts, ...patch.texts };
  if (patch.hide_address !== undefined) next.hide_address = patch.hide_address;
  if (patch.language) next.language = patch.language;
  if (patch.data) {
    next.missing_required = computeMissing(next.data, required);
    next.title = next.data.title ?? null;
  }
  return next;
}

/**
 * Holds the working copy of the exposé for the wizard. The draft lives on the server;
 * this provider gives instant local updates (live preview) and debounced PATCH autosave.
 */
export function WizardProvider({
  id,
  children,
  fallback,
}: {
  id: string;
  children: ReactNode;
  /** Rendered while loading or when loading failed. */
  fallback: (state: "loading" | "error", error: unknown) => ReactNode;
}) {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: qk.expose(id), queryFn: () => api.expose(id), staleTime: Infinity });
  const profile = useProfile();
  const [local, setLocal] = useState<Expose | null>(null);
  const base = query.data ?? null;
  const draft = local ?? base;
  // functional update of the working copy (starts from the server copy until the first edit)
  const setDraft = useCallback(
    (fn: Expose | ((cur: Expose | null) => Expose | null)) => {
      setLocal((cur) => {
        const start = cur ?? base;
        return typeof fn === "function" ? fn(start) : fn;
      });
    },
    [base],
  );
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [version, setVersion] = useState(0);
  const region = useRegion(draft?.region ?? query.data?.region);

  const required = useMemo(() => region.data?.required_fields ?? [], [region.data]);
  const optional = useMemo(() => region.data?.optional_fields ?? [], [region.data]);
  const requiredRef = useRef(required);
  useEffect(() => {
    requiredRef.current = required;
  }, [required]);

  const pending = useRef<ExposePatch | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saving = useRef<Promise<void> | null>(null);

  const adopt = useCallback(
    (e: Expose) => {
      qc.setQueryData(qk.expose(id), e);
      setDraft(e);
      setVersion((v) => v + 1);
    },
    [qc, id, setDraft],
  );

  const runSaveRef = useRef<() => Promise<void>>(async () => {});

  const runSave = useCallback(async () => {
    if (saving.current) {
      await saving.current;
    }
    if (!pending.current) return;
    const patch = pending.current;
    pending.current = null;
    setSaveState("saving");
    const p = (async () => {
      try {
        const saved = await api.patchExpose(id, patch);
        // take server-authoritative bookkeeping; keep local data (user may have typed on)
        setDraft((cur) =>
          cur
            ? {
                ...cur,
                field_sources: saved.field_sources,
                missing_required: pending.current ? cur.missing_required : saved.missing_required,
                can_download: saved.can_download,
                status: saved.status,
                locked: saved.locked,
                cover_url: saved.cover_url,
                updated_at: saved.updated_at,
              }
            : cur,
        );
        setSaveState(pending.current ? "dirty" : "saved");
      } catch (e) {
        if (isApiError(e) && e.code === "expose_locked") {
          const fresh = await api.expose(id).catch(() => null);
          if (fresh) adopt(fresh);
        } else {
          // keep the change, retry with the next edit
          pending.current = pending.current ? deepMerge(patch, pending.current) : patch;
        }
        setSaveState("error");
      }
    })();
    saving.current = p;
    await p;
    saving.current = null;
    if (pending.current && !timer.current) await runSaveRef.current();
  }, [id, adopt, setDraft]);

  useEffect(() => {
    runSaveRef.current = runSave;
  }, [runSave]);

  const flush = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    await runSave();
  }, [runSave]);

  const update = useCallback(
    (patch: ExposePatch) => {
      setDraft((cur) => (cur ? applyPatch(cur, patch, requiredRef.current) : cur));
      pending.current = pending.current ? deepMerge(pending.current, patch) : patch;
      setSaveState("dirty");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = null;
        void runSave();
      }, DEBOUNCE_MS);
    },
    [runSave, setDraft],
  );

  const refresh = useCallback(async () => {
    await flush();
    try {
      const fresh = await api.expose(id);
      adopt(fresh);
      qc.invalidateQueries({ queryKey: qk.exposes });
      return fresh;
    } catch {
      return undefined;
    }
  }, [flush, id, adopt, qc]);

  const setServerExpose = useCallback((e: Expose) => adopt(e), [adopt]);
  const setFiles = useCallback(
    (files: Expose["files"]) => {
      setDraft((cur) => {
        if (!cur) return cur;
        const cover = files.find((f) => f.is_cover) ?? files.find((f) => f.kind === "photo");
        return { ...cur, files, cover_url: cover?.url ?? null };
      });
    },
    [setDraft],
  );

  // flush pending edits when leaving the wizard / closing the tab
  useEffect(() => {
    const onHide = () => {
      if (pending.current) void runSave();
    };
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      if (timer.current) clearTimeout(timer.current);
      if (pending.current) void runSave();
    };
  }, [runSave]);

  const value = useMemo<WizardContextValue | null>(
    () =>
      draft
        ? {
            expose: draft,
            region: region.data,
            brand: profile.data,
            required,
            optional,
            readOnly: draft.locked,
            saveState,
            version,
            update,
            flush,
            refresh,
            setServerExpose,
            setFiles,
          }
        : null,
    [draft, region.data, profile.data, required, optional, saveState, version, update, flush, refresh, setServerExpose, setFiles],
  );

  if (query.isError) return <>{fallback("error", query.error)}</>;
  // the context value only wraps stable callbacks that touch refs inside event handlers
  // eslint-disable-next-line react-hooks/refs
  if (!value) return <>{fallback("loading", null)}</>;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

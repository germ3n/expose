"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FriendlyCaptchaSDK, WidgetHandle } from "@friendlycaptcha/sdk";

/**
 * Bot check for the public forms. Two providers, chosen at build time with NEXT_PUBLIC_CAPTCHA_PROVIDER or
 * auto-detected from whichever site key is set (Turnstile first). Without a site key there is no widget and no
 * token (the API then must not have the matching secret either, or it refuses the forms). The provider's script is
 * loaded only by pages that show a protected form, never site-wide.
 */
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const FRIENDLY_SITEKEY = process.env.NEXT_PUBLIC_FRIENDLY_SITEKEY ?? "";
const FRIENDLY_EU = (process.env.NEXT_PUBLIC_FRIENDLY_EU ?? "") === "true";
const FORCED = (process.env.NEXT_PUBLIC_CAPTCHA_PROVIDER ?? "") as "" | "turnstile" | "friendly";

export const CAPTCHA_PROVIDER: "" | "turnstile" | "friendly" =
  FORCED === "turnstile" && TURNSTILE_SITE_KEY
    ? "turnstile"
    : FORCED === "friendly" && FRIENDLY_SITEKEY
      ? "friendly"
      : !FORCED && TURNSTILE_SITE_KEY
        ? "turnstile"
        : !FORCED && FRIENDLY_SITEKEY
          ? "friendly"
          : "";

const MAX_WAIT_MS = 120_000; // a visitor may have to solve an interactive challenge

export type Captcha = {
  /** Ref callback for the element the widget mounts into. */
  container: (el: HTMLDivElement | null) => void;
  /** Resolves with a fresh one-time token for this submit, or undefined when the check is off or could not run. */
  getToken: () => Promise<string | undefined>;
};

/** `action` is a Turnstile hint; Friendly Captcha ignores it. */
export function useCaptcha(action: string): Captcha {
  const turnstile = useTurnstile(action);
  const friendly = useFriendly();
  return CAPTCHA_PROVIDER === "friendly" ? friendly : turnstile;
}

// --- Cloudflare Turnstile -------------------------------------------------------------------------------------
type Turnstile = {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  execute(container: HTMLElement): void;
  reset(id: string): void;
  remove(id: string): void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let turnstileScript: Promise<Turnstile> | null = null;

function loadTurnstile(): Promise<Turnstile> {
  turnstileScript ??= new Promise<Turnstile>((resolve, reject) => {
    const el = document.createElement("script");
    el.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    el.async = true;
    el.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile unavailable")));
    el.onerror = () => {
      turnstileScript = null; // blocked or offline: the next form may try again
      reject(new Error("turnstile unavailable"));
    };
    document.head.appendChild(el);
  });
  return turnstileScript;
}

function useTurnstile(action: string): Captcha {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const widget = useRef<Promise<{ id: string; el: HTMLDivElement } | null> | null>(null);
  const ran = useRef(false);
  const waiting = useRef<((token?: string) => void) | null>(null);

  useEffect(() => {
    if (CAPTCHA_PROVIDER !== "turnstile" || !el) return;
    let cancelled = false;
    ran.current = false;
    const settle = (token?: string) => {
      waiting.current?.(token);
      waiting.current = null;
    };
    const rendered = loadTurnstile()
      .then((ts) => {
        if (cancelled) return null;
        const id = ts.render(el, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          execution: "execute",
          appearance: "interaction-only",
          callback: (token: string) => settle(token),
          "error-callback": () => {
            settle();
            return true;
          },
          "timeout-callback": () => settle(),
        });
        return { id, el };
      })
      .catch(() => null);
    widget.current = rendered;
    return () => {
      cancelled = true;
      settle();
      void rendered.then((w) => {
        if (w) window.turnstile?.remove(w.id);
      });
    };
  }, [action, el]);

  const getToken = useCallback(async (): Promise<string | undefined> => {
    if (CAPTCHA_PROVIDER !== "turnstile") return undefined;
    const w = await widget.current;
    const ts = window.turnstile;
    if (!w || !ts) return undefined;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        waiting.current = null;
        resolve(undefined);
      }, MAX_WAIT_MS);
      waiting.current = (token) => {
        clearTimeout(timer);
        resolve(token);
      };
      if (ran.current) ts.reset(w.id); // a token is single-use: every further submit needs a new run
      ran.current = true;
      ts.execute(w.el);
    });
  }, []);

  return { container: setEl, getToken };
}

// --- Friendly Captcha v2 (@friendlycaptcha/sdk) ---------------------------------------------------------------
// The SDK is loaded on demand (only on pages with a protected form). The widget solves a proof-of-work in the
// background (startMode "auto"); we read the solution from the `frc:widget.complete` event. A solution is
// single-use, so getToken resets the widget and solves a fresh one for each further submit.

let sdk: Promise<FriendlyCaptchaSDK> | null = null;

function loadFriendly(): Promise<FriendlyCaptchaSDK> {
  sdk ??= import("@friendlycaptcha/sdk")
    .then((m) => new m.FriendlyCaptchaSDK())
    .catch((e) => {
      sdk = null;
      throw e;
    });
  return sdk;
}

function useFriendly(): Captcha {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const widget = useRef<WidgetHandle | null>(null);
  const token = useRef<string | null>(null);
  const consumed = useRef(false);
  const waiting = useRef<((token?: string) => void) | null>(null);

  useEffect(() => {
    if (CAPTCHA_PROVIDER !== "friendly" || !host) return;
    let active = true;
    token.current = null;
    consumed.current = false;
    const settle = (value?: string) => {
      waiting.current?.(value);
      waiting.current = null;
    };
    loadFriendly()
      .then((instance) => {
        if (!active) return;
        const w = instance.createWidget({
          element: host,
          sitekey: FRIENDLY_SITEKEY,
          startMode: "auto", // solve in the background so a token is ready by submit time
          apiEndpoint: FRIENDLY_EU ? "eu" : "global",
          theme: "auto",
        });
        widget.current = w;
        w.addEventListener("frc:widget.complete", (e) => {
          token.current = e.detail.response;
          consumed.current = false;
          settle(e.detail.response);
        });
        w.addEventListener("frc:widget.error", () => {
          token.current = null;
          settle(undefined);
        });
        w.addEventListener("frc:widget.expire", () => {
          token.current = null;
        });
      })
      .catch(() => settle(undefined));
    return () => {
      active = false;
      settle();
      widget.current?.destroy();
      widget.current = null;
    };
  }, [host]);

  const getToken = useCallback((): Promise<string | undefined> => {
    if (CAPTCHA_PROVIDER !== "friendly") return Promise.resolve(undefined);
    const w = widget.current;
    if (!w) return Promise.resolve(undefined);
    if (token.current && !consumed.current) {
      consumed.current = true;
      return Promise.resolve(token.current);
    }
    token.current = null; // a used solution cannot be reused: solve a fresh one
    w.reset();
    w.start();
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        waiting.current = null;
        resolve(undefined);
      }, MAX_WAIT_MS);
      waiting.current = (value) => {
        clearTimeout(timer);
        consumed.current = !!value;
        resolve(value);
      };
    });
  }, []);

  return { container: setHost, getToken };
}

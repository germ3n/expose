"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

/**
 * Bot check for the public forms with Cloudflare Turnstile. Build-time site key; without it there is no widget and
 * no token (the API then must not have TURNSTILE_SECRET_KEY either, or it refuses the forms).
 * The script is loaded only by pages that show a protected form, never site-wide.
 */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type Turnstile = {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  execute(id: string): void;
  reset(id: string): void;
  remove(id: string): void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const MAX_WAIT_MS = 60_000;
let script: Promise<Turnstile> | null = null;

function load(): Promise<Turnstile> {
  script ??= new Promise<Turnstile>((resolve, reject) => {
    const el = document.createElement("script");
    el.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    el.async = true;
    el.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile unavailable")));
    el.onerror = () => {
      script = null; // blocked or offline: the next form may try again
      reject(new Error("turnstile unavailable"));
    };
    document.head.appendChild(el);
  });
  return script;
}

/**
 * `container` goes on an empty element inside the form (the widget only becomes visible when Cloudflare wants an
 * interaction). `getToken()` runs the check and resolves with a fresh one-time token for this submit, or with
 * undefined when Turnstile is switched off or could not run; the API then answers `captcha_required`.
 */
export function useCaptcha(action: string): {
  container: RefObject<HTMLDivElement | null>;
  getToken: () => Promise<string | undefined>;
} {
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<Promise<string | null> | null>(null);
  const waiting = useRef<((token?: string) => void) | null>(null);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let cancelled = false;
    const settle = (token?: string) => {
      waiting.current?.(token);
      waiting.current = null;
    };
    const rendered = load()
      .then((ts) => {
        if (cancelled || !container.current) return null;
        return ts.render(container.current, {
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
      })
      .catch(() => null);
    widget.current = rendered;
    return () => {
      cancelled = true;
      settle();
      void rendered.then((id) => {
        if (id) window.turnstile?.remove(id);
      });
    };
  }, [action]);

  const getToken = useCallback(async (): Promise<string | undefined> => {
    const id = await widget.current;
    const ts = window.turnstile;
    if (!id || !ts) return undefined;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        waiting.current = null;
        resolve(undefined);
      }, MAX_WAIT_MS);
      waiting.current = (token) => {
        clearTimeout(timer);
        resolve(token);
      };
      ts.reset(id);
      ts.execute(id);
    });
  }, []);

  return { container, getToken };
}

"use client";

import { useCallback, useEffect, useId, useMemo, useRef } from "react";
import { USE_DB } from "@/lib/services/data-source";

interface TurnstileApi {
  render(
    element: HTMLElement,
    options: { sitekey: string; callback: (token: string) => void; "expired-callback"?: () => void; "error-callback"?: () => void },
  ): string;
  reset(widgetId?: string): void;
  remove(widgetId: string): void;
}
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT_ID = "cf-turnstile-script";
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** How long a submission waits for the anti-spam token before letting the server refuse it. */
const TOKEN_WAIT_MS = 10_000;

function whenTurnstileReady(callback: (api: TurnstileApi) => void): () => void {
  if (window.turnstile) {
    callback(window.turnstile);
    return () => {};
  }
  let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = SCRIPT_SRC;
    script.async = true;
    document.head.appendChild(script);
  }
  const onLoad = () => window.turnstile && callback(window.turnstile);
  script.addEventListener("load", onLoad);
  return () => script?.removeEventListener("load", onLoad);
}

export interface LeadGuard {
  /** Anti-spam fields to send with the lead. Waits for the token: a quick visitor must not be refused. */
  read(): Promise<{ turnstileToken: string; website: string }>;
  /** Turnstile tokens are single-use: call after each submission attempt. */
  reset(): void;
  /** @internal wiring used by `<LeadGuardFields />`. */
  honeypotId: string;
  setToken: (token: string) => void;
  setWidget: (id: string | undefined) => void;
  removeWidget: () => void;
  /** Loads the widget, at most once. */
  start: () => void;
  setStart: (start: () => void) => void;
}

/** Anti-spam state for a public form (spec, section 5): Turnstile token + honeypot. */
export function useLeadGuard(): LeadGuard {
  const tokenRef = useRef("");
  const honeypotId = useId();
  const widgetRef = useRef<string | undefined>(undefined);

  const startRef = useRef<() => void>(() => {});
  const waiting = useRef<((token: string) => void) | null>(null);

  const read = useCallback(
    async () => {
      if (USE_DB && SITE_KEY && !tokenRef.current) {
        startRef.current();
        await new Promise<string>((resolve) => {
          waiting.current = resolve;
          setTimeout(() => resolve(""), TOKEN_WAIT_MS);
        });
        waiting.current = null;
      }
      // Read from the DOM at submit time: bots set the value without going through React.
      const honeypot = document.getElementById(honeypotId) as HTMLInputElement | null;
      return { turnstileToken: tokenRef.current, website: honeypot?.value ?? "" };
    },
    [honeypotId],
  );
  const reset = useCallback(() => {
    tokenRef.current = "";
    if (widgetRef.current) window.turnstile?.reset(widgetRef.current);
  }, []);

  const setToken = useCallback((token: string) => {
    tokenRef.current = token;
    if (token) waiting.current?.(token);
  }, []);
  const setWidget = useCallback((id: string | undefined) => {
    widgetRef.current = id;
  }, []);
  const removeWidget = useCallback(() => {
    if (widgetRef.current) window.turnstile?.remove(widgetRef.current);
    widgetRef.current = undefined;
  }, []);

  const start = useCallback(() => startRef.current(), []);
  const setStart = useCallback((next: () => void) => {
    startRef.current = next;
  }, []);

  return useMemo(
    () => ({ read, reset, honeypotId, setToken, setWidget, removeWidget, start, setStart }),
    [read, reset, honeypotId, setToken, setWidget, removeWidget, start, setStart],
  );
}

/**
 * Renders the invisible honeypot and the Turnstile widget. The widget weighs far more than the page: it is loaded
 * when the form comes near the screen or gets the focus, never at page load for a form nobody reaches. With `DATA_SOURCE=mock`
 * there is no server to protect, so nothing is rendered.
 */
export function LeadGuardFields({ guard }: { guard: LeadGuard }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!USE_DB || !SITE_KEY || !container.current) return;
    const element = container.current;
    const form = element.closest("form");
    let removed = false;
    let stop: (() => void) | null = null;
    guard.setStart(() => {
      if (removed || stop) return;
      stop = () => {};
      stop = whenTurnstileReady((api) => {
        if (removed) return;
        guard.setWidget(
          api.render(element, {
            sitekey: SITE_KEY,
            callback: (token) => guard.setToken(token),
            "expired-callback": () => guard.setToken(""),
            "error-callback": () => guard.setToken(""),
          }),
        );
      });
    });
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && guard.start(), { rootMargin: "200px" });
    observer.observe(form ?? element);
    form?.addEventListener("focusin", guard.start);
    return () => {
      removed = true;
      observer.disconnect();
      form?.removeEventListener("focusin", guard.start);
      stop?.();
      guard.removeWidget();
    };
  }, [guard]);

  if (!USE_DB) return null;
  return (
    <>
      {/* Honeypot: invisible to people and to screen readers, irresistible to bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Ne pas remplir
          <input id={guard.honeypotId} type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      <div ref={container} className="min-h-[65px]" />
    </>
  );
}

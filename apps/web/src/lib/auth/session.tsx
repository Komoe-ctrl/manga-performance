"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session } from "@/lib/types";
import { USE_DB } from "@/lib/services/data-source";
import { resolveClientSession } from "@/lib/services/auth";
import { isClientRole } from "@manga/core/roles";
import { authClient, fetchCurrentUser } from "./auth-client";
import { DEMO_SESSION_COOKIE } from "./gate";
import { REQUIRE_ADMIN_TWO_FACTOR } from "./two-factor-policy";

interface SessionContextValue {
  session: Session;
  /** false tant que la session n'a pas été relue depuis sessionStorage. */
  ready: boolean;
  signIn: (session: NonNullable<Session>) => void;
  signOut: () => void;
}

const KEY = "mp-session";

/**
 * Démo : le serveur ne connaît pas le sessionStorage ; un cookie de session (sans durée : il disparaît à la fermeture du
 * navigateur) lui dit si l'on est connecté, pour rediriger `/admin` et `/espace-client` avant tout rendu.
 */
function setDemoCookie(role: "consultant" | "client" | null) {
  document.cookie = role ? `${DEMO_SESSION_COOKIE}=${role}; path=/; SameSite=Lax` : `${DEMO_SESSION_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}
const SessionContext = createContext<SessionContextValue | null>(null);

/**
 * Session de l'interface. `DATA_SOURCE=mock` : authentification simulée (sessionStorage).
 * `DATA_SOURCE=db` : la session vient de Better Auth ; seul le back-office est branché
 * (l'espace client l'est à l'étape 7), et chaque Server Action revérifie les droits.
 */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (USE_DB) {
      let cancelled = false;
      fetchCurrentUser()
        .catch(() => null)
        .then(async (user) => {
          let next: Session = null;
          if (user?.role === "ADMIN" && (user.twoFactorEnabled || !REQUIRE_ADMIN_TWO_FACTOR)) next = { role: "consultant" };
          else if (user && isClientRole(user.role)) {
            // The screens use the prospect id as client id: ask the server for the session's own.
            const client = await resolveClientSession();
            if (client.status === "ok") next = { role: "client", clientId: client.clientId, viewerRole: user.role };
          }
          if (cancelled) return;
          setSession(next);
          setReady(true);
        });
      return () => {
        cancelled = true;
      };
    }
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const restored = JSON.parse(raw) as Session;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSession(restored);
        setDemoCookie(restored?.role ?? null);
      }
    } catch {
      /* stockage indisponible : session vide */
    }
    setReady(true);
  }, []);

  const signIn = useCallback((s: NonNullable<Session>) => {
    setSession(s);
    if (!USE_DB) {
      sessionStorage.setItem(KEY, JSON.stringify(s));
      setDemoCookie(s.role);
    }
  }, []);
  const signOut = useCallback(() => {
    setSession(null);
    if (USE_DB) void authClient.signOut();
    else {
      sessionStorage.removeItem(KEY);
      setDemoCookie(null);
    }
  }, []);

  const value = useMemo(
    () => ({ session, ready, signIn, signOut }),
    [session, ready, signIn, signOut],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession doit être utilisé dans SessionProvider");
  return ctx;
}

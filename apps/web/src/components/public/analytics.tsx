"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Script from "next/script";
import { MANAGE_CONSENT, analyticsCookies, readConsent, saveConsent, type Consent } from "@/lib/analytics/consent";
import { eventOfLink, trackEvent } from "@/lib/analytics/events";
import { Button } from "@/components/ui/button";

const PROVIDER = process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER;
const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID;

/** Clics de conversion (WhatsApp, téléphone, rendez-vous) : un seul écouteur pour tout le site public. */
function useLinkConversions() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      const event = link && eventOfLink({ href: link.href, analytics: link.dataset.analytics });
      if (event) trackEvent(event);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
}

/** Retrait de l'accord : GA4 cesse d'émettre et ses cookies sont effacés. */
function stopGa4() {
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA4_ID}`] = true;
  window.gtag = undefined;
  const domain = window.location.hostname.replace(/^www\./, "");
  for (const name of analyticsCookies(document.cookie)) {
    document.cookie = `${name}=; max-age=0; path=/`;
    document.cookie = `${name}=; max-age=0; path=/; domain=.${domain}`;
  }
}

function startGa4() {
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA4_ID}`] = false;
  window.dataLayer ??= [];
  // gtag.js lit l'objet `arguments` lui-même : un tableau ne serait pas reconnu.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA4_ID);
}

const noop = () => () => {};

function Ga4WithConsent() {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const [choice, setChoice] = useState<Consent | null>(null);
  const [managing, setManaging] = useState(false);
  const consent = choice ?? (mounted ? readConsent(window.localStorage) : null);

  useEffect(() => {
    const open = () => setManaging(true);
    window.addEventListener(MANAGE_CONSENT, open);
    return () => window.removeEventListener(MANAGE_CONSENT, open);
  }, []);
  useEffect(() => {
    if (consent === "granted") startGa4();
  }, [consent]);

  const decide = (next: Consent) => {
    saveConsent(window.localStorage, next);
    if (next === "denied") stopGa4();
    setChoice(next);
    setManaging(false);
  };

  return (
    <>
      {consent === "granted" && <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`} strategy="afterInteractive" />}
      {mounted && (consent === null || managing) && (
        <section aria-label="Cookies de mesure d'audience" className="fixed inset-x-3 bottom-16 z-[55] mx-auto max-w-xl rounded-xl border border-border bg-background p-4 shadow-2xl sm:bottom-4">
          <p className="text-sm">
            Nous aimerions mesurer la fréquentation du site avec Google Analytics, qui dépose des cookies. Rien n&apos;est chargé sans votre accord.{" "}
            <Link href="/confidentialite" className="underline">En savoir plus</Link>
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" onClick={() => decide("denied")}>Refuser</Button>
            <Button type="button" variant="outline" onClick={() => decide("granted")}>Accepter</Button>
          </div>
        </section>
      )}
    </>
  );
}

function PlausibleScript() {
  useEffect(() => {
    // File d'attente officielle : un clic fait avant le chargement du script n'est pas perdu.
    window.plausible ??= Object.assign((...args: unknown[]) => { (window.plausible!.q ??= []).push(args); }, { q: [] as unknown[] });
  }, []);
  return <Script src="https://plausible.io/js/script.js" data-domain={process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN} strategy="afterInteractive" />;
}

/** Mesure d'audience du site public, choisie par `ANALYTICS_PROVIDER` ; jamais dans l'admin ni l'espace client. */
export function Analytics() {
  useLinkConversions();
  if (PROVIDER === "plausible") return <PlausibleScript />;
  return PROVIDER === "ga4" ? <Ga4WithConsent /> : null;
}

/** Pied de page : revenir sur son choix. Inutile tant qu'aucun cookie n'est en jeu. */
export function ManageCookies() {
  if (PROVIDER !== "ga4") return null;
  return <li><ManageCookiesButton className="footer-link" /></li>;
}

export function ManageCookiesButton({ className }: { className?: string }) {
  if (PROVIDER !== "ga4") return null;
  return <button type="button" className={`cursor-pointer ${className ?? ""}`} onClick={() => window.dispatchEvent(new Event(MANAGE_CONSENT))}>Gérer les cookies</button>;
}

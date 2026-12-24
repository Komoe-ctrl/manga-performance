import { parseSiteUrl } from "@manga/core/site-url";

/*
 * Réglages SEO et mesure d'audience, lus par `next.config.ts` puis inlinés au build (docs/seo.md).
 * Les modifier demande une nouvelle construction de l'image.
 */

export type AnalyticsProvider = "plausible" | "ga4" | "";

export interface SiteBuildConfig {
  siteUrl: string;
  indexable: boolean;
  googleSiteVerification: string;
  analytics: { provider: AnalyticsProvider; plausibleDomain: string; ga4Id: string };
}

type Source = Record<string, string | undefined>;

/** Lève une erreur (donc arrête le build) si l'adresse du site manque, est factice, ou si un réglage est incohérent. */
export function readSiteBuildConfig(source: Source, { production }: { production: boolean }): SiteBuildConfig {
  const siteUrl = parseSiteUrl(source.SITE_URL, { production });

  const rawIndexable = source.SITE_INDEXABLE?.trim() ?? "";
  if (!["", "true", "false"].includes(rawIndexable)) throw new Error('SITE_INDEXABLE must be "true" or "false".');

  const provider = source.ANALYTICS_PROVIDER?.trim() ?? "";
  if (provider !== "" && provider !== "plausible" && provider !== "ga4") throw new Error('ANALYTICS_PROVIDER must be empty, "plausible" or "ga4".');
  const ga4Id = source.GA4_ID?.trim() ?? "";
  if (provider === "ga4" && !/^G-[A-Z0-9]+$/.test(ga4Id)) throw new Error("GA4_ID (G-XXXXXXX) is required when ANALYTICS_PROVIDER=ga4.");

  return {
    siteUrl,
    indexable: rawIndexable === "" ? production : rawIndexable === "true",
    googleSiteVerification: source.GOOGLE_SITE_VERIFICATION?.trim() ?? "",
    analytics: { provider, plausibleDomain: source.PLAUSIBLE_DOMAIN?.trim() || new URL(siteUrl).hostname, ga4Id },
  };
}

/** Origines à autoriser dans la CSP : aucune tant que la mesure d'audience est désactivée. */
export function analyticsCsp(provider: AnalyticsProvider): { script: string[]; connect: string[]; img: string[] } {
  if (provider === "plausible") return { script: ["https://plausible.io"], connect: ["https://plausible.io"], img: [] };
  if (provider === "ga4") {
    const google = ["https://*.googletagmanager.com", "https://*.google-analytics.com", "https://*.analytics.google.com"];
    return { script: ["https://*.googletagmanager.com"], connect: google, img: google.slice(0, 2) };
  }
  return { script: [], connect: [], img: [] };
}

const NOINDEX = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

/** En-têtes `noindex` : les espaces privés et l'API toujours, tout le site quand il n'est pas indexable (recette). */
export const robotsHeaders = (indexable: boolean) =>
  (indexable ? ["/admin/:path*", "/espace-client/:path*", "/api/:path*"] : ["/:path*"]).map((source) => ({ source, headers: NOINDEX }));

/*
 * Adresse publique et réglages d'indexation, inlinés au build par `next.config.ts` (seule source : `SITE_URL`).
 * Aucune valeur par défaut : une adresse absente doit se voir, jamais se retrouver en silence dans le sitemap.
 */
const required = (name: string, value: string | undefined): string => {
  if (!value) throw new Error(`${name} is not set (see docs/seo.md).`);
  return value;
};

export const SITE_URL = required("SITE_URL", process.env.NEXT_PUBLIC_SITE_URL);
export const SITE_INDEXABLE = process.env.NEXT_PUBLIC_SITE_INDEXABLE === "true";
/** Jour du build (AAAA-MM-JJ) : date de mise à jour des pages dont le texte vit dans le code. */
export const BUILD_DATE = process.env.NEXT_PUBLIC_BUILD_DATE ?? "";

/** Adresse absolue d'un chemin, sans barre finale : une seule forme par page (l'accueil est l'origine seule). */
export const absoluteUrl = (path: string): string => (path === "/" || path === "" ? SITE_URL : `${SITE_URL}/${path.replace(/^\/+|\/+$/g, "")}`);

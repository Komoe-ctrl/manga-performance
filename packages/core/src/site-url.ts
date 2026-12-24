/**
 * `SITE_URL`: the one public address of the site. Canonicals, sitemap, robots, Open Graph, JSON-LD
 * and the links in emails are all built on it.
 *
 * No dependency on purpose: this file is also loaded by `next.config.ts`, before anything is bundled.
 */

/** Hosts that must never reach a production build: placeholders, local machines and temporary tunnels. */
export const FORBIDDEN_PRODUCTION_HOSTS = [".example", "localhost", "127.0.0.1", "trycloudflare.com", "vercel.app"] as const;

/** Why `value` cannot be the address of a production site, or `null` when it can. */
export function productionSiteUrlIssue(value: string): string | null {
  const url = new URL(value);
  if (url.protocol !== "https:") return "must use https in production";
  const forbidden = FORBIDDEN_PRODUCTION_HOSTS.find((part) => url.hostname.includes(part));
  return forbidden ? `"${forbidden}" addresses are not allowed in production` : null;
}

/** Returns the origin (no trailing slash). Throws when the address is missing, malformed or, in production, fake. */
export function parseSiteUrl(value: string | undefined, { production }: { production: boolean }): string {
  if (!value?.trim()) throw new Error("SITE_URL is required (for example https://mangaperformance.com).");
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("SITE_URL is not a valid address.");
  }
  if (!/^https?:$/.test(url.protocol)) throw new Error("SITE_URL must start with http:// or https://.");
  if (url.pathname !== "/" || url.search || url.hash) throw new Error("SITE_URL must be an origin, without a path.");
  const issue = production ? productionSiteUrlIssue(url.origin) : null;
  if (issue) throw new Error(`SITE_URL: ${issue}.`);
  return url.origin;
}

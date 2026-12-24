import { expect, test } from "@playwright/test";
import { BASE_URL } from "./support/env";

/** What a search engine receives: the raw HTML of every address of the sitemap, without running any script. */
test.use({ storageState: { cookies: [], origins: [] } });

const all = (html: string, pattern: RegExp) => [...html.matchAll(pattern)].map((m) => m[1]!);

test("every address of the sitemap answers, may be indexed, and has its own metadata", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const urls = all(xml, /<loc>([^<]+)<\/loc>/g);
  expect(urls.length).toBeGreaterThanOrEqual(10);
  expect(all(xml, /<lastmod>([^<]+)<\/lastmod>/g)).toHaveLength(urls.length);

  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const url of urls) {
    expect(new URL(url).origin).toBe(BASE_URL);
    const response = await request.get(url, { maxRedirects: 0 });
    expect(response.status(), url).toBe(200);
    expect(response.headers()["x-robots-tag"], url).toBeUndefined();
    const html = await response.text();
    expect(html, url).not.toMatch(/<meta name="robots" content="[^"]*noindex/);
    expect(html, url).toContain('<html lang="fr"');

    expect(all(html, /<(h1)[\s>]/g), `${url}: one h1`).toHaveLength(1);
    // Content read on each visit is streamed after the footer in the raw HTML; the browser puts it back in <main>.
    const levels = all(html.slice(html.indexOf("<main")).replace(/<footer[^]*?<\/footer>/, ""), /<h([1-6])[\s>]/g).map(Number);
    expect(levels[0], `${url}: starts with the h1`).toBe(1);
    levels.forEach((level, i) => expect(level - (levels[i - 1] ?? 0), `${url}: heading ${i} skips a level (${levels.join(",")})`).toBeLessThanOrEqual(1));
    expect(all(html, /(<img(?![^>]*\balt=)[^>]*>)/g), `${url}: images without alt`).toEqual([]);

    const canonical = all(html, /<link rel="canonical" href="([^"]+)"/g);
    expect(canonical.map((c) => c.replace(/\/$/, "")), url).toEqual([url.replace(/\/$/, "")]);
    expect(all(html, /<meta property="og:image" content="([^"]+)"/g)[0], url).toMatch(new URL(url).pathname.startsWith("/blog/") ? /\/(public\/blog\/|opengraph-image)/ : new RegExp(`^${BASE_URL}/opengraph-image`));
    titles.add(all(html, /<title>([^<]+)<\/title>/g)[0]!);
    descriptions.add(all(html, /<meta name="description" content="([^"]+)"/g)[0]!);

    const types = all(html, /<script type="application\/ld\+json">([^]*?)<\/script>/g).map((json) => JSON.parse(json)["@type"]);
    const path = new URL(url).pathname;
    if (path === "/" || path === "/contact") expect(types, url).toContain("ProfessionalService");
    if (path === "/a-propos") expect(types, url).toContain("Person");
    if (path.startsWith("/services/")) expect(types, url).toContain("Service");
    if (path !== "/") expect(types, url).toContain("BreadcrumbList");
  }
  expect(titles.size).toBe(urls.length);
  expect(descriptions.size).toBe(urls.length);
});

test("robots.txt announces the sitemap, and the private areas answer noindex", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain(`Sitemap: ${BASE_URL}/sitemap.xml`);
  for (const path of ["/admin", "/espace-client", "/api"]) expect(robots).toContain(`Disallow: ${path}`);
  for (const path of ["/admin/connexion", "/espace-client/connexion", "/api/health"]) {
    expect((await request.get(path)).headers()["x-robots-tag"], path).toBe("noindex, nofollow");
  }
});

test("the share image is a 1200 by 630 picture", async ({ request }) => {
  const response = await request.get("/opengraph-image");
  expect(response.headers()["content-type"]).toBe("image/png");
  const png = await response.body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});

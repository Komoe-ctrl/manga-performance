import { beforeEach, describe, expect, it, vi } from "vitest";
import { analyticsCookies, readConsent, saveConsent, type Consent } from "@/lib/analytics/consent";
import { eventOfLink } from "@/lib/analytics/events";
import { defaultIdentity } from "@/lib/content/public-profile";
import { services } from "@/lib/content/site";
import { analyticsCsp, readSiteBuildConfig, robotsHeaders } from "@/lib/seo/build-config";
import { articleJsonLd, breadcrumbJsonLd, organizationJsonLd, personJsonLd, serviceJsonLd } from "@/lib/seo/json-ld";
import { PAGE_SEO, buildMetadata, fullTitle, pageMetadata } from "@/lib/seo/pages";
import { SITE_URL, absoluteUrl } from "@/lib/seo/site";

const published = vi.hoisted(() => ({ posts: [] as unknown[], references: [] as unknown[], drafts: false }));
vi.mock("next/server", () => ({ connection: async () => undefined }));
vi.mock("@/lib/services", () => ({
  publishedPosts: async () => published.posts,
  listPublicReferences: async () => published.references,
  getPublicProfile: async () => {
    const { defaultPublicPages, fallbackProfile } = await import("@/lib/content/public-profile");
    return published.drafts ? { ...fallbackProfile(), services: defaultPublicPages().services } : fallbackProfile();
  },
}));

beforeEach(() => Object.assign(published, { posts: [], references: [], drafts: false }));

const production = { production: true };
const url = "https://mangaperformance.com";

describe("build configuration", () => {
  it("stops a production build whose SITE_URL is missing or fake", () => {
    for (const SITE_URL of [undefined, "", "https://www.manga-performance.example", "http://localhost:3000", "https://x.trycloudflare.com", "https://x.vercel.app"]) {
      expect(() => readSiteBuildConfig({ SITE_URL }, production), String(SITE_URL)).toThrow(/SITE_URL/);
    }
    expect(readSiteBuildConfig({ SITE_URL: url }, production).siteUrl).toBe(url);
  });

  it("is indexable by default in production only, and never on a staging server that says so", () => {
    expect(readSiteBuildConfig({ SITE_URL: url }, production).indexable).toBe(true);
    expect(readSiteBuildConfig({ SITE_URL: url, SITE_INDEXABLE: "" }, production).indexable).toBe(true);
    expect(readSiteBuildConfig({ SITE_URL: url, SITE_INDEXABLE: "false" }, production).indexable).toBe(false);
    expect(readSiteBuildConfig({ SITE_URL: "http://localhost:3000" }, { production: false }).indexable).toBe(false);
    expect(() => readSiteBuildConfig({ SITE_URL: url, SITE_INDEXABLE: "non" }, production)).toThrow(/SITE_INDEXABLE/);
  });

  it("refuses an unknown analytics provider, or GA4 without its id", () => {
    expect(() => readSiteBuildConfig({ SITE_URL: url, ANALYTICS_PROVIDER: "matomo" }, production)).toThrow(/ANALYTICS_PROVIDER/);
    expect(() => readSiteBuildConfig({ SITE_URL: url, ANALYTICS_PROVIDER: "ga4" }, production)).toThrow(/GA4_ID/);
    expect(readSiteBuildConfig({ SITE_URL: url, ANALYTICS_PROVIDER: "plausible" }, production).analytics.plausibleDomain).toBe("mangaperformance.com");
  });

  it("opens the content policy to the chosen provider only", () => {
    expect(analyticsCsp("")).toEqual({ script: [], connect: [], img: [] });
    expect(JSON.stringify(analyticsCsp("plausible"))).not.toContain("google");
    expect(JSON.stringify(analyticsCsp("ga4"))).not.toContain("plausible");
  });

  it("keeps the private areas and the API out of the index, or the whole site when it is not indexable", () => {
    expect(robotsHeaders(true).map((h) => h.source)).toEqual(["/admin/:path*", "/espace-client/:path*", "/api/:path*"]);
    expect(robotsHeaders(false).map((h) => h.source)).toEqual(["/:path*"]);
    for (const h of [...robotsHeaders(true), ...robotsHeaders(false)]) expect(h.headers).toEqual([{ key: "X-Robots-Tag", value: "noindex, nofollow" }]);
  });
});

describe("sitemap and robots", () => {
  const entries = async () => (await import("@/app/sitemap")).default();

  it("lists absolute addresses on SITE_URL only, each with a date, without duplicates", async () => {
    published.posts = [{ slug: "mon-article", publishedAt: "2026-02-01T00:00:00.000Z", updatedAt: "2026-03-01T00:00:00.000Z" }];
    published.references = [{}];
    published.drafts = true;
    const list = await entries();
    expect(list).toHaveLength(Object.keys(PAGE_SEO).length + 1);
    for (const e of list) {
      expect(new URL(e.url).origin).toBe(SITE_URL);
      expect(e.url).not.toMatch(/.\/$/);
      expect(Number.isNaN(Date.parse(String(e.lastModified))), e.url).toBe(false);
    }
    expect(new Set(list.map((e) => e.url)).size).toBe(list.length);
    expect(list.find((e) => e.url.endsWith("/blog/mon-article"))!.lastModified).toBe("2026-03-01T00:00:00.000Z");
  });

  it("leaves out the empty pages, the private areas and the retired demo", async () => {
    const paths = (await entries()).map((e) => new URL(e.url).pathname);
    for (const path of ["/blog", "/references", "/demo", "/services/audit-controle-interne"]) expect(paths).not.toContain(path);
    expect(paths.filter((p) => /^\/(admin|espace-client|api)/.test(p))).toEqual([]);
    published.references = [{}];
    expect((await entries()).map((e) => new URL(e.url).pathname)).toContain("/references");
  });

  it("announces the sitemap, and closes everything when the site is not indexable", async () => {
    const robots = async () => (await import("@/app/robots")).default();
    expect(await robots()).toEqual({ rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/espace-client", "/api"] }, sitemap: `${SITE_URL}/sitemap.xml` });
    vi.stubEnv("NEXT_PUBLIC_SITE_INDEXABLE", "false");
    vi.resetModules();
    try {
      expect(await robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});

describe("page metadata", () => {
  // Wordings imposed by the brief, a little longer than the 60 characters it asks for.
  const IMPOSED = ["/", "/a-propos", "/services", "/services/tresorerie", "/services/maitrise-des-couts"];

  it("gives every page its own title and description, within the lengths search engines display", () => {
    const pages = Object.entries(PAGE_SEO);
    expect(new Set(pages.map(([, p]) => p.title)).size).toBe(pages.length);
    expect(new Set(pages.map(([, p]) => p.description)).size).toBe(pages.length);
    for (const [path, p] of pages) {
      expect(fullTitle(p.title).length, path).toBeGreaterThanOrEqual(50);
      expect(fullTitle(p.title).length, path).toBeLessThanOrEqual(IMPOSED.includes(path) ? 68 : 60);
      expect(p.description.length, path).toBeGreaterThanOrEqual(140);
      expect(p.description.length, path).toBeLessThanOrEqual(160);
    }
  });

  it("declares an absolute canonical address and a share image on every page", () => {
    for (const path of Object.keys(PAGE_SEO)) {
      const meta = pageMetadata(path);
      expect(meta.alternates?.canonical).toBe(absoluteUrl(path));
      expect(meta.openGraph).toMatchObject({ url: absoluteUrl(path), images: [{ url: "/opengraph-image", width: 1200, height: 630 }] });
      expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
      expect(meta.robots).toBeUndefined();
    }
    expect(absoluteUrl("/")).toBe(SITE_URL);
    expect(absoluteUrl("/services/")).toBe(`${SITE_URL}/services`);
    expect(buildMetadata({ path: "/blog/a", title: "A", description: "d", type: "article", image: "https://cdn.test/a.png" }).openGraph).toMatchObject({ type: "article", images: [{ url: "https://cdn.test/a.png" }] });
  });
});

describe("structured data", () => {
  const identity = { ...defaultIdentity(), name: "Cabinet", address: "Cocody, Abidjan, Côte d'Ivoire", phone: "+225 01", ownerName: "Nom", ownerTitle: "Consultant", socialLinks: [{ label: "LinkedIn", href: "https://linkedin.com/x" }] };

  it("describes the firm and the consultant from the settings", () => {
    expect(organizationJsonLd(identity)).toMatchObject({
      "@type": "ProfessionalService",
      name: "Cabinet",
      url: SITE_URL,
      telephone: "+225 01",
      address: { streetAddress: "Cocody", addressLocality: "Abidjan", addressCountry: "CI" },
      founder: { "@type": "Person", name: "Nom" },
      sameAs: ["https://linkedin.com/x"],
    });
    expect(personJsonLd(identity)).toMatchObject({ "@type": "Person", name: "Nom", jobTitle: "Consultant", worksFor: { name: "Cabinet" } });
  });

  it("declares nothing for what is left empty", () => {
    const bare = { name: "Cabinet", address: "Abidjan, Côte d'Ivoire", socialLinks: [] };
    const data = organizationJsonLd(bare);
    for (const key of ["telephone", "email", "founder", "sameAs"]) expect(data).not.toHaveProperty(key);
    expect(data.address).not.toHaveProperty("streetAddress");
    expect(personJsonLd(bare)).toBeNull();
  });

  it("adds an FAQ to a service only when one was written", () => {
    expect(serviceJsonLd(services[0]!, identity, []).map((d) => d["@type"])).toEqual(["Service"]);
    expect(serviceJsonLd(services[0]!, identity, [{ question: "Q ?", answer: "R." }]).map((d) => d["@type"])).toEqual(["Service", "FAQPage"]);
  });

  it("describes an article with its own cover, or the share image of the site", () => {
    const post = { id: "a", slug: "x", title: "Titre", excerpt: "Extrait", category: "data" as const, content: "", status: "publie" as const, publishedAt: "2026-02-01T00:00:00.000Z", updatedAt: "2026-03-01T00:00:00.000Z", seo: {} };
    expect(articleJsonLd(post, identity)).toMatchObject({ "@type": "Article", headline: "Titre", description: "Extrait", url: `${SITE_URL}/blog/x`, image: `${SITE_URL}/opengraph-image`, datePublished: post.publishedAt, dateModified: post.updatedAt, author: { "@type": "Person", name: "Nom" } });
    expect(articleJsonLd({ ...post, coverImage: "https://cdn.test/a.png", seo: { metaDescription: "Pour Google" } }, identity)).toMatchObject({ image: "https://cdn.test/a.png", description: "Pour Google" });
  });

  it("builds the breadcrumb from the address", () => {
    expect(breadcrumbJsonLd("/services/tresorerie").itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Accueil", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Services", item: `${SITE_URL}/services` },
      { "@type": "ListItem", position: 3, name: "Pilotage de la trésorerie", item: `${SITE_URL}/services/tresorerie` },
    ]);
    expect(breadcrumbJsonLd("/blog/x", "Mon article").itemListElement).toContainEqual({ "@type": "ListItem", position: 3, name: "Mon article", item: `${SITE_URL}/blog/x` });
  });
});

describe("audience measurement", () => {
  it("recognises the conversion links, and nothing else", () => {
    expect(eventOfLink({ href: "https://wa.me/2250700000000?text=x" })).toBe("whatsapp_click");
    expect(eventOfLink({ href: "tel:+2250700000000" })).toBe("phone_click");
    expect(eventOfLink({ href: `${SITE_URL}/contact`, analytics: "appointment" })).toBe("appointment_click");
    expect(eventOfLink({ href: `${SITE_URL}/contact`, analytics: "diagnostic" })).toBe("diagnostic_click");
    // Sharing an article on WhatsApp is not a contact.
    expect(eventOfLink({ href: "https://wa.me/?text=article" })).toBeNull();
    expect(eventOfLink({ href: `${SITE_URL}/services` })).toBeNull();
  });

  it("remembers the choice, and treats a blocked storage as no consent", () => {
    const data = new Map<string, string>();
    const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    expect(readConsent(store)).toBeNull();
    for (const choice of ["granted", "denied"] satisfies Consent[]) {
      saveConsent(store, choice);
      expect(readConsent(store)).toBe(choice);
    }
    const blocked = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
    expect(readConsent(blocked)).toBeNull();
    expect(() => saveConsent(blocked, "granted")).not.toThrow();
    expect(analyticsCookies("_ga=1; _ga_ABC=2; session=3; _gallery=4")).toEqual(["_ga", "_ga_ABC"]);
  });
});

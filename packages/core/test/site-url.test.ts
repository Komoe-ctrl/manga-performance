import { describe, expect, it } from "vitest";
import { parseSiteUrl, productionSiteUrlIssue } from "../src/site-url";

const production = { production: true };

describe("SITE_URL", () => {
  it("keeps the origin only, whatever the trailing slash", () => {
    expect(parseSiteUrl("https://mangaperformance.com", production)).toBe("https://mangaperformance.com");
    expect(parseSiteUrl(" https://mangaperformance.com/ ", production)).toBe("https://mangaperformance.com");
  });

  it("refuses a missing or malformed address, in every environment", () => {
    for (const value of [undefined, "", "   ", "mangaperformance.com", "ftp://mangaperformance.com", "https://mangaperformance.com/site", "https://mangaperformance.com/?a=1"]) {
      expect(() => parseSiteUrl(value, { production: false }), String(value)).toThrow(/SITE_URL/);
    }
  });

  it("refuses fake, local and temporary addresses in production only", () => {
    for (const value of ["https://www.manga-performance.example", "https://localhost:3000", "https://127.0.0.1", "https://abc.trycloudflare.com", "https://site.vercel.app", "http://mangaperformance.com"]) {
      expect(() => parseSiteUrl(value, production), value).toThrow(/SITE_URL/);
      expect(() => parseSiteUrl(value, { production: false }), value).not.toThrow();
      expect(productionSiteUrlIssue(value)).not.toBeNull();
    }
  });
});

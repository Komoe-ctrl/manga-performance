import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

describe("production entry point", () => {
  const caddyfile = readFileSync(resolve(import.meta.dirname, "../../../infra/Caddyfile"), "utf8");
  const compose = readFileSync(resolve(import.meta.dirname, "../../../infra/docker-compose.yml"), "utf8");

  it("forces HTTPS for a year (HSTS) and hides the internal API", () => {
    expect(Number(caddyfile.match(/Strict-Transport-Security "max-age=(\d+); includeSubDomains"/)?.[1])).toBeGreaterThanOrEqual(31_536_000);
    expect(caddyfile).toContain("respond @internal 404");
  });

  it("keeps the client space closed and the consultant's 2FA mandatory unless the server says otherwise", () => {
    expect(compose).toContain("CLIENT_PORTAL_ENABLED: ${CLIENT_PORTAL_ENABLED:-false}");
    expect(compose).toContain("REQUIRE_ADMIN_2FA: ${REQUIRE_ADMIN_2FA:-true}");
  });

  it("does not announce the framework", () => expect(nextConfig.poweredByHeader).toBe(false));
});

describe("security headers", async () => {
  const rules = await nextConfig.headers!();
  const headers = Object.fromEntries(rules[0]!.headers.map((h) => [h.key, h.value]));

  it("applies to every route", () => {
    expect(rules[0]!.source).toBe("/:path*");
    // The other rules only deal with indexing: none may replace a security header.
    for (const rule of rules.slice(1)) expect(rule.headers.map((h) => h.key)).toEqual(["X-Robots-Tag"]);
  });

  it("forbids framing and sniffing", () => {
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
  });

  it("sets referrer and permissions policies", () => {
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["Permissions-Policy"]).toContain("camera=()");
  });

  it("ships a strict CSP", () => {
    const csp = headers["Content-Security-Policy"]!;
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
  });
});

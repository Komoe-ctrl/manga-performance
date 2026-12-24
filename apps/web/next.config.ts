import { resolve } from "node:path";
import type { NextConfig } from "next";
import { analyticsCsp, readSiteBuildConfig, robotsHeaders } from "./src/lib/seo/build-config";

// The repository-level .env is the single source of configuration. Next.js only
// reads the app directory, so load the root file here (existing variables win).
try {
  process.loadEnvFile(resolve(process.cwd(), "../../.env"));
} catch {
  // No .env file (CI, production): variables come from the real environment.
}

const isDev = process.env.NODE_ENV !== "production";
// Stops a production build whose SITE_URL is missing or fake (docs/seo.md).
const site = readSiteBuildConfig(process.env, { production: !isDev });
const analytics = analyticsCsp(site.analytics.provider);
const list = (origins: string[]) => origins.map((origin) => ` ${origin}`).join("");
// Browsers upload files straight to private storage with presigned URLs (spec, section 5).
const s3Origin = process.env.S3_ENDPOINT ? new URL(process.env.S3_ENDPOINT).origin : "";
// Blog covers are public images served from the bucket (or its public domain).
const publicFilesOrigin = process.env.S3_PUBLIC_URL ? new URL(process.env.S3_PUBLIC_URL).origin : "";

// Content-Security-Policy (spec, section 5). Next.js inlines its bootstrap scripts, so
// `script-src` keeps 'unsafe-inline' until nonces are adopted (they would force every
// page to render dynamically, which conflicts with the static marketing pages).
// Cloudflare Turnstile is allowed for the public forms; the S3 public prefix is added with the blog step.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com${list(analytics.script)}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${s3Origin ? ` ${s3Origin}` : ""}${publicFilesOrigin && publicFilesOrigin !== s3Origin ? ` ${publicFilesOrigin}` : ""}${list(analytics.img)}`,
  "font-src 'self' data:",
  `connect-src 'self' https://challenges.cloudflare.com${s3Origin ? ` ${s3Origin}` : ""}${list(analytics.connect)}${isDev ? " ws: wss:" : ""}`,
  "frame-src https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

// HSTS is set by Caddy in production (spec, section 5).
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
];

const nextConfig: NextConfig = {
  // Do not advertise the framework in every answer.
  poweredByHeader: false,
  // Dev only: lets other machines on the local network (phones, colleagues, a client) load the dev
  // assets and hydrate the pages. Without it the client-side screens (admin, client space) stay on "Chargement…".
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
  // The e2e run builds in its own folder so it never fights a dev server for `.next`.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  images: { formats: ["image/avif", "image/webp"] },
  // `DATA_SOURCE=mock|db`, readable by client components (see lib/services/data-source.ts).
  env: {
    NEXT_PUBLIC_DATA_SOURCE: process.env.DATA_SOURCE === "db" ? "db" : "mock",
    NEXT_PUBLIC_SITE_URL: site.siteUrl,
    NEXT_PUBLIC_SITE_INDEXABLE: String(site.indexable),
    // Day only: the build loads this file in several processes, which must agree on the value.
    NEXT_PUBLIC_BUILD_DATE: new Date().toISOString().slice(0, 10),
    NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: site.googleSiteVerification,
    NEXT_PUBLIC_ANALYTICS_PROVIDER: site.analytics.provider,
    NEXT_PUBLIC_PLAUSIBLE_DOMAIN: site.analytics.plausibleDomain,
    NEXT_PUBLIC_GA4_ID: site.analytics.ga4Id,
    // Double authentification obligatoire pour le consultant, sauf `REQUIRE_ADMIN_2FA=false` (voir lib/auth/two-factor-policy.ts).
    NEXT_PUBLIC_REQUIRE_ADMIN_2FA: process.env.REQUIRE_ADMIN_2FA === "false" ? "false" : "true",
    // Espace client ouvert, sauf `CLIENT_PORTAL_ENABLED=false` (voir lib/client-portal.ts).
    NEXT_PUBLIC_CLIENT_PORTAL_ENABLED: process.env.CLIENT_PORTAL_ENABLED === "false" ? "false" : "true",
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }, ...robotsHeaders(site.indexable)];
  },
  transpilePackages: ["@manga/core", "@manga/db", "@manga/emails", "@manga/validation"],
  serverExternalPackages: ["@node-rs/argon2", "pg", "pg-boss", "@react-pdf/renderer", "exceljs"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

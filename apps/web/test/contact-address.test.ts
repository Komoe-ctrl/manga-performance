import { readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/** Second audit, 2.2: the contact address comes from the settings only, never from the code. */
const ROOT = resolve(import.meta.dirname, "../../..");
const SKIP = new Set(["node_modules", "generated", "test", "__pycache__"]);
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    SKIP.has(entry.name) || (entry.isDirectory() && entry.name.startsWith(".")) ? [] : entry.isDirectory() ? files(join(dir, entry.name)) : /\.(tsx?|mjs|py|ya?ml|sql|sh|json|example)$|Caddyfile/.test(entry.name) ? [join(dir, entry.name)] : [],
  );
const sources = [
  ...["apps/web/src", "apps/worker/src", "apps/scraper", "infra", "packages/core/src", "packages/db/src", "packages/db/prisma", "packages/emails/src", "packages/validation/src"].flatMap((dir) => files(join(ROOT, dir))),
  join(ROOT, ".env.example"),
];

describe("no email address in the code", () => {
  it("scans the application", () => expect(sources.length).toBeGreaterThan(200));

  it("never contains a personal or firm address", () => {
    const found = sources.flatMap((path) =>
      [...readFileSync(path, "utf8").matchAll(/hotmail\.com|[\w.+-]+@(gmail|outlook|yahoo|mangaperformance)\.\w+/gi)]
        // A comment of .env.example names the planned address.
        .filter((m) => !(path.endsWith(".env.example") && m[0] === "contact@mangaperformance.com"))
        .map((m) => `${relative(ROOT, path)}: ${m[0]}`),
    );
    expect(found).toEqual([]);
  });
});

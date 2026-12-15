import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Recette C4: what a client reads about their file never uses an internal term (no sheet name, no « archive », no
 * « signature »…). The messages are the French sentences passed to the checks; the codes stay technical.
 */
const SRC = resolve(import.meta.dirname, "../src/collection");
const FORBIDDEN = /_meta|archive|annuaire|zip|\bhmac\b|signature|jeton|feuille technique|décompress|macro-?commande|\bocr\b/i;

const messagesOf = (file: string) =>
  readFileSync(resolve(SRC, file), "utf8")
    .split("\n")
    .filter((line) => /\b(fail|issue|fileIssue|WorkbookGuardError)\(/.test(line) || /message:/.test(line))
    .flatMap((line) => [...line.matchAll(/["`]([^"`]{25,})["`]/g)].map((m) => m[1]!))
    .filter((text) => /\s/.test(text) && /[a-zé]/.test(text));

describe("messages shown to clients about their file", () => {
  for (const file of ["archive.ts", "meta.ts", "workbook-reader.ts", "workbook-check.ts"]) {
    it(`${file} uses plain words`, () => {
      const messages = messagesOf(file);
      expect(messages.length, `no message found in ${file}`).toBeGreaterThan(0);
      for (const message of messages) expect(message, `internal term in « ${message} »`).not.toMatch(FORBIDDEN);
    });
  }

  it("tells the client what to do when the file does not come from the platform's template", () => {
    const meta = readFileSync(resolve(SRC, "meta.ts"), "utf8");
    expect(meta).toContain("Ce fichier n'a pas été créé à partir du modèle téléchargé sur la plateforme. Il a été contrôlé, mais téléchargez de préférence le modèle officiel.");
  });
});

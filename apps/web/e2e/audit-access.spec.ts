import { execSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import type { AuditAccess } from "../src/server/auth/audit-accounts";
import { appEnv } from "./support/env";
import { totp } from "./support/totp";

const SHOTS = process.env.PROOF_SHOTS;
const WIDTHS = [360, 390, 768, 1280, 1536];
const run = <T>(command: "create" | "revoke"): T =>
  JSON.parse(execSync(`npx --no-install tsx e2e/support/audit-access.ts ${command}`, { cwd: resolve(__dirname, ".."), env: { ...process.env, ...appEnv } as NodeJS.ProcessEnv, encoding: "utf8" }).trim().split("\n").at(-1)!) as T;

const REFUSED = /cette action est refusée et inscrite au journal/;
const SCREENS = ["/admin", "/admin/prospects", "/admin/relances", "/admin/clients", "/admin/collecte", "/admin/collecte/entites", "/admin/factures", "/admin/sequences", "/admin/newsletter", "/admin/blog", "/admin/references", "/admin/scraper", "/admin/parametres", "/admin/journal"];

async function signIn(page: Page, path: string, { email, password }: { email: string; password: string }) {
  await page.goto(path);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.addStyleTag({ content: "nextjs-portal { display: none }" });
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

/** Lot 4 of the second audit: what the auditor sees and is refused, from the first sign-in to the revocation. */
test("an auditor enrols 2FA, reads every screen, changes and exports nothing, then loses access", async ({ browser, page: consultant }) => {
  test.setTimeout(300_000);
  const access = run<AuditAccess>("create");
  const context = await browser.newContext({ storageState: undefined, locale: "fr-FR" });
  const page = await context.newPage();

  await signIn(page, "/admin/connexion", access.admin);
  await expect(page).toHaveURL(/\/admin\/securite/);
  await expect(page.getByText("La double authentification est obligatoire")).toBeVisible();
  // The back-office stays closed until then, whatever the address typed.
  await page.goto("/admin/prospects");
  await expect(page).toHaveURL(/\/admin\/connexion/);
  await page.goto("/admin/securite");
  await page.locator("#setup-password").fill(access.admin.password);
  await page.getByRole("button", { name: "Continuer" }).click();
  const secret = (await page.locator("code").first().innerText()).trim();
  await page.getByLabel("Code à 6 chiffres").fill(totp(secret));
  await page.getByRole("button", { name: /Activer/ }).click();
  await expect(page).toHaveURL(/\/admin$/);
  const notice = page.getByRole("note").filter({ hasText: "Compte d'audit temporaire, en lecture seule" });
  await expect(notice).toBeVisible();

  // Every screen opens without asking for anything the account may not do.
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
  for (const path of SCREENS) {
    await page.goto(path);
    await expect(notice, path).toBeVisible();
    await expect(page.locator("main h1").first(), path).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expect(page.getByText(/refusée|Une erreur est survenue|Accès refusé/), path).toHaveCount(0);
  }
  expect(errors).toEqual([]);

  await page.goto("/admin/clients");
  await expect(page.getByText(access.clientName).locator("visible=true").first()).toBeVisible();
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}px`).toBeLessThanOrEqual(0);
    await shot(page, `admin-lecture-seule-${width}`);
  }

  // A change is refused with a clear message; exports are refused too.
  await page.goto("/admin/parametres");
  await page.waitForLoadState("networkidle");
  const field = page.locator("main form input:not([type=checkbox]):not([type=hidden])").first();
  await field.fill("Modifié par l'auditeur");
  await page.getByRole("button", { name: /Enregistrer/ }).first().click();
  await expect(page.getByText(REFUSED).first()).toBeVisible();
  if (SHOTS) await page.waitForTimeout(600); // the message slides in
  await shot(page, "modification-refusee");
  for (const url of ["/api/exports/prospects?format=xlsx", "/api/exports/invoices?format=pdf", "/api/collection/export?templateId=hotel_mensuel&from=2026-01"]) {
    expect((await page.request.get(url)).status(), url).toBe(403);
  }
  await page.goto("/admin/securite");
  await expect(page.getByText("ses réglages ne se modifient pas")).toBeVisible();
  await expect(page.getByRole("button", { name: /codes|téléphone|Désactiver|Activer|appareils/ })).toHaveCount(0);

  // The fictitious client opens its own space: entities, deposits, deliverable and messages.
  const portalContext = await browser.newContext({ storageState: undefined, locale: "fr-FR" });
  const portal = await portalContext.newPage();
  await signIn(portal, "/espace-client/connexion", access.client);
  await expect(portal).toHaveURL(/\/espace-client$/);
  await expect(portal.getByText("Rapport fictif de démonstration").first()).toBeVisible();
  await shot(portal, "client-fictif-livrables");
  await portal.goto("/espace-client/collecte");
  await expect(portal.getByText("Hôtel fictif Alpha").locator("visible=true").first()).toBeVisible();
  // The worker has checked both deposits: the second hotel sells more nights than it has rooms.
  await expect(async () => {
    await portal.reload();
    await expect(portal.getByText(/9\s999 est supérieur/).locator("visible=true").first()).toBeVisible({ timeout: 4_000 });
  }).toPass({ timeout: 60_000 });
  await shot(portal, "client-fictif-collecte");
  await portal.goto("/espace-client/messages");
  await expect(portal.getByText("Message fictif : bien reçu, merci.")).toBeVisible();

  // The consultant finds all of it in the log.
  await consultant.goto("/admin/journal");
  await consultant.getByRole("combobox").first().selectOption({ label: "Audit externe" });
  await consultant.getByRole("button", { name: "Filtrer" }).click();
  await expect(consultant.getByText("Connexion réussie")).toHaveCount(0);
  await expect(consultant.getByText("export prospects").locator("visible=true").first()).toBeVisible();
  await expect(consultant.getByText("Consultation par l'auditeur").locator("visible=true").first()).toBeVisible();
  await expect(consultant.getByText("Action refusée à l'auditeur").locator("visible=true").first()).toBeVisible();
  await expect(consultant.getByRole("note").filter({ hasText: "Compte d'audit" })).toHaveCount(0);
  await shot(consultant, "journal-audit");

  // Revoked: open sessions are closed at once, and the passwords no longer work.
  expect(run<{ accounts: number }>("revoke").accounts).toBe(2);
  await page.goto("/admin/prospects");
  await expect(page).toHaveURL(/\/admin\/connexion/);
  await signIn(page, "/admin/connexion", access.admin);
  await expect(page.getByText("Accès désactivé")).toBeVisible();
  await signIn(portal, "/espace-client/connexion", access.client);
  await expect(portal.getByText("Accès désactivé")).toBeVisible();
  await consultant.goto("/admin/clients");
  await expect(consultant.locator("main h1").first()).toBeVisible();
  await expect(consultant.getByText(access.clientName)).toHaveCount(0);
  await context.close();
  await portalContext.close();
});

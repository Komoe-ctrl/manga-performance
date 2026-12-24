import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { convertToClient, sendLead } from "./support/crm";
import { ADMIN_EMAIL, ADMIN_PASSWORD, PASSWORD_FOR_CLIENT } from "./support/env";
import { firstUrl, waitForEmail } from "./support/mailbox";

/** Second audit, lot 1: what each person sees on the sign-in and security screens. */
const visitor = { storageState: { cookies: [], origins: [] }, locale: "fr-FR" };
const ADMIN_NOTICE = "Accès strictement réservé au consultant et aux administrateurs habilités.";
const CLIENT_NOTICE = "Accès réservé aux clients de MANGA PERFORMANCE. Connexion sécurisée (HTTPS).";

async function signIn(page: Page, path: string, email: string, password: string) {
  await page.goto(path);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

test("each sign-in screen carries its own notice, and no demo credentials", async ({ browser }) => {
  const context = await browser.newContext(visitor);
  const page = await context.newPage();
  for (const [path, own, other] of [["/admin/connexion", ADMIN_NOTICE, CLIENT_NOTICE], ["/espace-client/connexion", CLIENT_NOTICE, ADMIN_NOTICE]] as const) {
    await page.goto(path);
    await expect(page.getByText(own, { exact: true })).toBeVisible();
    await expect(page.getByText(other, { exact: true })).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/connexion chiffrée|démonstration|maquette/i);
    await expect(page.getByLabel("Email")).toHaveValue("");
    await expect(page.getByLabel("Mot de passe", { exact: true })).toHaveValue("");
  }
  await context.close();
});

test("the consultant has a forgotten-password page, which answers the same for any address", async ({ browser }) => {
  const context = await browser.newContext({ ...visitor, extraHTTPHeaders: { "x-forwarded-for": "203.0.113.40" } });
  const page = await context.newPage();
  await page.goto("/admin/connexion");
  await page.getByRole("link", { name: "Mot de passe oublié ?" }).click();
  await expect(page).toHaveURL(/\/admin\/mot-de-passe-oublie$/);
  // By role: the previous page stays in the document, hidden, and has an email field too.
  await page.getByRole("textbox", { name: "Email" }).fill("personne@example.com");
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.getByRole("status")).toContainText("Si un compte existe pour cette adresse");
  await context.close();
});

test("a lost phone: the consultant signs in with a backup code, and the activity log shows it", async ({ browser }) => {
  const { backupCodes } = JSON.parse(readFileSync(resolve(__dirname, ".state/admin-2fa.json"), "utf8")) as { backupCodes: string[] };
  const context = await browser.newContext({ ...visitor, extraHTTPHeaders: { "x-forwarded-for": "203.0.113.41" } });
  const page = await context.newPage();
  await signIn(page, "/admin/connexion", ADMIN_EMAIL, ADMIN_PASSWORD);
  await page.getByLabel("Code de l'application d'authentification").fill(backupCodes[0]!);
  await page.getByRole("button", { name: "Valider le code" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await page.goto("/admin/journal");
  await page.getByLabel("Rubrique").selectOption("acces");
  await page.getByRole("button", { name: "Filtrer" }).click();
  const row = page.getByRole("row").filter({ hasText: "203.0.113.41" }).first();
  await expect(row).toContainText("code de secours");
  // Read-only: nothing on the page can change or delete an entry.
  await expect(page.getByRole("main").getByRole("button", { name: /supprimer|modifier/i })).toHaveCount(0);
  await context.close();
});

test("a client sees the security page and signs out of every device at once", async ({ browser, page, request }) => {
  const COMPANY = "Client Securite";
  const EMAIL = "client.securite@example.com";
  await sendLead(request, { name: COMPANY, email: EMAIL });
  await convertToClient(page, COMPANY);
  const phone = await browser.newContext(visitor);
  const laptop = await browser.newContext(visitor);
  const [onPhone, onLaptop] = [await phone.newPage(), await laptop.newPage()];
  await onPhone.goto(firstUrl(await waitForEmail(EMAIL, "/invitation?token="), /https?:\/\/\S+\/invitation\?token=\S+/));
  await onPhone.getByLabel("Nouveau mot de passe").fill(PASSWORD_FOR_CLIENT);
  await onPhone.getByLabel("Confirmer le mot de passe").fill(PASSWORD_FOR_CLIENT);
  await onPhone.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await expect(onPhone.getByRole("link", { name: "Espace client" })).toBeVisible();
  for (const device of [onPhone, onLaptop]) {
    await signIn(device, "/espace-client/connexion", EMAIL, PASSWORD_FOR_CLIENT);
    await expect(device).toHaveURL(/\/espace-client$/);
  }

  await onLaptop.goto("/espace-client/securite");
  await expect(onLaptop.getByText("La double authentification est facultative")).toBeVisible();
  onLaptop.on("dialog", (dialog) => dialog.accept());
  await onLaptop.getByRole("button", { name: "Se déconnecter de tous les appareils" }).click();
  await expect(onLaptop).toHaveURL(/\/espace-client\/connexion$/);
  await onPhone.goto("/espace-client/messages");
  await expect(onPhone).toHaveURL(/\/espace-client\/connexion$/);
  await phone.close();
  await laptop.close();
});

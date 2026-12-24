import { expect, test, type Page } from "@playwright/test";
import pg from "pg";
import { signToken } from "@manga/core";
import { convertToClient, sendLead } from "./support/crm";
import { ADMIN_EMAIL, BASE_URL, DATABASE_URL, PASSWORD_FOR_CLIENT, appEnv } from "./support/env";
import { firstUrl, waitForEmail } from "./support/mailbox";

/** Pre-launch acceptance, commercial journey (docs/recette/RECETTE_PRELANCEMENT.md). The visitor has no session. */
const visitor = { storageState: { cookies: [], origins: [] }, locale: "fr-FR" };

/** Replaces the Turnstile widget. The token comes late on purpose: a quick visitor must not be refused. */
async function stubTurnstile(page: Page, delayMs = 1500) {
  let loads = 0;
  await page.route("**/turnstile/v0/api.js*", (route) => {
    loads++;
    return route.fulfill({
      contentType: "application/javascript",
      body: `window.turnstile={render:(el,o)=>{setTimeout(()=>o.callback("e2e-token"),${delayMs});return "w1"},reset(){},remove(){}};`,
    });
  });
  return () => loads;
}
const hydrated = (page: Page) => page.waitForFunction(() => Object.keys(document.querySelector("form") ?? {}).some((k) => k.startsWith("__react")));

async function query<T extends pg.QueryResultRow>(sql: string, values: unknown[]): Promise<T[]> {
  const db = new pg.Client({ connectionString: DATABASE_URL });
  await db.connect();
  try {
    return (await db.query<T>(sql, values)).rows;
  } finally {
    await db.end();
  }
}

test("contact form: one click sends the message, stores the prospect and emails the consultant", async ({ browser }) => {
  const context = await browser.newContext({ ...visitor, extraHTTPHeaders: { "x-forwarded-for": "203.0.113.10" } });
  const page = await context.newPage();
  await stubTurnstile(page);
  await page.goto("/contact");
  await hydrated(page);
  await page.getByLabel("Nom *").fill("Visiteur Recette");
  await page.getByLabel("Email *").fill("visiteur.recette@example.com");
  await page.getByLabel("Secteur *").selectOption("Hôtellerie");
  await page.getByLabel("Message *").fill("Message de recette, assez long pour être accepté.");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Envoyer", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Votre message a été envoyé");
  await context.close();

  expect(await query('SELECT id FROM "Prospect" WHERE email = $1 AND "consentAt" IS NOT NULL', ["visiteur.recette@example.com"])).toHaveLength(1);
  await waitForEmail(ADMIN_EMAIL, "Visiteur Recette");
  const receipt = await waitForEmail("visiteur.recette@example.com", "24 h ouvrées");
  expect(receipt).toContain("Reply-To: adresse-initiale@example.com");
  expect(receipt).not.toContain("assez long pour être accepté");
  // Both emails are traced, on the file of the prospect.
  const outcomes = () => query<{ template: string }>(`SELECT a.diff->>'template' AS template FROM "AuditLog" a JOIN "Prospect" p ON p.id = a."entityId" WHERE p.email = $1 AND a.action = 'email.sent' ORDER BY 1`, ["visiteur.recette@example.com"]);
  await expect.poll(outcomes).toEqual([{ template: "lead-acknowledgement" }, { template: "new-lead" }]);
});

test("contact form: when the server cannot store the request, the visitor is never told it was sent", async ({ browser }) => {
  const context = await browser.newContext(visitor);
  const page = await context.newPage();
  await stubTurnstile(page, 0);
  await page.route("**/api/leads", (route) => route.fulfill({ status: 500, json: { ok: false, error: "Une erreur est survenue. Réessayez plus tard." } }));
  await page.goto("/contact");
  await hydrated(page);
  await page.getByLabel("Nom *").fill("Visiteur Panne");
  await page.getByLabel("Email *").fill("panne.recette@example.com");
  await page.getByLabel("Secteur *").selectOption("Hôtellerie");
  await page.getByLabel("Message *").fill("Message qui ne peut pas être enregistré.");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Envoyer", exact: true }).click();
  await expect(page.getByText("Une erreur est survenue. Réessayez plus tard.")).toBeVisible();
  await expect(page.getByText("Votre message a été envoyé")).toHaveCount(0);
  await expect(page.getByLabel("Message *")).toHaveValue("Message qui ne peut pas être enregistré.");
  await context.close();
});

test("the dashboard lists what the firm must still provide, and an email that never left", async ({ page }) => {
  await page.goto("/admin");
  const alerts = page.getByRole("region", { name: "Alertes" });
  await expect(alerts).toContainText("Mentions légales incomplètes");
  await expect(alerts).toContainText("Politique de confidentialité à valider");
  await expect(alerts).not.toContainText("n'a pas pu être envoyé");
  await query(`INSERT INTO "AuditLog" (id, action, entity, "entityId", diff) VALUES ('e2e-email-failed', 'email.failed', 'Prospect', 'p-e2e', '{"template":"new-lead","reason":"unreachable"}') RETURNING id`, []);
  await page.reload();
  await expect(alerts).toContainText("Un email n'a pas pu être envoyé");
  await page.goto("/admin/journal");
  await page.getByLabel("Rubrique").selectOption("emails");
  await page.getByRole("button", { name: "Filtrer" }).click();
  await expect(page.getByRole("row").filter({ hasText: "Échec d'envoi" }).first()).toContainText("alerte au consultant · service d'envoi injoignable");
});

test("incomplete contact form: a precise message under each field, the focus on the first error, nothing sent", async ({ browser }) => {
  const context = await browser.newContext(visitor);
  const page = await context.newPage();
  await stubTurnstile(page);
  let sent = 0;
  page.on("request", (r) => { if (r.url().endsWith("/api/leads")) sent++; });
  await page.goto("/contact");
  await hydrated(page);
  await page.getByRole("button", { name: "Envoyer", exact: true }).click();
  for (const [id, message] of [["name", "Nom requis"], ["email", "Email invalide"], ["sector", "Choisissez un secteur"], ["message", "Message trop court"], ["consent", "Le consentement est requis"]] as const) {
    await expect(page.locator(`#${id}-error`)).toContainText(message);
  }
  await expect(page.getByLabel("Nom *")).toBeFocused();
  await expect(page.getByLabel("Nom *")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("Nom *")).toHaveAttribute("aria-describedby", "name-error");

  await page.getByLabel("Nom *").fill("Awa");
  await page.getByLabel("Email *").fill("adresse-sans-arobase");
  await page.getByRole("button", { name: "Envoyer", exact: true }).click();
  await expect(page.locator("#email-error")).toContainText("Email invalide");
  await expect(page.getByLabel("Email *")).toBeFocused();
  expect(sent).toBe(0);
  await context.close();
});

test("every WhatsApp button opens the configured number with a message, and every appointment option works", async ({ browser }) => {
  const context = await browser.newContext(visitor);
  const page = await context.newPage();
  await page.goto("/contact");
  const fab = page.getByRole("link", { name: "Nous écrire sur WhatsApp" });
  const number = new URL((await fab.getAttribute("href"))!).pathname.slice(1);
  expect(number).toMatch(/^225\d{10}$/);

  for (const path of ["/", "/a-propos", "/services", "/services/business-plan-bancable", "/services/tableaux-de-bord-kpi", "/services/tresorerie", "/services/maitrise-des-couts", "/contact"]) {
    await page.goto(path);
    await expect(fab).toBeVisible();
    const links = await page.locator('a[href*="wa.me"]').evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href));
    for (const link of links.map((l) => new URL(l))) {
      expect(link.host).toBe("wa.me");
      expect(link.pathname, path).toBe(`/${number}`);
      expect(link.searchParams.get("text")?.length ?? 0, path).toBeGreaterThan(10);
    }
  }

  const appointment = page.locator("#rendez-vous");
  await expect(appointment.getByRole("link", { name: "Appeler maintenant" })).toHaveAttribute("href", /^tel:\+?\d{8,}$/);
  await expect(appointment.getByRole("link", { name: "Proposer un créneau par email" })).toHaveAttribute("href", /^mailto:[^@\s]+@[^?\s]+\?subject=.+/);
  await page.goto("/");
  await page.locator('main a[href="/contact#rendez-vous"]').first().click();
  await expect(page).toHaveURL(/\/contact#rendez-vous$/);
  await expect(appointment.getByRole("heading", { name: "Prendre rendez-vous" })).toBeInViewport();
  await context.close();
});

test("newsletter: signup, confirmation email, double opt-in, then unsubscribe", async ({ browser }) => {
  const email = "newsletter.recette@example.com";
  const context = await browser.newContext({ ...visitor, extraHTTPHeaders: { "x-forwarded-for": "203.0.113.11" } });
  const page = await context.newPage();
  const loads = await stubTurnstile(page);
  await page.goto("/");
  await hydrated(page);
  expect(loads(), "the anti-spam script must not weigh on the home page").toBe(0);
  await page.getByLabel("Votre email").fill(email);
  await page.getByRole("button", { name: "S'inscrire" }).click();
  await expect(page.getByRole("status")).toContainText("Un email de confirmation vous a été envoyé");
  const state = () => query<{ confirmed: boolean; gone: boolean }>('SELECT "confirmedAt" IS NOT NULL AS confirmed, "unsubscribedAt" IS NOT NULL AS gone FROM "NewsletterSubscriber" WHERE email = $1', [email]);
  expect(await state()).toEqual([{ confirmed: false, gone: false }]);

  await page.goto(firstUrl(await waitForEmail(email, "/api/newsletter/confirm"), /https?:\/\/\S+\/api\/newsletter\/confirm\?\S+/));
  await expect(page).toHaveURL(/\/newsletter\/confirmation/);
  expect(await state()).toEqual([{ confirmed: true, gone: false }]);

  // The signed link found at the bottom of every newsletter.
  const token = signToken("unsub", { email }, appEnv.TRACKING_HMAC_SECRET);
  await page.goto(`/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`);
  await page.getByRole("button").click();
  await expect(page.locator("body")).toContainText(/désinscri/i);
  expect(await state()).toEqual([{ confirmed: true, gone: true }]);
  await context.close();
});

test("client space: closed without a session, open after login, closed again after logout", async ({ browser, page, request }) => {
  const COMPANY = "Client Recette";
  const EMAIL = "client.recette@example.com";
  const context = await browser.newContext(visitor);
  const portal = await context.newPage();
  const PROTECTED = ["/espace-client", "/espace-client/messages", "/espace-client/collecte", "/espace-client/notifications"];
  for (const path of PROTECTED) {
    await portal.goto(path);
    await expect(portal, path).toHaveURL(/\/espace-client\/connexion$/);
  }
  await portal.goto("/admin/prospects");
  await expect(portal).toHaveURL(/\/admin\/connexion$/);
  expect((await portal.request.get("/api/exports/prospects")).status()).toBe(401);

  await sendLead(request, { name: COMPANY, email: EMAIL });
  await convertToClient(page, COMPANY);
  await portal.goto(firstUrl(await waitForEmail(EMAIL, "/invitation?token="), /https?:\/\/\S+\/invitation\?token=\S+/));
  await portal.getByLabel("Nouveau mot de passe").fill(PASSWORD_FOR_CLIENT);
  await portal.getByLabel("Confirmer le mot de passe").fill(PASSWORD_FOR_CLIENT);
  await portal.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await expect(portal.getByRole("link", { name: "Espace client" })).toBeVisible();

  await portal.goto("/espace-client/connexion");
  await portal.getByLabel("Email").fill(EMAIL);
  await portal.getByLabel("Mot de passe", { exact: true }).fill("Mauvais-mot-de-passe-1");
  await portal.getByRole("button", { name: "Se connecter" }).click();
  await expect(portal.locator('form [role="alert"]')).toBeVisible();
  await portal.getByLabel("Mot de passe", { exact: true }).fill(PASSWORD_FOR_CLIENT);
  await portal.getByRole("button", { name: "Se connecter" }).click();
  await expect(portal).toHaveURL(/\/espace-client$/);

  // A client's session opens neither the back-office pages' data nor the exports.
  expect((await portal.request.get("/api/exports/prospects")).status()).toBe(403);

  await portal.getByRole("button", { name: /déconne/i }).first().click();
  await expect(portal).toHaveURL(/\/espace-client\/connexion$/);
  await expect(async () => {
    await portal.goto("/espace-client/messages");
    await expect(portal).toHaveURL(/\/espace-client\/connexion$/, { timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
  await context.close();
});

test("no internal link of the public site is broken or goes through several redirects", async ({ request }) => {
  const seen = new Set<string>();
  const queue = [{ path: "/", from: "start" }];
  const problems: string[] = [];
  while (queue.length > 0) {
    const { path, from } = queue.shift()!;
    if (seen.has(path)) continue;
    seen.add(path);
    let url = `${BASE_URL}${path}`;
    let hops = 0;
    let response = await request.get(url, { maxRedirects: 0, headers: { cookie: "" } });
    while (response.status() >= 300 && response.status() < 400 && hops < 5) {
      hops++;
      url = new URL(response.headers()["location"], url).href;
      response = await request.get(url, { maxRedirects: 0, headers: { cookie: "" } });
    }
    if (response.status() !== 200 || hops > 1) problems.push(`${path} (from ${from}): ${response.status()}, ${hops} redirects`);
    if (!response.headers()["content-type"]?.includes("html")) continue;
    for (const [, href] of (await response.text()).matchAll(/<a[^>]*href="(\/[^"#]*)/g)) queue.push({ path: href, from: path });
  }
  expect(problems).toEqual([]);
  expect(seen.size).toBeGreaterThan(10);
});

test("no button of the public site does nothing, and no link leads nowhere", async ({ browser }) => {
  const context = await browser.newContext({ storageState: undefined });
  const page = await context.newPage();
  for (const path of ["/", "/a-propos", "/services", "/services/business-plan-bancable", "/services/tableaux-de-bord-kpi", "/services/tresorerie", "/services/maitrise-des-couts", "/references", "/blog", "/contact", "/mentions-legales", "/confidentialite", "/espace-client/connexion", "/admin/connexion"]) {
    await page.goto(path);
    await page.waitForLoadState("load");
    const inspect = () =>
      page.evaluate(() => {
        const found: string[] = [];
        const name = (el: Element) => (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 50);
        // React keeps the handlers of an element on the element itself.
        const props = (el: Element) => (el as unknown as Record<string, Record<string, unknown>>)[Object.keys(el).find((k) => k.startsWith("__reactProps$")) ?? ""];
        for (const button of document.querySelectorAll("button")) {
          if (button.closest("nextjs-portal")) continue;
          const handlers = Object.keys(props(button) ?? {}).some((key) => /^on(Click|PointerDown|MouseDown|KeyDown)/.test(key));
          if (!handlers && !(button.type === "submit" && button.form)) found.push(`button "${name(button)}" does nothing`);
        }
        for (const link of document.querySelectorAll("a")) {
          const href = link.getAttribute("href");
          if (!href || href === "#" || /^javascript:/.test(href)) found.push(`link "${name(link)}" leads nowhere`);
          else if (href.startsWith("#") && !document.getElementById(href.slice(1))) found.push(`link "${name(link)}" points to a missing section ${href}`);
        }
        return found;
      });
    // The page becomes interactive part by part: a button that really does nothing stays in the list.
    await expect.poll(inspect, { message: path, timeout: 20_000 }).toEqual([]);
  }
  await context.close();
});

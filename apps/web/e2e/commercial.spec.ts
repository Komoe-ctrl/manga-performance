import { mkdirSync } from "node:fs";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

/** Lot 3 of the second audit: what a visitor and a search engine see, before and after the consultant publishes. */
const html = async (request: APIRequestContext, path: string) => (await request.get(path)).text();
const NOINDEX = /<meta name="robots" content="[^"]*noindex/;
const AUDIT = "/services/audit-controle-interne";
const LABEL = "Exemple illustratif — données fictives";
const SHOTS = process.env.PROOF_SHOTS;

async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
}

test("every service page shows a labelled fictitious deliverable, not its list of deliverables again", async ({ page }) => {
  for (const slug of ["business-plan-bancable", "tableaux-de-bord-kpi", "tresorerie", "maitrise-des-couts"]) {
    await page.goto(`/services/${slug}`);
    const example = page.getByRole("region", { name: /^Exemple de livrable/ });
    await expect(example.getByText(LABEL)).toBeVisible();
    if (SHOTS) await example.screenshot({ path: `${SHOTS}/apercu-${slug}.png` });
    await page.setViewportSize({ width: 360, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), slug).toBeLessThanOrEqual(0);
    await page.setViewportSize({ width: 1280, height: 720 });
  }
});

test("the fifth service is invisible until the cabinet publishes it", async ({ page, request }) => {
  const draft = await request.get(AUDIT);
  expect(draft.status()).toBe(404);
  expect(await draft.text()).not.toContain("Service\",\"name\":\"Audit");
  for (const path of ["/", "/services", "/services/tresorerie", "/sitemap.xml"]) expect(await html(request, path), path).not.toContain(AUDIT);

  await page.goto("/admin/parametres");
  await page.getByText("Page « Audit & Contrôle interne » (brouillon)").click();
  const group = page.locator("details", { has: page.locator("#audit-controle-interne-limits") });
  await group.getByRole("button", { name: "Voir l'aperçu de la page" }).click();
  await expect(group.getByRole("heading", { name: "Exemple de livrable" })).toBeVisible();
  const publish = group.getByLabel(/Texte validé : publier ce service/);
  const save = async () => {
    await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(page.getByText("Tout est enregistré")).toBeVisible();
  };
  await publish.check();
  await save();
  try {
    const live = await request.get(AUDIT);
    expect(live.status()).toBe(200);
    const text = await live.text();
    for (const part of ["Le problème traité", "Exemple de livrable", LABEL, "Délai indicatif", "commissaire aux comptes", "Questions fréquentes", "Demander un diagnostic de gestion", '"@type":"Service"', '"@type":"FAQPage"']) expect(text, part).toContain(part);
    expect(text).not.toMatch(NOINDEX);
    for (const path of ["/", "/services", "/services/tresorerie", "/sitemap.xml"]) expect(await html(request, path), path).toContain(AUDIT);
    const visitor = await page.context().newPage();
    await visitor.goto(AUDIT);
    await expect(visitor.getByRole("region", { name: /^Exemple de livrable/ })).toBeVisible();
    await shot(visitor, "service-audit-controle-interne");
    await visitor.close();
  } finally {
    await publish.uncheck();
    await save();
  }
  expect((await request.get(AUDIT)).status()).toBe(404);
});

test("the references page announces clients only once one is published", async ({ page, request }) => {
  const neutral = await html(request, "/references");
  expect(neutral).toMatch(NOINDEX);
  expect(neutral).toContain("Nos secteurs d&#x27;intervention");
  for (const path of ["/", "/references"]) expect(await html(request, path), path).not.toMatch(/nous font confiance|>Références</);
  expect(await html(request, "/sitemap.xml")).not.toContain("/references");
  await page.goto("/references");
  await shot(page, "references-sans-reference");

  await page.goto("/admin/references");
  await page.getByRole("button", { name: "Nouvelle étude de cas" }).click();
  await page.getByLabel("Secteur", { exact: true }).fill("Secteur fictif du test");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("button", { name: "Secteur fictif du test", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Secteur fictif du test", exact: true }).click();
  await expect(page.getByLabel("Publiée sur le site")).toBeDisabled();
  await page.getByLabel("Autorisation écrite obtenue").check();
  await page.getByLabel("Publiée sur le site").check();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText(/Pour publier, renseignez : contexte/)).toBeVisible();
  await page.getByRole("button", { name: "Annuler" }).click();

  await page.getByRole("button", { name: "Nouvelle référence" }).click();
  await page.getByLabel("Nom", { exact: true }).fill("Entreprise fictive du test");
  await page.getByLabel("Secteur", { exact: true }).fill("Secteur");
  await page.getByLabel("Description courte").fill("Description du test.");
  await page.getByLabel(/Le client autorise la citation/).check();
  await page.getByLabel("Publiée sur le site").check();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("button", { name: "Entreprise fictive du test", exact: true })).toBeVisible();
  const published = await html(request, "/references");
  expect(published).toContain("Les entreprises qui nous font confiance");
  expect(published).toContain("Entreprise fictive du test");
  expect(published).not.toMatch(NOINDEX);
  expect(await html(request, "/")).toContain(">Références<");
  expect(await html(request, "/sitemap.xml")).toContain("/references");

  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Supprimer Entreprise fictive du test" }).click();
  await expect(page.getByRole("button", { name: "Entreprise fictive du test", exact: true })).toBeHidden();
  await page.getByRole("button", { name: "Supprimer l'étude de cas Secteur fictif du test" }).click();
  await expect(page.getByText("Aucune étude de cas.")).toBeVisible();
  expect(await html(request, "/references")).toMatch(NOINDEX);
});

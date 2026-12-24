import { expect, test, type APIRequestContext } from "@playwright/test";
import { BASE_URL } from "./support/env";

/** What the consultant edits in the back-office, as search engines receive it: raw HTML, without running any script. */
const html = async (request: APIRequestContext, path: string) => (await request.get(path)).text();
const NOINDEX = /<meta name="robots" content="[^"]*noindex/;
// A real 1 by 1 picture: the server checks the content of the file.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

test("the settings drive the public pages, and empty fields stay hidden", async ({ page, request }) => {
  const before = await html(request, "/services/tresorerie");
  expect(before).toContain("Les travaux réalisés");
  for (const hidden of ["Délai indicatif", "Ce qui n&#x27;est pas inclus", "Questions fréquentes"]) expect(before).not.toContain(hidden);

  await page.goto("/admin/parametres");
  const email = page.getByLabel("Email de contact");
  const original = await email.inputValue();
  await email.fill("cabinet-e2e@example.com");
  await page.getByText("Page « Pilotage de la trésorerie »").click();
  await page.locator("#tresorerie-delay").fill("Délai saisi par le test");
  await page.getByText("Formule « Diagnostic Express »").click();
  await page.locator("#diagnostic-express-price").fill("Prix saisi par le test");
  await page.locator("summary", { hasText: "Mentions légales" }).click();
  await page.locator("#legal-host").fill("Hébergeur saisi par le test");
  await page.getByLabel("Voix du site").selectOption("nous");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByText("Tout est enregistré")).toBeVisible();

  try {
    expect(await html(request, "/services/tresorerie")).toContain("Délai saisi par le test");
    expect(await html(request, "/services")).toContain("Prix saisi par le test");
    expect(await html(request, "/a-propos")).toContain("Nos missions clés");
    const legal = await html(request, "/mentions-legales");
    expect(legal).toContain("Hébergeur saisi par le test");
    expect(legal).not.toContain("RCCM");
    const privacy = await html(request, "/confidentialite");
    for (const shown of ["Données collectées", "Destinataires et prestataires", "Newsletter", "Dernière mise à jour"]) expect(privacy).toContain(shown);
    expect(privacy).not.toContain("Base légale de chaque traitement");
    for (const path of ["/", "/contact", "/mentions-legales", "/confidentialite"]) {
      const text = await html(request, path);
      expect(text, path).toContain("cabinet-e2e@example.com");
      expect(text, path).not.toContain(original);
      expect(text, path).not.toMatch(/À fournir|À compléter/);
    }
  } finally {
    await email.fill(original);
    await page.getByLabel("Voix du site").selectOption("je");
    await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(page.getByText("Tout est enregistré")).toBeVisible();
  }
});

test("the blog exists for the public only once an article is published", async ({ page, request }) => {
  const empty = await html(request, "/blog");
  expect(empty).toContain("Articles à venir");
  expect(empty).toMatch(NOINDEX);
  expect(await html(request, "/")).not.toContain('href="/blog"');
  expect(await html(request, "/sitemap.xml")).not.toContain("/blog");

  await page.goto("/admin/blog/nouveau");
  await page.getByLabel("Titre *").fill("Article du test e2e");
  await page.getByLabel("Contenu de l'article").fill("Un contenu réel, lu par les moteurs de recherche.");
  await page.getByLabel("Meta description").fill("Description saisie pour Google.");
  await page.locator("#post-cover").setInputFiles({ name: "couverture.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByRole("img", { name: "Aperçu de la couverture" })).toBeVisible();
  await page.getByRole("button", { name: "Publier" }).click();
  await expect(page.getByText("Article publié")).toBeVisible();

  const article = await html(request, "/blog/article-du-test-e2e");
  expect(article.match(/<h1[\s>]/g)).toHaveLength(1);
  expect(article).toContain("Un contenu réel, lu par les moteurs de recherche.");
  expect(article).toContain('content="Description saisie pour Google."');
  expect(article).toContain(`<link rel="canonical" href="${BASE_URL}/blog/article-du-test-e2e"`);
  expect(article).toMatch(/<meta property="og:image" content="[^"]*\/public\/blog\/[^"]+\.png"/);
  expect(article).toContain('"@type":"Article"');
  expect(article).not.toMatch(NOINDEX);

  const list = await html(request, "/blog");
  expect(list).toContain("Article du test e2e");
  expect(list).not.toMatch(NOINDEX);
  expect(await html(request, "/")).toContain('href="/blog"');
  expect(await html(request, "/sitemap.xml")).toContain("/blog/article-du-test-e2e");
});

import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

/** Display on five widths, in Chromium, Firefox and WebKit (Safari). Set CAPTURES=1 to renew docs/recette/captures. */
const WIDTHS = [360, 390, 768, 1280, 1536];
const PAGES = { accueil: "/", "a-propos": "/a-propos", service: "/services/business-plan-bancable", contact: "/contact", "espace-client": "/espace-client/connexion",
  services: "/services", references: "/references", blog: "/blog", "mentions-legales": "/mentions-legales", confidentialite: "/confidentialite", "connexion-admin": "/admin/connexion" };

test.beforeEach(async ({ page }) => {
  // No Internet needed, and no third-party frame in the pictures.
  await page.route("**/turnstile/v0/api.js*", (route) => route.fulfill({ contentType: "application/javascript", body: "" }));
  await page.emulateMedia({ reducedMotion: "reduce" });
});

/** What a visitor would notice at this width. */
const defects = (page: Page, phone: boolean) =>
  page.evaluate((phone) => {
    const found: string[] = [];
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth) found.push(`the page scrolls sideways by ${root.scrollWidth - root.clientWidth}px`);
    const visible = (el: Element) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !el.closest('[aria-hidden="true"]') && el.getBoundingClientRect().width > 1;
    const label = (el: Element) => (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40) || el.id;
    // Buttons, and links drawn as buttons.
    const buttons = [...document.querySelectorAll<HTMLElement>("button, a, select, textarea, input:not([type=checkbox]):not([type=hidden])")].filter((el) => {
      if (!visible(el)) return false;
      const style = getComputedStyle(el);
      return el.tagName !== "A" || (style.display.includes("flex") && parseFloat(style.borderRadius) > 6);
    });
    for (const el of buttons) {
      const box = el.getBoundingClientRect();
      if (phone && box.height < 43.5) found.push(`"${label(el)}" is only ${Math.round(box.height)}px high`);
      if (["BUTTON", "A"].includes(el.tagName) && el.scrollWidth > el.clientWidth + 1) found.push(`the text of "${label(el)}" is cut`);
      if (box.left < -1 || box.right > root.clientWidth + 1) found.push(`"${label(el)}" leaves the screen`);
    }
    return found;
  }, phone);

/** The WhatsApp and assistant buttons float above the page: nothing usable may stay under them. */
const covered = (page: Page) =>
  page.evaluate(() => {
    const floating = [...document.querySelectorAll<HTMLElement>("a, button")].filter((el) => getComputedStyle(el).position === "fixed" && el.checkVisibility());
    const usable = [...document.querySelectorAll<HTMLElement>("a, button, input, select, textarea")].filter((el) => !floating.includes(el) && el.checkVisibility() && el.getBoundingClientRect().width > 1);
    const overlaps = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    return usable.filter((el) => floating.some((f) => overlaps(f.getBoundingClientRect(), el.getBoundingClientRect()))).map((el) => (el.textContent || el.id).trim().slice(0, 40));
  });

for (const [name, path] of Object.entries(PAGES)) {
  test(`${name}: correct from 360 to 1536 px`, async ({ page, browserName }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: WIDTHS[0], height: 800 });
    await page.goto(path);
    await page.waitForLoadState("load");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const problems: string[] = [];
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(250);
      problems.push(...(await defects(page, width < 768)).map((d) => `${width}px: ${d}`));
      if (process.env.CAPTURES && browserName === "chromium") {
        // The badge of the development server is not part of the site.
        await page.addStyleTag({ content: "nextjs-portal { display: none }" });
        await page.screenshot({ path: resolve(__dirname, `../../../docs/recette/captures/${name}-${width}.jpg`), type: "jpeg", quality: 60 });
      }
      // At the very bottom nothing can be scrolled away from under the floating buttons.
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(150);
      problems.push(...(await covered(page)).map((d) => `${width}px: "${d}" is under a floating button at the bottom of the page`));
    }
    expect([...new Set(problems)]).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("phone: the menu opens, shows every page and closes after a choice", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await expect(async () => {
    await page.getByRole("button", { name: "Ouvrir le menu" }).click();
    await expect(page.locator("#mobile-menu")).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 40_000 });
  expect(await defects(page, true)).toEqual([]);
  await page.locator("#mobile-menu").getByRole("link", { name: "Contact" }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.locator("#mobile-menu")).toHaveCount(0);
});

test("phone: the contact form is filled with the keyboard alone, its button never hidden", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/contact");
  await page.getByLabel("Nom *").focus();
  // Safari only stops on links with Option+Tab: the fields themselves are always reachable.
  for (const [text, next] of [["Awa Koné", "email"], ["awa@example.com", "phone"], ["0701020304", "sector"], ["", "need"], ["", "message"], ["Un message", "checkbox"]] as const) {
    if (text) await page.keyboard.type(text);
    await page.keyboard.press("Tab");
    await expect(next === "checkbox" ? page.getByRole("checkbox") : page.locator(`#${next}`)).toBeFocused();
  }
  await page.keyboard.press("Space");
  await expect(page.getByRole("checkbox")).toBeChecked();
  const send = page.getByRole("button", { name: "Envoyer", exact: true });
  if (browserName !== "webkit") {
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(send).toBeFocused();
  }
  await send.scrollIntoViewIfNeeded();
  expect(await covered(page)).not.toContain("Envoyer");
});

test("phone: the assistant opens inside the screen with usable buttons", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await expect(async () => {
    await page.getByRole("button", { name: "Ouvrir l'assistant" }).click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 40_000 });
  expect(await defects(page, true)).toEqual([]);
  const box = (await page.getByRole("dialog").boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(360);
});

import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { login, open, setCart, variantId } from "./helpers";

const SHOP_PAGES = ["/", "/boutique", "/produit/classic-chrome", "/panier", "/commande"];
const ADMIN_PAGES = ["/admin", "/admin/produits", "/admin/attributs", "/admin/parametres"];
const VIEWPORTS = {
  mobile: { width: 390, height: 844 },
  tablette: { width: 820, height: 1180 },
  bureau: { width: 1440, height: 900 },
};

const shotPath = (name: string) =>
  path.join(process.cwd(), "test-results", "captures", `${name}.png`);

async function checkPage(page: Page, url: string, label: string) {
  await open(page, url);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images)
        .filter((img) => !img.complete && img.getBoundingClientRect().top < window.innerHeight)
        .map((img) => new Promise((r) => img.addEventListener("load", r, { once: true }))),
    );
  });
  // Aucun défilement horizontal parasite
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(
    overflow,
    `${url} déborde horizontalement de ${overflow}px (${label})`,
  ).toBeLessThanOrEqual(0);
  const slug = url === "/" ? "accueil" : url.slice(1).replaceAll("/", "-");
  await page.screenshot({ path: shotPath(`${label}-${slug}`), fullPage: true });
}

for (const [label, viewport] of Object.entries(VIEWPORTS)) {
  test.describe(`affichage ${label} (${viewport.width}px)`, () => {
    test.use({ viewport, isMobile: label === "mobile", hasTouch: label !== "bureau" });

    test("boutique", async ({ page }) => {
      await setCart(page, [
        { variantId: await variantId("classic-chrome", "Noir", "M"), quantity: 1 },
        { variantId: await variantId("time-is-money", "Noir", "L"), quantity: 2 },
      ]);
      for (const url of SHOP_PAGES) await checkPage(page, url, label);
    });

    test("back-office", async ({ page }) => {
      await login(page);
      for (const url of ADMIN_PAGES) await checkPage(page, url, `admin-${label}`);
    });
  });
}

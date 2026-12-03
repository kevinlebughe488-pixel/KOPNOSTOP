import { expect, test } from "@playwright/test";
import { open, usd } from "./helpers";

test("accueil → boutique : les produits en ligne sont listés", async ({ page }) => {
  await open(page, "/");
  await expect(page.getByRole("heading", { level: 1, name: "KOPNOSTOP" })).toBeAttached();
  await page.getByRole("link", { name: "Voir la collection" }).first().click();
  await expect(page).toHaveURL(/\/boutique$/);
  await expect(page.getByTestId("product-card")).toHaveCount(2);
  await expect(page.getByTestId("result-count")).toHaveText("2 articles");
});

test("recherche et filtres combinés (une même variante doit tout satisfaire)", async ({ page }) => {
  await open(page, "/boutique?q=money");
  await expect(page.getByTestId("product-card")).toHaveCount(1);
  await expect(page.getByTestId("product-card")).toContainText("Time Is Money");

  // Blanc + XL + en stock : seul « Time Is Money » a une variante Blanc/XL disponible.
  await open(page, "/boutique?couleur=blanc&taille=xl&dispo=1");
  await expect(page.getByTestId("product-card")).toHaveCount(1);
  await expect(page.getByTestId("product-card")).toContainText("Time Is Money");

  // Blanc + S + en stock : aucune variante disponible.
  await open(page, "/boutique?couleur=blanc&taille=s&dispo=1");
  await expect(page.getByTestId("result-count")).toHaveText("0 article");
});

test("la recherche saisie met l'URL et les résultats à jour", async ({ page }) => {
  await open(page, "/boutique");
  // « chrome » trouverait les deux produits (logo « chromé » dans les deux descriptions)
  await page.getByRole("searchbox").fill("classic");
  await expect(page).toHaveURL(/q=classic/);
  await expect(page.getByTestId("product-card")).toHaveCount(1);
  await expect(page.getByTestId("product-card")).toContainText("Classic Chrome");
});

test("fiche produit : tailles épuisées désactivées, quantité bornée au stock", async ({ page }) => {
  await open(page, "/produit/time-is-money");
  await expect(page.getByTestId("price")).toHaveText(usd("30"));

  await page.getByRole("button", { name: /^Blanc/ }).click();
  const sizes = page.getByTestId("sizes");
  // Stock démo Blanc : S 0 · M 2 · L 0 · XL 1 · pas de XXL
  await expect(sizes.getByRole("button", { name: /^Taille S/ })).toBeDisabled();
  await expect(sizes.getByRole("button", { name: /^Taille M/ })).toBeEnabled();
  await expect(sizes.getByRole("button", { name: /^Taille L/ })).toBeDisabled();
  await expect(sizes.getByRole("button", { name: /^Taille XL/ })).toBeEnabled();
  await expect(sizes.getByRole("button", { name: /^Taille XXL/ })).toBeDisabled();

  await expect(page.getByTestId("add-to-cart")).toHaveText("Choisis une taille");
  await expect(page.getByTestId("add-to-cart")).toBeDisabled();

  await sizes.getByRole("button", { name: "Taille XL" }).click();
  await expect(page.getByTestId("stock-info")).toContainText("Plus que 1 en stock");
  await expect(page.getByRole("button", { name: "Augmenter la quantité" }).first()).toBeDisabled();

  await page.getByTestId("add-to-cart").click();
  await expect(page.getByTestId("cart-count")).toHaveText("1");
  await expect(page.getByTestId("add-to-cart")).toHaveText("Stock maximum dans ton panier");
  await expect(page.getByTestId("add-to-cart")).toBeDisabled();
});

test("produit inexistant → page « introuvable », non indexable", async ({ page }) => {
  // Statut HTTP 200 : la page est diffusée en streaming avant que le produit soit cherché
  // (comportement documenté de Next.js). Next ajoute alors une balise noindex.
  await open(page, "/produit/nexiste-pas");
  await expect(page.getByRole("heading", { name: "Page introuvable" })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
});

import { expect, test } from "@playwright/test";
import { open, setCart, usd, variantId } from "./helpers";

test("ajout, modification de quantité, total et suppression", async ({ page }) => {
  await open(page, "/produit/classic-chrome");
  await page.getByRole("button", { name: /^Noir/ }).click();
  await page.getByTestId("sizes").getByRole("button", { name: "Taille M" }).click();
  await page.getByRole("button", { name: "Augmenter la quantité" }).first().click();
  await expect(page.getByTestId("qty")).toHaveText("2");
  await expect(page.getByTestId("add-to-cart")).toContainText(usd("50"));
  await page.getByTestId("add-to-cart").click();
  await expect(page.getByTestId("cart-count")).toHaveText("2");

  await open(page, "/panier");
  const line = page.getByTestId("cart-line");
  await expect(line).toHaveCount(1);
  await expect(line).toContainText("Classic Chrome");
  await expect(line).toContainText("Noir");
  await expect(page.getByTestId("line-qty")).toHaveText("2");
  await expect(page.getByTestId("cart-total")).toHaveText(usd("50"));

  await line.getByRole("button", { name: "Augmenter la quantité" }).click();
  await expect(page.getByTestId("line-qty")).toHaveText("3");
  await expect(page.getByTestId("cart-total")).toHaveText(usd("75"));
  await expect(page.getByTestId("cart-count")).toHaveText("3");

  await line.getByRole("button", { name: "Diminuer la quantité" }).click();
  await expect(page.getByTestId("cart-total")).toHaveText(usd("50"));

  // Le panier survit au rechargement (localStorage)
  await page.reload();
  await expect(page.getByTestId("line-qty")).toHaveText("2");

  await line.getByRole("button", { name: "Retirer" }).click();
  await expect(page.getByText("Ton panier est vide.")).toBeVisible();
});

test("le serveur corrige un panier falsifié (quantité > stock, variante inconnue)", async ({
  page,
}) => {
  const xl = await variantId("time-is-money", "Blanc", "XL"); // stock 1
  await setCart(page, [
    { variantId: xl, quantity: 5 },
    { variantId: "00000000-0000-4000-8000-000000000000", quantity: 1 },
  ]);
  await open(page, "/panier");
  await expect(page.getByText("Ton panier a été mis à jour")).toBeVisible();
  await expect(page.getByTestId("cart-line")).toHaveCount(1);
  await expect(page.getByTestId("line-qty")).toHaveText("1");
  await expect(page.getByTestId("cart-total")).toHaveText(usd("30"));
});

test("un prix injecté dans le navigateur est ignoré", async ({ page }) => {
  const m = await variantId("classic-chrome", "Noir", "M");
  await open(page, "/");
  await page.evaluate(
    (id) =>
      localStorage.setItem(
        "kopnostop-cart-v1",
        JSON.stringify([{ variantId: id, quantity: 1, unitPriceCents: 1 }]),
      ),
    m,
  );
  await open(page, "/panier");
  await expect(page.getByTestId("cart-total")).toHaveText(usd("25"));
});

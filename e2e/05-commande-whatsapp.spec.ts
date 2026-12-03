import { expect, test } from "@playwright/test";
import { open, setCart, usd, variantId } from "./helpers";

test("le lien WhatsApp contient la commande complète, correctement encodée", async ({
  page,
  context,
}) => {
  // On ne contacte jamais wa.me pendant les tests : la page ouverte est simulée.
  await context.route("https://wa.me/**", (route) =>
    route.fulfill({ contentType: "text/plain", body: "wa.me (simulé pendant les tests)" }),
  );

  await setCart(page, [
    { variantId: await variantId("classic-chrome", "Noir", "M"), quantity: 2 },
    { variantId: await variantId("time-is-money", "Blanc", "XL"), quantity: 1 },
  ]);
  await open(page, "/commande");
  await expect(page.getByTestId("checkout-total")).toHaveText(usd("80"));

  await page.getByLabel("Nom").fill("Éloïse N'Dré");
  await page.getByLabel("Téléphone").fill("+243 81 000 0000");
  await page.getByLabel("Ville").fill("Lubumbashi & environs");
  await page.getByLabel("Quartier / adresse").fill("Av. #12, porte B + 2e étage ? oui=1");
  await page.getByLabel("Remarque").fill("Livrer après 18h 🙏\nMerci !");

  const button = page.getByTestId("whatsapp-button");
  await expect(button).toBeVisible();
  const href = (await button.getAttribute("href"))!;
  expect(href.startsWith("https://wa.me/243812345678?text=")).toBe(true);

  const text = new URL(href).searchParams.get("text")!;
  // Le texte transmis est exactement l'aperçu affiché au client
  expect(text).toBe(await page.getByTestId("message-preview").textContent());
  for (const expected of [
    "Bonjour KOPNOSTOP, je souhaite passer commande :",
    "*1. Classic Chrome*\nCouleur : Noir | Taille : M\n" +
      `Quantité : 2 x ${usd("25")} = ${usd("50")}`,
    "*2. Time Is Money*\nCouleur : Blanc | Taille : XL\n" +
      `Quantité : 1 x ${usd("30")} = ${usd("30")}`,
    `*Total : ${usd("80")}* (3 articles, hors livraison)`,
    "Nom : Éloïse N'Dré",
    "Téléphone : +243 81 000 0000",
    "Ville : Lubumbashi & environs",
    "Adresse : Av. #12, porte B + 2e étage ? oui=1",
    "Remarque : Livrer après 18h 🙏\nMerci !",
    "Frais de livraison à confirmer.",
  ]) {
    expect(text).toContain(expected);
  }

  // Les infos de livraison restent en sessionStorage (rechargement) mais jamais côté serveur
  await page.reload();
  await expect(page.getByLabel("Ville")).toHaveValue("Lubumbashi & environs");

  // Clic : WhatsApp s'ouvre dans un nouvel onglet, le panier n'est vidé que sur demande
  const popupPromise = page.waitForEvent("popup");
  await page.getByTestId("whatsapp-button").click();
  const popup = await popupPromise;
  expect(popup.url()).toContain("https://wa.me/243812345678");
  await popup.close();

  await expect(page.getByText("WhatsApp s'ouvre avec ton message.")).toBeVisible();
  await expect(page.getByTestId("cart-count")).toHaveText("3");
  await page.getByRole("button", { name: "Vider le panier" }).click();
  await expect(page.getByTestId("cart-count")).toHaveCount(0);
});

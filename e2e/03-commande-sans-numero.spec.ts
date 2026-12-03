import { expect, test } from "@playwright/test";
import { open, setCart, variantId } from "./helpers";

test("sans numéro WhatsApp configuré, aucun faux bouton de commande n'est affiché", async ({
  page,
}) => {
  await setCart(page, [{ variantId: await variantId("classic-chrome", "Noir", "M"), quantity: 1 }]);
  await open(page, "/commande");
  await expect(page.getByTestId("message-preview")).toContainText("Classic Chrome");
  await expect(page.getByTestId("whatsapp-button")).toHaveCount(0);
  await expect(page.getByText("pas encore configurée par la boutique")).toBeVisible();
});

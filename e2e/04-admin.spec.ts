import { existsSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { E2E_ENV } from "./env";
import { login, open, sql, usd } from "./helpers";

test.describe.configure({ mode: "serial" });

async function expectNotInShop(page: Page, productId: string) {
  await open(page, "/produit/test-e2e-ete");
  await expect(page.getByRole("heading", { name: "Page introuvable" })).toBeVisible();
  await open(page, "/boutique");
  await expect(page.getByTestId("product-card")).toHaveCount(2);
  await open(page, `/admin/produits/modifier?id=${productId}`);
}

test("mauvais mot de passe : message générique, aucun accès", async ({ page }) => {
  await open(page, "/admin/login");
  await page.getByLabel("E-mail").fill(E2E_ENV.ADMIN_EMAIL);
  await page.getByLabel("Mot de passe").fill("mauvais-mot-de-passe");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("E-mail ou mot de passe incorrect.")).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/login$/);
  // L'e-mail saisi reste dans le champ après l'échec
  await expect(page.getByLabel("E-mail")).toHaveValue(E2E_ENV.ADMIN_EMAIL);
});

test("connexion : cookie de session httpOnly, limité à /admin, SameSite=Lax", async ({
  page,
  context,
}) => {
  await login(page);
  const cookie = (await context.cookies()).find((c) => c.name === "kns_admin");
  expect(cookie).toBeDefined();
  expect(cookie!.httpOnly).toBe(true);
  expect(cookie!.path).toBe("/admin");
  expect(cookie!.sameSite).toBe("Lax");
  expect(cookie!.secure).toBe(true); // build de production
  // Seul le hachage du jeton est stocké en base
  const [row] = await sql<
    { id: string }[]
  >`select id from sessions order by expires_at desc limit 1`;
  expect(row.id).not.toBe(cookie!.value);
  expect(row.id).toMatch(/^[0-9a-f]{64}$/);

  await expect(page.getByText("Le numéro WhatsApp n'est pas configuré.")).toBeVisible();
});

test("paramètres : le numéro WhatsApp est normalisé et enregistré", async ({ page }) => {
  await login(page);
  await open(page, "/admin/parametres");
  await page.getByLabel(/Numéro WhatsApp/).fill("+243 81 234 5678");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByText("Paramètres enregistrés.")).toBeVisible();
  const [s] = await sql<{ whatsapp_number: string }[]>`select whatsapp_number from settings`;
  expect(s.whatsapp_number).toBe("243812345678");

  await page.getByLabel(/Numéro WhatsApp/).fill("0812345678");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByText("Vérifiez les champs signalés.")).toBeVisible();
  const [after] = await sql<{ whatsapp_number: string }[]>`select whatsapp_number from settings`;
  expect(after.whatsapp_number).toBe("243812345678");
});

test("stock : une modification est visible immédiatement dans la boutique", async ({ page }) => {
  await login(page);
  const [p] = await sql<{ id: string }[]>`select id from products where slug = 'time-is-money'`;
  await open(page, `/admin/produits/modifier?id=${p.id}`);
  await page.getByLabel("Stock Blanc L").fill("4");
  await page.getByRole("button", { name: "Enregistrer le stock" }).click();
  await expect(page.getByText(/^Stock enregistré/)).toBeVisible();

  await open(page, "/produit/time-is-money");
  await page.getByRole("button", { name: /^Blanc/ }).click();
  const l = page.getByTestId("sizes").getByRole("button", { name: /^Taille L/ });
  await expect(l).toBeEnabled();
  await l.click();
  await expect(page.getByTestId("stock-info")).toHaveText("En stock"); // 4 pièces > seuil « Plus que N »
});

test("cycle de vie d'un produit : brouillon → photo + stock → en ligne → archivé → supprimé", async ({
  page,
}) => {
  page.on("dialog", (d) => d.accept("SUPPRIMER"));
  await login(page);

  // Création (brouillon)
  await open(page, "/admin/produits/nouveau");
  await page.getByLabel("Nom du produit").fill("Test E2E Été");
  await expect(page.getByLabel("Adresse de la page")).toHaveValue("test-e2e-ete");
  await page.getByLabel("Prix (USD)").fill("19,99");
  await page.getByLabel("Description").fill("Produit créé par les tests automatiques.");
  await page.getByRole("button", { name: "Créer le produit" }).click();
  await expect(page).toHaveURL(/\/admin\/produits\/modifier\?id=[0-9a-f-]{36}&cree=1$/);
  await expect(page.getByText("Produit créé en brouillon.")).toBeVisible();
  const productId = page.url().match(/id=([0-9a-f-]{36})/)![1];

  // Un brouillon n'est pas visible en boutique
  await expectNotInShop(page, productId);

  // Stock : Noir uniquement, taille M = 3
  await page.locator("label", { hasText: /^Blanc$/ }).click(); // décoche Blanc s'il est coché
  const noir = page.locator("label", { hasText: /^Noir$/ });
  if (!(await noir.locator("input").isChecked())) await noir.click();
  const m = page.locator("label", { hasText: /^M$/ });
  if (!(await m.locator("input").isChecked())) await m.click();
  await page.getByLabel("Stock Noir M").fill("3");
  await page.getByRole("button", { name: "Enregistrer le stock" }).click();
  await expect(page.getByText(/^Stock enregistré/)).toBeVisible();

  // Photo : convertie en WebP et stockée
  await page
    .locator("#image-upload")
    .setInputFiles(path.join(process.cwd(), "seed-assets", "classic-front-noir.webp"));
  await expect(page.getByText("classic-front-noir.webp ajoutée.")).toBeVisible({ timeout: 20_000 });
  const [img] = await sql<{ storage_key: string }[]>`
    select storage_key from product_images where product_id = ${productId}`;
  expect(img.storage_key).toMatch(/^products\/[0-9a-f-]{36}\.webp$/);
  const file = path.join(process.cwd(), E2E_ENV.LOCAL_UPLOAD_DIR, img.storage_key);
  expect(existsSync(file)).toBe(true);

  // Mise en ligne → visible en boutique
  await page.getByRole("button", { name: "Mettre en ligne" }).click();
  await expect(page.getByText("Produit publié.")).toBeVisible();
  await open(page, "/boutique");
  await expect(page.getByTestId("product-card")).toHaveCount(3);
  await open(page, "/produit/test-e2e-ete");
  await expect(page.getByTestId("price")).toHaveText(usd("19,99"));

  // Archivage → retiré de la boutique
  await open(page, `/admin/produits/modifier?id=${productId}`);
  await page.getByRole("button", { name: "Archiver (retirer de la boutique)" }).click();
  await expect(page.getByText("Produit archivé.")).toBeVisible();
  await expectNotInShop(page, productId);

  // Suppression définitive (confirmation « SUPPRIMER ») → base et fichier nettoyés
  await page.getByRole("button", { name: "Supprimer définitivement" }).click();
  await expect(page).toHaveURL(/\/admin\/produits\?supprime=1$/);
  const rows = await sql`select 1 from products where id = ${productId}`;
  expect(rows).toHaveLength(0);
  expect(existsSync(file)).toBe(false);
});

test("déconnexion : la session est supprimée en base", async ({ page }) => {
  await login(page);
  const before = await sql`select 1 from sessions`;
  await page.getByRole("button", { name: "Déconnexion" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  const after = await sql`select 1 from sessions`;
  expect(after.length).toBe(before.length - 1);
  await open(page, "/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

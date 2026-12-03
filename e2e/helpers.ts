import { expect, type Page } from "@playwright/test";
import postgres from "postgres";
import { E2E_ENV } from "./env";

/** Accès direct à la base de test, pour préparer ou vérifier l'état réel (jamais pour contourner l'UI). */
export const sql = postgres(E2E_ENV.DATABASE_URL, { max: 2, onnotice: () => {} });

export const NBSP = " ";
export const usd = (s: string) => s.replace(/ /g, NBSP) + `${NBSP}$`;

export async function variantId(product: string, color: string, size: string): Promise<string> {
  const [row] = await sql<{ id: string }[]>`
    select v.id from product_variants v
    join products p on p.id = v.product_id
    join colors c on c.id = v.color_id
    join sizes s on s.id = v.size_id
    where p.slug = ${product} and c.name = ${color} and s.label = ${size}`;
  if (!row) throw new Error(`Variante introuvable : ${product} ${color} ${size}`);
  return row.id;
}

/**
 * Navigue puis attend la fin du streaming : React insère d'abord le contenu dans un conteneur
 * caché (#S:n) avant de le révéler. Sans cette attente, un élément peut exister en double un court instant.
 */
export async function open(page: Page, url: string) {
  const res = await page.goto(url);
  await page.waitForFunction(() => !document.querySelector('div[hidden][id^="S:"]'));
  return res;
}

export async function setCart(page: Page, lines: { variantId: string; quantity: number }[]) {
  await page.goto("/");
  await page.evaluate(
    (value) => localStorage.setItem("kopnostop-cart-v1", JSON.stringify(value)),
    lines,
  );
}

export async function login(page: Page) {
  await open(page, "/admin/login");
  await page.getByLabel("E-mail").fill(E2E_ENV.ADMIN_EMAIL);
  await page.getByLabel("Mot de passe").fill(E2E_ENV.ADMIN_PASSWORD);
  await page.getByRole("button", { name: /se connecter/i }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

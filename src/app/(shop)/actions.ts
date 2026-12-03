"use server";

import { cartSchema, type ResolvedCart } from "@/lib/cart";
import { resolveCart } from "@/lib/server/cart";

/**
 * Action publique : vérifie le panier du navigateur contre la base (prix, stock, statut).
 * L'entrée est validée strictement ; toute donnée invalide donne un panier vide.
 */
export async function resolveCartAction(input: unknown): Promise<ResolvedCart> {
  const parsed = cartSchema.safeParse(input);
  if (!parsed.success) return { lines: [], notices: [] };
  return resolveCart(parsed.data);
}

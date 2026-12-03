import { z } from "zod";

/** Ce que le navigateur garde : uniquement l'identifiant de variante et la quantité. */
export const MAX_QTY_PER_LINE = 20;
export const MAX_CART_LINES = 30;

export const cartLineSchema = z.object({
  variantId: z.uuid(),
  quantity: z.number().int().min(1).max(MAX_QTY_PER_LINE),
});
export const cartSchema = z.array(cartLineSchema).max(MAX_CART_LINES);

export type CartLine = z.infer<typeof cartLineSchema>;

/** Ligne de panier vérifiée par le serveur (prix et stock à jour). */
export type ResolvedLine = {
  variantId: string;
  productId: string;
  slug: string;
  productName: string;
  colorName: string;
  colorHex: string;
  sizeLabel: string;
  unitPriceCents: number;
  stock: number;
  quantity: number;
  imageUrl: string | null;
};

export type CartNotice = { variantId: string; message: string };

export type ResolvedCart = {
  lines: ResolvedLine[];
  /** Ajustements faits par le serveur (stock réduit, produit retiré…). */
  notices: CartNotice[];
};

/** Ajoute une quantité à une ligne existante ou crée la ligne, sans dépasser `max`. */
export function addToCart(
  cart: CartLine[],
  variantId: string,
  quantity: number,
  max: number,
): CartLine[] {
  const limit = Math.min(max, MAX_QTY_PER_LINE);
  const existing = cart.find((l) => l.variantId === variantId);
  if (existing) {
    return cart.map((l) =>
      l.variantId === variantId ? { ...l, quantity: Math.min(l.quantity + quantity, limit) } : l,
    );
  }
  if (cart.length >= MAX_CART_LINES || limit < 1) return cart;
  return [...cart, { variantId, quantity: Math.min(quantity, limit) }];
}

export function setLineQuantity(cart: CartLine[], variantId: string, quantity: number): CartLine[] {
  if (quantity < 1) return cart.filter((l) => l.variantId !== variantId);
  return cart.map((l) =>
    l.variantId === variantId ? { ...l, quantity: Math.min(quantity, MAX_QTY_PER_LINE) } : l,
  );
}

export function cartItemCount(cart: CartLine[]): number {
  return cart.reduce((sum, l) => sum + l.quantity, 0);
}

export function cartTotalCents(lines: Pick<ResolvedLine, "unitPriceCents" | "quantity">[]): number {
  return lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
}

/** Lecture tolérante du localStorage : toute donnée invalide est ignorée. */
export function parseStoredCart(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const parsed = cartSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

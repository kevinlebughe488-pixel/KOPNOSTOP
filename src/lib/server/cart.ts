import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { colors, productImages, products, productVariants, sizes } from "@/db/schema";
import type { CartLine, CartNotice, ResolvedCart, ResolvedLine } from "@/lib/cart";
import { publicUrl } from "@/lib/storage";

/**
 * Vérifie un panier venant du navigateur contre la base (jamais de cache ici) :
 * prix actuels, stock réel, produits encore en vente. Les quantités sont plafonnées au stock.
 */
export async function resolveCart(cart: CartLine[]): Promise<ResolvedCart> {
  const ids = [...new Set(cart.map((l) => l.variantId))];
  if (ids.length === 0) return { lines: [], notices: [] };

  const rows = await db
    .select({
      variantId: productVariants.id,
      stock: productVariants.stock,
      colorId: colors.id,
      colorName: colors.name,
      colorHex: colors.hex,
      sizeLabel: sizes.label,
      productId: products.id,
      slug: products.slug,
      productName: products.name,
      priceCents: products.priceCents,
      status: products.status,
    })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .innerJoin(colors, eq(colors.id, productVariants.colorId))
    .innerJoin(sizes, eq(sizes.id, productVariants.sizeId))
    .where(inArray(productVariants.id, ids));

  const productIds = [...new Set(rows.map((r) => r.productId))];
  const images = productIds.length
    ? await db
        .select({
          productId: productImages.productId,
          colorId: productImages.colorId,
          key: productImages.storageKey,
        })
        .from(productImages)
        .where(inArray(productImages.productId, productIds))
        .orderBy(asc(productImages.sortOrder), asc(productImages.createdAt))
    : [];

  const pickImage = (productId: string, colorId: string) => {
    const own = images.filter((i) => i.productId === productId);
    const img = own.find((i) => i.colorId === colorId) ?? own.find((i) => !i.colorId) ?? own[0];
    return img ? publicUrl(img.key) : null;
  };

  const byId = new Map(rows.map((r) => [r.variantId, r]));
  const lines: ResolvedLine[] = [];
  const notices: CartNotice[] = [];
  const seen = new Set<string>();

  for (const item of cart) {
    if (seen.has(item.variantId)) continue;
    seen.add(item.variantId);
    const r = byId.get(item.variantId);

    if (!r || r.status !== "active") {
      notices.push({
        variantId: item.variantId,
        message: "Un article n'est plus disponible et a été retiré.",
      });
      continue;
    }
    const label = `${r.productName} (${r.colorName}, ${r.sizeLabel})`;
    if (r.stock <= 0) {
      notices.push({ variantId: item.variantId, message: `${label} est épuisé et a été retiré.` });
      continue;
    }
    let quantity = item.quantity;
    if (quantity > r.stock) {
      quantity = r.stock;
      notices.push({
        variantId: item.variantId,
        message: `${label} : quantité ramenée à ${r.stock} (stock disponible).`,
      });
    }
    lines.push({
      variantId: r.variantId,
      productId: r.productId,
      slug: r.slug,
      productName: r.productName,
      colorName: r.colorName,
      colorHex: r.colorHex,
      sizeLabel: r.sizeLabel,
      unitPriceCents: r.priceCents,
      stock: r.stock,
      quantity,
      imageUrl: pickImage(r.productId, r.colorId),
    });
  }

  return { lines, notices };
}

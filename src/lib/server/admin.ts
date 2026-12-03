import "server-only";
import { and, asc, count, desc, eq, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  colors,
  productImages,
  products,
  productVariants,
  settings,
  sizes,
  type ProductStatus,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { publicUrl } from "@/lib/storage";

/**
 * Lectures du back-office. Chaque fonction vérifie elle-même la session :
 * même appelée depuis un endroit mal protégé, elle ne renvoie rien sans admin connecté.
 */

export const LOW_STOCK_THRESHOLD = 2;

export async function getDashboardData() {
  await requireAdmin();

  const statusCounts = await db
    .select({ status: products.status, n: count() })
    .from(products)
    .groupBy(products.status);
  const byStatus = Object.fromEntries(statusCounts.map((r) => [r.status, r.n])) as Partial<
    Record<ProductStatus, number>
  >;

  const [stock] = await db
    .select({
      units: sql<number>`coalesce(sum(${productVariants.stock}), 0)::int`,
      outOfStock: sql<number>`count(*) filter (where ${productVariants.stock} = 0)::int`,
    })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .where(eq(products.status, "active"));

  const lowStock = await db
    .select({
      productId: products.id,
      productName: products.name,
      colorName: colors.name,
      sizeLabel: sizes.label,
      stock: productVariants.stock,
    })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .innerJoin(colors, eq(colors.id, productVariants.colorId))
    .innerJoin(sizes, eq(sizes.id, productVariants.sizeId))
    .where(and(eq(products.status, "active"), lte(productVariants.stock, LOW_STOCK_THRESHOLD)))
    .orderBy(
      asc(productVariants.stock),
      asc(products.name),
      asc(colors.sortOrder),
      asc(sizes.sortOrder),
    )
    .limit(30);

  const shop = await db.query.settings.findFirst({ where: eq(settings.id, 1) });

  return {
    active: byStatus.active ?? 0,
    draft: byStatus.draft ?? 0,
    archived: byStatus.archived ?? 0,
    units: stock?.units ?? 0,
    outOfStock: stock?.outOfStock ?? 0,
    lowStock,
    whatsappConfigured: Boolean(shop?.whatsappNumber),
  };
}

export async function listAdminProducts(status?: ProductStatus) {
  await requireAdmin();
  const rows = await db.query.products.findMany({
    where: status ? eq(products.status, status) : undefined,
    orderBy: [desc(products.updatedAt)],
    with: {
      variants: { columns: { stock: true } },
      images: { columns: { storageKey: true }, orderBy: [asc(productImages.sortOrder)], limit: 1 },
    },
  });
  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    status: p.status,
    priceCents: p.priceCents,
    variantCount: p.variants.length,
    totalStock: p.variants.reduce((s, v) => s + v.stock, 0),
    thumbnail: p.images[0] ? publicUrl(p.images[0].storageKey) : null,
    updatedAt: p.updatedAt,
  }));
}

export async function getAdminProduct(id: string) {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const p = await db.query.products.findFirst({
    where: eq(products.id, id),
    with: {
      variants: true,
      images: { orderBy: [asc(productImages.sortOrder), asc(productImages.createdAt)] },
    },
  });
  if (!p) return null;
  return {
    ...p,
    images: p.images.map((i) => ({
      id: i.id,
      url: publicUrl(i.storageKey),
      colorId: i.colorId,
      alt: i.alt,
    })),
    variants: p.variants.map((v) => ({ colorId: v.colorId, sizeId: v.sizeId, stock: v.stock })),
  };
}

export async function listAttributes() {
  await requireAdmin();
  const [colorRows, sizeRows, colorUse, sizeUse] = await Promise.all([
    db.select().from(colors).orderBy(asc(colors.sortOrder), asc(colors.name)),
    db.select().from(sizes).orderBy(asc(sizes.sortOrder), asc(sizes.label)),
    db
      .select({ id: productVariants.colorId, n: count() })
      .from(productVariants)
      .groupBy(productVariants.colorId),
    db
      .select({ id: productVariants.sizeId, n: count() })
      .from(productVariants)
      .groupBy(productVariants.sizeId),
  ]);
  const cu = new Map(colorUse.map((r) => [r.id, r.n]));
  const su = new Map(sizeUse.map((r) => [r.id, r.n]));
  return {
    colors: colorRows.map((c) => ({ ...c, usage: cu.get(c.id) ?? 0 })),
    sizes: sizeRows.map((s) => ({ ...s, usage: su.get(s.id) ?? 0 })),
  };
}

export async function getAdminSettings() {
  await requireAdmin();
  const row = await db.query.settings.findFirst({ where: eq(settings.id, 1) });
  return {
    shopName: row?.shopName ?? "KOPNOSTOP",
    whatsappNumber: row?.whatsappNumber ?? "",
    instagramHandle: row?.instagramHandle ?? "",
    tagline: row?.tagline ?? "",
  };
}

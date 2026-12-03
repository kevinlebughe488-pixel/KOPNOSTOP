import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { productImages, products, settings } from "@/db/schema";
import { publicUrl } from "@/lib/storage";

/**
 * Lectures publiques, mises en cache par Next.js et invalidées par le back-office
 * (updateTag("catalog") / updateTag("settings")) à chaque modification.
 */

export type CatalogColor = {
  id: string;
  name: string;
  hex: string;
  slug: string;
  inStock: boolean;
};
export type CatalogSize = { id: string; label: string };
export type CatalogVariant = { id: string; colorId: string; sizeId: string; stock: number };
export type CatalogImage = { url: string; alt: string; colorId: string | null };

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  images: CatalogImage[];
  colors: CatalogColor[];
  sizes: CatalogSize[];
  variants: CatalogVariant[];
  totalStock: number;
};

export type ShopSettings = {
  shopName: string;
  whatsappNumber: string;
  instagramHandle: string;
  tagline: string;
};

export const colorSlug = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");

const productQuery = {
  with: {
    variants: { with: { color: true as const, size: true as const } },
    images: { orderBy: [asc(productImages.sortOrder), asc(productImages.createdAt)] },
  },
};

type ProductRow = NonNullable<Awaited<ReturnType<typeof loadOne>>>;
const loadOne = (slug: string) =>
  db.query.products.findFirst({ where: eq(products.slug, slug), ...productQuery });

function toCatalogProduct(row: ProductRow): CatalogProduct {
  const colorMap = new Map<string, CatalogColor & { sort: number }>();
  const sizeMap = new Map<string, CatalogSize & { sort: number }>();

  for (const v of row.variants) {
    const c = colorMap.get(v.colorId) ?? {
      id: v.color.id,
      name: v.color.name,
      hex: v.color.hex,
      slug: colorSlug(v.color.name),
      inStock: false,
      sort: v.color.sortOrder,
    };
    c.inStock ||= v.stock > 0;
    colorMap.set(v.colorId, c);
    sizeMap.set(v.sizeId, { id: v.size.id, label: v.size.label, sort: v.size.sortOrder });
  }

  const bySort = <T extends { sort: number }>(a: T, b: T) => a.sort - b.sort;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    priceCents: row.priceCents,
    images: row.images.map((i) => ({
      url: publicUrl(i.storageKey),
      alt: i.alt || row.name,
      colorId: i.colorId,
    })),
    colors: [...colorMap.values()]
      .sort(bySort)
      .map(({ id, name, hex, slug, inStock }) => ({ id, name, hex, slug, inStock })),
    sizes: [...sizeMap.values()].sort(bySort).map(({ id, label }) => ({ id, label })),
    variants: row.variants.map((v) => ({
      id: v.id,
      colorId: v.colorId,
      sizeId: v.sizeId,
      stock: v.stock,
    })),
    totalStock: row.variants.reduce((sum, v) => sum + v.stock, 0),
  };
}

export async function getActiveProducts(): Promise<CatalogProduct[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("max");
  const rows = await db.query.products.findMany({
    where: eq(products.status, "active"),
    orderBy: [desc(products.createdAt)],
    ...productQuery,
  });
  return rows.map(toCatalogProduct);
}

export async function getActiveProductBySlug(slug: string): Promise<CatalogProduct | null> {
  "use cache";
  cacheTag("catalog");
  cacheLife("max");
  const row = await loadOne(slug);
  return row && row.status === "active" ? toCatalogProduct(row) : null;
}

const DEFAULT_SETTINGS: ShopSettings = {
  shopName: "KOPNOSTOP",
  whatsappNumber: "",
  instagramHandle: "",
  tagline: "",
};

export async function getShopSettings(): Promise<ShopSettings> {
  "use cache";
  cacheTag("settings");
  cacheLife("max");
  const row = await db.query.settings.findFirst({ where: eq(settings.id, 1) });
  if (!row) return DEFAULT_SETTINGS;
  return {
    shopName: row.shopName,
    whatsappNumber: row.whatsappNumber,
    instagramHandle: row.instagramHandle,
    tagline: row.tagline,
  };
}

"use server";

import { and, asc, eq, inArray, max, notInArray, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { colors, productImages, products, productVariants, sizes } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ImageError, processAndStoreImage } from "@/lib/images";
import { parsePriceToCents } from "@/lib/money";
import { slugify } from "@/lib/slug";
import { deleteObject } from "@/lib/storage";
import { pgErrorCode, UUID, type FormState } from "./shared";
import { editProductHref } from "@/lib/admin-urls";

/**
 * Toutes ces actions commencent par requireAdmin() : une action serveur est un point d'entrée
 * HTTP public, elle doit vérifier la session elle-même.
 */

const MAX_PRICE_CENTS = 100_000_00;
const MAX_STOCK = 100_000;

const productSchema = z.object({
  id: z.string().regex(UUID).optional(),
  name: z.string().trim().min(2, "Nom trop court").max(120, "120 caractères maximum"),
  slug: z.string().trim().max(80).optional(),
  description: z.string().trim().max(5000, "5 000 caractères maximum"),
  price: z.string().trim().min(1, "Prix requis"),
  status: z.enum(["draft", "active", "archived"]),
});

function touch(productId: string) {
  return db.update(products).set({ updatedAt: new Date() }).where(eq(products.id, productId));
}

export async function saveProductAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const parsed = productSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    slug: formData.get("slug") || undefined,
    description: formData.get("description") ?? "",
    price: formData.get("price"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { ok: false, message: "Vérifiez les champs signalés.", errors };
  }

  const { id, name, description, status } = parsed.data;
  const priceCents = parsePriceToCents(parsed.data.price);
  if (priceCents === null || priceCents <= 0 || priceCents > MAX_PRICE_CENTS) {
    return {
      ok: false,
      message: "Vérifiez les champs signalés.",
      errors: { price: "Prix invalide (ex. 25 ou 24,99)" },
    };
  }
  const slug = slugify(parsed.data.slug || name);
  if (!slug)
    return {
      ok: false,
      message: "Vérifiez les champs signalés.",
      errors: { slug: "Adresse invalide" },
    };

  let productId = id;
  try {
    if (id) {
      const res = await db
        .update(products)
        .set({ name, slug, description, priceCents, status, updatedAt: new Date() })
        .where(eq(products.id, id))
        .returning({ id: products.id });
      if (res.length === 0) return { ok: false, message: "Produit introuvable." };
    } else {
      const [created] = await db
        .insert(products)
        .values({ name, slug, description, priceCents, status })
        .returning({ id: products.id });
      productId = created.id;
    }
  } catch (err) {
    if (pgErrorCode(err) === "23505") {
      return {
        ok: false,
        message: "Vérifiez les champs signalés.",
        errors: { slug: "Cette adresse est déjà utilisée par un autre produit." },
      };
    }
    throw err;
  }

  updateTag("catalog");
  if (!id && productId) redirect(editProductHref(productId, "cree=1"));
  return { ok: true, message: "Produit enregistré." };
}

export async function saveVariantsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const productId = String(formData.get("productId") ?? "");
  if (!UUID.test(productId)) return { ok: false, message: "Produit invalide." };
  const colorIds = [...new Set(formData.getAll("colors").map(String))].filter((v) => UUID.test(v));
  const sizeIds = [...new Set(formData.getAll("sizes").map(String))].filter((v) => UUID.test(v));

  // Les couleurs/tailles doivent exister (pas d'identifiants inventés)
  const [validColors, validSizes] = await Promise.all([
    colorIds.length
      ? db.select({ id: colors.id }).from(colors).where(inArray(colors.id, colorIds))
      : [],
    sizeIds.length ? db.select({ id: sizes.id }).from(sizes).where(inArray(sizes.id, sizeIds)) : [],
  ]);
  if (validColors.length !== colorIds.length || validSizes.length !== sizeIds.length) {
    return { ok: false, message: "Couleur ou taille inconnue. Rechargez la page." };
  }

  const rows: { colorId: string; sizeId: string; stock: number }[] = [];
  for (const colorId of colorIds) {
    for (const sizeId of sizeIds) {
      const raw = String(formData.get(`stock:${colorId}:${sizeId}`) ?? "0").trim() || "0";
      const stock = Number(raw);
      if (!Number.isInteger(stock) || stock < 0 || stock > MAX_STOCK) {
        return {
          ok: false,
          message: `Stock invalide : « ${raw} ». Entrez un nombre entier positif.`,
        };
      }
      rows.push({ colorId, sizeId, stock });
    }
  }

  const exists = await db.query.products.findFirst({
    where: eq(products.id, productId),
    columns: { id: true },
  });
  if (!exists) return { ok: false, message: "Produit introuvable." };

  await db.transaction(async (tx) => {
    // Variantes retirées de la grille
    if (rows.length === 0) {
      await tx.delete(productVariants).where(eq(productVariants.productId, productId));
    } else {
      const keep = rows.map((r) => `${r.colorId}:${r.sizeId}`);
      await tx
        .delete(productVariants)
        .where(
          and(
            eq(productVariants.productId, productId),
            notInArray(
              sql`${productVariants.colorId}::text || ':' || ${productVariants.sizeId}::text`,
              keep,
            ),
          ),
        );
      await tx
        .insert(productVariants)
        .values(rows.map((r) => ({ ...r, productId })))
        .onConflictDoUpdate({
          target: [productVariants.productId, productVariants.colorId, productVariants.sizeId],
          set: { stock: sql`excluded.stock` },
        });
    }
    await tx.update(products).set({ updatedAt: new Date() }).where(eq(products.id, productId));
  });

  updateTag("catalog");
  const total = rows.reduce((s, r) => s + r.stock, 0);
  return { ok: true, message: `Stock enregistré : ${rows.length} variante(s), ${total} pièce(s).` };
}

export async function uploadImageAction(formData: FormData): Promise<FormState> {
  await requireAdmin();

  const productId = String(formData.get("productId") ?? "");
  const colorIdRaw = String(formData.get("colorId") ?? "");
  const file = formData.get("file");
  if (!UUID.test(productId)) return { ok: false, message: "Produit invalide." };
  if (!(file instanceof File) || file.size === 0)
    return { ok: false, message: "Aucun fichier reçu." };
  const colorId = UUID.test(colorIdRaw) ? colorIdRaw : null;

  const product = await db.query.products.findFirst({
    where: eq(products.id, productId),
    columns: { id: true, name: true },
  });
  if (!product) return { ok: false, message: "Produit introuvable." };

  let storageKey: string;
  try {
    storageKey = await processAndStoreImage(Buffer.from(await file.arrayBuffer()));
  } catch (err) {
    if (err instanceof ImageError) return { ok: false, message: `${file.name} : ${err.message}` };
    throw err;
  }

  const [{ next }] = await db
    .select({ next: sql<number>`coalesce(${max(productImages.sortOrder)}, -1) + 1` })
    .from(productImages)
    .where(eq(productImages.productId, productId));

  await db.insert(productImages).values({
    productId,
    colorId,
    storageKey,
    alt: product.name,
    sortOrder: Number(next),
  });
  await touch(productId);
  updateTag("catalog");
  return { ok: true, message: `${file.name} ajoutée.` };
}

async function findImage(imageId: string) {
  if (!UUID.test(imageId)) return null;
  return db.query.productImages.findFirst({ where: eq(productImages.id, imageId) });
}

export async function deleteImageAction(imageId: string): Promise<FormState> {
  await requireAdmin();
  const image = await findImage(imageId);
  if (!image) return { ok: false, message: "Photo introuvable." };
  await db.delete(productImages).where(eq(productImages.id, image.id));
  await deleteObject(image.storageKey);
  await touch(image.productId);
  updateTag("catalog");
  return { ok: true, message: "Photo supprimée." };
}

export async function moveImageAction(
  imageId: string,
  direction: "up" | "down",
): Promise<FormState> {
  await requireAdmin();
  const image = await findImage(imageId);
  if (!image) return { ok: false, message: "Photo introuvable." };

  const list = await db
    .select({ id: productImages.id })
    .from(productImages)
    .where(eq(productImages.productId, image.productId))
    .orderBy(asc(productImages.sortOrder), asc(productImages.createdAt));
  const ids = list.map((r) => r.id);
  const from = ids.indexOf(image.id);
  const to = direction === "up" ? from - 1 : from + 1;
  if (to < 0 || to >= ids.length) return { ok: true, message: "" };
  [ids[from], ids[to]] = [ids[to], ids[from]];

  await db.transaction(async (tx) => {
    for (const [i, id] of ids.entries()) {
      await tx.update(productImages).set({ sortOrder: i }).where(eq(productImages.id, id));
    }
  });
  await touch(image.productId);
  updateTag("catalog");
  return { ok: true, message: "Ordre mis à jour." };
}

export async function setImageColorAction(imageId: string, colorId: string): Promise<FormState> {
  await requireAdmin();
  const image = await findImage(imageId);
  if (!image) return { ok: false, message: "Photo introuvable." };
  const value = UUID.test(colorId) ? colorId : null;
  if (value) {
    const exists = await db.query.colors.findFirst({
      where: eq(colors.id, value),
      columns: { id: true },
    });
    if (!exists) return { ok: false, message: "Couleur inconnue." };
  }
  await db.update(productImages).set({ colorId: value }).where(eq(productImages.id, image.id));
  updateTag("catalog");
  return { ok: true, message: "Photo associée." };
}

export async function setProductStatusAction(
  productId: string,
  status: "draft" | "active" | "archived",
): Promise<FormState> {
  await requireAdmin();
  if (!UUID.test(productId) || !["draft", "active", "archived"].includes(status)) {
    return { ok: false, message: "Requête invalide." };
  }
  await db
    .update(products)
    .set({ status, updatedAt: new Date() })
    .where(eq(products.id, productId));
  updateTag("catalog");
  const labels = { draft: "repassé en brouillon", active: "publié", archived: "archivé" };
  return { ok: true, message: `Produit ${labels[status]}.` };
}

export async function deleteProductAction(productId: string): Promise<FormState> {
  await requireAdmin();
  if (!UUID.test(productId)) return { ok: false, message: "Requête invalide." };
  const images = await db
    .select({ key: productImages.storageKey })
    .from(productImages)
    .where(eq(productImages.productId, productId));
  await db.delete(products).where(eq(products.id, productId)); // variantes et images : cascade
  await Promise.all(images.map((i) => deleteObject(i.key)));
  updateTag("catalog");
  redirect("/admin/produits?supprime=1");
}

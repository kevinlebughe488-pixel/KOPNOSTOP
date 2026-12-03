"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { colors, sizes } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { pgErrorCode, UUID, type FormState } from "./shared";

const colorSchema = z.object({
  id: z.string().regex(UUID).optional(),
  name: z.string().trim().min(1, "Nom requis").max(40, "40 caractères maximum"),
  hex: z.string().regex(/^#[0-9a-f]{6}$/i, "Couleur invalide"),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

const sizeSchema = z.object({
  id: z.string().regex(UUID).optional(),
  label: z.string().trim().min(1, "Libellé requis").max(12, "12 caractères maximum"),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

const fail = (message: string): FormState => ({ ok: false, message });
const fields = (fd: FormData, keys: string[]) =>
  Object.fromEntries(keys.map((k) => [k, fd.get(k) || undefined]));

export async function saveColorAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = colorSchema.safeParse(fields(formData, ["id", "name", "hex", "sortOrder"]));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { id, ...data } = parsed.data;
  try {
    if (id) await db.update(colors).set(data).where(eq(colors.id, id));
    else await db.insert(colors).values(data);
  } catch (err) {
    if (pgErrorCode(err) === "23505") return fail(`La couleur « ${data.name} » existe déjà.`);
    throw err;
  }
  updateTag("catalog");
  return { ok: true, message: id ? "Couleur modifiée." : `Couleur « ${data.name} » ajoutée.` };
}

export async function deleteColorAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return fail("Requête invalide.");
  try {
    await db.delete(colors).where(eq(colors.id, id));
  } catch (err) {
    if (pgErrorCode(err) === "23503") {
      return fail(
        "Impossible : cette couleur est utilisée par des produits. Retirez-la d'abord de leur stock.",
      );
    }
    throw err;
  }
  updateTag("catalog");
  return { ok: true, message: "Couleur supprimée." };
}

export async function saveSizeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = sizeSchema.safeParse(fields(formData, ["id", "label", "sortOrder"]));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { id, ...data } = parsed.data;
  data.label = data.label.toUpperCase();
  try {
    if (id) await db.update(sizes).set(data).where(eq(sizes.id, id));
    else await db.insert(sizes).values(data);
  } catch (err) {
    if (pgErrorCode(err) === "23505") return fail(`La taille « ${data.label} » existe déjà.`);
    throw err;
  }
  updateTag("catalog");
  return { ok: true, message: id ? "Taille modifiée." : `Taille « ${data.label} » ajoutée.` };
}

export async function deleteSizeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return fail("Requête invalide.");
  try {
    await db.delete(sizes).where(eq(sizes.id, id));
  } catch (err) {
    if (pgErrorCode(err) === "23503") {
      return fail(
        "Impossible : cette taille est utilisée par des produits. Retirez-la d'abord de leur stock.",
      );
    }
    throw err;
  }
  updateTag("catalog");
  return { ok: true, message: "Taille supprimée." };
}

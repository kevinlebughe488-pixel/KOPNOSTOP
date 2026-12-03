"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { normalizeWhatsappNumber } from "@/lib/whatsapp";
import type { FormState } from "./shared";

const schema = z.object({
  shopName: z.string().trim().min(1, "Nom requis").max(60),
  whatsappNumber: z.string().trim().max(30),
  instagramHandle: z.string().trim().max(120),
  tagline: z.string().trim().max(160, "160 caractères maximum"),
});

/** « https://instagram.com/kopnostop_wear/ » ou « @kopnostop_wear » → « kopnostop_wear » */
function cleanInstagram(input: string): string | null {
  const handle = input
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "");
  if (handle === "") return "";
  return /^[a-z0-9._]{1,30}$/i.test(handle) ? handle : null;
}

export async function saveSettingsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { ok: false, message: "Vérifiez les champs signalés.", errors };
  }
  const data = parsed.data;

  let whatsappNumber = "";
  if (data.whatsappNumber) {
    const normalized = normalizeWhatsappNumber(data.whatsappNumber);
    if (!normalized) {
      return {
        ok: false,
        message: "Vérifiez les champs signalés.",
        errors: {
          whatsappNumber: "Numéro invalide : indicatif pays + numéro, ex. +243 81 234 5678",
        },
      };
    }
    whatsappNumber = normalized;
  }

  const instagramHandle = cleanInstagram(data.instagramHandle);
  if (instagramHandle === null) {
    return {
      ok: false,
      message: "Vérifiez les champs signalés.",
      errors: { instagramHandle: "Nom de compte invalide" },
    };
  }

  const values = {
    shopName: data.shopName,
    whatsappNumber,
    instagramHandle,
    tagline: data.tagline,
  };
  await db
    .insert(settings)
    .values({ id: 1, ...values })
    .onConflictDoUpdate({ target: settings.id, set: { ...values, updatedAt: new Date() } });

  updateTag("settings");
  return { ok: true, message: "Paramètres enregistrés." };
}

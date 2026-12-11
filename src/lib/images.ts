import "server-only";
import { randomUUID } from "node:crypto";
import sharp, { type Metadata } from "sharp";
import { putObject } from "@/lib/storage";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp", "avif", "heif"]);

export class ImageError extends Error {}

/**
 * Valide et normalise une photo : le format est vérifié sur le contenu réel du fichier
 * (pas sur son extension), l'orientation EXIF est appliquée, les métadonnées (GPS…) sont
 * supprimées, l'image est ramenée à 2000 × 2500 px maximum et convertie en WebP.
 * 2000 px : assez pour un affichage net sur écran Retina et pour la loupe de la fiche produit ;
 * le site sert ensuite automatiquement des versions plus légères selon l'écran.
 */
export async function processAndStoreImage(input: Buffer): Promise<string> {
  if (input.byteLength > MAX_UPLOAD_BYTES)
    throw new ImageError("Image trop lourde (4 Mo maximum).");

  let meta: Metadata;
  try {
    meta = await sharp(input).metadata();
  } catch {
    throw new ImageError("Ce fichier n'est pas une image valide.");
  }
  if (!meta.format || !ACCEPTED_FORMATS.has(meta.format)) {
    throw new ImageError("Format non pris en charge (JPEG, PNG, WebP, AVIF ou HEIC).");
  }

  const output = await sharp(input)
    .rotate()
    .resize({ width: 2000, height: 2500, fit: "inside", withoutEnlargement: true })
    // smartSubsample : couleurs plus nettes sur les visuels imprimés (rouge sur noir…)
    .webp({ quality: 82, smartSubsample: true })
    .toBuffer();

  const key = `products/${randomUUID()}.webp`;
  await putObject(key, output);
  return key;
}

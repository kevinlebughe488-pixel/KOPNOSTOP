import "server-only";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";

/**
 * Stockage des photos produits.
 * - local    : fichiers sur disque, servis par la route /media/[...key] (développement)
 * - supabase : bucket public Supabase Storage via son API REST (production)
 *
 * Les clés sont générées par le serveur (`products/<uuid>.webp`), jamais par l'utilisateur.
 */
const KEY_PATTERN = /^[a-z0-9/_-]+\.webp$/;

function assertKey(key: string) {
  if (!KEY_PATTERN.test(key) || key.includes("..")) throw new Error("Clé de stockage invalide");
}

// Pilote local réservé au développement : exclu du traçage des fichiers du build,
// sinon tout le projet serait embarqué dans le code serveur déployé.
const localRoot = () => path.resolve(/*turbopackIgnore: true*/ process.cwd(), env.LOCAL_UPLOAD_DIR);

const supabaseObjectUrl = (key: string) =>
  `${env.SUPABASE_URL}/storage/v1/object/${env.SUPABASE_STORAGE_BUCKET}/${key}`;

/**
 * Nouvelles clés secrètes Supabase (« sb_secret_… ») : uniquement dans l'en-tête `apikey`
 * (ce ne sont pas des JWT). Anciennes clés « service_role » (JWT, retirées début 2027) :
 * `apikey` + `Authorization: Bearer`.
 */
const supabaseHeaders = (): Record<string, string> => {
  const key = env.SUPABASE_SECRET_KEY;
  return key.startsWith("sb_") ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
};

export async function putObject(key: string, data: Buffer, contentType = "image/webp") {
  assertKey(key);
  if (env.STORAGE_DRIVER === "local") {
    const file = path.join(localRoot(), key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, data);
    return;
  }
  const res = await fetch(supabaseObjectUrl(key), {
    method: "POST",
    headers: { ...supabaseHeaders(), "Content-Type": contentType, "x-upsert": "true" },
    body: new Uint8Array(data),
  });
  if (!res.ok) throw new Error(`Échec de l'envoi vers Supabase Storage (${res.status})`);
}

export async function deleteObject(key: string) {
  assertKey(key);
  if (env.STORAGE_DRIVER === "local") {
    await unlink(path.join(localRoot(), key)).catch(() => undefined);
    return;
  }
  await fetch(`${env.SUPABASE_URL}/storage/v1/object/${env.SUPABASE_STORAGE_BUCKET}`, {
    method: "DELETE",
    headers: { ...supabaseHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: [key] }),
  });
}

/** Lecture locale, utilisée uniquement par la route /media en mode "local". */
export async function readLocalObject(key: string): Promise<Buffer | null> {
  if (env.STORAGE_DRIVER !== "local") return null;
  try {
    assertKey(key);
    return await readFile(path.join(localRoot(), key));
  } catch {
    return null;
  }
}

export function publicUrl(key: string): string {
  if (env.STORAGE_DRIVER === "local") return `/media/${key}`;
  return `${env.SUPABASE_URL}/storage/v1/object/public/${env.SUPABASE_STORAGE_BUCKET}/${key}`;
}

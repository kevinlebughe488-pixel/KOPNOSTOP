/**
 * Fonction Supabase « photos » : envoi et suppression des photos produits
 * dans le bucket public `products`.
 *
 * Elle n'est appelée que par le serveur du site (Vercel), jamais par le navigateur.
 * Le site s'authentifie avec un secret partagé (variable SUPABASE_PHOTO_FUNCTION_SECRET
 * côté Vercel, en-tête `x-kopnostop-secret`). Ce fichier ne contient que l'empreinte
 * SHA-256 de ce secret : le secret lui-même n'est ni dans le code ni dans le dépôt.
 * La clé secrète Supabase reste ici, dans l'environnement de la fonction : elle ne
 * quitte jamais Supabase.
 *
 * Déploiement : `supabase functions deploy photos --no-verify-jwt`
 * Changer de secret : générer un nouveau secret, remplacer l'empreinte ci-dessous,
 * redéployer, puis mettre à jour la variable sur Vercel.
 */

const SECRET_SHA256 = "ced5fe7fe8e945ed415f3066b2d5efca7a8b7f8accd08dd2490a4577ba11bf64";
const BUCKET = "products";
const KEY_PATTERN = /^[a-z0-9/_-]+\.webp$/;
const MAX_BYTES = 5 * 1024 * 1024;

const encoder = new TextEncoder();

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Nouvelle clé `sb_secret_…` si disponible, sinon l'ancienne clé `service_role`. */
function storageHeaders(): Record<string, string> {
  let key = "";
  try {
    key = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default ?? "";
  } catch {
    key = "";
  }
  if (!key) key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  return key.startsWith("sb_") ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
}

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  const provided = req.headers.get("x-kopnostop-secret") ?? "";
  if (!provided || !constantTimeEqual(await sha256Hex(provided), SECRET_SHA256)) {
    return json({ error: "unauthorized" }, 401);
  }

  const key = new URL(req.url).searchParams.get("key") ?? "";
  if (!KEY_PATTERN.test(key) || key.includes("..")) return json({ error: "invalid key" }, 400);

  const objectBase = `${Deno.env.get("SUPABASE_URL")}/storage/v1/object/${BUCKET}`;

  if (req.method === "PUT") {
    if (req.headers.get("content-type") !== "image/webp") return json({ error: "webp only" }, 415);
    const body = new Uint8Array(await req.arrayBuffer());
    if (body.byteLength === 0 || body.byteLength > MAX_BYTES) return json({ error: "size" }, 413);
    const res = await fetch(`${objectBase}/${key}`, {
      method: "POST",
      headers: { ...storageHeaders(), "Content-Type": "image/webp", "x-upsert": "true" },
      body,
    });
    if (!res.ok) console.error("storage upload failed", res.status, await res.text());
    return json({ ok: res.ok }, res.ok ? 200 : 502);
  }

  if (req.method === "DELETE") {
    const res = await fetch(objectBase, {
      method: "DELETE",
      headers: { ...storageHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes: [key] }),
    });
    if (!res.ok) console.error("storage delete failed", res.status, await res.text());
    return json({ ok: res.ok }, res.ok ? 200 : 502);
  }

  return json({ error: "method not allowed" }, 405);
});

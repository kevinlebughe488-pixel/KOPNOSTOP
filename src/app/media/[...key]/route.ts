import { readLocalObject } from "@/lib/storage";

/** Sert les photos en mode de stockage "local" (développement). En production, les URLs pointent vers Supabase. */
export async function GET(_req: Request, { params }: RouteContext<"/media/[...key]">) {
  const { key } = await params;
  const data = await readLocalObject(key.join("/"));
  if (!data) return new Response("Introuvable", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      // Les clés sont des UUID : un fichier ne change jamais de contenu
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

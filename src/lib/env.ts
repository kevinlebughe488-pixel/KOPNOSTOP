import "server-only";
import { z } from "zod";

/**
 * Variables d'environnement serveur, validées au démarrage.
 * Aucune n'est préfixée NEXT_PUBLIC_ : elles ne partent jamais au navigateur.
 */
const schema = z
  .object({
    DATABASE_URL: z.string().min(1, "DATABASE_URL manquante"),
    STORAGE_DRIVER: z.enum(["local", "supabase"]).default("local"),
    LOCAL_UPLOAD_DIR: z.string().default(".uploads"),
    SUPABASE_URL: z.string().optional().default(""),
    SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(""),
    SUPABASE_STORAGE_BUCKET: z.string().default("products"),
    SITE_URL: z.string().default("http://localhost:3000"),
  })
  .superRefine((v, ctx) => {
    if (v.STORAGE_DRIVER === "supabase" && (!v.SUPABASE_URL || !v.SUPABASE_SERVICE_ROLE_KEY)) {
      ctx.addIssue({
        code: "custom",
        message: "STORAGE_DRIVER=supabase exige SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY",
      });
    }
  });

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(
    "Configuration invalide :\n" + parsed.error.issues.map((i) => `- ${i.message}`).join("\n"),
  );
}

export const env = parsed.data;

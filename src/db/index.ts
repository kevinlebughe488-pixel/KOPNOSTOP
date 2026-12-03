import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

/**
 * Client unique réutilisé entre les rechargements à chaud en développement.
 *
 * Production (Vercel + Supabase) : utiliser le pooler Supabase en mode **session**
 * (port 5432). En mode transaction (port 6543), des requêtes envoyées à la suite sur une
 * même connexion se retrouvaient coupées : la base attendait la fin de la requête
 * (« ClientRead ») pendant que le site attendait la réponse, jusqu'à bloquer toutes les pages.
 * En mode session, chaque connexion ouverte réserve une connexion à la base : on en ouvre
 * peu (`max`) et on ferme celles qui ne servent plus (`idle_timeout`, `max_lifetime`).
 * `prepare: false` reste nécessaire derrière un pooler.
 */
const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

const isProduction = process.env.NODE_ENV === "production";

const client =
  globalForDb.pg ??
  postgres(env.DATABASE_URL, {
    prepare: false,
    max: isProduction ? 4 : 10,
    idle_timeout: isProduction ? 20 : 0,
    max_lifetime: 60 * 30,
    connect_timeout: 10,
  });

if (process.env.NODE_ENV !== "production") globalForDb.pg = client;

export const db = drizzle(client, { schema });
export type Db = typeof db;

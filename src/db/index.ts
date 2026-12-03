import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/lib/env";
import * as schema from "./schema";

/**
 * Connexion à PostgreSQL via node-postgres (`pg`).
 *
 * Production (Vercel + Supabase) : pooler Supabase en mode **transaction** (port 6543),
 * fait pour les fonctions serverless. node-postgres envoie une seule requête à la fois par
 * connexion, en un aller-retour, sans requête préparée nommée : c'est ce qu'attend ce pooler.
 * (postgres-js, utilisé avant, enchaînait plusieurs requêtes sur la même connexion et
 * décrivait chaque requête en deux temps : derrière le pooler, certaines restaient bloquées
 * côté base, jusqu'à figer tout le back-office.)
 *
 * TLS : avec `sslmode=require` dans DATABASE_URL, la connexion est chiffrée sans vérifier
 * le certificat (comportement libpq de `require`). node-postgres traiterait sinon `require`
 * comme `verify-full`, refusé par le certificat du pooler Supabase.
 *
 * Client unique réutilisé entre les rechargements à chaud en développement.
 */
const globalForDb = globalThis as unknown as { pgPool?: Pool };

function createPool(): Pool {
  const url = new URL(env.DATABASE_URL);
  const sslRequired = url.searchParams.get("sslmode") === "require";
  url.searchParams.delete("sslmode");
  const isProduction = process.env.NODE_ENV === "production";

  return new Pool({
    connectionString: url.toString(),
    ssl: sslRequired ? { rejectUnauthorized: false } : undefined,
    max: isProduction ? 5 : 10,
    idleTimeoutMillis: isProduction ? 20_000 : 30_000,
    connectionTimeoutMillis: 10_000,
    maxLifetimeSeconds: 60 * 30,
  });
}

const pool = globalForDb.pgPool ?? createPool();

if (process.env.NODE_ENV !== "production") globalForDb.pgPool = pool;

export const db = drizzle(pool, { schema });
export type Db = typeof db;

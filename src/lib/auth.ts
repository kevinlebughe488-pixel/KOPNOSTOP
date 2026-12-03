import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { admins, sessions } from "@/db/schema";

export const SESSION_COOKIE = "kns_admin";
const SESSION_DAYS = 7;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const BCRYPT_COST = 12;
/** Comparé quand l'e-mail n'existe pas, pour que la réponse prenne le même temps. */
const DUMMY_HASH = "$2b$12$RUDgFllxBduEj4XvD0PsBecN1aGmjUNiwx3IK1iMdZug8jAI3v1C2";

export type CurrentAdmin = { id: string; email: string };

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_COST);
}

export type LoginResult = { ok: true; adminId: string } | { ok: false; reason: "invalid" | "locked" };

export async function verifyCredentials(email: string, password: string): Promise<LoginResult> {
  const admin = await db.query.admins.findFirst({
    where: eq(admins.email, email.trim().toLowerCase()),
  });

  if (!admin) {
    await bcrypt.compare(password, DUMMY_HASH);
    return { ok: false, reason: "invalid" };
  }
  if (admin.lockedUntil && admin.lockedUntil > new Date()) {
    return { ok: false, reason: "locked" };
  }

  if (!(await bcrypt.compare(password, admin.passwordHash))) {
    // Incrément atomique : des tentatives simultanées ne peuvent pas contourner le compteur.
    const [row] = await db
      .update(admins)
      .set({ failedAttempts: sql`${admins.failedAttempts} + 1` })
      .where(eq(admins.id, admin.id))
      .returning({ attempts: admins.failedAttempts });
    if (row.attempts >= MAX_FAILED_ATTEMPTS) {
      await db
        .update(admins)
        .set({ failedAttempts: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) })
        .where(eq(admins.id, admin.id));
      return { ok: false, reason: "locked" };
    }
    return { ok: false, reason: "invalid" };
  }

  await db
    .update(admins)
    .set({ failedAttempts: 0, lockedUntil: null })
    .where(eq(admins.id, admin.id));
  return { ok: true, adminId: admin.id };
}

/** Ouvre une session : seul le hachage du jeton est stocké, le jeton part en cookie httpOnly. */
export async function createSession(adminId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);

  await db.delete(sessions).where(and(eq(sessions.adminId, adminId), lt(sessions.expiresAt, new Date())));
  await db.insert(sessions).values({ id: hashToken(token), adminId, expiresAt });

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
  store.set(SESSION_COOKIE, "", { path: "/admin", maxAge: 0 });
}

/** Admin connecté (vérifié en base), ou null. Mémorisé pour la durée d'une requête. */
export const getCurrentAdmin = cache(async (): Promise<CurrentAdmin | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const [row] = await db
    .select({ id: admins.id, email: admins.email })
    .from(sessions)
    .innerJoin(admins, eq(admins.id, sessions.adminId))
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);

  return row ?? null;
});

/**
 * À appeler en tête de CHAQUE page admin et de CHAQUE action serveur admin.
 * Le proxy et le layout ne suffisent pas : une action serveur peut être appelée directement.
 */
export async function requireAdmin(): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

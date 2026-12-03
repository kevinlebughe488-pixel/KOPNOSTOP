/**
 * Crée le compte administrateur, ou change son mot de passe s'il existe déjà.
 *
 *   npm run admin:create                                   (questions interactives)
 *   ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run admin:create    (non interactif, ex. en CI)
 *
 * Aucun mot de passe par défaut n'existe dans le code.
 */
import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { admins, sessions } from "@/db/schema";
import { hashPassword } from "@/lib/password";

async function ask(question: string, hidden = false): Promise<string> {
  let muted = false;
  const output = new Writable({
    write(chunk, _enc, cb) {
      if (!muted) process.stdout.write(chunk);
      cb();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  const pending = rl.question(question);
  muted = hidden;
  const answer = await pending;
  rl.close();
  if (hidden) process.stdout.write("\n");
  return answer.trim();
}

async function main() {
  const email = z
    .email("E-mail invalide")
    .parse((process.env.ADMIN_EMAIL || (await ask("E-mail administrateur : "))).toLowerCase());
  const password = z
    .string()
    .min(12, "Le mot de passe doit faire au moins 12 caractères")
    .parse(process.env.ADMIN_PASSWORD || (await ask("Mot de passe (12 caractères min.) : ", true)));

  const passwordHash = await hashPassword(password);
  const existing = await db.query.admins.findFirst({ where: eq(admins.email, email) });

  if (existing) {
    await db
      .update(admins)
      .set({ passwordHash, failedAttempts: 0, lockedUntil: null })
      .where(eq(admins.id, existing.id));
    await db.delete(sessions).where(eq(sessions.adminId, existing.id));
    console.log(`Mot de passe mis à jour pour ${email} (sessions existantes fermées).`);
  } else {
    await db.insert(admins).values({ email, passwordHash });
    console.log(`Compte administrateur créé : ${email}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err instanceof z.ZodError ? err.issues.map((i) => i.message).join("\n") : err);
    process.exit(1);
  });

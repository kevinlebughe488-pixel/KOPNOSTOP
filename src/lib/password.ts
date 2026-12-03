import bcrypt from "bcryptjs";

/** Coût bcrypt 12 : ~250 ms par vérification, assez lent pour décourager la force brute. */
export const BCRYPT_COST = 12;

export function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_COST);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

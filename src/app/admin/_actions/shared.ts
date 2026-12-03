export type FormState =
  | {
      ok: boolean;
      message: string;
      errors?: Record<string, string>;
    }
  | undefined;

/** Code d'erreur Postgres (23505 = doublon, 23503 = clé étrangère utilisée). */
export function pgErrorCode(err: unknown): string | undefined {
  const e = err as { code?: string; cause?: { code?: string } } | null;
  return e?.code ?? e?.cause?.code;
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

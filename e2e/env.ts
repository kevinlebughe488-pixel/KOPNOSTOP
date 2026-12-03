/**
 * Configuration des tests de bout en bout. Base et dossier d'images séparés du développement.
 * Le mot de passe admin ci-dessous n'existe que dans la base de test locale.
 */
export const E2E_PORT = Number(process.env.E2E_PORT ?? 3100);

export const E2E_ENV = {
  DATABASE_URL:
    process.env.E2E_DATABASE_URL ??
    "postgres://kopnostop:kopnostop_dev@localhost:5432/kopnostop_test",
  STORAGE_DRIVER: "local",
  LOCAL_UPLOAD_DIR: ".uploads-test",
  SITE_URL: `http://localhost:${E2E_PORT}`,
  ADMIN_EMAIL: "admin@e2e.test",
  ADMIN_PASSWORD: "e2e-mot-de-passe-local-uniquement",
};

if (!new URL(E2E_ENV.DATABASE_URL).pathname.includes("test")) {
  throw new Error("Les tests e2e doivent viser une base dont le nom contient « test ».");
}

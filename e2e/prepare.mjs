/**
 * Prépare la base de test avant le build e2e : migration, données de démo, compte admin.
 * Lancé par playwright.config.ts (webServer) avec les variables de e2e/env.ts.
 * Garde-fou : refuse de toucher une base ou un dossier dont le nom ne contient pas « test ».
 */
import { execSync } from "node:child_process";
import { rmSync } from "node:fs";

const dbUrl = process.env.DATABASE_URL ?? "";
const uploadDir = process.env.LOCAL_UPLOAD_DIR ?? "";
if (!dbUrl || !new URL(dbUrl).pathname.includes("test") || !uploadDir.includes("test")) {
  console.error(
    "Refusé : DATABASE_URL et LOCAL_UPLOAD_DIR doivent désigner une base/un dossier de test.",
  );
  process.exit(1);
}

rmSync(uploadDir, { recursive: true, force: true });
for (const cmd of ["npx drizzle-kit migrate", "npm run db:seed", "npm run admin:create"]) {
  execSync(cmd, { stdio: "inherit", env: process.env });
}

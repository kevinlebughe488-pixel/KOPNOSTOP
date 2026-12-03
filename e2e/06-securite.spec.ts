import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { expect, request as playwrightRequest, test, type Request } from "@playwright/test";
import { E2E_ENV } from "./env";
import { login, open, sql } from "./helpers";

test.describe.configure({ mode: "serial" });

const getTagline = async () =>
  (await sql<{ tagline: string }[]>`select tagline from settings`)[0].tagline;

test("sans cookie, /admin redirige vers la connexion (avant tout rendu)", async ({ request }) => {
  for (const url of ["/admin", "/admin/produits", "/admin/parametres"]) {
    const res = await request.get(url, { maxRedirects: 0 });
    expect(res.status(), url).toBe(307);
    expect(res.headers()["location"]).toMatch(/\/admin\/login$/);
  }
});

test("un cookie de session falsifié ne donne accès à aucune donnée", async ({ page, context }) => {
  const forged = "a".repeat(43);
  // Le HTML brut renvoyé ne contient aucune donnée du back-office…
  const res = await context.request.get("/admin/produits", {
    headers: { cookie: `kns_admin=${forged}` },
    maxRedirects: 0,
  });
  const html = await res.text();
  expect(html).not.toContain("Classic Chrome");
  expect(html).not.toContain("Time Is Money");
  expect(html).not.toContain("Pièces en stock");

  // …et le navigateur termine sur la page de connexion.
  await context.addCookies([
    { name: "kns_admin", value: forged, domain: "localhost", path: "/admin" },
  ]);
  await open(page, "/admin/produits");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { name: "Administration" })).toBeVisible();
});

test("une action serveur rejouée sans session valide ne modifie pas la base", async ({ page }) => {
  await login(page);
  await open(page, "/admin/parametres");
  const original = await getTagline();

  // 1. On capture la requête d'action serveur réelle… sans la laisser partir.
  let captured: Request | undefined;
  await page.route("**/admin/parametres", async (route) => {
    const req = route.request();
    if (req.method() === "POST" && req.headers()["next-action"]) {
      captured = req;
      await route.abort();
    } else await route.continue();
  });
  await page.getByLabel("Accroche").fill("PIRATÉ");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect.poll(() => captured).toBeDefined();

  const url = captured!.url();
  const body = captured!.postDataBuffer()!;
  const headers = Object.fromEntries(
    Object.entries(captured!.headers()).filter(
      ([k]) => !["cookie", "host", "content-length"].includes(k.toLowerCase()),
    ),
  );
  const sessionCookie = (await page.context().cookies()).find((c) => c.name === "kns_admin")!;
  const replay = async (cookie?: string) => {
    const ctx = await playwrightRequest.newContext();
    const res = await ctx.post(url, {
      headers: cookie ? { ...headers, cookie } : headers,
      data: body,
      maxRedirects: 0,
    });
    await ctx.dispose();
    return res;
  };

  // 2. Sans cookie : bloqué par le proxy.
  await replay();
  expect(await getTagline()).toBe(original);

  // 3. Avec un cookie inventé : passe le proxy, refusé par requireAdmin() côté serveur.
  await replay(`kns_admin=${"b".repeat(43)}`);
  expect(await getTagline()).toBe(original);

  // 4. Contrôle positif : la même requête AVEC la vraie session fonctionne,
  //    ce qui prouve que les refus ci-dessus viennent bien de la vérification d'accès.
  await replay(`kns_admin=${sessionCookie.value}`);
  expect(await getTagline()).toBe("PIRATÉ");

  await sql`update settings set tagline = ${original}`;
});

test("blocage après 5 mots de passe erronés, même avec le bon ensuite", async ({ page }) => {
  for (let i = 0; i < 5; i++) {
    await open(page, "/admin/login");
    await page.getByLabel("E-mail").fill(E2E_ENV.ADMIN_EMAIL);
    await page.getByLabel("Mot de passe").fill(`faux-${i}`);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page.getByText(/incorrect|Trop de tentatives/)).toBeVisible();
  }
  await page.getByLabel("Mot de passe").fill(E2E_ENV.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("Trop de tentatives. Compte bloqué 15 minutes.")).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/login$/);

  await sql`update admins set failed_attempts = 0, locked_until = null`;
});

test("les photos ne permettent pas de lire d'autres fichiers du serveur", async ({ request }) => {
  for (const url of [
    "/media/..%2F..%2Fpackage.json",
    "/media/%2e%2e/%2e%2e/.env",
    "/media/products/..%2F..%2F..%2Fpackage.json",
    "/media/products/inexistant.webp",
  ]) {
    const res = await request.get(url);
    expect(res.status(), url).toBe(404);
    expect(await res.text()).not.toContain("kopnostop");
  }
});

test("en-têtes de sécurité et back-office non indexé", async ({ request }) => {
  const home = await request.get("/");
  expect(home.headers()["x-frame-options"]).toBe("DENY");
  expect(home.headers()["x-content-type-options"]).toBe("nosniff");
  expect(home.headers()["x-powered-by"]).toBeUndefined();
  const admin = await request.get("/admin/login");
  expect(admin.headers()["x-robots-tag"]).toContain("noindex");
});

test("aucun secret serveur dans le code envoyé au navigateur", () => {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = path.join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith(".js")) files.push(p);
    }
  };
  walk(path.join(process.cwd(), ".next", "static"));
  expect(files.length).toBeGreaterThan(0);
  const dbPassword = new URL(E2E_ENV.DATABASE_URL).password;
  for (const f of files) {
    const js = readFileSync(f, "utf8");
    expect(js, f).not.toContain(E2E_ENV.DATABASE_URL);
    expect(js, f).not.toContain(dbPassword);
    expect(js, f).not.toContain("SUPABASE_SECRET_KEY");
    expect(js, f).not.toContain("password_hash");
  }
});

test("RLS activé sur toutes les tables (API publique Supabase bloquée)", async () => {
  const rows = await sql<{ relname: string; relrowsecurity: boolean }[]>`
    select c.relname, c.relrowsecurity from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'`;
  expect(rows.length).toBe(8);
  for (const r of rows) expect(r.relrowsecurity, r.relname).toBe(true);
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Forme des requêtes envoyées à Supabase Storage (fetch simulé).
 * Ne remplace pas un essai sur un vrai projet Supabase : voir docs/DEPLOIEMENT.md.
 */
async function loadStorage(key: string) {
  vi.resetModules();
  vi.stubEnv("DATABASE_URL", "postgres://x@localhost/x");
  vi.stubEnv("STORAGE_DRIVER", "supabase");
  vi.stubEnv("SUPABASE_URL", "https://abcd.supabase.co");
  vi.stubEnv("SUPABASE_SECRET_KEY", key);
  vi.stubEnv("SUPABASE_STORAGE_BUCKET", "products");
  return import("@/lib/storage");
}

const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));

beforeEach(() => {
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const KEY = "products/0eb7e95f-b100-4e6b-afe7-94f1526d7f05.webp";

describe("pilote Supabase Storage", () => {
  it("envoie une photo avec une clé secrète sb_secret_ (en-tête apikey seul)", async () => {
    const storage = await loadStorage("sb_secret_test");
    await storage.putObject(KEY, Buffer.from("webp"));
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`https://abcd.supabase.co/storage/v1/object/products/${KEY}`);
    expect(init.method).toBe("POST");
    const headers = init.headers as Record<string, string>;
    expect(headers.apikey).toBe("sb_secret_test");
    expect(headers.Authorization).toBeUndefined();
    expect(headers["Content-Type"]).toBe("image/webp");
  });

  it("ajoute Authorization: Bearer pour une ancienne clé service_role (JWT)", async () => {
    const storage = await loadStorage("eyJhbGciOiJIUzI1NiJ9.e30.sig");
    await storage.putObject(KEY, Buffer.from("webp"));
    const headers = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1]
      .headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer eyJhbGciOiJIUzI1NiJ9.e30.sig");
  });

  it("signale un échec d'envoi au lieu de l'ignorer", async () => {
    const storage = await loadStorage("sb_secret_test");
    fetchMock.mockResolvedValueOnce(new Response("nope", { status: 403 }));
    await expect(storage.putObject(KEY, Buffer.from("webp"))).rejects.toThrow("403");
  });

  it("supprime via l'API de suppression groupée", async () => {
    const storage = await loadStorage("sb_secret_test");
    await storage.deleteObject(KEY);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://abcd.supabase.co/storage/v1/object/products");
    expect(init.method).toBe("DELETE");
    expect(JSON.parse(init.body as string)).toEqual({ prefixes: [KEY] });
  });

  it("construit l'URL publique du bucket", async () => {
    const storage = await loadStorage("sb_secret_test");
    expect(storage.publicUrl(KEY)).toBe(
      `https://abcd.supabase.co/storage/v1/object/public/products/${KEY}`,
    );
  });

  it("refuse une clé de stockage suspecte", async () => {
    const storage = await loadStorage("sb_secret_test");
    await expect(storage.putObject("../.env", Buffer.from("x"))).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("pilote Supabase via la fonction « photos » (sans clé secrète sur le site)", () => {
  const SECRET = "f".repeat(64);

  async function loadViaFunction(secret = SECRET) {
    vi.stubEnv("SUPABASE_PHOTO_FUNCTION_SECRET", secret);
    return loadStorage("");
  }

  it("envoie la photo à la fonction avec le secret partagé, sans clé Supabase", async () => {
    const storage = await loadViaFunction();
    await storage.putObject(KEY, Buffer.from("webp"));
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`https://abcd.supabase.co/functions/v1/photos?key=${encodeURIComponent(KEY)}`);
    expect(init.method).toBe("PUT");
    const headers = init.headers as Record<string, string>;
    expect(headers["x-kopnostop-secret"]).toBe(SECRET);
    expect(headers["Content-Type"]).toBe("image/webp");
    expect(headers.apikey).toBeUndefined();
    expect(headers.Authorization).toBeUndefined();
  });

  it("signale un refus de la fonction", async () => {
    const storage = await loadViaFunction();
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 401 }));
    await expect(storage.putObject(KEY, Buffer.from("webp"))).rejects.toThrow("401");
  });

  it("supprime via la fonction", async () => {
    const storage = await loadViaFunction();
    await storage.deleteObject(KEY);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`https://abcd.supabase.co/functions/v1/photos?key=${encodeURIComponent(KEY)}`);
    expect(init.method).toBe("DELETE");
    expect((init.headers as Record<string, string>)["x-kopnostop-secret"]).toBe(SECRET);
  });

  it("garde l'URL publique du bucket pour l'affichage", async () => {
    const storage = await loadViaFunction();
    expect(storage.publicUrl(KEY)).toBe(
      `https://abcd.supabase.co/storage/v1/object/public/products/${KEY}`,
    );
  });

  it("préfère la clé secrète si les deux sont fournies", async () => {
    vi.stubEnv("SUPABASE_PHOTO_FUNCTION_SECRET", SECRET);
    const storage = await loadStorage("sb_secret_test");
    await storage.putObject(KEY, Buffer.from("webp"));
    const [url] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`https://abcd.supabase.co/storage/v1/object/products/${KEY}`);
  });

  it("refuse de démarrer sans clé ni secret de fonction", async () => {
    await expect(loadStorage("")).rejects.toThrow("SUPABASE_SECRET_KEY");
  });

  it("refuse un secret de fonction trop court", async () => {
    await expect(loadViaFunction("court")).rejects.toThrow("32 caractères");
  });
});

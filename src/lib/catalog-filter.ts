import type { CatalogProduct } from "@/lib/server/catalog";

export type CatalogFilters = {
  q?: string;
  /** slug de couleur, ex. « noir » */
  couleur?: string;
  /** libellé de taille, insensible à la casse, ex. « xl » */
  taille?: string;
  /** uniquement les articles disponibles */
  dispo?: boolean;
};

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export function readFilters(params: Record<string, string | string[] | undefined>): CatalogFilters {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  return {
    q: one(params.q)?.slice(0, 80),
    couleur: one(params.couleur),
    taille: one(params.taille),
    dispo: one(params.dispo) === "1",
  };
}

/**
 * Un produit correspond s'il possède AU MOINS UNE variante qui respecte
 * tous les filtres à la fois (ex. « Blanc » + « XL » + disponible).
 */
export function filterProducts(products: CatalogProduct[], f: CatalogFilters): CatalogProduct[] {
  const words = f.q ? fold(f.q).split(/\s+/).filter(Boolean) : [];

  return products.filter((p) => {
    if (words.length) {
      const haystack = fold(`${p.name} ${p.description} ${p.colors.map((c) => c.name).join(" ")}`);
      if (!words.every((w) => haystack.includes(w))) return false;
    }
    if (!f.couleur && !f.taille && !f.dispo) return true;

    const colorId = f.couleur ? p.colors.find((c) => c.slug === f.couleur)?.id : undefined;
    const sizeId = f.taille
      ? p.sizes.find((s) => s.label.toLowerCase() === f.taille!.toLowerCase())?.id
      : undefined;
    if ((f.couleur && !colorId) || (f.taille && !sizeId)) return false;

    return p.variants.some(
      (v) =>
        (!colorId || v.colorId === colorId) &&
        (!sizeId || v.sizeId === sizeId) &&
        (!f.dispo || v.stock > 0),
    );
  });
}

/** Couleurs et tailles réellement présentes dans le catalogue, pour construire les filtres. */
export function filterOptions(products: CatalogProduct[]) {
  const colors = new Map<string, { slug: string; name: string; hex: string }>();
  const sizes = new Map<string, string>();
  for (const p of products) {
    for (const c of p.colors) colors.set(c.slug, { slug: c.slug, name: c.name, hex: c.hex });
    for (const s of p.sizes) sizes.set(s.label.toLowerCase(), s.label);
  }
  return {
    colors: [...colors.values()],
    // l'ordre des tailles suit celui défini dans le back-office (déjà trié par produit)
    sizes: [...sizes.entries()].map(([value, label]) => ({ value, label })),
  };
}

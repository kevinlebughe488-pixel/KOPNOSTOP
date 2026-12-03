import { describe, expect, it } from "vitest";
import { filterOptions, filterProducts, readFilters } from "@/lib/catalog-filter";
import type { CatalogProduct } from "@/lib/server/catalog";

const NOIR = { id: "c-noir", name: "Noir", hex: "#0b0b0b", slug: "noir", inStock: true };
const BLANC = { id: "c-blanc", name: "Blanc", hex: "#f2f2f2", slug: "blanc", inStock: true };
const S = { id: "s-s", label: "S" };
const M = { id: "s-m", label: "M" };
const XL = { id: "s-xl", label: "XL" };

function product(over: Partial<CatalogProduct>): CatalogProduct {
  return {
    id: "p",
    slug: "p",
    name: "P",
    description: "",
    priceCents: 2500,
    images: [],
    colors: [],
    sizes: [],
    variants: [],
    totalStock: 0,
    ...over,
  };
}

const chrome = product({
  id: "p1",
  slug: "classic-chrome",
  name: "Classic Chrome",
  description: "Logo chromé sur la poitrine.",
  colors: [NOIR, BLANC],
  sizes: [S, M, XL],
  variants: [
    { id: "v1", colorId: NOIR.id, sizeId: S.id, stock: 5 },
    { id: "v2", colorId: NOIR.id, sizeId: XL.id, stock: 0 },
    { id: "v3", colorId: BLANC.id, sizeId: M.id, stock: 2 },
  ],
});

const money = product({
  id: "p2",
  slug: "time-is-money",
  name: "Time Is Money",
  description: "Imprimé au dos.",
  colors: [BLANC],
  sizes: [S, XL],
  variants: [
    { id: "v4", colorId: BLANC.id, sizeId: S.id, stock: 0 },
    { id: "v5", colorId: BLANC.id, sizeId: XL.id, stock: 1 },
  ],
});

const all = [chrome, money];
const slugs = (ps: CatalogProduct[]) => ps.map((p) => p.slug);

describe("readFilters", () => {
  it("lit et nettoie les paramètres d'URL", () => {
    expect(readFilters({ q: "  chrome ", couleur: "noir", taille: "xl", dispo: "1" })).toEqual({
      q: "chrome",
      couleur: "noir",
      taille: "xl",
      dispo: true,
    });
  });

  it("prend la première valeur d'un paramètre répété et ignore les valeurs vides", () => {
    expect(readFilters({ couleur: ["blanc", "noir"], q: "   ", dispo: "0" })).toEqual({
      q: undefined,
      couleur: "blanc",
      taille: undefined,
      dispo: false,
    });
  });

  it("borne la recherche à 80 caractères", () => {
    expect(readFilters({ q: "x".repeat(500) }).q).toHaveLength(80);
  });
});

describe("filterProducts", () => {
  it("sans filtre, renvoie tout", () => {
    expect(slugs(filterProducts(all, {}))).toEqual(["classic-chrome", "time-is-money"]);
  });

  it("recherche insensible aux accents et à la casse, sur nom, description et couleurs", () => {
    expect(slugs(filterProducts(all, { q: "CHROME" }))).toEqual(["classic-chrome"]);
    expect(slugs(filterProducts(all, { q: "chrome" }))).toEqual(["classic-chrome"]);
    expect(slugs(filterProducts(all, { q: "imprime dos" }))).toEqual(["time-is-money"]);
    expect(slugs(filterProducts(all, { q: "noir" }))).toEqual(["classic-chrome"]);
    expect(filterProducts(all, { q: "hoodie" })).toEqual([]);
  });

  it("filtre par couleur et par taille", () => {
    expect(slugs(filterProducts(all, { couleur: "noir" }))).toEqual(["classic-chrome"]);
    expect(slugs(filterProducts(all, { taille: "xl" }))).toEqual([
      "classic-chrome",
      "time-is-money",
    ]);
  });

  it("exige qu'UNE MÊME variante respecte tous les filtres", () => {
    // Classic Chrome a du Noir et du XL, mais la variante Noir/XL est épuisée.
    expect(slugs(filterProducts(all, { couleur: "noir", taille: "xl", dispo: true }))).toEqual([]);
    // Il existe bien une variante Noir/XL (épuisée) si on ne filtre pas le stock.
    expect(slugs(filterProducts(all, { couleur: "noir", taille: "xl" }))).toEqual([
      "classic-chrome",
    ]);
    // Blanc/S n'existe pas pour Classic Chrome, et est épuisé pour Time Is Money.
    expect(slugs(filterProducts(all, { couleur: "blanc", taille: "s", dispo: true }))).toEqual([]);
  });

  it("« En stock » exclut les produits sans aucune variante disponible", () => {
    const soldOut = product({
      slug: "epuise",
      colors: [NOIR],
      sizes: [S],
      variants: [{ id: "v9", colorId: NOIR.id, sizeId: S.id, stock: 0 }],
    });
    expect(slugs(filterProducts([...all, soldOut], { dispo: true }))).toEqual([
      "classic-chrome",
      "time-is-money",
    ]);
  });

  it("une couleur ou taille inconnue ne renvoie rien", () => {
    expect(filterProducts(all, { couleur: "rouge" })).toEqual([]);
    expect(filterProducts(all, { taille: "xxxl" })).toEqual([]);
  });
});

describe("filterOptions", () => {
  it("liste les couleurs et tailles présentes, sans doublon", () => {
    const opts = filterOptions(all);
    expect(opts.colors.map((c) => c.slug)).toEqual(["noir", "blanc"]);
    expect(opts.sizes).toEqual([
      { value: "s", label: "S" },
      { value: "m", label: "M" },
      { value: "xl", label: "XL" },
    ]);
  });
});

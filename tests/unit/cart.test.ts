import { describe, expect, it } from "vitest";
import {
  addToCart,
  cartItemCount,
  cartTotalCents,
  MAX_CART_LINES,
  MAX_QTY_PER_LINE,
  parseStoredCart,
  setLineQuantity,
  type CartLine,
} from "@/lib/cart";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

describe("addToCart", () => {
  it("crée une ligne puis cumule les quantités de la même variante", () => {
    let cart: CartLine[] = [];
    cart = addToCart(cart, id(1), 2, 10);
    cart = addToCart(cart, id(1), 3, 10);
    cart = addToCart(cart, id(2), 1, 10);
    expect(cart).toEqual([
      { variantId: id(1), quantity: 5 },
      { variantId: id(2), quantity: 1 },
    ]);
  });

  it("ne dépasse jamais le stock disponible", () => {
    let cart = addToCart([], id(1), 3, 4);
    cart = addToCart(cart, id(1), 3, 4);
    expect(cart[0].quantity).toBe(4);
  });

  it("ne dépasse jamais la limite par ligne, même avec beaucoup de stock", () => {
    const cart = addToCart([], id(1), 99, 500);
    expect(cart[0].quantity).toBe(MAX_QTY_PER_LINE);
  });

  it("n'ajoute rien si la variante est épuisée", () => {
    expect(addToCart([], id(1), 1, 0)).toEqual([]);
  });

  it("refuse une nouvelle ligne au-delà du nombre maximal de lignes", () => {
    const full = Array.from({ length: MAX_CART_LINES }, (_, i) => ({
      variantId: id(i),
      quantity: 1,
    }));
    expect(addToCart(full, id(999), 1, 5)).toBe(full);
  });
});

describe("setLineQuantity", () => {
  const cart = [
    { variantId: id(1), quantity: 2 },
    { variantId: id(2), quantity: 1 },
  ];

  it("modifie la quantité d'une ligne", () => {
    expect(setLineQuantity(cart, id(1), 4)[0].quantity).toBe(4);
  });

  it("supprime la ligne quand la quantité tombe à 0", () => {
    expect(setLineQuantity(cart, id(1), 0)).toEqual([{ variantId: id(2), quantity: 1 }]);
  });

  it("borne à la limite par ligne", () => {
    expect(setLineQuantity(cart, id(1), 1000)[0].quantity).toBe(MAX_QTY_PER_LINE);
  });
});

describe("totaux", () => {
  it("compte les articles et calcule le total en centimes", () => {
    expect(
      cartItemCount([
        { variantId: id(1), quantity: 2 },
        { variantId: id(2), quantity: 3 },
      ]),
    ).toBe(5);
    expect(
      cartTotalCents([
        { unitPriceCents: 2500, quantity: 2 },
        { unitPriceCents: 2999, quantity: 3 },
      ]),
    ).toBe(5000 + 8997);
  });
});

describe("parseStoredCart", () => {
  it("relit un panier valide", () => {
    const raw = JSON.stringify([{ variantId: id(1), quantity: 2 }]);
    expect(parseStoredCart(raw)).toEqual([{ variantId: id(1), quantity: 2 }]);
  });

  it.each([
    ["null", null],
    ["JSON invalide", "{oops"],
    ["pas un tableau", '{"a":1}'],
    ["identifiant non UUID", JSON.stringify([{ variantId: "abc", quantity: 1 }])],
    ["quantité négative", JSON.stringify([{ variantId: id(1), quantity: -1 }])],
    ["quantité trop grande", JSON.stringify([{ variantId: id(1), quantity: 999 }])],
    ["identifiant manquant", JSON.stringify([{ quantity: 1 }])],
  ])("ignore les données invalides (%s)", (_, raw) => {
    expect(parseStoredCart(raw)).toEqual([]);
  });

  it("ne conserve jamais de prix venant du navigateur", () => {
    const raw = JSON.stringify([{ variantId: id(1), quantity: 1, unitPriceCents: 1 }]);
    expect(parseStoredCart(raw)).toEqual([{ variantId: id(1), quantity: 1 }]);
  });
});

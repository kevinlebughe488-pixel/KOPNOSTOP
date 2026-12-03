import { describe, expect, it } from "vitest";
import { centsToInput, formatPrice, parsePriceToCents } from "@/lib/money";

const NBSP = " ";

describe("formatPrice", () => {
  it("affiche les dollars sans centimes quand le montant est rond", () => {
    expect(formatPrice(2500)).toBe(`25${NBSP}$`);
    expect(formatPrice(0)).toBe(`0${NBSP}$`);
  });

  it("affiche toujours deux décimales quand il y a des centimes", () => {
    expect(formatPrice(2499)).toBe(`24,99${NBSP}$`);
    expect(formatPrice(2550)).toBe(`25,50${NBSP}$`);
    expect(formatPrice(5)).toBe(`0,05${NBSP}$`);
  });

  it("sépare les milliers par une espace insécable simple (pas d'espace fine)", () => {
    const s = formatPrice(125000);
    expect(s).toBe(`1${NBSP}250${NBSP}$`);
    expect(s).not.toContain(" ");
  });
});

describe("parsePriceToCents", () => {
  it.each([
    ["25", 2500],
    ["24,99", 2499],
    ["24.99", 2499],
    ["24,9", 2490],
    ["1 250", 125000],
    [" 30 $", 3000],
    ["0", 0],
  ])("« %s » → %i centimes", (input, cents) => {
    expect(parsePriceToCents(input)).toBe(cents);
  });

  it.each(["", "abc", "-5", "24,999", "1.2.3", "25€"])("refuse « %s »", (input) => {
    expect(parsePriceToCents(input)).toBeNull();
  });

  it("fait l'aller-retour avec centsToInput", () => {
    for (const cents of [0, 5, 2490, 2499, 2500, 125000]) {
      expect(parsePriceToCents(centsToInput(cents))).toBe(cents);
    }
  });
});

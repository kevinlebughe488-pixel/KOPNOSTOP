import { describe, expect, it } from "vitest";
import type { ResolvedLine } from "@/lib/cart";
import { buildOrderMessage, buildWhatsappUrl, normalizeWhatsappNumber } from "@/lib/whatsapp";

const NBSP = " ";

function line(over: Partial<ResolvedLine> = {}): ResolvedLine {
  return {
    variantId: "00000000-0000-4000-8000-000000000001",
    productId: "00000000-0000-4000-8000-0000000000aa",
    slug: "classic-chrome",
    productName: "Classic Chrome",
    colorName: "Noir",
    colorHex: "#0b0b0b",
    sizeLabel: "M",
    unitPriceCents: 2500,
    stock: 8,
    quantity: 2,
    imageUrl: null,
    ...over,
  };
}

/** Ce que WhatsApp reçoit réellement : le paramètre `text` décodé par le navigateur. */
function decodedText(url: string): string {
  return new URL(url).searchParams.get("text") ?? "";
}

describe("normalizeWhatsappNumber", () => {
  it.each([
    ["+243 81 234 5678", "243812345678"],
    ["00243812345678", "243812345678"],
    ["+1 (202) 555-0143", "12025550143"],
    ["33 6 12 34 56 78", "33612345678"],
  ])("« %s » → %s", (input, expected) => {
    expect(normalizeWhatsappNumber(input)).toBe(expected);
  });

  it.each([
    ["", "vide"],
    ["0812345678", "numéro local sans indicatif (commence par 0)"],
    ["1234567", "trop court"],
    ["1234567890123456", "trop long (> 15 chiffres)"],
    ["abc", "pas de chiffres"],
  ])("refuse « %s » (%s)", (input) => {
    expect(normalizeWhatsappNumber(input)).toBeNull();
  });
});

describe("buildOrderMessage", () => {
  it("liste chaque article avec couleur, taille, quantité, prix unitaire et sous-total", () => {
    const msg = buildOrderMessage(
      [
        line(),
        line({
          variantId: "00000000-0000-4000-8000-000000000002",
          productName: "Time Is Money",
          colorName: "Blanc",
          sizeLabel: "XL",
          unitPriceCents: 3000,
          quantity: 1,
        }),
      ],
      {},
      "KOPNOSTOP",
    );

    expect(msg).toBe(
      [
        "Bonjour KOPNOSTOP, je souhaite passer commande :",
        "",
        "*1. Classic Chrome*",
        "Couleur : Noir | Taille : M",
        `Quantité : 2 x 25${NBSP}$ = 50${NBSP}$`,
        "",
        "*2. Time Is Money*",
        "Couleur : Blanc | Taille : XL",
        `Quantité : 1 x 30${NBSP}$ = 30${NBSP}$`,
        "",
        `*Total : 80${NBSP}$* (3 articles, hors livraison)`,
        "",
        "Frais de livraison à confirmer. Commande sous réserve de disponibilité.",
      ].join("\n"),
    );
  });

  it("gère les centimes et le singulier « 1 article »", () => {
    const msg = buildOrderMessage([line({ unitPriceCents: 2499, quantity: 1 })], {}, "KOPNOSTOP");
    expect(msg).toContain(`Quantité : 1 x 24,99${NBSP}$ = 24,99${NBSP}$`);
    expect(msg).toContain(`*Total : 24,99${NBSP}$* (1 article, hors livraison)`);
  });

  it("n'ajoute la section Livraison que pour les champs remplis, nettoyés", () => {
    const msg = buildOrderMessage(
      [line()],
      {
        name: "  Jean   Kabila ",
        phone: "",
        city: "Kinshasa",
        address: "   ",
        note: "a\r\n\r\n\r\n\r\nb",
      },
      "KOPNOSTOP",
    );
    expect(msg).toContain("*Livraison*\nNom : Jean Kabila\nVille : Kinshasa\nRemarque : a\n\nb");
    expect(msg).not.toContain("Téléphone :");
    expect(msg).not.toContain("Adresse :");
    expect(msg).not.toContain("\r");
  });

  it("omet entièrement la section Livraison si rien n'est rempli", () => {
    expect(buildOrderMessage([line()], { name: " " }, "KOPNOSTOP")).not.toContain("Livraison*");
  });

  it("borne la longueur des champs libres", () => {
    const msg = buildOrderMessage([line()], { note: "x".repeat(2000) }, "KOPNOSTOP");
    const note = msg.split("\n").find((l) => l.startsWith("Remarque : "))!;
    expect(note.length).toBe("Remarque : ".length + 500);
  });
});

describe("buildWhatsappUrl — encodage", () => {
  const tricky = {
    name: "Éloïse N'Dré",
    city: "Lubumbashi & environs",
    address: "Av. #12, 3e étage + porte B ? oui=1",
    note: "Livrer après 18h 🙏🔥\nMerci !",
  };

  it("pointe vers wa.me avec le numéro normalisé", () => {
    const url = buildWhatsappUrl("243812345678", "test");
    expect(url.startsWith("https://wa.me/243812345678?text=")).toBe(true);
  });

  it("n'introduit aucun caractère réservé brut dans l'URL", () => {
    const msg = buildOrderMessage([line()], tricky, "KOPNOSTOP");
    const query = buildWhatsappUrl("243812345678", msg).split("?text=")[1];
    // Seuls les caractères non réservés de RFC 3986 (et ceux qu'encodeURIComponent laisse passer) restent.
    expect(query).toMatch(/^[A-Za-z0-9\-_.!~*'()%]+$/);
    expect(query).toContain("%0A"); // retours à la ligne
    expect(query).toContain("%26"); // &
    expect(query).toContain("%23"); // #
    expect(query).toContain("%2B"); // +
    expect(query).toContain("%C3%89"); // É en UTF-8
  });

  it("se décode à l'identique (accents, &, #, +, ?, =, emojis, retours à la ligne)", () => {
    const msg = buildOrderMessage([line({ unitPriceCents: 2499 })], tricky, "KOPNOSTOP");
    const decoded = decodedText(buildWhatsappUrl("243812345678", msg));
    expect(decoded).toBe(msg);
    expect(decoded).toContain("Nom : Éloïse N'Dré");
    expect(decoded).toContain("Ville : Lubumbashi & environs");
    expect(decoded).toContain("Adresse : Av. #12, 3e étage + porte B ? oui=1");
    expect(decoded).toContain("Remarque : Livrer après 18h 🙏🔥\nMerci !");
    expect(decoded).toContain(`24,99${NBSP}$`);
  });
});

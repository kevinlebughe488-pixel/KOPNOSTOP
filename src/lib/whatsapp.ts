import { cartTotalCents, type ResolvedLine } from "./cart";
import { formatPrice } from "./money";

export type CustomerInfo = {
  name?: string;
  phone?: string;
  city?: string;
  address?: string;
  note?: string;
};

/**
 * Normalise un numéro saisi par l'admin vers le format attendu par wa.me :
 * indicatif pays + numéro, chiffres uniquement. « +243 81 234 5678 » → « 243812345678 ».
 * Retourne null si le résultat n'a pas une longueur plausible (8 à 15 chiffres, norme E.164).
 */
export function normalizeWhatsappNumber(input: string): string | null {
  let digits = input.replace(/[^\d]/g, "");
  if (input.trim().startsWith("00")) digits = digits.slice(2);
  if (digits.length < 8 || digits.length > 15 || digits.startsWith("0")) return null;
  return digits;
}

/** Nettoie un champ libre : espaces superflus, longueur bornée, pas de lignes vides en rafale. */
function clean(value: string | undefined, max = 300): string {
  return (value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

/**
 * Construit le message de commande. Texte brut + gras WhatsApp (*…*).
 * Pas d'emoji généré : certains anciens clients WhatsApp les affichent mal via wa.me.
 */
export function buildOrderMessage(
  lines: ResolvedLine[],
  customer: CustomerInfo,
  shopName: string,
): string {
  const out: string[] = [];
  out.push(`Bonjour ${shopName}, je souhaite passer commande :`);
  out.push("");

  lines.forEach((l, i) => {
    out.push(`*${i + 1}. ${l.productName}*`);
    out.push(`Couleur : ${l.colorName} | Taille : ${l.sizeLabel}`);
    out.push(
      `Quantité : ${l.quantity} x ${formatPrice(l.unitPriceCents)} = ${formatPrice(l.unitPriceCents * l.quantity)}`,
    );
    out.push("");
  });

  const count = lines.reduce((s, l) => s + l.quantity, 0);
  out.push(
    `*Total : ${formatPrice(cartTotalCents(lines))}* (${count} article${count > 1 ? "s" : ""}, hors livraison)`,
  );

  const info: [string, string][] = [
    ["Nom", clean(customer.name, 80)],
    ["Téléphone", clean(customer.phone, 30)],
    ["Ville", clean(customer.city, 80)],
    ["Adresse", clean(customer.address, 200)],
    ["Remarque", clean(customer.note, 500)],
  ];
  const filled = info.filter(([, v]) => v.length > 0);
  if (filled.length > 0) {
    out.push("");
    out.push("*Livraison*");
    for (const [label, value] of filled) out.push(`${label} : ${value}`);
  }

  out.push("");
  out.push("Frais de livraison à confirmer. Commande sous réserve de disponibilité.");
  return out.join("\n");
}

/**
 * Lien wa.me avec message pré-rempli. encodeURIComponent gère les accents (UTF-8),
 * les retours à la ligne (%0A), les espaces (%20) et les caractères réservés (& # + ? =).
 */
export function buildWhatsappUrl(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

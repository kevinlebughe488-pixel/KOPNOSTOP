/**
 * Prix en dollars US, stockés en centimes entiers.
 * Affichage « à la française » : 25 $ · 24,99 $ · 1 250 $
 * (centimes affichés uniquement s'ils existent).
 */
export function formatPrice(cents: number): string {
  const hasCents = cents % 100 !== 0;
  const amount = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  })
    .format(cents / 100)
    // Espaces insécables fines → espaces insécables simples (rendu identique partout, WhatsApp compris)
    .replace(/ /g, " ");
  return `${amount} $`;
}

/**
 * Convertit une saisie admin (« 25 », « 24,99 », « 24.99 », « 1 250 ») en centimes.
 * Retourne null si la saisie n'est pas un montant valide.
 */
export function parsePriceToCents(input: string): number | null {
  const normalized = input.replace(/[\s  $]/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/** Pour pré-remplir un champ de saisie : 2500 → « 25 », 2499 → « 24,99 ». */
export function centsToInput(cents: number): string {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2).replace(".", ",");
}

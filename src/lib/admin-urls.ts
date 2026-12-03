/**
 * Adresse de la fiche d'un produit dans le back-office.
 * L'identifiant passe dans l'adresse (`?id=…`) : voir le commentaire de
 * `app/admin/(protected)/produits/modifier/page.tsx`.
 */
export function editProductHref(id: string, extra?: string): string {
  return `/admin/produits/modifier?id=${encodeURIComponent(id)}${extra ? `&${extra}` : ""}`;
}

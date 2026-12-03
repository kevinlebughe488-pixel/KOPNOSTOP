/** Adresse de la fiche d'un produit dans le back-office (`/admin/produits/modifier?id=…`). */
export function editProductHref(id: string, extra?: string): string {
  return `/admin/produits/modifier?id=${encodeURIComponent(id)}${extra ? `&${extra}` : ""}`;
}

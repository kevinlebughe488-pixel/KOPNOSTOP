import Link from "next/link";
import { buttonClass, Card } from "@/components/admin/ui";
import { getDashboardData, LOW_STOCK_THRESHOLD } from "@/lib/server/admin";
import { editProductHref } from "@/lib/admin-urls";

/** Back-office : pages rendues à la demande, la navigation peut attendre les données. */
export const instant = false;

export default async function DashboardPage() {
  const d = await getDashboardData();

  const stats = [
    { label: "Produits en ligne", value: d.active, href: "/admin/produits?statut=active" },
    { label: "Brouillons", value: d.draft, href: "/admin/produits?statut=draft" },
    { label: "Pièces en stock", value: d.units, href: "/admin/produits" },
    { label: "Variantes épuisées", value: d.outOfStock, href: "#stock" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Tableau de bord</h1>
        <Link href="/admin/produits/nouveau" className={buttonClass("primary")}>
          Nouveau produit
        </Link>
      </div>

      {!d.whatsappConfigured && (
        <div
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          role="alert"
        >
          <p className="font-semibold">Le numéro WhatsApp n&apos;est pas configuré.</p>
          <p className="mt-1">
            Les clients ne peuvent pas encore envoyer leur commande.{" "}
            <Link href="/admin/parametres" className="font-medium underline">
              Renseigner le numéro
            </Link>
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="rounded-xl border border-zinc-200 bg-white p-4 transition hover:border-zinc-300"
          >
            <p className="text-sm text-zinc-500">{s.label}</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">{s.value}</p>
          </Link>
        ))}
      </div>

      <div id="stock">
        <Card
          title="Stock à surveiller"
          description={`Variantes des produits en ligne avec ${LOW_STOCK_THRESHOLD} pièces ou moins.`}
        >
          {d.lowStock.length === 0 ? (
            <p className="text-sm text-zinc-500">Rien à signaler.</p>
          ) : (
            <div className="-mx-5 -my-5 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-zinc-50 text-left text-xs text-zinc-500 uppercase">
                  <tr>
                    <th className="px-5 py-2 font-medium">Produit</th>
                    <th className="px-3 py-2 font-medium">Couleur</th>
                    <th className="px-3 py-2 font-medium">Taille</th>
                    <th className="px-5 py-2 text-right font-medium">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {d.lowStock.map((v, i) => (
                    <tr key={i}>
                      <td className="px-5 py-2.5">
                        <Link
                          href={`${editProductHref(v.productId)}#stock`}
                          className="font-medium hover:underline"
                        >
                          {v.productName}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5">{v.colorName}</td>
                      <td className="px-3 py-2.5">{v.sizeLabel}</td>
                      <td className="px-5 py-2.5 text-right">
                        <span
                          className={`font-semibold tabular-nums ${v.stock === 0 ? "text-red-600" : "text-amber-700"}`}
                        >
                          {v.stock === 0 ? "Épuisé" : v.stock}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <Card title="Après une vente sur WhatsApp">
        <p className="text-sm text-zinc-600">
          Le site n&apos;enregistre pas les commandes : quand une vente est confirmée, ouvrez le
          produit et baissez le stock de la variante vendue (couleur + taille). Les clients voient
          le nouveau stock immédiatement.
        </p>
      </Card>
    </div>
  );
}

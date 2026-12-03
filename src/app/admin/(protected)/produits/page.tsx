import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buttonClass, StatusBadge } from "@/components/admin/ui";
import type { ProductStatus } from "@/db/schema";
import { formatPrice } from "@/lib/money";
import { listAdminProducts } from "@/lib/server/admin";
import { editProductHref } from "@/lib/admin-urls";

/** Back-office : pages rendues à la demande, la navigation peut attendre les données. */
export const instant = false;

export const metadata: Metadata = { title: "Produits" };

const TABS: { value?: ProductStatus; label: string }[] = [
  { label: "Tous" },
  { value: "active", label: "En ligne" },
  { value: "draft", label: "Brouillons" },
  { value: "archived", label: "Archivés" },
];

export default async function ProductsPage({ searchParams }: PageProps<"/admin/produits">) {
  const params = await searchParams;
  const raw = typeof params.statut === "string" ? params.statut : undefined;
  const status = TABS.find((t) => t.value === raw)?.value;
  const rows = await listAdminProducts(status);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Produits</h1>
        <Link href="/admin/produits/nouveau" className={buttonClass("primary")}>
          Nouveau produit
        </Link>
      </div>

      {params.supprime === "1" && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Produit supprimé définitivement.
        </p>
      )}

      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <Link
            key={t.label}
            href={t.value ? `/admin/produits?statut=${t.value}` : "/admin/produits"}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ${
              status === t.value
                ? "bg-zinc-900 text-white"
                : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:text-zinc-900"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
          Aucun produit ici.
        </div>
      ) : (
        <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white">
          {rows.map((p) => (
            <li key={p.id}>
              <Link
                href={editProductHref(p.id)}
                className="flex items-center gap-4 px-4 py-3 hover:bg-zinc-50"
              >
                <div className="relative h-16 w-13 shrink-0 overflow-hidden rounded-md bg-zinc-200">
                  {p.thumbnail && (
                    <Image src={p.thumbnail} alt="" fill sizes="52px" className="object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium">{p.name}</p>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="mt-0.5 text-sm text-zinc-500">
                    {formatPrice(p.priceCents)} · {p.variantCount} variante
                    {p.variantCount > 1 ? "s" : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`font-semibold tabular-nums ${p.totalStock === 0 ? "text-red-600" : ""}`}
                  >
                    {p.totalStock}
                  </p>
                  <p className="text-xs text-zinc-500">en stock</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

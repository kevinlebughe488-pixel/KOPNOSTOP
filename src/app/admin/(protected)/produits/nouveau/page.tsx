import type { Metadata } from "next";
import Link from "next/link";
import { ProductForm } from "@/components/admin/product-form";
import { Card } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";

/** Back-office : pages rendues à la demande, la navigation peut attendre les données. */
export const instant = false;

export const metadata: Metadata = { title: "Nouveau produit" };

export default async function NewProductPage() {
  await requireAdmin();
  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/produits" className="text-sm text-zinc-500 hover:text-zinc-900">
          ← Produits
        </Link>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Nouveau produit</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Étape 1 : les informations. Vous ajouterez ensuite le stock par couleur/taille et les
          photos.
        </p>
      </div>
      <Card>
        <ProductForm
          initial={{ name: "", slug: "", description: "", price: "", status: "draft" }}
        />
      </Card>
    </div>
  );
}

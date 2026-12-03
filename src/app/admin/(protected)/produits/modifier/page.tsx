import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ImageManager } from "@/components/admin/image-manager";
import { ProductForm } from "@/components/admin/product-form";
import { ProductStatusActions } from "@/components/admin/product-status-actions";
import { Card, StatusBadge } from "@/components/admin/ui";
import { VariantMatrix } from "@/components/admin/variant-matrix";
import { centsToInput } from "@/lib/money";
import { getAdminProduct, listAttributes } from "@/lib/server/admin";

/** Back-office : pages rendues à la demande, la navigation peut attendre les données. */
export const instant = false;

export const metadata: Metadata = { title: "Modifier le produit" };

/**
 * L'identifiant est passé dans l'adresse (`?id=…`) et non dans un segment dynamique
 * (`/admin/produits/[id]`) : sur Vercel, une fois le squelette statique de la route
 * dynamique en cache, le contenu de la fiche ne s'affichait plus (flux resté ouvert),
 * alors que les pages à adresse fixe comme celle-ci fonctionnent normalement.
 */
export default function EditProductPage({ searchParams }: PageProps<"/admin/produits/modifier">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Chargement du produit…</p>}>
      <EditProduct searchParams={searchParams} />
    </Suspense>
  );
}

async function EditProduct({
  searchParams,
}: Pick<PageProps<"/admin/produits/modifier">, "searchParams">) {
  const query = await searchParams;
  const id = typeof query.id === "string" ? query.id : "";
  const [product, attributes] = await Promise.all([getAdminProduct(id), listAttributes()]);
  if (!product) notFound();

  const colors = attributes.colors.map((c) => ({ id: c.id, name: c.name, hex: c.hex }));
  const sizes = attributes.sizes.map((s) => ({ id: s.id, name: s.label }));
  const totalStock = product.variants.reduce((s, v) => s + v.stock, 0);

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/produits" className="text-sm text-zinc-500 hover:text-zinc-900">
          ← Produits
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{product.name}</h1>
          <StatusBadge status={product.status} />
          {product.status === "active" && (
            <Link
              href={`/produit/${product.slug}`}
              target="_blank"
              className="text-sm text-zinc-500 underline hover:text-zinc-900"
            >
              Voir sur la boutique ↗
            </Link>
          )}
        </div>
      </div>

      {query.cree === "1" && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Produit créé en brouillon. Ajoutez le stock et les photos, puis mettez-le en ligne.
        </p>
      )}
      {product.status === "active" && totalStock === 0 && (
        <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Ce produit est en ligne mais n&apos;a aucune pièce en stock : il s&apos;affiche « Épuisé
          ».
        </p>
      )}

      <Card title="Informations">
        <ProductForm
          key={product.status}
          initial={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            description: product.description,
            price: centsToInput(product.priceCents),
            status: product.status,
          }}
        />
      </Card>

      <div id="stock">
        <Card
          title="Stock par variante"
          description={`${product.variants.length} variante(s) · ${totalStock} pièce(s) au total`}
        >
          <VariantMatrix
            productId={product.id}
            colors={colors}
            sizes={sizes}
            variants={product.variants}
          />
        </Card>
      </div>

      <Card
        title="Photos"
        description="La première photo est utilisée dans la boutique. Associez une photo à une couleur pour qu'elle s'affiche quand le client choisit cette couleur."
      >
        <ImageManager productId={product.id} images={product.images} colors={colors} />
      </Card>

      <Card title="Publication">
        <ProductStatusActions
          productId={product.id}
          productName={product.name}
          status={product.status}
        />
      </Card>
    </div>
  );
}

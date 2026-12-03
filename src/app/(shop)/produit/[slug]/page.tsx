import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductDetail } from "@/components/shop/product-detail";
import { formatPrice } from "@/lib/money";
import { getActiveProductBySlug } from "@/lib/server/catalog";

export async function generateMetadata({
  params,
}: PageProps<"/produit/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getActiveProductBySlug(slug);
  if (!product) return { title: "Produit introuvable" };
  return {
    title: product.name,
    description: `${product.name} — ${formatPrice(product.priceCents)}. ${product.description.slice(0, 140)}`,
    openGraph: { images: product.images[0] ? [product.images[0].url] : [] },
  };
}

export default function ProductPage({ params }: PageProps<"/produit/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: Pick<PageProps<"/produit/[slug]">, "params">) {
  const { slug } = await params;
  const product = await getActiveProductBySlug(slug);
  if (!product) notFound();
  return <ProductDetail product={product} />;
}

function ProductSkeleton() {
  return (
    <div className="mx-auto max-w-[1400px] animate-pulse md:grid md:grid-cols-[1.35fr_1fr] md:gap-16 md:px-8 md:pt-8">
      <div className="bg-ink-2 aspect-[4/5]" />
      <div className="space-y-4 px-4 pt-6 md:px-0">
        <div className="bg-ink-2 h-12 w-2/3" />
        <div className="bg-ink-2 h-6 w-24" />
        <div className="bg-ink-2 h-12" />
      </div>
    </div>
  );
}

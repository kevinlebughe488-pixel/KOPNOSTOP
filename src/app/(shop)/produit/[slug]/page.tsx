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
    <div className="bg-paper">
      <div className="mx-auto max-w-[1440px] animate-pulse md:grid md:grid-cols-[1.25fr_1fr] md:gap-10 md:px-8 md:pt-8 md:pb-28 lg:gap-20">
        <div className="bg-paper-2 aspect-[4/5]" />
        <div className="space-y-4 px-4 pt-7 pb-16 md:px-0 md:pt-2">
          <div className="bg-paper-2 h-3 w-32" />
          <div className="bg-paper-2 h-12 w-2/3" />
          <div className="bg-paper-2 h-7 w-20" />
          <div className="bg-paper-2 mt-8 h-12" />
          <div className="bg-paper-2 h-14" />
        </div>
      </div>
    </div>
  );
}

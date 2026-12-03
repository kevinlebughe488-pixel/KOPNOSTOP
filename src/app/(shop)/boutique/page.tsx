import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogFiltersForm } from "@/components/shop/catalog-filters";
import { ProductCard } from "@/components/shop/product-card";
import { filterOptions, filterProducts, readFilters } from "@/lib/catalog-filter";
import { getActiveProducts } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Boutique",
  description: "Tous les T-shirts KOPNOSTOP : couleurs, tailles et disponibilités.",
};

export default function CatalogPage({ searchParams }: PageProps<"/boutique">) {
  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-10 pb-20 md:px-8 md:pt-14">
      <p className="eyebrow text-violet">Boutique</p>
      <h1 className="display mt-2 text-5xl md:text-7xl">Tous les T‑shirts</h1>
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CatalogResults({ searchParams }: Pick<PageProps<"/boutique">, "searchParams">) {
  const params = await searchParams;
  const filters = readFilters(params);
  const all = await getActiveProducts();
  const results = filterProducts(all, filters);

  return (
    <>
      <div className="mt-8">
        <CatalogFiltersForm
          filters={filters}
          options={filterOptions(all)}
          autoFocus={params.focus === "1"}
        />
      </div>
      <p
        className="text-mute mt-8 mb-5 text-xs tracking-wider uppercase"
        aria-live="polite"
        data-testid="result-count"
      >
        {results.length} {results.length > 1 ? "articles" : "article"}
      </p>
      {results.length === 0 ? (
        <div className="border-line border px-6 py-16 text-center">
          <p className="font-semibold">Aucun T-shirt ne correspond.</p>
          <p className="text-mute mt-1 text-sm">Essaie une autre taille ou une autre couleur.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 xl:grid-cols-4">
          {results.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 4} />
          ))}
        </div>
      )}
    </>
  );
}

function CatalogSkeleton() {
  return (
    <div className="mt-8 animate-pulse">
      <div className="bg-ink-2 h-12" />
      <div className="mt-5 flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-ink-2 h-9 w-20" />
        ))}
      </div>
      <div className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-ink-2 aspect-[4/5]" />
        ))}
      </div>
    </div>
  );
}

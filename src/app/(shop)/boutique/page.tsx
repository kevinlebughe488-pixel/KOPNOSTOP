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
    <div className="bg-studio text-ink">
      <div className="mx-auto max-w-[1440px] px-4 pt-12 pb-24 md:px-8 md:pt-16 md:pb-32">
        <header className="border-ink/10 border-b pb-8 md:pb-10">
          <p className="eyebrow text-gold-ink animate-fade-up">Boutique</p>
          <h1
            className="display animate-fade-up mt-3 text-[13vw] md:text-7xl"
            style={{ animationDelay: "0.08s" }}
          >
            Tous les <span className="accent text-gold-ink">T‑shirts</span>
          </h1>
        </header>
        <Suspense fallback={<CatalogSkeleton />}>
          <CatalogResults searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function CatalogResults({ searchParams }: Pick<PageProps<"/boutique">, "searchParams">) {
  const params = await searchParams;
  const filters = readFilters(params);
  const all = await getActiveProducts();
  const results = filterProducts(all, filters);

  return (
    <div className="mt-8 md:mt-10 md:grid md:grid-cols-[230px_minmax(0,1fr)] md:gap-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-14">
      <aside className="md:sticky md:top-28 md:self-start">
        <CatalogFiltersForm
          filters={filters}
          options={filterOptions(all)}
          autoFocus={params.focus === "1"}
        />
      </aside>
      <section aria-label="Résultats">
        <p
          className="eyebrow text-stone mt-8 mb-5 md:mt-0"
          aria-live="polite"
          data-testid="result-count"
        >
          {results.length} {results.length > 1 ? "articles" : "article"}
        </p>
        {results.length === 0 ? (
          <div className="border-ink/15 border px-6 py-20 text-center">
            <p className="display text-3xl">
              Aucun T-shirt <span className="accent text-gold-ink">ne correspond.</span>
            </p>
            <p className="text-stone mt-3 text-sm">Essaie une autre taille ou une autre couleur.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-2 md:gap-x-6 md:gap-y-14 lg:grid-cols-3">
            {results.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i < 3} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function CatalogSkeleton() {
  return (
    <div className="mt-10 animate-pulse md:grid md:grid-cols-[230px_1fr] md:gap-10 lg:grid-cols-[260px_1fr] lg:gap-14">
      <div className="bg-paper-2 hidden h-96 md:block" />
      <div>
        <div className="bg-paper-2 h-4 w-24" />
        <div className="mt-5 grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="bg-paper-2 aspect-[4/5]" />
          ))}
        </div>
      </div>
    </div>
  );
}

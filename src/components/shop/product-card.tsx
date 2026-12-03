import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/money";
import type { CatalogProduct } from "@/lib/server/catalog";

/** Carte produit : visuel 4:5, 2e photo au survol (ordinateur), pastilles des couleurs. */
export function ProductCard({
  product,
  priority = false,
  sizes = "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw",
}: {
  product: CatalogProduct;
  priority?: boolean;
  sizes?: string;
}) {
  const [first] = product.images;
  const second = product.images.find(
    (img, i) => i > 0 && (img.colorId === first?.colorId || img.colorId === null),
  );
  const soldOut = product.totalStock === 0;

  return (
    <Link href={`/produit/${product.slug}`} className="group block" data-testid="product-card">
      <div className="bg-tile relative aspect-[4/5] overflow-hidden">
        {first ? (
          <>
            <Image
              src={first.url}
              alt={first.alt}
              fill
              sizes={sizes}
              loading={priority ? "eager" : "lazy"}
              className={`object-cover transition duration-500 ${second ? "group-hover:opacity-0" : "group-hover:scale-[1.03]"}`}
            />
            {second && (
              <Image
                src={second.url}
                alt=""
                fill
                sizes={sizes}
                className="object-cover opacity-0 transition duration-500 group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <div className="grid h-full place-items-center text-xs text-white/50">Photo à venir</div>
        )}
        {soldOut && (
          <span className="eyebrow bg-ink absolute top-3 left-3 px-2 py-1 text-[10px]">Épuisé</span>
        )}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-[13px] font-semibold tracking-wide uppercase">
            {product.name}
          </h3>
          <p className="text-mute mt-0.5 text-[13px]">{formatPrice(product.priceCents)}</p>
        </div>
        {product.colors.length > 0 && (
          <ul className="flex shrink-0 gap-1.5 pt-0.5" aria-label="Couleurs disponibles">
            {product.colors.map((c) => (
              <li
                key={c.id}
                title={c.name}
                className={`relative h-3.5 w-3.5 border border-white/40 ${c.inStock ? "" : "opacity-30"}`}
                style={{ backgroundColor: c.hex }}
              >
                <span className="sr-only">{c.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Link>
  );
}

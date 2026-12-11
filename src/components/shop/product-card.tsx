import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/money";
import type { CatalogProduct } from "@/lib/server/catalog";

/** Largeur affichée des cartes de la boutique (grille à côté de la colonne de filtres). */
export const CARD_SIZES =
  "(min-width: 1440px) 340px, (min-width: 1024px) 24vw, (min-width: 768px) 28vw, 50vw";

/**
 * Carte produit : photo 4:5 sur fond crème, 2e photo au survol (ordinateur), pastilles des couleurs.
 * Elle apparaît en montant quand elle entre à l'écran (animation CSS liée au défilement,
 * sans JavaScript ; ignorée par les navigateurs qui ne la gèrent pas).
 */
export function ProductCard({
  product,
  priority = false,
  sizes = CARD_SIZES,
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
    <Link
      href={`/produit/${product.slug}`}
      className="group scroll-reveal block"
      data-testid="product-card"
    >
      <div className="bg-paper-2 relative aspect-[4/5] overflow-hidden">
        {first ? (
          <>
            <Image
              src={first.url}
              alt={first.alt}
              fill
              sizes={sizes}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : undefined}
              className={`object-cover transition duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] ${second ? "group-hover:opacity-0" : ""}`}
            />
            {second && (
              <Image
                src={second.url}
                alt=""
                fill
                sizes={sizes}
                className="object-cover opacity-0 transition duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <div className="text-stone grid h-full place-items-center text-xs">Photo à venir</div>
        )}
        {soldOut && (
          <span className="eyebrow bg-ink absolute top-3 left-3 rounded-full px-3 py-1.5 text-[10px] text-white">
            Épuisé
          </span>
        )}
        <span className="eyebrow bg-paper/90 text-ink absolute inset-x-3 bottom-3 hidden translate-y-2 items-center justify-center rounded-full py-2.5 text-[10px] opacity-0 backdrop-blur transition duration-500 group-hover:translate-y-0 group-hover:opacity-100 md:flex">
          Voir la pièce
        </span>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-[14px] font-semibold tracking-tight md:text-[15px]">
            {product.name}
          </h3>
          <p className="text-gold-ink mt-0.5 text-[14px] font-medium tabular-nums">
            {formatPrice(product.priceCents)}
          </p>
        </div>
        {product.colors.length > 0 && (
          <ul className="flex shrink-0 gap-1.5 pt-1" aria-label="Couleurs disponibles">
            {product.colors.map((c) => (
              <li
                key={c.id}
                title={c.name}
                className={`ring-ink/20 h-3 w-3 rounded-full ring-1 ${c.inStock ? "" : "opacity-30"}`}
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

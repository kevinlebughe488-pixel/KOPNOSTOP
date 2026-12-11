"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { MinusIcon, PlusIcon, WhatsappIcon } from "@/components/ui/icons";
import { MAX_QTY_PER_LINE } from "@/lib/cart";
import { formatPrice } from "@/lib/money";
import type { CatalogProduct } from "@/lib/server/catalog";
import { useCart } from "./cart-provider";
import { ProductGallery } from "./product-gallery";

const LOW_STOCK = 3;

export function ProductDetail({ product }: { product: CatalogProduct }) {
  const cart = useCart();
  const defaultColor = product.colors.find((c) => c.inStock) ?? product.colors[0];
  const [colorId, setColorId] = useState<string | undefined>(defaultColor?.id);
  const [sizeId, setSizeId] = useState<string | null>(null);
  const [rawQty, setQty] = useState(1);
  const ctaRef = useRef<HTMLDivElement>(null);
  const [ctaVisible, setCtaVisible] = useState(true);

  const variantOf = (c?: string, s?: string | null) =>
    product.variants.find((v) => v.colorId === c && v.sizeId === s);

  const color = product.colors.find((c) => c.id === colorId);
  const variant = variantOf(colorId, sizeId);
  const inCart = variant ? cart.quantityOf(variant.id) : 0;
  const available = variant ? Math.max(0, Math.min(variant.stock, MAX_QTY_PER_LINE) - inCart) : 0;

  const images = useMemo(() => {
    const own = product.images.filter((i) => i.colorId === colorId || i.colorId === null);
    return own.length ? own : product.images;
  }, [product.images, colorId]);

  // Changement de couleur : on garde la taille si elle existe en stock dans la nouvelle couleur
  const selectColor = (id: string) => {
    setColorId(id);
    const v = variantOf(id, sizeId);
    if (!v || v.stock <= 0) setSizeId(null);
    setQty(1);
  };

  // La quantité choisie ne dépasse jamais ce qui reste disponible
  const qty = Math.min(rawQty, Math.max(1, available));

  // Barre d'achat fixe sur mobile quand le bouton principal sort de l'écran
  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setCtaVisible(e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const soldOut = product.totalStock === 0;
  const colorSoldOut = color ? !color.inStock : true;

  let ctaLabel = `Ajouter au panier · ${formatPrice(product.priceCents * qty)}`;
  let ctaDisabled = false;
  if (soldOut) [ctaLabel, ctaDisabled] = ["Épuisé", true];
  else if (colorSoldOut) [ctaLabel, ctaDisabled] = ["Épuisé dans cette couleur", true];
  else if (!variant) [ctaLabel, ctaDisabled] = ["Choisis une taille", true];
  else if (available <= 0) [ctaLabel, ctaDisabled] = ["Stock maximum dans ton panier", true];

  const addToCart = () => {
    if (!variant || ctaDisabled || !color) return;
    const size = product.sizes.find((s) => s.id === sizeId);
    cart.add(variant.id, qty, variant.stock, {
      productName: product.name,
      detail: `${color.name} · ${size?.label ?? ""}`,
      imageUrl: images[0]?.url ?? null,
      quantity: qty,
    });
    setQty(1);
  };

  // Entrée en cascade des blocs d'information (animation CSS, sans attendre JavaScript)
  const fade = (i: number) => ({ animationDelay: `${0.06 + i * 0.07}s` });

  return (
    <div className="bg-paper text-ink">
      <div className="mx-auto max-w-[1440px] md:grid md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:gap-10 md:px-8 md:pt-8 md:pb-28 lg:gap-20">
        <ProductGallery key={colorId ?? "toutes"} images={images} />

        {/* Informations et choix */}
        <div className="px-4 pt-7 pb-16 md:sticky md:top-28 md:self-start md:px-0 md:pt-2 md:pb-0">
          <nav
            className="eyebrow text-stone animate-fade-up"
            aria-label="Fil d'Ariane"
            style={fade(0)}
          >
            <Link href="/boutique" className="hover:text-ink transition-colors">
              Boutique
            </Link>{" "}
            <span aria-hidden="true">/</span> <span className="text-ink/70">{product.name}</span>
          </nav>
          <h1
            className="display animate-fade-up mt-4 text-[2.9rem] md:text-5xl lg:text-6xl"
            style={fade(1)}
          >
            {product.name}
          </h1>
          <p
            className="text-gold-ink animate-fade-up mt-3 text-2xl font-medium tabular-nums"
            style={fade(2)}
            data-testid="price"
          >
            {formatPrice(product.priceCents)}
          </p>

          <div
            className="border-ink/10 animate-fade-up mt-7 space-y-7 border-t pt-7"
            style={fade(3)}
          >
            {/* Couleur */}
            {product.colors.length > 0 && (
              <fieldset>
                <legend className="eyebrow text-stone">
                  Couleur <span className="text-ink ml-1">{color?.name}</span>
                </legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {product.colors.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => selectColor(c.id)}
                      aria-pressed={c.id === colorId}
                      aria-label={`${c.name}${c.inStock ? "" : " (épuisé)"}`}
                      className={`relative grid h-12 w-12 place-items-center overflow-hidden rounded-full border transition-colors ${
                        c.id === colorId ? "border-ink" : "hover:border-ink/30 border-transparent"
                      }`}
                    >
                      <span
                        className="ring-ink/15 h-9 w-9 rounded-full ring-1 ring-inset"
                        style={{ backgroundColor: c.hex }}
                      />
                      {!c.inStock && (
                        <span
                          aria-hidden="true"
                          className="bg-ink/60 absolute h-px w-[70%] -rotate-45"
                        />
                      )}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {/* Taille */}
            {product.sizes.length > 0 && (
              <fieldset>
                <legend className="eyebrow text-stone">Taille</legend>
                <div className="mt-3 grid grid-cols-5 gap-2" data-testid="sizes">
                  {product.sizes.map((s) => {
                    const v = variantOf(colorId, s.id);
                    const out = !v || v.stock <= 0;
                    const on = s.id === sizeId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={out}
                        onClick={() => {
                          setSizeId(s.id);
                          setQty(1);
                        }}
                        aria-pressed={on}
                        aria-label={`Taille ${s.label}${out ? " (indisponible)" : ""}`}
                        className={`h-12 border text-[13px] font-semibold transition-colors ${
                          on
                            ? "border-ink bg-ink text-paper"
                            : out
                              ? "border-ink/10 text-ink/25 cursor-not-allowed line-through"
                              : "border-ink/20 hover:border-ink"
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
                <p
                  className="mt-3 flex min-h-5 flex-wrap items-center gap-x-2 text-[13px]"
                  aria-live="polite"
                  data-testid="stock-info"
                >
                  {variant && variant.stock > 0 && variant.stock <= LOW_STOCK && (
                    <span className="text-gold-ink flex items-center gap-2 font-medium">
                      <span
                        aria-hidden="true"
                        className="bg-gold-500 h-1.5 w-1.5 animate-pulse rounded-full"
                      />
                      Plus que {variant.stock} en stock
                    </span>
                  )}
                  {variant && variant.stock > LOW_STOCK && (
                    <span className="text-stone flex items-center gap-2">
                      <span aria-hidden="true" className="bg-ink/40 h-1.5 w-1.5 rounded-full" />
                      En stock
                    </span>
                  )}
                  {inCart > 0 && (
                    <span className="text-stone"> · {inCart} déjà dans ton panier</span>
                  )}
                </p>
              </fieldset>
            )}
          </div>

          {/* Quantité + ajout */}
          <div className="animate-fade-up mt-5" style={fade(4)}>
            <div className="flex items-center justify-between gap-4">
              <span className="eyebrow text-stone">Quantité</span>
              <div className="border-ink/15 flex h-11 items-center rounded-full border p-1">
                <button
                  type="button"
                  className="hover:bg-ink/5 grid h-9 w-9 place-items-center rounded-full transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
                  onClick={() => setQty(Math.max(1, qty - 1))}
                  disabled={qty <= 1}
                  aria-label="Diminuer la quantité"
                >
                  <MinusIcon size={15} />
                </button>
                <span
                  className="w-8 text-center text-sm font-semibold tabular-nums"
                  data-testid="qty"
                >
                  {qty}
                </span>
                <button
                  type="button"
                  className="hover:bg-ink/5 grid h-9 w-9 place-items-center rounded-full transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
                  onClick={() => setQty(Math.min(available, qty + 1))}
                  disabled={!variant || qty >= available}
                  aria-label="Augmenter la quantité"
                >
                  <PlusIcon size={15} />
                </button>
              </div>
            </div>

            <div ref={ctaRef} className="mt-4">
              <button
                type="button"
                onClick={addToCart}
                disabled={ctaDisabled}
                className="btn-ink h-14 w-full px-5 text-center leading-tight whitespace-normal"
                data-testid="add-to-cart"
              >
                {ctaLabel}
              </button>
            </div>

            <p className="text-stone mt-4 flex items-center justify-center gap-2 text-xs">
              <WhatsappIcon size={14} /> Commande finalisée sur WhatsApp · aucun paiement en ligne
            </p>
          </div>

          {product.description && (
            <div className="border-ink/10 animate-fade-up mt-10 border-t pt-7" style={fade(5)}>
              <h2 className="eyebrow text-stone">Description</h2>
              <div className="text-ink/80 mt-3 space-y-3 text-[15px] leading-relaxed">
                {product.description.split(/\n{2,}/).map((para, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {para}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Barre d'achat fixe (mobile) */}
      <div
        className={`border-ink/10 bg-paper/95 fixed inset-x-0 bottom-0 z-30 border-t p-3 backdrop-blur transition-transform duration-300 md:hidden ${
          ctaVisible || cart.lastAdded ? "translate-y-full" : "translate-y-0"
        }`}
      >
        <button
          type="button"
          onClick={() =>
            variant
              ? addToCart()
              : ctaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
          }
          disabled={ctaDisabled && Boolean(variant)}
          className="btn-ink h-13 w-full px-4 text-center leading-tight whitespace-normal"
          tabIndex={ctaVisible ? -1 : 0}
        >
          {variant ? ctaLabel : "Choisir une taille"}
        </button>
      </div>
    </div>
  );
}

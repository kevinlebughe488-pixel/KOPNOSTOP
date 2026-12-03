"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { MinusIcon, PlusIcon, WhatsappIcon } from "@/components/ui/icons";
import { MAX_QTY_PER_LINE } from "@/lib/cart";
import { formatPrice } from "@/lib/money";
import type { CatalogProduct } from "@/lib/server/catalog";
import { useCart } from "./cart-provider";

const LOW_STOCK = 3;

export function ProductDetail({ product }: { product: CatalogProduct }) {
  const cart = useCart();
  const defaultColor = product.colors.find((c) => c.inStock) ?? product.colors[0];
  const [colorId, setColorId] = useState<string | undefined>(defaultColor?.id);
  const [sizeId, setSizeId] = useState<string | null>(null);
  const [rawQty, setQty] = useState(1);
  const [slide, setSlide] = useState(0);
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
    setSlide(0);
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

  return (
    <div className="mx-auto max-w-[1400px] md:grid md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:gap-10 md:px-8 md:pt-8 lg:gap-16">
      {/* Galerie : carrousel sur mobile, photos empilées sur ordinateur */}
      <div>
        <div
          className="flex snap-x snap-mandatory overflow-x-auto md:grid md:gap-3 md:overflow-visible"
          onScroll={(e) => {
            const el = e.currentTarget;
            setSlide(Math.round(el.scrollLeft / el.clientWidth));
          }}
          data-testid="gallery"
        >
          {images.length === 0 && (
            <div className="bg-tile grid aspect-[4/5] w-full shrink-0 place-items-center text-sm text-white/50">
              Photo à venir
            </div>
          )}
          {images.map((img, i) => (
            <div
              key={img.url + i}
              className="bg-tile relative aspect-[4/5] w-full shrink-0 snap-center"
            >
              <Image
                src={img.url}
                alt={img.alt}
                fill
                loading={i === 0 ? "eager" : "lazy"}
                sizes="(min-width: 768px) 58vw, 100vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="mt-3 flex justify-center gap-1.5 md:hidden" aria-hidden="true">
            {images.map((_, i) => (
              <span
                key={i}
                className={`h-1 w-5 transition-colors ${i === slide ? "bg-white" : "bg-white/25"}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Informations et choix */}
      <div className="px-4 pt-6 pb-16 md:sticky md:top-28 md:self-start md:px-0 md:pt-0">
        <nav className="eyebrow text-mute" aria-label="Fil d'Ariane">
          <Link href="/boutique" className="hover:text-white">
            Boutique
          </Link>{" "}
          / <span className="text-white/60">{product.name}</span>
        </nav>
        <h1 className="display mt-3 text-5xl md:text-6xl">{product.name}</h1>
        <p className="mt-3 text-xl" data-testid="price">
          {formatPrice(product.priceCents)}
        </p>

        {/* Couleur */}
        {product.colors.length > 0 && (
          <fieldset className="mt-8">
            <legend className="eyebrow text-mute">
              Couleur : <span className="text-white">{color?.name}</span>
            </legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {product.colors.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectColor(c.id)}
                  aria-pressed={c.id === colorId}
                  aria-label={`${c.name}${c.inStock ? "" : " (épuisé)"}`}
                  className={`relative grid h-11 w-11 place-items-center border transition-colors ${
                    c.id === colorId ? "border-white" : "border-line hover:border-white/60"
                  }`}
                >
                  <span
                    className="h-7 w-7 border border-white/30"
                    style={{ backgroundColor: c.hex }}
                  />
                  {!c.inStock && (
                    <span
                      aria-hidden="true"
                      className="absolute h-px w-[140%] rotate-45 bg-white/70"
                    />
                  )}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {/* Taille */}
        {product.sizes.length > 0 && (
          <fieldset className="mt-7">
            <legend className="eyebrow text-mute">Taille</legend>
            <div className="mt-3 grid grid-cols-5 gap-2" data-testid="sizes">
              {product.sizes.map((s) => {
                const v = variantOf(colorId, s.id);
                const out = !v || v.stock <= 0;
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={out}
                    onClick={() => {
                      setSizeId(s.id);
                      setQty(1);
                    }}
                    aria-pressed={s.id === sizeId}
                    aria-label={`Taille ${s.label}${out ? " (indisponible)" : ""}`}
                    className={`h-12 border text-sm font-semibold transition-colors ${
                      s.id === sizeId
                        ? "text-ink border-white bg-white"
                        : out
                          ? "border-line cursor-not-allowed text-white/25 line-through"
                          : "border-line hover:border-white"
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 min-h-5 text-sm" aria-live="polite" data-testid="stock-info">
              {variant && variant.stock > 0 && variant.stock <= LOW_STOCK && (
                <span className="text-violet">Plus que {variant.stock} en stock</span>
              )}
              {variant && variant.stock > LOW_STOCK && <span className="text-mute">En stock</span>}
              {inCart > 0 && <span className="text-mute"> · {inCart} déjà dans ton panier</span>}
            </p>
          </fieldset>
        )}

        {/* Quantité + ajout */}
        <div ref={ctaRef} className="mt-4 flex gap-2">
          <div className="border-line flex h-12 items-center border">
            <button
              type="button"
              className="grid h-full w-11 place-items-center disabled:opacity-30"
              onClick={() => setQty(Math.max(1, qty - 1))}
              disabled={qty <= 1}
              aria-label="Diminuer la quantité"
            >
              <MinusIcon size={16} />
            </button>
            <span className="w-8 text-center text-sm font-semibold tabular-nums" data-testid="qty">
              {qty}
            </span>
            <button
              type="button"
              className="grid h-full w-11 place-items-center disabled:opacity-30"
              onClick={() => setQty(Math.min(available, qty + 1))}
              disabled={!variant || qty >= available}
              aria-label="Augmenter la quantité"
            >
              <PlusIcon size={16} />
            </button>
          </div>
          <button
            type="button"
            onClick={addToCart}
            disabled={ctaDisabled}
            className="btn-primary flex-1 px-3 text-[12px]"
            data-testid="add-to-cart"
          >
            {ctaLabel}
          </button>
        </div>

        <p className="text-mute mt-4 flex items-center gap-2 text-xs">
          <WhatsappIcon size={14} /> Commande finalisée sur WhatsApp · aucun paiement en ligne
        </p>

        {product.description && (
          <div className="border-line mt-10 border-t pt-6">
            <h2 className="eyebrow text-mute">Description</h2>
            <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-white/80">
              {product.description.split(/\n{2,}/).map((para, i) => (
                <p key={i} className="whitespace-pre-line">
                  {para}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Barre d'achat fixe (mobile) */}
      <div
        className={`border-line bg-ink/95 fixed inset-x-0 bottom-0 z-30 border-t p-3 backdrop-blur transition-transform duration-300 md:hidden ${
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
          className="btn-primary w-full text-[12px]"
          tabIndex={ctaVisible ? -1 : 0}
        >
          {variant ? ctaLabel : "Choisir une taille"}
        </button>
      </div>
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import { MAX_QTY_PER_LINE, type CartNotice, type ResolvedLine } from "@/lib/cart";
import { formatPrice } from "@/lib/money";

/**
 * Une ligne du panier.
 * `compact` : version courte (sans boutons), affichée dans la carte noire du récapitulatif.
 */
export function CartLineItem({
  line,
  onQuantity,
  onRemove,
  compact = false,
}: {
  line: ResolvedLine;
  onQuantity?: (q: number) => void;
  onRemove?: () => void;
  compact?: boolean;
}) {
  const max = Math.min(line.stock, MAX_QTY_PER_LINE);
  const muted = compact ? "text-mute" : "text-stone";
  return (
    <li className={`flex gap-4 ${compact ? "py-4" : "py-6"}`} data-testid="cart-line">
      <Link
        href={`/produit/${line.slug}`}
        className={`relative block shrink-0 ${compact ? "w-16" : "w-20 md:w-28"}`}
      >
        <div
          className={`relative aspect-[4/5] overflow-hidden ${compact ? "bg-ink-3" : "bg-paper-2"}`}
        >
          {line.imageUrl && (
            <Image
              src={line.imageUrl}
              alt=""
              fill
              sizes={compact ? "64px" : "(min-width: 768px) 112px, 80px"}
              className="object-cover"
            />
          )}
        </div>
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/produit/${line.slug}`}
              className={`block truncate font-semibold tracking-tight transition-colors ${
                compact ? "hover:text-gold-200 text-sm" : "hover:text-gold-ink text-[15px]"
              }`}
            >
              {line.productName}
            </Link>
            <p className={`${muted} mt-1 flex items-center gap-2 text-xs`}>
              <span
                className={`h-2.5 w-2.5 rounded-full ring-1 ${compact ? "ring-white/30" : "ring-ink/20"}`}
                style={{ backgroundColor: line.colorHex }}
              />
              {line.colorName} · Taille {line.sizeLabel}
            </p>
            <p className={`${muted} mt-1 text-xs`}>{formatPrice(line.unitPriceCents)} / pièce</p>
          </div>
          <p
            className={`font-semibold tabular-nums ${compact ? "text-sm" : "text-[15px]"}`}
            data-testid="line-total"
          >
            {formatPrice(line.unitPriceCents * line.quantity)}
          </p>
        </div>

        {compact ? (
          <p className="text-mute mt-auto pt-2 text-xs">Quantité : {line.quantity}</p>
        ) : (
          <div className="mt-auto flex items-center justify-between pt-3">
            <div className="border-ink/15 flex h-10 items-center rounded-full border p-0.5">
              <button
                type="button"
                className="hover:bg-ink/5 grid h-9 w-9 place-items-center rounded-full transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
                onClick={() => onQuantity?.(line.quantity - 1)}
                disabled={line.quantity <= 1}
                aria-label="Diminuer la quantité"
              >
                <MinusIcon size={14} />
              </button>
              <span
                className="w-7 text-center text-sm font-semibold tabular-nums"
                data-testid="line-qty"
              >
                {line.quantity}
              </span>
              <button
                type="button"
                className="hover:bg-ink/5 grid h-9 w-9 place-items-center rounded-full transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
                onClick={() => onQuantity?.(line.quantity + 1)}
                disabled={line.quantity >= max}
                aria-label="Augmenter la quantité"
              >
                <PlusIcon size={14} />
              </button>
            </div>
            <button
              type="button"
              onClick={onRemove}
              className="text-stone hover:text-ink text-xs underline-offset-4 transition-colors hover:underline"
            >
              Retirer
            </button>
          </div>
        )}
        {!compact && line.quantity >= max && line.stock <= MAX_QTY_PER_LINE && (
          <p className="text-gold-ink mt-2 text-[11px] font-medium">
            Stock maximum atteint ({line.stock})
          </p>
        )}
      </div>
    </li>
  );
}

export function CartNotices({
  notices,
  onDismiss,
}: {
  notices: CartNotice[];
  onDismiss: () => void;
}) {
  if (notices.length === 0) return null;
  return (
    <div
      role="alert"
      className="border-gold-500/40 bg-gold-100/70 text-ink mb-6 border p-4 text-sm"
    >
      <p className="font-semibold">Ton panier a été mis à jour</p>
      <ul className="text-ink/75 mt-2 list-disc space-y-1 pl-5">
        {notices.map((n, i) => (
          <li key={n.variantId + i}>{n.message}</li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onDismiss}
        className="text-stone hover:text-ink mt-3 text-xs underline underline-offset-4"
      >
        OK
      </button>
    </div>
  );
}

export function CartSkeleton() {
  return (
    <div className="animate-pulse space-y-5" aria-label="Chargement du panier">
      {[0, 1].map((i) => (
        <div key={i} className="flex gap-4">
          <div className="bg-paper-2 aspect-[4/5] w-20 md:w-28" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="bg-paper-2 h-4 w-1/2" />
            <div className="bg-paper-2 h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

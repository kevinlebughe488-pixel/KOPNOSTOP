"use client";

import Image from "next/image";
import Link from "next/link";
import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import { MAX_QTY_PER_LINE, type CartNotice, type ResolvedLine } from "@/lib/cart";
import { formatPrice } from "@/lib/money";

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
  return (
    <li className="flex gap-4 py-5" data-testid="cart-line">
      <Link href={`/produit/${line.slug}`} className="relative block w-20 shrink-0 md:w-24">
        <div className="bg-tile relative aspect-[4/5]">
          {line.imageUrl && (
            <Image src={line.imageUrl} alt="" fill sizes="96px" className="object-cover" />
          )}
        </div>
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/produit/${line.slug}`}
              className="hover:text-violet block truncate text-sm font-semibold tracking-wide uppercase"
            >
              {line.productName}
            </Link>
            <p className="text-mute mt-1 flex items-center gap-2 text-xs">
              <span
                className="h-2.5 w-2.5 border border-white/40"
                style={{ backgroundColor: line.colorHex }}
              />
              {line.colorName} · Taille {line.sizeLabel}
            </p>
            <p className="text-mute mt-1 text-xs">{formatPrice(line.unitPriceCents)} / pièce</p>
          </div>
          <p className="text-sm font-semibold tabular-nums" data-testid="line-total">
            {formatPrice(line.unitPriceCents * line.quantity)}
          </p>
        </div>

        {compact ? (
          <p className="text-mute mt-auto pt-2 text-xs">Quantité : {line.quantity}</p>
        ) : (
          <div className="mt-auto flex items-center justify-between pt-3">
            <div className="border-line flex h-10 items-center border">
              <button
                type="button"
                className="grid h-full w-10 place-items-center disabled:opacity-30"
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
                className="grid h-full w-10 place-items-center disabled:opacity-30"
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
              className="text-mute text-xs underline-offset-4 hover:text-white hover:underline"
            >
              Retirer
            </button>
          </div>
        )}
        {!compact && line.quantity >= max && line.stock <= MAX_QTY_PER_LINE && (
          <p className="text-violet mt-2 text-[11px]">Stock maximum atteint ({line.stock})</p>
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
    <div role="alert" className="border-violet/50 bg-violet/10 mb-6 border p-4 text-sm">
      <p className="font-semibold">Ton panier a été mis à jour</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-white/80">
        {notices.map((n, i) => (
          <li key={n.variantId + i}>{n.message}</li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onDismiss}
        className="text-mute mt-3 text-xs underline underline-offset-4"
      >
        OK
      </button>
    </div>
  );
}

export function CartSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-label="Chargement du panier">
      {[0, 1].map((i) => (
        <div key={i} className="flex gap-4">
          <div className="bg-ink-2 aspect-[4/5] w-20 md:w-24" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="bg-ink-2 h-4 w-1/2" />
            <div className="bg-ink-2 h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

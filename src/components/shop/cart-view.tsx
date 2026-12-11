"use client";

import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";
import { cartTotalCents } from "@/lib/cart";
import { formatPrice } from "@/lib/money";
import { useCart } from "./cart-provider";
import { CartLineItem, CartNotices, CartSkeleton } from "./cart-line";
import { useResolvedCart } from "./use-resolved-cart";

export function CartView() {
  const cart = useCart();
  const { lines, notices, error, dismissNotices } = useResolvedCart();

  if (error) {
    return (
      <p className="text-stone mt-10">
        Impossible de vérifier le panier. Vérifie ta connexion et recharge la page.
      </p>
    );
  }
  if (!cart.ready || lines === null) {
    return (
      <div className="mt-10">
        <CartSkeleton />
      </div>
    );
  }
  if (lines.length === 0) {
    return (
      <div className="mt-10">
        <CartNotices notices={notices} onDismiss={dismissNotices} />
        <div className="border-ink/10 bg-paper/60 border px-6 py-20 text-center md:py-24">
          <p className="display text-3xl md:text-4xl">Ton panier est vide.</p>
          <p className="text-stone mt-3 text-sm">Choisis une pièce, elle t&apos;attendra ici.</p>
          <Link href="/boutique" className="btn-ink mt-9">
            Voir la boutique <ArrowRightIcon size={16} />
          </Link>
        </div>
      </div>
    );
  }

  const total = cartTotalCents(lines);
  const count = lines.reduce((s, l) => s + l.quantity, 0);

  return (
    <div className="mt-8 grid gap-10 md:mt-10 md:grid-cols-[minmax(0,1fr)_360px] md:gap-14 lg:gap-20">
      <div>
        <CartNotices notices={notices} onDismiss={dismissNotices} />
        <ul className="divide-ink/10 border-ink/10 divide-y border-y">
          {lines.map((line) => (
            <CartLineItem
              key={line.variantId}
              line={line}
              onQuantity={(q) => cart.setQuantity(line.variantId, Math.min(q, line.stock))}
              onRemove={() => cart.remove(line.variantId)}
            />
          ))}
        </ul>
      </div>

      {/* Résumé : carte noire, total en or */}
      <aside className="bg-ink h-fit p-6 text-white md:sticky md:top-28 md:p-8">
        <h2 className="eyebrow text-mute">Résumé</h2>
        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-mute">
              Sous-total ({count} article{count > 1 ? "s" : ""})
            </dt>
            <dd className="tabular-nums">{formatPrice(total)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-mute">Livraison</dt>
            <dd className="text-right">À convenir sur WhatsApp</dd>
          </div>
          <div className="border-line flex items-baseline justify-between gap-4 border-t pt-5">
            <dt className="font-semibold">Total</dt>
            <dd className="display text-gold text-4xl tabular-nums" data-testid="cart-total">
              {formatPrice(total)}
            </dd>
          </div>
        </dl>
        <Link href="/commande" className="btn-gold mt-8 w-full">
          Récapitulatif <ArrowRightIcon size={16} />
        </Link>
        <Link
          href="/boutique"
          className="text-mute mt-5 block text-center text-xs underline-offset-4 transition-colors hover:text-white hover:underline"
        >
          Continuer mes achats
        </Link>
      </aside>
    </div>
  );
}

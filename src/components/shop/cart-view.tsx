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
      <p className="text-mute mt-10">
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
        <div className="border-line border px-6 py-16 text-center">
          <p className="text-lg font-semibold">Ton panier est vide.</p>
          <p className="text-mute mt-1 text-sm">Choisis une pièce, elle t&apos;attendra ici.</p>
          <Link href="/boutique" className="btn-primary mt-8">
            Voir la boutique
          </Link>
        </div>
      </div>
    );
  }

  const total = cartTotalCents(lines);
  const count = lines.reduce((s, l) => s + l.quantity, 0);

  return (
    <div className="mt-10 grid gap-10 md:grid-cols-[1fr_340px] md:gap-14">
      <div>
        <CartNotices notices={notices} onDismiss={dismissNotices} />
        <ul className="divide-line border-line divide-y border-y">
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

      <aside className="border-line h-fit border p-6 md:sticky md:top-28">
        <h2 className="eyebrow text-mute">Résumé</h2>
        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-mute">
              Sous-total ({count} article{count > 1 ? "s" : ""})
            </dt>
            <dd className="tabular-nums">{formatPrice(total)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-mute">Livraison</dt>
            <dd className="text-right">À convenir sur WhatsApp</dd>
          </div>
          <div className="border-line flex justify-between border-t pt-4 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums" data-testid="cart-total">
              {formatPrice(total)}
            </dd>
          </div>
        </dl>
        <Link href="/commande" className="btn-primary mt-6 w-full">
          Récapitulatif <ArrowRightIcon size={16} />
        </Link>
        <Link
          href="/boutique"
          className="text-mute mt-4 block text-center text-xs underline-offset-4 hover:text-white hover:underline"
        >
          Continuer mes achats
        </Link>
      </aside>
    </div>
  );
}

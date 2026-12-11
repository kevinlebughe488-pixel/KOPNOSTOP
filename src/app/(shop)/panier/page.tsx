import type { Metadata } from "next";
import { CartView } from "@/components/shop/cart-view";
import { CheckoutHeader } from "@/components/shop/checkout-steps";

export const metadata: Metadata = { title: "Panier", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="bg-studio text-ink">
      <div className="mx-auto max-w-[1200px] px-4 pt-12 pb-24 md:px-8 md:pt-16 md:pb-32">
        <CheckoutHeader step={1} title="Ton" accent="panier" />
        <CartView />
      </div>
    </div>
  );
}

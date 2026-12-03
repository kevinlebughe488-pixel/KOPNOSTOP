import type { Metadata } from "next";
import { CartView } from "@/components/shop/cart-view";

export const metadata: Metadata = { title: "Panier", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-10 pb-24 md:px-8 md:pt-14">
      <p className="eyebrow text-violet">Étape 1 / 2</p>
      <h1 className="display mt-2 text-5xl md:text-7xl">Panier</h1>
      <CartView />
    </div>
  );
}

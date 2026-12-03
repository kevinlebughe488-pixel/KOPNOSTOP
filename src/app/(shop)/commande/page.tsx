import type { Metadata } from "next";
import { CheckoutView } from "@/components/shop/checkout-view";
import { getShopSettings } from "@/lib/server/catalog";
import { normalizeWhatsappNumber } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Récapitulatif", robots: { index: false } };

export default async function CheckoutPage() {
  const settings = await getShopSettings();
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-10 pb-24 md:px-8 md:pt-14">
      <p className="eyebrow text-violet">Étape 2 / 2</p>
      <h1 className="display mt-2 text-5xl md:text-7xl">Récapitulatif</h1>
      <CheckoutView
        shopName={settings.shopName}
        whatsappNumber={normalizeWhatsappNumber(settings.whatsappNumber)}
      />
    </div>
  );
}

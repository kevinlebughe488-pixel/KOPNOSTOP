import type { Metadata } from "next";
import { CheckoutHeader } from "@/components/shop/checkout-steps";
import { CheckoutView } from "@/components/shop/checkout-view";
import { getShopSettings } from "@/lib/server/catalog";
import { normalizeWhatsappNumber } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Récapitulatif", robots: { index: false } };

export default async function CheckoutPage() {
  const settings = await getShopSettings();
  return (
    <div className="bg-studio text-ink">
      <div className="mx-auto max-w-[1200px] px-4 pt-12 pb-24 md:px-8 md:pt-16 md:pb-32">
        <CheckoutHeader step={2} title="Ta" accent="commande" />
        <CheckoutView
          shopName={settings.shopName}
          whatsappNumber={normalizeWhatsappNumber(settings.whatsappNumber)}
        />
      </div>
    </div>
  );
}

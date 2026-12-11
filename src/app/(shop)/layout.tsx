import { MotionProvider, NO_SCRIPT_CSS } from "@/components/motion/provider";
import { AddedToast } from "@/components/shop/added-toast";
import { CartProvider } from "@/components/shop/cart-provider";
import { SiteFooter } from "@/components/shop/footer";
import { SiteHeader } from "@/components/shop/header";
import { getShopSettings } from "@/lib/server/catalog";

export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const settings = await getShopSettings();
  return (
    <MotionProvider>
      <CartProvider>
        <SiteHeader instagramHandle={settings.instagramHandle} />
        <main className="min-h-[60vh] overflow-x-clip">{children}</main>
        <SiteFooter settings={settings} />
        <AddedToast />
      </CartProvider>
      <noscript>
        <style>{NO_SCRIPT_CSS}</style>
      </noscript>
    </MotionProvider>
  );
}

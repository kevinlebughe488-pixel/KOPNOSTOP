import { AddedToast } from "@/components/shop/added-toast";
import { CartProvider } from "@/components/shop/cart-provider";
import { SiteFooter } from "@/components/shop/footer";
import { SiteHeader } from "@/components/shop/header";
import { getShopSettings } from "@/lib/server/catalog";

export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const settings = await getShopSettings();
  return (
    <CartProvider>
      <SiteHeader instagramHandle={settings.instagramHandle} />
      <main className="min-h-[60vh]">{children}</main>
      <SiteFooter settings={settings} />
      <AddedToast />
    </CartProvider>
  );
}

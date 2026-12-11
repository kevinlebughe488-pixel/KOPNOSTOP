import { CollectionRail, type RailProduct } from "@/components/home/collection-rail";
import { DetailZoom } from "@/components/home/detail-zoom";
import { HomeHero } from "@/components/home/hero";
import { Manifesto } from "@/components/home/manifesto";
import { Steps } from "@/components/home/steps";
import { Marquee } from "@/components/shop/marquee";
import { getActiveProducts, getShopSettings, type CatalogProduct } from "@/lib/server/catalog";

const SLOGANS = ["Ne jamais trahir ton boulot", "Time is money", "Kopnostop"];

/** Données minimales envoyées au navigateur pour la collection (pas de stock détaillé). */
function toRailProduct(p: CatalogProduct): RailProduct {
  const [first] = p.images;
  const second = p.images.find(
    (img, i) => i > 0 && (img.colorId === first?.colorId || img.colorId === null),
  );
  return {
    slug: p.slug,
    name: p.name,
    priceCents: p.priceCents,
    image: first ? { url: first.url, alt: first.alt } : null,
    hoverImage: second ? { url: second.url, alt: second.alt } : null,
    colors: p.colors.map((c) => ({ name: c.name, hex: c.hex })),
    soldOut: p.totalStock === 0,
  };
}

export default async function HomePage() {
  const [products, settings] = await Promise.all([getActiveProducts(), getShopSettings()]);

  return (
    <>
      <HomeHero shopName={settings.shopName} tagline={settings.tagline} />
      <Marquee items={SLOGANS} />
      <CollectionRail products={products.slice(0, 8).map(toRailProduct)} />
      <DetailZoom />
      <Manifesto />
      <Steps />
    </>
  );
}

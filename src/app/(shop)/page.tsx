import Image from "next/image";
import Link from "next/link";
import { Marquee } from "@/components/shop/marquee";
import { ProductCard } from "@/components/shop/product-card";
import { ArrowRightIcon, WhatsappIcon } from "@/components/ui/icons";
import { getActiveProducts, getShopSettings } from "@/lib/server/catalog";

const SLOGANS = ["Ne jamais trahir ton boulot", "Time is money", "Kopnostop"];

const STEPS = [
  {
    n: "01",
    title: "Choisis ta pièce",
    text: "Couleur, taille, quantité : seules les tailles en stock sont proposées.",
  },
  {
    n: "02",
    title: "Compose ton panier",
    text: "Ajoute plusieurs modèles, ajuste les quantités, vérifie le total.",
  },
  {
    n: "03",
    title: "Envoie sur WhatsApp",
    text: "Ton message de commande est prêt. Tu le relis, tu l'envoies, on te répond.",
  },
];

export default async function HomePage() {
  const [products, settings] = await Promise.all([getActiveProducts(), getShopSettings()]);
  const featured = products.slice(0, 8);
  // Peu de produits : cartes plus grandes plutôt qu'une grille à moitié vide
  const cols = [
    "md:grid-cols-2",
    "md:grid-cols-2",
    "md:grid-cols-3",
    "md:grid-cols-3 xl:grid-cols-4",
  ][Math.min(featured.length, 4) - 1];

  return (
    <>
      {/* Ouverture : le logo chromé est la pièce maîtresse */}
      <section className="border-line relative isolate overflow-hidden border-b">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(60%_55%_at_50%_45%,rgba(161,140,240,0.20),transparent_70%)]"
        />
        <div className="mx-auto flex min-h-[72svh] max-w-[1400px] flex-col items-center justify-center px-4 py-20 text-center md:min-h-[78vh]">
          <p className="eyebrow animate-fade-up text-mute">Streetwear · T-shirts oversize</p>
          <h1 className="sr-only">{settings.shopName}</h1>
          <Image
            src="/brand/logo.webp"
            alt=""
            width={1087}
            height={439}
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 768px) 760px, 92vw"
            className="animate-fade-up mt-6 h-auto w-[92vw] max-w-[760px] drop-shadow-[0_0_40px_rgba(161,140,240,0.25)]"
          />
          {settings.tagline && (
            <p className="animate-fade-up mt-8 max-w-md text-base text-white/80 md:text-lg">
              {settings.tagline}
            </p>
          )}
          <Link href="/boutique" className="btn-primary animate-fade-up mt-10">
            Voir la collection <ArrowRightIcon size={16} />
          </Link>
        </div>
      </section>

      {/* Sélection */}
      <section className="mx-auto max-w-[1400px] px-4 py-16 md:px-8 md:py-24">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-violet">La collection</p>
            <h2 className="display mt-2 text-4xl md:text-6xl">Les pièces</h2>
          </div>
          <Link
            href="/boutique"
            className="eyebrow text-mute flex items-center gap-2 hover:text-white"
          >
            Tout voir <ArrowRightIcon size={14} />
          </Link>
        </div>
        {featured.length === 0 ? (
          <p className="text-mute">Les premières pièces arrivent bientôt.</p>
        ) : (
          <div
            className={`-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:gap-5 md:overflow-visible md:px-0 ${cols}`}
          >
            {featured.map((p, i) => (
              <div
                key={p.id}
                className={`shrink-0 snap-start md:w-auto ${featured.length > 1 ? "w-[72vw]" : "w-full"}`}
              >
                <ProductCard product={p} priority={i < 2} sizes="(min-width: 768px) 50vw, 72vw" />
              </div>
            ))}
          </div>
        )}
      </section>

      <Marquee items={SLOGANS} />

      {/* Manifeste */}
      <section className="mx-auto max-w-[1400px] px-4 py-20 md:px-8 md:py-28">
        <p className="eyebrow text-violet">Le message</p>
        <p className="display mt-4 max-w-5xl text-5xl md:text-8xl">
          Ne jamais trahir ton boulot. <span className="text-white/35">Time is money.</span>
        </p>
        <p className="mt-8 max-w-xl text-white/70">
          Des pièces pensées pour ceux qui avancent sans s&apos;arrêter. Coupe oversize, coton
          épais, message assumé.
        </p>
      </section>

      {/* Comment commander */}
      <section className="border-line bg-ink-2 border-t">
        <div className="mx-auto max-w-[1400px] px-4 py-16 md:px-8 md:py-24">
          <div className="flex items-center gap-3">
            <WhatsappIcon size={18} className="text-violet" />
            <p className="eyebrow text-violet">Comment commander</p>
          </div>
          <ol className="bg-line mt-8 grid gap-px md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="bg-ink-2 py-6 md:px-8 md:py-4 md:first:pl-0">
                <span className="display text-5xl text-white/20">{s.n}</span>
                <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
                <p className="text-mute mt-2 text-sm">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

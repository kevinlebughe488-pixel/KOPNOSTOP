"use client";

import {
  m,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SplitHeadline } from "@/components/motion/reveal";
import { ArrowRightIcon } from "@/components/ui/icons";
import { formatPrice } from "@/lib/money";

export type RailProduct = {
  slug: string;
  name: string;
  priceCents: number;
  image: { url: string; alt: string } | null;
  hoverImage: { url: string; alt: string } | null;
  colors: { name: string; hex: string }[];
  soldOut: boolean;
};

/** Largeur réelle des photos : la carte + 16 % de marge pour le glissement (parallaxe). */
const CARD_SIZES = "(min-width: 1280px) 31vw, (min-width: 768px) 40vw, 86vw";

function RailCard({
  product,
  index,
  imageX,
}: {
  product: RailProduct;
  index: number;
  imageX?: MotionValue<string>;
}) {
  return (
    <Link
      href={`/produit/${product.slug}`}
      className="group block w-[74vw] shrink-0 md:w-[34vw] xl:w-[26vw]"
      data-testid="rail-card"
    >
      <div className="bg-paper-2 relative aspect-[4/5] overflow-hidden">
        {product.image ? (
          <m.div
            style={imageX ? { x: imageX } : undefined}
            className="absolute -inset-x-[8%] inset-y-0"
          >
            <Image
              src={product.image.url}
              alt={product.image.alt}
              fill
              sizes={CARD_SIZES}
              className={`object-cover transition duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] ${product.hoverImage ? "group-hover:opacity-0" : ""}`}
            />
            {product.hoverImage && (
              <Image
                src={product.hoverImage.url}
                alt=""
                fill
                sizes={CARD_SIZES}
                className="object-cover opacity-0 transition duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] group-hover:opacity-100"
              />
            )}
          </m.div>
        ) : (
          <div className="text-stone grid h-full place-items-center text-sm">Photo à venir</div>
        )}
        <span className="accent text-paper absolute top-4 left-4 text-2xl mix-blend-difference">
          N°{String(index + 1).padStart(2, "0")}
        </span>
        {product.soldOut && (
          <span className="eyebrow bg-ink absolute top-4 right-4 rounded-full px-3 py-1.5 text-[10px] text-white">
            Épuisé
          </span>
        )}
        <span className="bg-paper text-ink absolute right-4 bottom-4 grid h-11 w-11 translate-y-3 place-items-center rounded-full opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowRightIcon size={16} />
        </span>
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold tracking-tight md:text-xl">
            {product.name}
          </h3>
          <p className="text-gold-ink mt-0.5 text-[15px] font-medium tabular-nums">
            {formatPrice(product.priceCents)}
          </p>
        </div>
        {product.colors.length > 0 && (
          <ul className="flex shrink-0 gap-1.5 pt-1.5" aria-label="Couleurs disponibles">
            {product.colors.map((c) => (
              <li
                key={c.name}
                title={c.name}
                className="ring-ink/15 h-3.5 w-3.5 rounded-full ring-1"
                style={{ backgroundColor: c.hex }}
              >
                <span className="sr-only">{c.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Link>
  );
}

function Intro({ count }: { count: number }) {
  return (
    <div className="flex w-[78vw] shrink-0 flex-col justify-center pr-4 md:w-[36vw] xl:w-[30vw]">
      <p className="eyebrow text-gold-ink">
        La collection · {String(count).padStart(2, "0")} pièces
      </p>
      <SplitHeadline
        text="Les pièces du *moment*."
        className="display mt-4 text-[13vw] md:text-[5.4vw]"
        accentClassName="accent text-gold-ink"
      />
      <p className="text-stone mt-6 max-w-sm text-[15px] leading-relaxed">
        Coupe oversize, message assumé. Choisis ta couleur et ta taille, on s&apos;occupe du reste
        sur WhatsApp.
      </p>
    </div>
  );
}

function Outro() {
  return (
    <Link
      href="/boutique"
      className="group border-ink/15 hover:bg-ink flex aspect-[4/5] w-[60vw] shrink-0 flex-col justify-between border p-6 transition-colors duration-500 md:w-[26vw] md:p-8 xl:w-[20vw]"
    >
      <span className="eyebrow text-stone group-hover:text-gold-300 transition-colors">
        Toute la boutique
      </span>
      <span className="display group-hover:text-paper text-4xl transition-colors md:text-5xl">
        Tout <span className="accent text-gold-ink group-hover:text-gold-300">voir</span>
      </span>
      <span className="bg-ink text-paper group-hover:bg-gold-400 group-hover:text-ink grid h-14 w-14 place-items-center rounded-full transition-colors duration-500">
        <ArrowRightIcon size={18} />
      </span>
    </Link>
  );
}

/**
 * « La collection » : la section s'épingle et le défilement vertical fait glisser
 * les produits à l'horizontale ; les photos glissent un peu moins vite que les cartes (profondeur).
 */
export function CollectionRail({ products }: { products: RailProduct[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const reduce = Boolean(useReducedMotion());
  const [travel, setTravel] = useState(0);
  const travelMv = useMotionValue(0);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const p = useSpring(scrollYProgress, { stiffness: 180, damping: 32, mass: 0.3 });
  const x = useTransform([p, travelMv], ([v, t]: number[]) => -v * t);
  const imageX = useTransform(p, [0, 1], ["5%", "-5%"]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || reduce) return;
    const measure = () => {
      const t = Math.max(0, el.scrollWidth - window.innerWidth);
      setTravel(t);
      travelMv.set(t);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [reduce, travelMv]);

  if (products.length === 0) {
    return (
      <section className="bg-studio text-ink px-5 py-28 text-center md:py-40">
        <p className="eyebrow text-gold-ink">La collection</p>
        <p className="display mt-4 text-5xl md:text-7xl">
          Les premières pièces <span className="accent text-gold-ink">arrivent.</span>
        </p>
      </section>
    );
  }

  const track = (
    <>
      <Intro count={products.length} />
      {products.map((product, i) => (
        <RailCard
          key={product.slug}
          product={product}
          index={i}
          imageX={reduce ? undefined : imageX}
        />
      ))}
      <Outro />
    </>
  );

  if (reduce) {
    return (
      <section className="bg-studio text-ink py-20">
        <div className="no-scrollbar flex snap-x snap-mandatory items-center gap-5 overflow-x-auto px-5 md:gap-8 md:px-[6vw]">
          {track}
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="bg-studio text-ink relative h-[260svh]"
      style={travel ? { height: `calc(100svh + ${travel}px)` } : undefined}
      data-pin-section
    >
      <div
        className="sticky top-0 flex h-svh flex-col justify-center overflow-hidden"
        data-pin-sticky
      >
        <m.div
          ref={trackRef}
          style={{ x }}
          className="flex w-max items-center gap-5 px-5 pt-16 md:gap-8 md:px-[6vw] md:pt-20"
          data-pin-track
        >
          {track}
        </m.div>
        <div className="mx-5 mt-8 flex items-center gap-4 md:mx-[6vw] md:mt-10" aria-hidden="true">
          <span className="bg-ink/10 relative h-px flex-1 overflow-hidden">
            <m.span style={{ scaleX: p }} className="bg-ink absolute inset-0 origin-left" />
          </span>
          <span className="eyebrow text-stone">Défiler</span>
        </div>
      </div>
    </section>
  );
}

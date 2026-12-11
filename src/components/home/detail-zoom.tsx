"use client";

import { m, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * Le dos du t-shirt, révélé « à la loupe » : une petite fenêtre au centre s'ouvre en grand
 * au fil du défilement, pendant que « Time is money » s'écarte pour lui laisser la place.
 * Sur grand écran, la photo s'arrête au format portrait (elle reste nette) ; sur téléphone
 * et tablette, elle remplit l'écran.
 */
export function DetailZoom() {
  const ref = useRef<HTMLElement>(null);
  const still = Boolean(useReducedMotion());
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 160, damping: 30, mass: 0.35 });

  const clipPath = useTransform(
    p,
    [0, 0.55],
    wide
      ? ["inset(31% 33% 31% 33% round 26px)", "inset(0% 0% 0% 0% round 2px)"]
      : ["inset(32% 18% 32% 18% round 22px)", "inset(0% 0% 0% 0% round 0px)"],
  );
  const imageScale = useTransform(p, [0, 0.65], [1.45, 1]);
  const leftX = useTransform(p, [0.05, 0.55], ["0vw", wide ? "-22vw" : "0vw"]);
  const rightX = useTransform(p, [0.05, 0.55], ["0vw", wide ? "22vw" : "0vw"]);
  const titleOpacity = useTransform(p, [0.3, 0.55], [1, wide ? 1 : 0]);
  const titleScale = useTransform(p, [0, 0.55], [1, wide ? 1 : 1.15]);
  const shade = useTransform(p, [0.45, 0.85], [0, 0.6]);
  const captionOpacity = useTransform(p, [0.62, 0.82], [0, 1]);
  const captionY = useTransform(p, [0.62, 0.82], [36, 0]);

  if (still) {
    return (
      <section className="bg-ink grain px-5 py-24 md:px-8">
        <div className="relative z-10 mx-auto grid max-w-[1200px] items-center gap-10 md:grid-cols-2">
          <p className="display text-6xl md:text-8xl">
            Time is <span className="accent text-gold">money.</span>
          </p>
          <div className="relative aspect-[4/5]">
            <Image
              src="/brand/detail-dos.webp"
              alt="Dos du t-shirt noir : « Ne jamais trahir ton boulot — Time is money »"
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} className="bg-ink relative h-[250svh]" data-pin-section>
      <div className="grain sticky top-0 h-svh overflow-hidden" data-pin-sticky>
        {/* Fenêtre qui s'ouvre */}
        <div className="absolute inset-0 lg:inset-y-[6svh] lg:right-auto lg:left-1/2 lg:aspect-[4/5] lg:max-w-[52vw] lg:-translate-x-1/2">
          <m.div data-reveal style={{ clipPath }} className="absolute inset-0 overflow-hidden">
            <m.div style={{ scale: imageScale }} className="absolute inset-0">
              <Image
                src="/brand/detail-dos.webp"
                alt="Dos du t-shirt noir : « Ne jamais trahir ton boulot — Time is money »"
                fill
                sizes="(min-width: 1024px) 72vh, (max-aspect-ratio: 4/5) 80vh, 100vw"
                className="object-cover"
              />
            </m.div>
            <m.div style={{ opacity: shade }} className="absolute inset-0 bg-black" />
          </m.div>
        </div>

        {/* Titre qui s'écarte */}
        <m.p
          aria-hidden="true"
          style={{ opacity: titleOpacity, scale: titleScale }}
          className="pointer-events-none absolute inset-x-0 top-1/2 z-10 flex -translate-y-1/2 flex-col items-center px-5 text-center text-[16vw] leading-[0.9] font-semibold tracking-[-0.05em] lg:flex-row lg:justify-center lg:gap-[0.25em] lg:text-[7vw]"
        >
          <m.span style={{ x: leftX }} className="inline-block">
            Time is
          </m.span>
          <m.span style={{ x: rightX }} className="accent text-gold inline-block">
            money.
          </m.span>
        </m.p>
        <h2 className="sr-only">Time is money</h2>

        {/* Légende */}
        <m.div
          style={{ opacity: captionOpacity, y: captionY }}
          className="absolute inset-x-0 bottom-0 z-10 px-5 pb-10 text-center lg:pb-[10svh]"
        >
          <p className="eyebrow text-gold-200">Au dos</p>
          <p className="mx-auto mt-3 max-w-md text-lg text-white/90 md:text-xl">
            Ne jamais trahir ton boulot.
          </p>
        </m.div>
      </div>
    </section>
  );
}

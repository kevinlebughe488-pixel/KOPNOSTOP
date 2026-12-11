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
import { useRef, type PointerEvent } from "react";
import { ArrowRightIcon } from "@/components/ui/icons";

/** Largeur affichée du t-shirt (avec son agrandissement de 12 % au défilement). */
const TEE_SIZES =
  "(min-width: 1625px) 580px, (min-width: 768px) 36vw, (min-width: 564px) 490px, 88vw";

const WORD = "KOPNOSTOP";

/** Lettre du mot-symbole : monte à l'ouverture, puis s'écarte du centre au fil du défilement. */
function SpreadLetter({
  ch,
  index,
  spread,
  still,
}: {
  ch: string;
  index: number;
  spread: MotionValue<number>;
  still: boolean;
}) {
  const n = WORD.length;
  const offset = index - (n - 1) / 2;
  const x = useTransform(spread, (s) => `${offset * s * 38}%`);
  const y = useTransform(spread, (s) => `${Math.abs(offset) * s * -6}%`);
  return (
    <m.span style={still ? undefined : { x, y }} className="inline-block">
      <span className="inline-block overflow-hidden pb-[0.04em]">
        <span
          className="text-gold animate-rise-in inline-block"
          style={{
            animationDelay: `${0.15 + index * 0.06}s`,
            backgroundSize: `${n * 100}% 100%`,
            backgroundPosition: `${(index / (n - 1)) * 100}% 50%`,
          }}
        >
          {ch}
        </span>
      </span>
    </m.span>
  );
}

const teeImageClass = "object-contain select-none";

/**
 * Ouverture de la page d'accueil, épinglée pendant le défilement :
 * le t-shirt noir pivote et devient blanc, le mot-symbole doré s'écarte lettre par lettre,
 * puis le slogan prend le relais. Sur ordinateur, le t-shirt suit légèrement la souris.
 */
export function HomeHero({ shopName, tagline }: { shopName: string; tagline: string }) {
  const ref = useRef<HTMLElement>(null);
  const still = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 160, damping: 30, mass: 0.35 });

  const teeScale = useTransform(p, [0, 1], [1, 1.12]);
  const teeY = useTransform(p, [0, 1], ["2%", "-5%"]);
  const noirRotate = useTransform(p, [0.25, 0.5], [0, 90]);
  const blancRotate = useTransform(p, [0.5, 0.75], [-90, 0]);
  const noirOpacity = useTransform(p, [0.499, 0.5], [1, 0]);
  const blancOpacity = useTransform(p, [0.5, 0.501], [0, 1]);
  const flash = useTransform(p, [0.3, 0.5, 0.7], [0, 1, 0]);
  const shadowScale = useTransform(p, [0.25, 0.5, 0.75], [1, 0.25, 1]);
  const spread = useTransform(p, [0.05, 0.85], [0, 1]);
  const wordOpacity = useTransform(p, [0.3, 0.9], [1, 0.16]);
  const introOpacity = useTransform(p, [0, 0.2], [1, 0]);
  const introY = useTransform(p, [0, 0.2], [0, -48]);
  const outroOpacity = useTransform(p, [0.66, 0.86], [0, 1]);
  const outroY = useTransform(p, [0.66, 0.86], [56, 0]);

  // Inclinaison qui suit la souris (ordinateur uniquement)
  const tiltX = useSpring(useMotionValue(0), { stiffness: 120, damping: 18 });
  const tiltY = useSpring(useMotionValue(0), { stiffness: 120, damping: 18 });
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (still || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    tiltY.set(((e.clientX - r.left) / r.width - 0.5) * 16);
    tiltX.set(((e.clientY - r.top) / r.height - 0.5) * -10);
  };
  const resetTilt = () => {
    tiltX.set(0);
    tiltY.set(0);
  };

  return (
    <section
      ref={ref}
      className="bg-ink relative -mt-16 h-[205svh] md:-mt-[76px] md:h-[235svh]"
      data-pin-section
    >
      <h1 className="sr-only">{shopName}</h1>
      <div
        className="grain sticky top-0 flex h-svh flex-col overflow-hidden"
        data-pin-sticky
        onPointerMove={onPointerMove}
        onPointerLeave={resetTilt}
      >
        {/* Lumière dorée derrière le t-shirt, et éclat au moment où il change de couleur */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(52%_46%_at_50%_50%,rgb(208_167_81_/_0.2),transparent_72%)]"
        />
        {!still && (
          <m.div
            aria-hidden="true"
            style={{ opacity: flash }}
            className="absolute inset-0 bg-[radial-gradient(30%_28%_at_50%_50%,rgb(245_226_166_/_0.42),transparent_70%)]"
          />
        )}

        {/* Mot-symbole géant */}
        <m.p
          aria-hidden="true"
          style={{ opacity: still ? 1 : wordOpacity }}
          className="absolute inset-x-0 top-[40%] flex -translate-y-1/2 justify-center text-[16.6vw] leading-none font-bold tracking-[-0.06em] select-none md:top-1/2"
        >
          {[...WORD].map((ch, i) => (
            <SpreadLetter key={i} ch={ch} index={i} spread={spread} still={still} />
          ))}
        </m.p>

        {/* T-shirt : défilement (extérieur) · souris (milieu) · flottement (intérieur) */}
        <div className="absolute inset-0 grid place-items-center">
          <m.div
            style={{ scale: still ? 1 : teeScale, y: still ? 0 : teeY }}
            className="relative mt-[-8svh] w-[78vw] max-w-[440px] md:mt-0 md:w-[32vw] md:max-w-[520px]"
          >
            <m.div style={{ rotateX: tiltX, rotateY: tiltY, transformPerspective: 1000 }}>
              <div className="animate-tee-in" style={{ animationDelay: "0.35s" }}>
                <div className="animate-float relative aspect-[1178/1285]">
                  <m.div
                    style={
                      still
                        ? undefined
                        : { rotateY: noirRotate, opacity: noirOpacity, transformPerspective: 900 }
                    }
                    className="absolute inset-0"
                  >
                    <Image
                      src="/brand/hero-tee-noir.webp"
                      alt="T-shirt KOPNOSTOP noir, logo chromé"
                      fill
                      preload
                      sizes={TEE_SIZES}
                      className={teeImageClass}
                    />
                  </m.div>
                  {!still && (
                    <m.div
                      style={{
                        rotateY: blancRotate,
                        opacity: blancOpacity,
                        transformPerspective: 900,
                      }}
                      className="absolute inset-0"
                    >
                      <Image
                        src="/brand/hero-tee-blanc.webp"
                        alt="T-shirt KOPNOSTOP blanc, logo chromé"
                        fill
                        loading="eager"
                        sizes={TEE_SIZES}
                        className={teeImageClass}
                      />
                    </m.div>
                  )}
                </div>
              </div>
            </m.div>
            {/* Ombre au sol */}
            <m.div
              aria-hidden="true"
              style={{ scaleX: still ? 1 : shadowScale }}
              className="mx-auto -mt-3 h-8 w-[72%] bg-[radial-gradient(closest-side,rgb(0_0_0_/_0.85),transparent)]"
            />
          </m.div>
        </div>

        {/* Texte d'ouverture */}
        <m.div
          style={{ opacity: introOpacity, y: introY }}
          className="relative z-10 mx-auto mt-auto flex w-full max-w-[1440px] flex-col gap-6 px-5 pb-16 md:flex-row md:items-end md:justify-between md:px-8 md:pb-20"
        >
          <div className="max-w-md">
            <p className="eyebrow text-gold-300 animate-fade-up" style={{ animationDelay: "0.6s" }}>
              Streetwear · T-shirts oversize
            </p>
            {tagline && (
              <p
                className="accent text-gold animate-fade-up mt-3 text-[1.9rem] leading-[1.05] md:text-[2.6rem]"
                style={{ animationDelay: "0.7s" }}
              >
                {tagline}
              </p>
            )}
          </div>
          <div
            className="animate-fade-up flex items-center gap-6"
            style={{ animationDelay: "0.85s" }}
          >
            <Link href="/boutique" className="btn-gold">
              Voir la collection <ArrowRightIcon size={15} />
            </Link>
            <span className="eyebrow hidden items-center gap-3 text-white/50 md:flex">
              Défiler
              <span className="relative h-10 w-px overflow-hidden bg-white/15">
                <span className="animate-scroll-cue bg-gold-300 absolute inset-0" />
              </span>
            </span>
          </div>
        </m.div>

        {/* Slogan qui prend le relais */}
        {!still && (
          <m.div
            aria-hidden="true"
            style={{ opacity: outroOpacity, y: outroY }}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-5 pb-10 text-center md:pb-14"
          >
            <p className="display text-[11vw] md:text-[6.2vw]">
              Noir ou blanc, <span className="accent text-gold">jamais à l&apos;arrêt.</span>
            </p>
          </m.div>
        )}
      </div>
    </section>
  );
}

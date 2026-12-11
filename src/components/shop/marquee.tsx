"use client";

import {
  m,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  wrap,
} from "motion/react";
import { useRef } from "react";

/**
 * Bandeau de slogans qui défile en continu et réagit au défilement de la page :
 * plus on fait défiler vite, plus il accélère et s'incline ; il change de sens avec le défilement.
 */
function Band({
  items,
  baseVelocity,
  variant,
}: {
  items: string[];
  baseVelocity: number;
  variant: "gold" | "outline";
}) {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 300 });
  const factor = useTransform(velocity, [0, 1200], [0, 4], { clamp: false });
  const skewX = useTransform(velocity, [-2500, 2500], [10, -10]);
  const x = useTransform(baseX, (v) => `${wrap(-50, -25, v)}%`);
  const direction = useRef(1);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    const f = factor.get();
    if (f < -0.01) direction.current = -1;
    else if (f > 0.01) direction.current = 1;
    const speed = baseVelocity * direction.current * (1 + Math.abs(f));
    baseX.set(baseX.get() + speed * (delta / 1000));
  });

  const line = (
    <span className="flex shrink-0 items-center">
      {items.map((item, i) => (
        <span key={i} className="flex items-center">
          <span
            className={
              variant === "gold"
                ? `${i % 2 ? "accent text-gold text-[1.12em]" : "font-semibold tracking-[-0.03em] text-white uppercase"}`
                : "font-semibold tracking-[-0.03em] text-transparent uppercase [-webkit-text-stroke:1px_rgb(208_167_81_/_0.7)]"
            }
          >
            {item}
          </span>
          <Star className="text-gold-400 mx-[0.45em] h-[0.42em] w-[0.42em] shrink-0" />
        </span>
      ))}
    </span>
  );

  return (
    <m.div style={{ x, skewX: reduce ? 0 : skewX }} className="flex w-max whitespace-nowrap">
      {line}
      {line}
      {line}
      {line}
    </m.div>
  );
}

function Star({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" />
    </svg>
  );
}

/** Deux bandes qui se croisent, comme du ruban adhésif doré. */
export function Marquee({ items }: { items: string[] }) {
  return (
    <section
      aria-label={items.join(", ")}
      className="bg-ink relative overflow-x-clip py-14 md:py-20"
    >
      <div
        aria-hidden="true"
        className="bg-ink-2 border-gold-400/30 relative z-10 -mx-[6vw] -rotate-[2.2deg] border-y py-3 text-[2.1rem] leading-none md:py-4 md:text-6xl"
      >
        <Band items={items} baseVelocity={-1.1} variant="gold" />
      </div>
      <div
        className="border-line bg-ink relative -mx-[6vw] -mt-3 rotate-[1.6deg] border-y py-3 text-[1.7rem] leading-none opacity-80 md:-mt-4 md:py-4 md:text-5xl"
        aria-hidden="true"
      >
        <Band items={[...items].reverse()} baseVelocity={0.8} variant="outline" />
      </div>
    </section>
  );
}

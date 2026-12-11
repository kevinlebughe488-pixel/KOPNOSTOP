"use client";

import { m, useScroll, useSpring } from "motion/react";

/** Fine ligne dorée qui suit la progression dans la page (sous l'en-tête). */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  return (
    <m.div
      aria-hidden="true"
      style={{ scaleX }}
      className="via-gold-200 from-gold-500 to-gold-500 pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left bg-gradient-to-r"
    />
  );
}

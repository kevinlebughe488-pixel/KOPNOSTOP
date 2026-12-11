"use client";

import { m, type Variants } from "motion/react";

const line: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const letter: Variants = {
  hidden: { y: "105%" },
  show: { y: "0%", transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1] } },
};

/**
 * Grand mot-symbole doré en bas de page : les lettres montent une à une quand il apparaît.
 * Chaque lettre affiche sa part d'un même dégradé, pour un reflet continu sur tout le mot.
 */
export function FooterWordmark({ word = "KOPNOSTOP" }: { word?: string }) {
  const letters = [...word];
  const n = letters.length;
  return (
    <m.p
      aria-hidden="true"
      className="flex justify-between overflow-hidden px-3 pt-4 text-[16.2vw] leading-[0.8] font-bold tracking-[-0.06em] md:px-6 2xl:text-[240px]"
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.3 }}
      variants={line}
    >
      {letters.map((ch, i) => (
        <m.span
          key={i}
          data-reveal
          variants={letter}
          className="text-gold inline-block pb-[0.06em] transition-transform duration-500 hover:-translate-y-[6%]"
          style={{
            backgroundSize: `${n * 100}% 100%`,
            backgroundPosition: `${(i / (n - 1)) * 100}% 50%`,
          }}
        >
          {ch}
        </m.span>
      ))}
    </m.p>
  );
}

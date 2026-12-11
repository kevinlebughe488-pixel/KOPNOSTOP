"use client";

import { m, type Variants } from "motion/react";
import type { ElementType, ReactNode } from "react";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Apparition douce (montée + fondu) quand l'élément entre à l'écran. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 36,
  amount = 0.25,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  amount?: number;
}) {
  return (
    <m.div
      data-reveal
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 1, ease: EASE, delay }}
    >
      {children}
    </m.div>
  );
}

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};
const word: Variants = {
  hidden: { y: "115%", rotate: 4 },
  show: { y: "0%", rotate: 0, transition: { duration: 1.05, ease: EASE } },
};

type Segment = { text: string; accent: boolean };

/**
 * Découpe « Les pièces du *moment*. » en mots, chaque mot pouvant mêler texte normal et
 * texte mis en valeur (la ponctuation reste collée au mot qui la précède).
 */
export function splitAccentWords(text: string): Segment[][] {
  const words: Segment[][] = [];
  let word: Segment[] = [];
  let accent = false;
  const push = (ch: string) => {
    const last = word[word.length - 1];
    if (last && last.accent === accent) last.text += ch;
    else word.push({ text: ch, accent });
  };
  for (const ch of text) {
    if (ch === "*") accent = !accent;
    else if (/\s/.test(ch)) {
      if (word.length) words.push(word);
      word = [];
    } else push(ch);
  }
  if (word.length) words.push(word);
  return words;
}

/**
 * Titre dont les mots montent un à un derrière un masque.
 * Les mots entre astérisques sont mis en valeur : « Les pièces du *moment*. »
 */
export function SplitHeadline({
  text,
  as: Tag = "h2",
  className = "",
  accentClassName = "accent text-gold",
  amount = 0.4,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  accentClassName?: string;
  amount?: number;
}) {
  const words = splitAccentWords(text);
  return (
    <Tag className={className}>
      <span className="sr-only">{text.replaceAll("*", "")}</span>
      <m.span
        aria-hidden="true"
        className="block"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount }}
        variants={container}
      >
        {words.map((segments, i) => (
          <span key={i}>
            <span className="-my-[0.14em] inline-block overflow-hidden py-[0.14em] pr-[0.06em] align-top">
              <m.span data-reveal variants={word} className="inline-block origin-bottom-left">
                {segments.map((seg, j) => (
                  <span key={j} className={seg.accent ? accentClassName : undefined}>
                    {seg.text}
                  </span>
                ))}
              </m.span>
            </span>
            {i < words.length - 1 ? " " : ""}
          </span>
        ))}
      </m.span>
    </Tag>
  );
}

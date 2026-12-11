"use client";

import { m, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { splitAccentWords } from "@/components/motion/reveal";

/** Texte du manifeste ; les mots entre astérisques sont en or. */
const TEXT =
  "Des pièces pensées pour ceux qui avancent *sans s'arrêter.* Coupe oversize, message assumé. Tu choisis, tu envoies, *on te répond.*";

type Word = { text: string; accent: boolean }[];

function Segments({ word }: { word: Word }) {
  return word.map((seg, j) => (
    <span key={j} className={seg.accent ? "accent text-gold-ink" : undefined}>
      {seg.text}
    </span>
  ));
}

function LitWord({
  word,
  index,
  total,
  progress,
}: {
  word: Word;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const start = index / total;
  const opacity = useTransform(progress, [start, start + 1.5 / total], [0.14, 1]);
  return (
    <m.span style={{ opacity }}>
      <Segments word={word} />
    </m.span>
  );
}

/** Le manifeste s'allume mot à mot au fil de la lecture (du défilement). */
export function Manifesto() {
  const ref = useRef<HTMLParagraphElement>(null);
  const still = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = splitAccentWords(TEXT);

  return (
    <section className="bg-studio text-ink px-5 py-28 md:px-8 md:py-44">
      <div className="mx-auto max-w-[1240px]">
        <p className="eyebrow text-gold-ink">Le manifeste</p>
        <p
          ref={ref}
          className="display mt-8 text-[2.6rem] leading-[1.02] md:text-[5.2vw] xl:text-[4.6rem]"
        >
          <span className="sr-only">{TEXT.replaceAll("*", "")}</span>
          <span aria-hidden="true">
            {words.map((word, i) => (
              <span key={i}>
                {still ? (
                  <Segments word={word} />
                ) : (
                  <LitWord word={word} index={i} total={words.length} progress={scrollYProgress} />
                )}
                {i < words.length - 1 ? " " : ""}
              </span>
            ))}
          </span>
        </p>
      </div>
    </section>
  );
}

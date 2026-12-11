"use client";

import { m, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import Link from "next/link";
import { useRef } from "react";
import { SplitHeadline } from "@/components/motion/reveal";
import { ArrowRightIcon, BagIcon, SearchIcon, WhatsappIcon } from "@/components/ui/icons";

const STEPS = [
  {
    n: "01",
    title: "Choisis ta pièce",
    text: "Couleur, taille, quantité : seules les tailles en stock sont proposées.",
    Icon: SearchIcon,
  },
  {
    n: "02",
    title: "Compose ton panier",
    text: "Ajoute plusieurs modèles, ajuste les quantités, vérifie le total.",
    Icon: BagIcon,
  },
  {
    n: "03",
    title: "Envoie sur WhatsApp",
    text: "Ton message de commande est prêt. Tu le relis, tu l'envoies, on te répond.",
    Icon: WhatsappIcon,
  },
];

function StepCard({
  step,
  index,
  progress,
  still,
}: {
  step: (typeof STEPS)[number];
  index: number;
  progress: MotionValue<number>;
  still: boolean;
}) {
  const n = STEPS.length;
  // Chaque carte rétrécit un peu quand les suivantes viennent se poser dessus
  const scale = useTransform(progress, [index / n, 1], [1, 1 - (n - 1 - index) * 0.06]);
  const { Icon } = step;
  return (
    <div
      className="sticky h-[54svh] max-h-[400px] min-h-[300px]"
      style={{ top: `calc(18svh + ${index * 26}px)` }}
    >
      <m.div
        style={still ? undefined : { scale }}
        className="bg-paper text-ink flex h-full origin-top flex-col rounded-[28px] p-7 shadow-[0_-10px_40px_rgb(0_0_0_/_0.22)] md:p-10"
      >
        <div className="flex items-start justify-between">
          <span className="accent text-gold-ink text-6xl leading-none md:text-7xl">{step.n}</span>
          <span className="border-ink/10 grid h-14 w-14 place-items-center rounded-full border">
            <Icon size={22} />
          </span>
        </div>
        <div className="mt-auto">
          <h3 className="display text-4xl md:text-5xl">{step.title}</h3>
          <p className="text-stone mt-4 max-w-md text-[15px] leading-relaxed md:text-base">
            {step.text}
          </p>
        </div>
      </m.div>
    </div>
  );
}

/** « Comment commander » : trois cartes qui s'empilent au fil du défilement. */
export function Steps() {
  const ref = useRef<HTMLDivElement>(null);
  const still = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  return (
    <section className="bg-ink grain">
      <div className="relative z-10 mx-auto grid max-w-[1440px] gap-12 px-5 py-24 md:grid-cols-[0.9fr_1.1fr] md:gap-16 md:px-8 md:py-36">
        <div className="md:sticky md:top-[18svh] md:self-start">
          <p className="eyebrow text-gold-300 flex items-center gap-2">
            <WhatsappIcon size={14} /> Comment commander
          </p>
          <SplitHeadline
            text="Commander, *simplement.*"
            className="display mt-5 text-[13vw] md:text-[5.6vw] xl:text-[5rem]"
          />
          <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-white/65">
            Pas de compte, pas de paiement en ligne : ta commande part sur WhatsApp, avec un message
            prêt à envoyer.
          </p>
          <Link href="/boutique" className="btn-gold mt-9">
            Voir la boutique <ArrowRightIcon size={15} />
          </Link>
        </div>
        <div ref={ref} className="flex flex-col gap-[8svh] pb-[4svh]">
          {STEPS.map((step, i) => (
            <StepCard key={step.n} step={step} index={i} progress={scrollYProgress} still={still} />
          ))}
        </div>
      </div>
    </section>
  );
}

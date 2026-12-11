"use client";

import { domAnimation, LazyMotion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * Animations de la boutique : seules les fonctions utilisées sont chargées (LazyMotion),
 * et les mouvements sont coupés si l'utilisateur a demandé à réduire les animations.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ ease: [0.16, 1, 0.3, 1] }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

/**
 * Sans JavaScript, rien ne doit rester caché : les éléments animés à l'apparition
 * sont affichés directement, et les sections épinglées redeviennent des blocs normaux.
 */
export const NO_SCRIPT_CSS = `
[data-reveal]{opacity:1!important;transform:none!important;clip-path:none!important}
[data-pin-section]{height:auto!important}
[data-pin-sticky]{position:static!important;height:auto!important;min-height:0!important}
[data-pin-track]{transform:none!important;overflow-x:auto!important}
`;

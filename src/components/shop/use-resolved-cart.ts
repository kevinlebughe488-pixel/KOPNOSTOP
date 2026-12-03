"use client";

import { useEffect, useRef, useState } from "react";
import { resolveCartAction } from "@/app/(shop)/actions";
import type { CartNotice, ResolvedLine } from "@/lib/cart";
import { useCart } from "./cart-provider";

/**
 * Panier vérifié par le serveur. À chaque changement du panier local (et au retour
 * sur l'onglet), le serveur renvoie les prix et stocks réels ; les corrections
 * éventuelles sont réécrites dans le panier local et signalées à l'utilisateur.
 */
export function useResolvedCart() {
  const cart = useCart();
  const [lines, setLines] = useState<ResolvedLine[] | null>(null);
  const [notices, setNotices] = useState<CartNotice[]>([]);
  const [error, setError] = useState(false);
  const request = useRef(0);
  const key = JSON.stringify(cart.lines);
  const [focusTick, setFocusTick] = useState(0);

  useEffect(() => {
    const onFocus = () => setFocusTick((t) => t + 1);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  useEffect(() => {
    if (!cart.ready) return;
    const current = JSON.parse(key) as typeof cart.lines;
    if (current.length === 0) return;
    const id = ++request.current;
    resolveCartAction(current)
      .then((res) => {
        if (id !== request.current) return;
        setError(false);
        setLines(res.lines);
        if (res.notices.length > 0) {
          setNotices((prev) => [...prev, ...res.notices]);
          cart.replace(res.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })));
        }
      })
      .catch(() => id === request.current && setError(true));
    // cart.replace est stable vis-à-vis du contenu ; on ne relance que sur le contenu du panier
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, cart.ready, focusTick]);

  // Affichage immédiat des changements locaux (quantité, suppression) sans attendre le serveur
  const display =
    cart.ready && cart.lines.length === 0
      ? []
      : lines === null
        ? null
        : lines
            .filter((l) => cart.quantityOf(l.variantId) > 0)
            .map((l) => ({ ...l, quantity: Math.min(cart.quantityOf(l.variantId), l.stock) }));

  return { lines: display, notices, error, dismissNotices: () => setNotices([]) };
}

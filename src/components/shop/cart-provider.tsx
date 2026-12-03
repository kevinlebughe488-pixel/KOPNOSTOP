"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  addToCart as addLine,
  cartItemCount,
  parseStoredCart,
  setLineQuantity,
  type CartLine,
} from "@/lib/cart";

const STORAGE_KEY = "kopnostop-cart-v1";

export type AddedItem = {
  productName: string;
  detail: string;
  imageUrl: string | null;
  quantity: number;
};

type CartContextValue = {
  lines: CartLine[];
  /** false tant que le panier n'a pas été relu depuis le navigateur */
  ready: boolean;
  count: number;
  quantityOf: (variantId: string) => number;
  add: (variantId: string, quantity: number, maxStock: number, info: AddedItem) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  replace: (lines: CartLine[]) => void;
  clear: () => void;
  lastAdded: AddedItem | null;
  dismissAdded: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function readStorage(): CartLine[] {
  try {
    return parseStoredCart(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [lastAdded, setLastAdded] = useState<AddedItem | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Lecture initiale + synchronisation entre onglets
  useEffect(() => {
    setLines(readStorage());
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setLines(readStorage());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = useCallback((fn: (prev: CartLine[]) => CartLine[]) => {
    setLines((prev) => {
      const next = fn(prev);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* navigation privée / stockage plein : le panier reste en mémoire */
      }
      return next;
    });
  }, []);

  const dismissAdded = useCallback(() => setLastAdded(null), []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      ready,
      count: cartItemCount(lines),
      quantityOf: (id) => lines.find((l) => l.variantId === id)?.quantity ?? 0,
      add: (variantId, quantity, maxStock, info) => {
        update((prev) => addLine(prev, variantId, quantity, maxStock));
        setLastAdded(info);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setLastAdded(null), 4000);
      },
      setQuantity: (variantId, quantity) => update((prev) => setLineQuantity(prev, variantId, quantity)),
      remove: (variantId) => update((prev) => prev.filter((l) => l.variantId !== variantId)),
      replace: (next) => update(() => next),
      clear: () => update(() => []),
      lastAdded,
      dismissAdded,
    }),
    [lines, ready, lastAdded, update, dismissAdded],
  );

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart doit être utilisé dans <CartProvider>");
  return ctx;
}

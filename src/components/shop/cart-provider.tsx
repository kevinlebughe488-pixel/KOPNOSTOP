"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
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

/* Panier stocké dans localStorage, lu via useSyncExternalStore (synchro entre onglets incluse). */
let memoryFallback = "[]"; // navigation privée / stockage indisponible
const listeners = new Set<() => void>();

function readRaw(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch {
    return memoryFallback;
  }
}

function writeLines(lines: CartLine[]) {
  const raw = JSON.stringify(lines);
  memoryFallback = raw;
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    /* le panier reste en mémoire pour cet onglet */
  }
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function CartProvider({ children }: { children: ReactNode }) {
  // null côté serveur et pendant l'hydratation : le panier n'est pas encore connu
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const ready = raw !== null;
  const lines = useMemo(() => parseStoredCart(raw), [raw]);
  const [lastAdded, setLastAdded] = useState<AddedItem | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const update = useCallback((fn: (prev: CartLine[]) => CartLine[]) => {
    writeLines(fn(parseStoredCart(readRaw())));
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
      setQuantity: (variantId, quantity) =>
        update((prev) => setLineQuantity(prev, variantId, quantity)),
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

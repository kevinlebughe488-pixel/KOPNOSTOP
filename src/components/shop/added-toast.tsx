"use client";

import Image from "next/image";
import Link from "next/link";
import { CheckIcon, CloseIcon } from "@/components/ui/icons";
import { useCart } from "./cart-provider";

/** Confirmation d'ajout au panier, discrète, en bas d'écran sur mobile et en haut à droite sur ordinateur. */
export function AddedToast() {
  const { lastAdded, dismissAdded } = useCart();
  if (!lastAdded) return null;

  return (
    <div
      role="status"
      className="animate-fade-up border-line bg-ink-2 fixed inset-x-3 bottom-3 z-50 border p-4 shadow-2xl md:inset-x-auto md:top-24 md:right-6 md:bottom-auto md:w-[360px]"
    >
      <div className="flex items-start gap-3">
        {lastAdded.imageUrl && (
          <Image
            src={lastAdded.imageUrl}
            alt=""
            width={56}
            height={70}
            className="bg-tile h-[70px] w-14 object-cover"
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="eyebrow text-violet flex items-center gap-1.5">
            <CheckIcon size={14} /> Ajouté au panier
          </p>
          <p className="mt-1 truncate text-sm font-semibold">{lastAdded.productName}</p>
          <p className="text-mute text-xs">
            {lastAdded.detail} · Qté {lastAdded.quantity}
          </p>
        </div>
        <button
          type="button"
          onClick={dismissAdded}
          aria-label="Fermer"
          className="text-mute -m-1 p-1"
        >
          <CloseIcon size={16} />
        </button>
      </div>
      <Link href="/panier" onClick={dismissAdded} className="btn-primary mt-4 h-11 w-full">
        Voir le panier
      </Link>
    </div>
  );
}

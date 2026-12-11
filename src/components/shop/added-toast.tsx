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
      className="animate-fade-up bg-ink fixed inset-x-3 bottom-3 z-50 border border-white/10 p-4 text-white shadow-[0_28px_70px_-20px_rgb(0_0_0/0.65)] md:inset-x-auto md:top-24 md:right-6 md:bottom-auto md:w-[380px]"
    >
      <div className="flex items-start gap-3.5">
        {lastAdded.imageUrl && (
          <Image
            src={lastAdded.imageUrl}
            alt=""
            width={56}
            height={70}
            sizes="56px"
            className="bg-ink-3 h-[70px] w-14 object-cover"
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="eyebrow text-gold-300 flex items-center gap-1.5">
            <CheckIcon size={14} /> Ajouté au panier
          </p>
          <p className="mt-1.5 truncate text-[15px] font-semibold tracking-tight">
            {lastAdded.productName}
          </p>
          <p className="text-mute text-xs">
            {lastAdded.detail} · Qté {lastAdded.quantity}
          </p>
        </div>
        <button
          type="button"
          onClick={dismissAdded}
          aria-label="Fermer"
          className="text-mute -m-1 p-1 transition-colors hover:text-white"
        >
          <CloseIcon size={16} />
        </button>
      </div>
      <Link href="/panier" onClick={dismissAdded} className="btn-gold mt-4 h-11 w-full">
        Voir le panier
      </Link>
    </div>
  );
}

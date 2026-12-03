"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProductAction, setProductStatusAction } from "@/app/admin/_actions/products";
import type { FormState } from "@/app/admin/_actions/shared";
import { buttonClass, FormMessage } from "./ui";

export function ProductStatusActions({
  productId,
  productName,
  status,
}: {
  productId: string;
  productName: string;
  status: "draft" | "active" | "archived";
}) {
  const router = useRouter();
  const [state, setState] = useState<FormState>(undefined);
  const [pending, startTransition] = useTransition();

  const setStatus = (next: "draft" | "active" | "archived") =>
    startTransition(async () => {
      setState(await setProductStatusAction(productId, next));
      router.refresh();
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {status !== "active" && (
          <button
            type="button"
            disabled={pending}
            onClick={() => setStatus("active")}
            className={buttonClass("primary")}
          >
            Mettre en ligne
          </button>
        )}
        {status !== "archived" ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => setStatus("archived")}
            className={buttonClass("secondary")}
          >
            Archiver (retirer de la boutique)
          </button>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={() => setStatus("draft")}
            className={buttonClass("secondary")}
          >
            Restaurer en brouillon
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          className={buttonClass("danger")}
          onClick={() => {
            const answer = prompt(
              `Suppression définitive de « ${productName} », de ses variantes et de ses photos.\nTapez SUPPRIMER pour confirmer.`,
            );
            if (answer?.trim().toUpperCase() === "SUPPRIMER") {
              startTransition(async () => {
                const res = await deleteProductAction(productId);
                if (res) setState(res);
              });
            }
          }}
        >
          Supprimer définitivement
        </button>
      </div>
      <p className="text-xs text-zinc-500">
        L&apos;archivage retire le produit de la boutique sans rien effacer. La suppression est
        irréversible.
      </p>
      <FormMessage state={state} />
    </div>
  );
}

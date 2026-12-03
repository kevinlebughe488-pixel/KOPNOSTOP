"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveVariantsAction } from "@/app/admin/_actions/products";
import { FormMessage } from "./ui";
import { SubmitButton } from "./submit-button";

type Option = { id: string; name: string; hex?: string };

/**
 * Grille couleur × taille. Cocher une couleur ou une taille crée les variantes correspondantes ;
 * chaque case contient le stock de la variante (0 = épuisée, visible mais non commandable).
 */
export function VariantMatrix({
  productId,
  colors,
  sizes,
  variants,
}: {
  productId: string;
  colors: Option[];
  sizes: Option[];
  variants: { colorId: string; sizeId: string; stock: number }[];
}) {
  const [state, action] = useActionState(saveVariantsAction, undefined);
  const [selColors, setSelColors] = useState(() => new Set(variants.map((v) => v.colorId)));
  const [selSizes, setSelSizes] = useState(() => new Set(variants.map((v) => v.sizeId)));
  const stockOf = (c: string, s: string) =>
    variants.find((v) => v.colorId === c && v.sizeId === s)?.stock ?? 0;

  const toggle = (set: Set<string>, id: string, update: (s: Set<string>) => void) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    update(next);
  };

  if (colors.length === 0 || sizes.length === 0) {
    return (
      <p className="text-sm text-zinc-600">
        Créez d&apos;abord des couleurs et des tailles dans{" "}
        <Link href="/admin/attributs" className="font-medium underline">
          Couleurs &amp; tailles
        </Link>
        .
      </p>
    );
  }

  const activeColors = colors.filter((c) => selColors.has(c.id));
  const activeSizes = sizes.filter((s) => selSizes.has(s.id));
  const chip =
    "relative inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm select-none";

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="productId" value={productId} />

      <div className="space-y-3">
        <div>
          <p className="text-sm font-medium text-zinc-800">Couleurs proposées</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {colors.map((c) => (
              <label
                key={c.id}
                className={`${chip} ${selColors.has(c.id) ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300 bg-white"}`}
              >
                <input
                  type="checkbox"
                  name="colors"
                  value={c.id}
                  checked={selColors.has(c.id)}
                  onChange={() => toggle(selColors, c.id, setSelColors)}
                  className="sr-only"
                />
                <span
                  className="h-3.5 w-3.5 rounded-full border border-zinc-300"
                  style={{ backgroundColor: c.hex }}
                />
                {c.name}
              </label>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-medium text-zinc-800">Tailles proposées</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {sizes.map((s) => (
              <label
                key={s.id}
                className={`${chip} min-w-12 justify-center ${selSizes.has(s.id) ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300 bg-white"}`}
              >
                <input
                  type="checkbox"
                  name="sizes"
                  value={s.id}
                  checked={selSizes.has(s.id)}
                  onChange={() => toggle(selSizes, s.id, setSelSizes)}
                  className="sr-only"
                />
                {s.name}
              </label>
            ))}
          </div>
        </div>
      </div>

      {activeColors.length > 0 && activeSizes.length > 0 ? (
        <div className="-mx-5 overflow-x-auto px-5">
          <table className="text-sm">
            <thead>
              <tr>
                <th className="pr-4 pb-2 text-left text-xs font-medium text-zinc-500 uppercase">
                  Stock
                </th>
                {activeSizes.map((s) => (
                  <th key={s.id} className="px-1 pb-2 text-center text-xs font-semibold">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activeColors.map((c) => (
                <tr key={c.id}>
                  <th className="py-1 pr-4 text-left font-medium whitespace-nowrap">
                    <span
                      className="mr-2 inline-block h-3 w-3 rounded-full border border-zinc-300 align-middle"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                  </th>
                  {activeSizes.map((s) => (
                    <td key={s.id} className="px-1 py-1">
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={100000}
                        step={1}
                        name={`stock:${c.id}:${s.id}`}
                        defaultValue={stockOf(c.id, s.id)}
                        aria-label={`Stock ${c.name} ${s.name}`}
                        className="h-11 w-16 rounded-md border border-zinc-300 text-center text-[15px] tabular-nums outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
                        onFocus={(e) => e.currentTarget.select()}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-md bg-zinc-50 px-3 py-2 text-sm text-zinc-600">
          Cochez au moins une couleur et une taille pour saisir le stock. Sans variante, le produit
          ne peut pas être commandé.
        </p>
      )}

      <p className="text-xs text-zinc-500">
        Décocher une couleur ou une taille supprime les variantes correspondantes à
        l&apos;enregistrement.
      </p>
      <FormMessage state={state} />
      <SubmitButton>Enregistrer le stock</SubmitButton>
    </form>
  );
}

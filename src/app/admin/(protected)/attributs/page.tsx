import type { Metadata } from "next";
import { ColorRow, NewColorForm, NewSizeForm, SizeRow } from "@/components/admin/attribute-forms";
import { Card } from "@/components/admin/ui";
import { listAttributes } from "@/lib/server/admin";

/** Back-office : pages rendues à la demande, la navigation peut attendre les données. */
export const instant = false;

export const metadata: Metadata = { title: "Couleurs & tailles" };

export default async function AttributesPage() {
  const { colors, sizes } = await listAttributes();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Couleurs &amp; tailles</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Liste commune à tous les produits. Le stock se règle ensuite produit par produit. Une
          couleur ou une taille utilisée par un produit ne peut pas être supprimée.
        </p>
      </div>

      <Card
        title="Couleurs"
        description="Le petit carré est la pastille affichée aux clients. « Ordre » : plus petit = affiché en premier."
      >
        <ul className="-mt-3 divide-y divide-zinc-100">
          {colors.map((c) => (
            <ColorRow key={`${c.id}-${c.name}-${c.hex}-${c.sortOrder}`} color={c} />
          ))}
        </ul>
        <div className="mt-4 border-t border-zinc-100 pt-4">
          <NewColorForm />
        </div>
      </Card>

      <Card
        title="Tailles"
        description="« Ordre » détermine l'ordre des boutons sur la fiche produit (S, M, L…)."
      >
        <ul className="-mt-3 divide-y divide-zinc-100">
          {sizes.map((s) => (
            <SizeRow key={`${s.id}-${s.label}-${s.sortOrder}`} size={s} />
          ))}
        </ul>
        <div className="mt-4 border-t border-zinc-100 pt-4">
          <NewSizeForm />
        </div>
      </Card>
    </div>
  );
}

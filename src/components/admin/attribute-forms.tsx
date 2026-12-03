"use client";

import { useActionState } from "react";
import {
  deleteColorAction,
  deleteSizeAction,
  saveColorAction,
  saveSizeAction,
} from "@/app/admin/_actions/attributes";
import { FormMessage, inputClass } from "./ui";
import { SubmitButton } from "./submit-button";

type Color = { id: string; name: string; hex: string; sortOrder: number; usage: number };
type Size = { id: string; label: string; sortOrder: number; usage: number };

function DeleteButton({
  action,
  id,
  label,
  usage,
}: {
  action: (fd: FormData) => void;
  id: string;
  label: string;
  usage: number;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(`Supprimer « ${label} » ?`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={usage > 0}
        title={usage > 0 ? `Utilisée par ${usage} variante(s)` : "Supprimer"}
        className="h-9 rounded-md px-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:text-zinc-300 disabled:hover:bg-transparent"
      >
        Supprimer
      </button>
    </form>
  );
}

export function ColorRow({ color }: { color: Color }) {
  const [saveState, save] = useActionState(saveColorAction, undefined);
  const [delState, del] = useActionState(deleteColorAction, undefined);
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-2">
        <form action={save} className="flex flex-1 flex-wrap items-center gap-2">
          <input type="hidden" name="id" value={color.id} />
          <input
            type="color"
            name="hex"
            defaultValue={color.hex}
            aria-label="Couleur"
            className="h-9 w-11 cursor-pointer rounded border border-zinc-300 bg-white p-0.5"
          />
          <input
            name="name"
            defaultValue={color.name}
            maxLength={40}
            aria-label="Nom"
            className={`${inputClass} h-9 w-36 py-1`}
          />
          <input
            name="sortOrder"
            type="number"
            min={0}
            max={999}
            defaultValue={color.sortOrder}
            aria-label="Ordre"
            title="Ordre d'affichage"
            className={`${inputClass} h-9 w-16 py-1 text-center`}
          />
          <SubmitButton variant="secondary" pendingLabel="…" className="h-9">
            OK
          </SubmitButton>
          <span className="text-xs text-zinc-500">{color.usage} variante(s)</span>
        </form>
        <DeleteButton action={del} id={color.id} label={color.name} usage={color.usage} />
      </div>
      <div className="mt-2 empty:hidden">
        <FormMessage state={delState ?? saveState} />
      </div>
    </li>
  );
}

export function NewColorForm() {
  const [state, action] = useActionState(saveColorAction, undefined);
  return (
    <form action={action} className="space-y-2" key={state?.ok ? state.message : "new"}>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="color"
          name="hex"
          defaultValue="#7a68a0"
          aria-label="Couleur"
          className="h-10 w-11 cursor-pointer rounded border border-zinc-300 bg-white p-0.5"
        />
        <input
          name="name"
          required
          maxLength={40}
          placeholder="Ex. Gris chiné"
          aria-label="Nom de la couleur"
          className={`${inputClass} w-44`}
        />
        <input type="hidden" name="sortOrder" value="99" />
        <SubmitButton pendingLabel="Ajout…">Ajouter la couleur</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function SizeRow({ size }: { size: Size }) {
  const [saveState, save] = useActionState(saveSizeAction, undefined);
  const [delState, del] = useActionState(deleteSizeAction, undefined);
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-2">
        <form action={save} className="flex flex-1 flex-wrap items-center gap-2">
          <input type="hidden" name="id" value={size.id} />
          <input
            name="label"
            defaultValue={size.label}
            maxLength={12}
            aria-label="Libellé"
            className={`${inputClass} h-9 w-24 py-1`}
          />
          <input
            name="sortOrder"
            type="number"
            min={0}
            max={999}
            defaultValue={size.sortOrder}
            aria-label="Ordre"
            title="Ordre d'affichage"
            className={`${inputClass} h-9 w-16 py-1 text-center`}
          />
          <SubmitButton variant="secondary" pendingLabel="…" className="h-9">
            OK
          </SubmitButton>
          <span className="text-xs text-zinc-500">{size.usage} variante(s)</span>
        </form>
        <DeleteButton action={del} id={size.id} label={size.label} usage={size.usage} />
      </div>
      <div className="mt-2 empty:hidden">
        <FormMessage state={delState ?? saveState} />
      </div>
    </li>
  );
}

export function NewSizeForm() {
  const [state, action] = useActionState(saveSizeAction, undefined);
  return (
    <form action={action} className="space-y-2" key={state?.ok ? state.message : "new"}>
      <div className="flex flex-wrap items-center gap-2">
        <input
          name="label"
          required
          maxLength={12}
          placeholder="Ex. 3XL"
          aria-label="Libellé de la taille"
          className={`${inputClass} w-28`}
        />
        <input
          name="sortOrder"
          type="number"
          min={0}
          max={999}
          defaultValue={10}
          aria-label="Ordre"
          title="Ordre d'affichage"
          className={`${inputClass} w-20 text-center`}
        />
        <SubmitButton pendingLabel="Ajout…">Ajouter la taille</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

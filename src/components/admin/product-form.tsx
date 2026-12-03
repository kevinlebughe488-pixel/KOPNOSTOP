"use client";

import { useActionState, useState } from "react";
import { saveProductAction } from "@/app/admin/_actions/products";
import { slugify } from "@/lib/slug";
import { Field, FormMessage, inputClass } from "./ui";
import { SubmitButton } from "./submit-button";

type Initial = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  status: "draft" | "active" | "archived";
};

export function ProductForm({ initial }: { initial: Initial }) {
  const [state, action] = useActionState(saveProductAction, undefined);
  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [slugEdited, setSlugEdited] = useState(Boolean(initial.id));
  const errors = state?.errors ?? {};

  return (
    <form action={action} className="space-y-4">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Nom du produit" error={errors.name}>
          <input
            name="name"
            required
            maxLength={120}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugEdited) setSlug(slugify(e.target.value));
            }}
            className={inputClass}
          />
        </Field>
        <Field label="Prix (USD)" hint="Ex. 25 ou 24,99" error={errors.price}>
          <div className="relative">
            <input
              name="price"
              required
              inputMode="decimal"
              defaultValue={initial.price}
              className={`${inputClass} pr-8`}
              placeholder="25"
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-zinc-400">
              $
            </span>
          </div>
        </Field>
      </div>
      <Field
        label="Adresse de la page"
        hint={`kopnostop…/produit/${slug || "…"}`}
        error={errors.slug}
      >
        <input
          name="slug"
          maxLength={80}
          value={slug}
          onChange={(e) => {
            setSlug(e.target.value);
            setSlugEdited(true);
          }}
          className={inputClass}
        />
      </Field>
      <Field
        label="Description"
        hint="Laissez une ligne vide pour créer un paragraphe."
        error={errors.description}
      >
        <textarea
          name="description"
          rows={6}
          maxLength={5000}
          defaultValue={initial.description}
          className={inputClass}
        />
      </Field>
      <Field label="Statut" error={errors.status} className="max-w-xs">
        <select name="status" defaultValue={initial.status} className={inputClass}>
          <option value="draft">Brouillon (invisible)</option>
          <option value="active">En ligne</option>
          <option value="archived">Archivé (invisible)</option>
        </select>
      </Field>
      <FormMessage state={state} />
      <SubmitButton>{initial.id ? "Enregistrer" : "Créer le produit"}</SubmitButton>
    </form>
  );
}

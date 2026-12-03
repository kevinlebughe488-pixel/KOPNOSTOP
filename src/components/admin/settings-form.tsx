"use client";

import { useActionState, useState } from "react";
import { saveSettingsAction } from "@/app/admin/_actions/settings";
import { buildWhatsappUrl, normalizeWhatsappNumber } from "@/lib/whatsapp";
import { buttonClass, Field, FormMessage, inputClass } from "./ui";
import { SubmitButton } from "./submit-button";

type Settings = {
  shopName: string;
  whatsappNumber: string;
  instagramHandle: string;
  tagline: string;
};

export function SettingsForm({ initial }: { initial: Settings }) {
  const [state, action] = useActionState(saveSettingsAction, undefined);
  const [phone, setPhone] = useState(initial.whatsappNumber ? `+${initial.whatsappNumber}` : "");
  const normalized = normalizeWhatsappNumber(phone);
  const errors = state?.errors ?? {};

  return (
    <form action={action} className="space-y-5">
      <Field
        label="Numéro WhatsApp de réception des commandes"
        hint="Avec l'indicatif du pays. Ex. +243 81 234 5678 (les espaces sont acceptés)."
        error={errors.whatsappNumber}
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            name="whatsappNumber"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+243 …"
            className={`${inputClass} sm:max-w-xs`}
          />
          {normalized && (
            <a
              href={buildWhatsappUrl(normalized, "Test de commande KOPNOSTOP")}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass("secondary")}
            >
              Tester le lien ↗
            </a>
          )}
        </div>
      </Field>
      {phone && !normalized && (
        <p className="-mt-3 text-xs text-amber-700">
          Format non reconnu : indicatif pays + numéro, sans 0 initial.
        </p>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <Field
          label="Nom de la boutique"
          hint="Utilisé dans le message WhatsApp."
          error={errors.shopName}
        >
          <input
            name="shopName"
            required
            maxLength={60}
            defaultValue={initial.shopName}
            className={inputClass}
          />
        </Field>
        <Field
          label="Compte Instagram"
          hint="Nom du compte ou lien. Laisser vide pour masquer."
          error={errors.instagramHandle}
        >
          <input
            name="instagramHandle"
            maxLength={120}
            defaultValue={initial.instagramHandle}
            placeholder="kopnostop_wear"
            className={inputClass}
          />
        </Field>
      </div>
      <Field
        label="Accroche"
        hint="Affichée sur l'accueil et en bas de page (160 caractères max.)."
        error={errors.tagline}
      >
        <input
          name="tagline"
          maxLength={160}
          defaultValue={initial.tagline}
          className={inputClass}
        />
      </Field>

      <FormMessage state={state} />
      <SubmitButton>Enregistrer</SubmitButton>
    </form>
  );
}

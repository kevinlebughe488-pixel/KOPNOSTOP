"use client";

import { useActionState, useState } from "react";
import { loginAction } from "@/app/admin/_actions/auth";
import { Field, FormMessage, inputClass } from "./ui";
import { SubmitButton } from "./submit-button";

export function LoginForm() {
  const [state, action] = useActionState(loginAction, undefined);
  // Champ contrôlé : React réinitialise les formulaires après une action, on garde l'e-mail saisi
  const [email, setEmail] = useState("");
  return (
    <form action={action} className="mt-6 space-y-4">
      <Field label="E-mail">
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Mot de passe">
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Connexion…" className="w-full">
        Se connecter
      </SubmitButton>
    </form>
  );
}

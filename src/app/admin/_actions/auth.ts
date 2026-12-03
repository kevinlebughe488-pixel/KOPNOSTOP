"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, destroySession, verifyCredentials } from "@/lib/auth";
import type { FormState } from "./shared";

const loginSchema = z.object({
  email: z.string().trim().max(200),
  password: z.string().min(1).max(200),
});

const INVALID = "E-mail ou mot de passe incorrect.";

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { ok: false, message: INVALID };

  const result = await verifyCredentials(parsed.data.email, parsed.data.password);
  if (!result.ok) {
    return {
      ok: false,
      message:
        result.reason === "locked" ? "Trop de tentatives. Compte bloqué 15 minutes." : INVALID,
    };
  }

  await createSession(result.adminId);
  redirect("/admin");
}

export async function logoutAction() {
  await destroySession();
  redirect("/admin/login");
}

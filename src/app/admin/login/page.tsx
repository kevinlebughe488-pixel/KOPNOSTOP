import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/login-form";
import { getCurrentAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Connexion", robots: { index: false, follow: false } };

/** Déjà connecté ? On file au tableau de bord. */
async function RedirectIfSignedIn() {
  if (await getCurrentAdmin()) redirect("/admin");
  return null;
}

export default function LoginPage() {
  return (
    <div className="bg-ink flex min-h-dvh items-center justify-center px-4">
      <Suspense>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="w-full max-w-sm">
        <Image
          src="/brand/logo.webp"
          alt="KOPNOSTOP"
          width={1087}
          height={439}
          className="mx-auto h-auto w-44"
          loading="eager"
        />
        <div className="mt-8 rounded-xl bg-white p-6 text-zinc-900 shadow-xl">
          <h1 className="text-lg font-semibold">Administration</h1>
          <p className="mt-1 text-sm text-zinc-500">Connectez-vous pour gérer la boutique.</p>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}

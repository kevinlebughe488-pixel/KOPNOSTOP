import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/auth";

/** Back-office : pages rendues à la demande, la navigation peut attendre les données. */
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Administration", template: "%s · Admin KOPNOSTOP" },
  robots: { index: false, follow: false },
};

/**
 * Le layout vérifie la session avant d'afficher quoi que ce soit.
 * Chaque page et chaque action refont la vérification (un layout n'est pas réexécuté
 * à chaque navigation, et une action peut être appelée sans passer par la page).
 */
async function Guard({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return <AdminShell email={admin.email}>{children}</AdminShell>;
}

export default function ProtectedLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-zinc-50" />}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}

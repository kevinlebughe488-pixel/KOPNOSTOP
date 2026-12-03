import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { Card } from "@/components/admin/ui";
import { getAdminSettings } from "@/lib/server/admin";

/** Back-office : pages rendues à la demande, la navigation peut attendre les données. */
export const instant = false;

export const metadata: Metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  const settings = await getAdminSettings();
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight">Paramètres de la boutique</h1>
      <Card>
        <SettingsForm initial={settings} />
      </Card>
      <Card title="Informations générales">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-zinc-500">Devise</dt>
            <dd className="font-medium">Dollar américain (USD)</dd>
          </div>
          <div>
            <dt className="text-zinc-500">Paiement</dt>
            <dd className="font-medium">Hors site, convenu sur WhatsApp</dd>
          </div>
          <div>
            <dt className="text-zinc-500">Livraison</dt>
            <dd className="font-medium">Frais convenus sur WhatsApp</dd>
          </div>
          <div>
            <dt className="text-zinc-500">Commandes</dt>
            <dd className="font-medium">Non enregistrées sur le site (stock ajusté à la main)</dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckIcon, CopyIcon, WhatsappIcon } from "@/components/ui/icons";
import { cartTotalCents } from "@/lib/cart";
import { formatPrice } from "@/lib/money";
import { buildOrderMessage, buildWhatsappUrl, type CustomerInfo } from "@/lib/whatsapp";
import { useCart } from "./cart-provider";
import { CartLineItem, CartNotices, CartSkeleton } from "./cart-line";
import { useResolvedCart } from "./use-resolved-cart";

const CUSTOMER_KEY = "kopnostop-customer";

const FIELDS: {
  name: keyof CustomerInfo;
  label: string;
  autoComplete: string;
  max: number;
  type?: string;
  multiline?: boolean;
  placeholder?: string;
}[] = [
  { name: "name", label: "Nom", autoComplete: "name", max: 80 },
  { name: "phone", label: "Téléphone", autoComplete: "tel", max: 30, type: "tel" },
  { name: "city", label: "Ville", autoComplete: "address-level2", max: 80 },
  { name: "address", label: "Quartier / adresse", autoComplete: "street-address", max: 200 },
  {
    name: "note",
    label: "Remarque",
    autoComplete: "off",
    max: 500,
    multiline: true,
    placeholder: "Disponibilités, point de repère…",
  },
];

export function CheckoutView({
  shopName,
  whatsappNumber,
}: {
  shopName: string;
  whatsappNumber: string | null;
}) {
  const cart = useCart();
  const { lines, notices, error, dismissNotices } = useResolvedCart();
  // Les infos de livraison restent dans l'onglet (sessionStorage), jamais envoyées au serveur.
  // (Le formulaire n'est rendu qu'après lecture du panier, donc pas de décalage d'hydratation.)
  const [customer, setCustomer] = useState<CustomerInfo>(() => {
    if (typeof window === "undefined") return {};
    try {
      return JSON.parse(sessionStorage.getItem(CUSTOMER_KEY) ?? "{}") as CustomerInfo;
    } catch {
      return {};
    }
  });
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);

  const updateField = (name: keyof CustomerInfo, value: string) => {
    setCustomer((prev) => {
      const next = { ...prev, [name]: value };
      try {
        sessionStorage.setItem(CUSTOMER_KEY, JSON.stringify(next));
      } catch {
        /* ignoré */
      }
      return next;
    });
  };

  if (error) {
    return (
      <p className="text-mute mt-10">
        Impossible de vérifier le panier. Vérifie ta connexion et recharge la page.
      </p>
    );
  }
  if (!cart.ready || lines === null) {
    return (
      <div className="mt-10">
        <CartSkeleton />
      </div>
    );
  }
  if (lines.length === 0) {
    return (
      <div className="mt-10">
        <CartNotices notices={notices} onDismiss={dismissNotices} />
        <div className="border-line border px-6 py-16 text-center">
          <p className="text-lg font-semibold">Ton panier est vide.</p>
          <Link href="/boutique" className="btn-primary mt-8">
            Voir la boutique
          </Link>
        </div>
      </div>
    );
  }

  const message = buildOrderMessage(lines, customer, shopName);
  const url = whatsappNumber ? buildWhatsappUrl(whatsappNumber, message) : null;
  const total = cartTotalCents(lines);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const input =
    "w-full border border-line bg-ink-2 px-4 text-[15px] outline-none transition-colors placeholder:text-white/30 focus:border-white";

  return (
    <div className="mt-10 grid gap-12 md:grid-cols-[1fr_400px] md:gap-14">
      <div>
        <CartNotices notices={notices} onDismiss={dismissNotices} />

        <section aria-labelledby="delivery-title">
          <h2 id="delivery-title" className="text-lg font-semibold">
            Informations de livraison
          </h2>
          <p className="text-mute mt-1 text-sm">
            Facultatif. Ces informations sont ajoutées à ton message, rien n&apos;est enregistré sur
            le site.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <label
                key={f.name}
                className={f.multiline || f.name === "address" ? "sm:col-span-2" : ""}
              >
                <span className="eyebrow text-mute">{f.label}</span>
                {f.multiline ? (
                  <textarea
                    name={f.name}
                    rows={3}
                    maxLength={f.max}
                    value={customer[f.name] ?? ""}
                    placeholder={f.placeholder}
                    onChange={(e) => updateField(f.name, e.target.value)}
                    className={`${input} mt-2 block resize-y py-3`}
                  />
                ) : (
                  <input
                    name={f.name}
                    type={f.type ?? "text"}
                    autoComplete={f.autoComplete}
                    maxLength={f.max}
                    value={customer[f.name] ?? ""}
                    onChange={(e) => updateField(f.name, e.target.value)}
                    className={`${input} mt-2 block h-12`}
                  />
                )}
              </label>
            ))}
          </div>
        </section>

        <section aria-labelledby="preview-title" className="mt-12">
          <div className="flex items-center justify-between gap-4">
            <h2 id="preview-title" className="text-lg font-semibold">
              Aperçu du message
            </h2>
            <button
              type="button"
              onClick={copy}
              className="eyebrow text-mute flex items-center gap-1.5 hover:text-white"
            >
              {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
              {copied ? "Copié" : "Copier"}
            </button>
          </div>
          <pre
            className="border-line bg-ink-2 mt-4 max-h-80 overflow-auto border p-4 font-sans text-[13px] leading-relaxed whitespace-pre-wrap text-white/85"
            data-testid="message-preview"
          >
            {message}
          </pre>
          <p className="text-mute mt-2 text-xs">
            Tu pourras encore modifier ce message dans WhatsApp avant de l&apos;envoyer.
          </p>
        </section>
      </div>

      <aside className="border-line h-fit border p-6 md:sticky md:top-28">
        <h2 className="eyebrow text-mute">Ta commande</h2>
        <ul className="divide-line mt-2 divide-y">
          {lines.map((line) => (
            <CartLineItem key={line.variantId} line={line} compact />
          ))}
        </ul>
        <dl className="border-line mt-2 space-y-3 border-t pt-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-mute">Livraison</dt>
            <dd className="text-right">À convenir</dd>
          </div>
          <div className="flex justify-between text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums" data-testid="checkout-total">
              {formatPrice(total)}
            </dd>
          </div>
        </dl>

        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setSent(true)}
            className="btn text-ink hover:bg-violet mt-6 w-full bg-white"
            data-testid="whatsapp-button"
          >
            <WhatsappIcon size={18} /> Commander sur WhatsApp
          </a>
        ) : (
          <div className="border-line text-mute mt-6 border p-4 text-sm" role="note">
            La commande WhatsApp n&apos;est pas encore configurée par la boutique. Tu peux copier
            ton message en attendant.
          </div>
        )}
        <button type="button" onClick={copy} className="btn-outline mt-3 h-11 w-full text-[12px]">
          {copied ? "Message copié" : "Copier le message"}
        </button>

        {sent && (
          <div className="border-line mt-6 border-t pt-5 text-sm" role="status">
            <p className="font-semibold">WhatsApp s&apos;ouvre avec ton message.</p>
            <p className="text-mute mt-1">
              Rien ne s&apos;est ouvert ? Copie le message et envoie-le manuellement. Une fois ta
              commande confirmée, tu peux vider ton panier.
            </p>
            <button
              type="button"
              onClick={() => {
                cart.clear();
                setSent(false);
              }}
              className="mt-3 text-xs underline underline-offset-4"
            >
              Vider le panier
            </button>
          </div>
        )}
        <Link
          href="/panier"
          className="text-mute mt-5 block text-center text-xs underline-offset-4 hover:text-white hover:underline"
        >
          Modifier le panier
        </Link>
      </aside>
    </div>
  );
}

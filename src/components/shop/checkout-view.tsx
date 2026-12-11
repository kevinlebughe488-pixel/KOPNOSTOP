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
      <p className="text-stone mt-10">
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
        <div className="border-ink/10 bg-paper/60 border px-6 py-20 text-center md:py-24">
          <p className="display text-3xl md:text-4xl">Ton panier est vide.</p>
          <Link href="/boutique" className="btn-ink mt-9">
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
    "w-full border border-ink/15 bg-white/55 px-4 text-[15px] text-ink outline-none transition-colors placeholder:text-stone/60 hover:border-ink/30 focus:border-ink focus:bg-white/80";

  return (
    <div className="mt-8 grid gap-12 md:mt-10 md:grid-cols-[minmax(0,1fr)_400px] md:gap-14 lg:gap-20">
      <div>
        <CartNotices notices={notices} onDismiss={dismissNotices} />

        <section aria-labelledby="delivery-title">
          <h2 id="delivery-title" className="display text-2xl md:text-3xl">
            Informations de livraison
          </h2>
          <p className="text-stone mt-2 text-sm">
            Facultatif. Ces informations sont ajoutées à ton message, rien n&apos;est enregistré sur
            le site.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <label
                key={f.name}
                className={f.multiline || f.name === "address" ? "sm:col-span-2" : ""}
              >
                <span className="eyebrow text-stone">{f.label}</span>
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
            <h2 id="preview-title" className="display text-2xl md:text-3xl">
              Aperçu du message
            </h2>
            <button
              type="button"
              onClick={copy}
              className="eyebrow text-stone hover:text-ink flex items-center gap-1.5 transition-colors"
            >
              {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
              {copied ? "Copié" : "Copier"}
            </button>
          </div>
          {/* Présenté comme une bulle de message envoyé */}
          <pre
            className="bg-ink mt-5 max-h-80 overflow-auto rounded-[22px] rounded-tr-md p-5 font-sans text-[13px] leading-relaxed whitespace-pre-wrap text-white/90 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.45)]"
            data-testid="message-preview"
          >
            {message}
          </pre>
          <p className="text-stone mt-3 text-xs">
            Tu pourras encore modifier ce message dans WhatsApp avant de l&apos;envoyer.
          </p>
        </section>
      </div>

      {/* Carte noire : contenu de la commande, total en or et envoi sur WhatsApp */}
      <aside className="bg-ink h-fit p-6 text-white md:sticky md:top-28 md:p-8">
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
          <div className="flex items-baseline justify-between gap-4 pt-2">
            <dt className="font-semibold">Total</dt>
            <dd className="display text-gold text-4xl tabular-nums" data-testid="checkout-total">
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
            className="btn-gold mt-7 w-full"
            data-testid="whatsapp-button"
          >
            <WhatsappIcon size={18} /> Commander sur WhatsApp
          </a>
        ) : (
          <div className="border-line text-mute mt-7 border p-4 text-sm" role="note">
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

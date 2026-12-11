import Link from "next/link";
import { ArrowRightIcon, InstagramIcon, WhatsappIcon } from "@/components/ui/icons";
import type { ShopSettings } from "@/lib/server/catalog";
import { FooterWordmark } from "./footer-wordmark";

const linkClass =
  "text-white/70 transition-colors hover:text-gold-200 inline-flex items-center gap-2";

export function SiteFooter({ settings }: { settings: ShopSettings }) {
  return (
    <footer className="bg-ink grain border-t border-white/[0.07]">
      <div className="relative z-10 mx-auto grid max-w-[1440px] gap-12 px-4 pt-16 pb-10 md:grid-cols-[1.4fr_1fr_1fr] md:px-8 md:pt-24">
        <div>
          <p className="eyebrow text-gold-300">{settings.shopName}</p>
          <p className="display mt-5 max-w-md text-3xl md:text-[2.6rem]">
            {settings.tagline || "Ne jamais trahir ton boulot."}
          </p>
          <Link href="/boutique" className="btn-gold mt-8">
            Voir la boutique <ArrowRightIcon size={15} />
          </Link>
        </div>
        <div>
          <p className="eyebrow text-mute">Boutique</p>
          <ul className="mt-5 space-y-3 text-[15px]">
            <li>
              <Link href="/boutique" className={linkClass}>
                Tous les T-shirts
              </Link>
            </li>
            <li>
              <Link href="/panier" className={linkClass}>
                Panier
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-mute">Contact</p>
          <ul className="mt-5 space-y-3 text-[15px]">
            <li className="inline-flex items-center gap-2 text-white/70">
              <WhatsappIcon size={16} className="text-gold-300" /> Commandes sur WhatsApp
            </li>
            {settings.instagramHandle && (
              <li>
                <a
                  href={`https://instagram.com/${settings.instagramHandle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  <InstagramIcon size={16} /> @{settings.instagramHandle}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="relative z-10">
        <FooterWordmark />
      </div>

      <div className="border-line relative z-10 border-t">
        <p className="text-mute mx-auto max-w-[1440px] px-4 py-5 text-[11px] tracking-wider uppercase md:px-8">
          © {settings.shopName} — Paiement et livraison convenus sur WhatsApp
        </p>
      </div>
    </footer>
  );
}

import Link from "next/link";
import { InstagramIcon, WhatsappIcon } from "@/components/ui/icons";
import type { ShopSettings } from "@/lib/server/catalog";
import { Logo } from "./header";

export function SiteFooter({ settings }: { settings: ShopSettings }) {
  return (
    <footer className="border-line bg-ink border-t">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
        <div>
          <Logo className="w-[150px]" />
          {settings.tagline && (
            <p className="text-mute mt-4 max-w-xs text-sm">{settings.tagline}</p>
          )}
        </div>
        <div>
          <p className="eyebrow text-mute">Boutique</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              <Link href="/boutique" className="hover:text-violet">
                Tous les T-shirts
              </Link>
            </li>
            <li>
              <Link href="/panier" className="hover:text-violet">
                Panier
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-mute">Contact</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <WhatsappIcon size={16} /> Commandes sur WhatsApp
            </li>
            {settings.instagramHandle && (
              <li>
                <a
                  href={`https://instagram.com/${settings.instagramHandle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-violet flex items-center gap-2"
                >
                  <InstagramIcon size={16} /> @{settings.instagramHandle}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-line border-t">
        <p className="text-mute mx-auto max-w-[1400px] px-4 py-5 text-[11px] tracking-wider uppercase md:px-8">
          © {settings.shopName} — Paiement et livraison convenus sur WhatsApp
        </p>
      </div>
    </footer>
  );
}

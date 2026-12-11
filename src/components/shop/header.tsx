"use client";

import { AnimatePresence, m } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import {
  BagIcon,
  CloseIcon,
  InstagramIcon,
  MenuIcon,
  SearchIcon,
  WhatsappIcon,
} from "@/components/ui/icons";
import { useCart } from "./cart-provider";

const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/boutique", label: "Boutique" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

type LinksProps = {
  items: { href: string; label: string }[];
  className: string;
  activeClass: string;
  idleClass: string;
  onNavigate?: () => void;
  tabIndex?: number;
};

/** Liens avec état actif. usePathname est isolé ici, derrière <Suspense>, pour ne pas bloquer le rendu statique. */
function NavLinks({ items, className, activeClass, idleClass, onNavigate, tabIndex }: LinksProps) {
  const pathname = usePathname();
  return items.map((item) => {
    const active = isActive(pathname, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        tabIndex={tabIndex}
        aria-current={active ? "page" : undefined}
        className={`${className} ${active ? activeClass : idleClass}`}
      >
        {item.label}
      </Link>
    );
  });
}

function StaticLinks(props: LinksProps) {
  return props.items.map((item) => (
    <Link
      key={item.href}
      href={item.href}
      tabIndex={props.tabIndex}
      className={`${props.className} ${props.idleClass}`}
    >
      {item.label}
    </Link>
  ));
}

function ActiveLinks(props: LinksProps) {
  return (
    <Suspense fallback={<StaticLinks {...props} />}>
      <NavLinks {...props} />
    </Suspense>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Image
      src="/brand/logo.webp"
      alt="KOPNOSTOP"
      width={1087}
      height={439}
      loading="eager"
      sizes="(min-width: 768px) 180px, 140px"
      className={`h-auto ${className}`}
    />
  );
}

/** Soulignement doré qui se dessine au survol (et reste sous la page active). */
const underline =
  "relative py-1 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-right after:scale-x-0 after:bg-gold-400 after:transition-transform after:duration-500 hover:after:origin-left hover:after:scale-x-100";

export function SiteHeader({ instagramHandle }: { instagramHandle: string }) {
  const { count, ready } = useCart();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <div className="bg-ink-2 border-line flex h-8 items-center justify-center gap-2 border-b">
        <WhatsappIcon size={12} className="text-gold-300" />
        <p className="eyebrow text-gold-200 text-[10px]">Commande simple et rapide sur WhatsApp</p>
      </div>
      <header className="bg-ink/95 sticky top-0 z-40 border-b border-white/[0.07] backdrop-blur-xl">
        <div className="mx-auto grid h-16 max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-4 md:h-[76px] md:px-8">
          <div className="flex items-center gap-8">
            <button
              type="button"
              className="-ml-2 p-2 md:hidden"
              aria-label="Ouvrir le menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <MenuIcon />
            </button>
            <nav className="hidden items-center gap-8 md:flex" aria-label="Navigation principale">
              <ActiveLinks
                items={NAV}
                className={`${underline} text-[13px] font-medium tracking-wide transition-colors`}
                activeClass="text-white after:scale-x-100"
                idleClass="text-white/60 hover:text-white"
              />
            </nav>
          </div>

          <Link href="/" aria-label="KOPNOSTOP — accueil" className="block">
            <Logo className="w-[124px] md:w-[156px]" />
          </Link>

          <div className="flex items-center justify-end gap-1 md:gap-6">
            <Link
              href="/boutique?focus=1"
              aria-label="Rechercher"
              className="p-2 text-white/70 transition-colors hover:text-white md:p-0"
            >
              <SearchIcon size={19} />
            </Link>
            <Link
              href="/panier"
              aria-label={`Panier, ${count} article${count > 1 ? "s" : ""}`}
              className={`relative -mr-2 flex items-center p-2 md:mr-0 md:p-0 ${underline} md:text-[13px] md:font-medium md:tracking-wide`}
              data-testid="cart-link"
            >
              <BagIcon className="md:hidden" />
              <span className="hidden md:inline">Panier</span>
              {ready && count > 0 && (
                <span
                  className="bg-gold-400 text-ink md:text-gold-300 absolute top-0.5 right-0 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-bold tabular-nums md:static md:ml-1 md:inline md:h-auto md:min-w-0 md:bg-transparent md:p-0 md:text-[13px] md:font-medium md:before:content-['('] md:after:content-[')']"
                  data-testid="cart-count"
                >
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>
        <ScrollProgress />
      </header>

      {/* Menu mobile */}
      <AnimatePresence>
        {open && (
          <m.div
            key="menu"
            className="bg-ink grain fixed inset-0 z-50 flex flex-col md:hidden"
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
            transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
          >
            <div className="relative z-10 flex h-16 items-center justify-between px-4">
              <Logo className="w-[116px]" />
              <button
                type="button"
                className="-mr-2 p-2"
                aria-label="Fermer le menu"
                onClick={close}
              >
                <CloseIcon />
              </button>
            </div>
            <nav
              className="relative z-10 flex flex-1 flex-col justify-center gap-1 px-5"
              aria-label="Navigation mobile"
            >
              {[...NAV, { href: "/panier", label: "Panier" }].map((item, i) => (
                <div key={item.href} className="overflow-hidden py-1">
                  <m.div
                    initial={{ y: "110%" }}
                    animate={{ y: "0%" }}
                    transition={{ duration: 0.8, delay: 0.25 + i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <ActiveLinks
                      items={[item]}
                      className="display block text-[15vw] leading-[1.05]"
                      activeClass="accent text-gold"
                      idleClass="text-white"
                      onNavigate={close}
                    />
                  </m.div>
                </div>
              ))}
            </nav>
            <div className="border-line relative z-10 flex items-center justify-between border-t px-5 py-6">
              {instagramHandle ? (
                <a
                  href={`https://instagram.com/${instagramHandle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="eyebrow text-mute flex items-center gap-2"
                >
                  <InstagramIcon size={16} /> @{instagramHandle}
                </a>
              ) : (
                <span />
              )}
              <span className="eyebrow text-gold-300 flex items-center gap-2">
                <WhatsappIcon size={14} /> Commande WhatsApp
              </span>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}

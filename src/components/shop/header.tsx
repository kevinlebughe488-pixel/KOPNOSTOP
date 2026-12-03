"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BagIcon, CloseIcon, InstagramIcon, MenuIcon, SearchIcon } from "@/components/ui/icons";
import { useCart } from "./cart-provider";

const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/boutique", label: "Boutique" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Liens avec état actif. usePathname est isolé ici, derrière <Suspense>, pour ne pas bloquer le rendu statique. */
function NavLinks({
  items,
  className,
  activeClass,
  idleClass,
  onNavigate,
  tabIndex,
}: {
  items: { href: string; label: string }[];
  className: string;
  activeClass: string;
  idleClass: string;
  onNavigate?: () => void;
  tabIndex?: number;
}) {
  const pathname = usePathname();
  return items.map((item) => (
    <Link
      key={item.href}
      href={item.href}
      onClick={onNavigate}
      tabIndex={tabIndex}
      className={`${className} ${isActive(pathname, item.href) ? activeClass : idleClass}`}
    >
      {item.label}
    </Link>
  ));
}

function StaticLinks(props: Parameters<typeof NavLinks>[0]) {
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

function ActiveLinks(props: Parameters<typeof NavLinks>[0]) {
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
      className={`h-auto ${className}`}
    />
  );
}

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
      <div className="text-ink bg-white py-2 text-center">
        <p className="eyebrow text-[10px]">Commande simple et rapide sur WhatsApp</p>
      </div>
      <header className="border-line bg-ink/90 sticky top-0 z-40 border-b backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-[1400px] grid-cols-[1fr_auto_1fr] items-center px-4 md:h-20 md:px-8">
          <div className="flex items-center gap-6">
            <button
              type="button"
              className="-ml-2 p-2 md:hidden"
              aria-label="Ouvrir le menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <MenuIcon />
            </button>
            <nav className="hidden items-center gap-7 md:flex" aria-label="Navigation principale">
              <ActiveLinks
                items={NAV}
                className="eyebrow transition-colors hover:text-white"
                activeClass="text-white"
                idleClass="text-mute"
              />
            </nav>
          </div>

          <Link href="/" aria-label="KOPNOSTOP — accueil" className="block">
            <Logo className="w-[132px] md:w-[168px]" />
          </Link>

          <div className="flex items-center justify-end gap-1 md:gap-3">
            <Link href="/boutique?focus=1" aria-label="Rechercher" className="p-2">
              <SearchIcon />
            </Link>
            <Link
              href="/panier"
              aria-label={`Panier, ${count} article${count > 1 ? "s" : ""}`}
              className="relative -mr-2 p-2"
              data-testid="cart-link"
            >
              <BagIcon />
              {ready && count > 0 && (
                <span
                  className="bg-violet text-ink absolute top-0.5 right-0 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-bold"
                  data-testid="cart-count"
                >
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Menu mobile */}
      <div
        className={`bg-ink fixed inset-0 z-50 transition-opacity duration-200 md:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!open}
      >
        <div className="flex h-16 items-center justify-between px-4">
          <Logo className="w-[120px]" />
          <button type="button" className="-mr-2 p-2" aria-label="Fermer le menu" onClick={close}>
            <CloseIcon />
          </button>
        </div>
        <nav className="flex flex-col gap-2 px-4 pt-10" aria-label="Navigation mobile">
          <ActiveLinks
            items={[...NAV, { href: "/panier", label: "Panier" }]}
            className="display text-5xl"
            activeClass="text-white"
            idleClass="text-white/40"
            onNavigate={close}
            tabIndex={open ? 0 : -1}
          />
        </nav>
        {instagramHandle && (
          <a
            href={`https://instagram.com/${instagramHandle}`}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={open ? 0 : -1}
            className="eyebrow text-mute absolute bottom-10 left-4 flex items-center gap-2"
          >
            <InstagramIcon size={16} /> @{instagramHandle}
          </a>
        )}
      </div>
    </>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { logoutAction } from "@/app/admin/_actions/auth";

const NAV = [
  { href: "/admin", label: "Tableau de bord", short: "Accueil", exact: true },
  { href: "/admin/produits", label: "Produits" },
  { href: "/admin/attributs", label: "Couleurs & tailles", short: "Couleurs/tailles" },
  { href: "/admin/parametres", label: "Paramètres", short: "Réglages" },
];

export function AdminShell({ email, children }: { email: string; children: ReactNode }) {
  const pathname = usePathname();
  const active = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <div className="min-h-dvh bg-zinc-50 text-zinc-900">
      <header className="bg-ink text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <Link href="/admin" className="flex items-center gap-3">
            <Image
              src="/brand/logo.webp"
              alt="KOPNOSTOP"
              width={1087}
              height={439}
              className="h-auto w-24"
              loading="eager"
            />
            <span className="hidden text-xs tracking-widest text-white/50 uppercase sm:inline">
              Admin
            </span>
          </Link>
          <div className="flex items-center gap-1 text-sm">
            <Link
              href="/"
              target="_blank"
              className="rounded-md px-3 py-1.5 text-white/70 hover:bg-white/10 hover:text-white"
            >
              Voir la boutique
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-md px-3 py-1.5 text-white/70 hover:bg-white/10 hover:text-white"
                title={email}
              >
                Déconnexion
              </button>
            </form>
          </div>
        </div>
      </header>
      <nav
        className="sticky top-0 z-20 border-b border-zinc-200 bg-white/95 backdrop-blur"
        aria-label="Administration"
      >
        <div className="no-scrollbar mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 border-b-2 px-2.5 py-3 text-sm font-medium whitespace-nowrap transition-colors sm:px-3 ${
                active(item.href, item.exact)
                  ? "border-zinc-900 text-zinc-900"
                  : "border-transparent text-zinc-500 hover:text-zinc-900"
              }`}
            >
              {item.short ? (
                <>
                  <span className="sm:hidden">{item.short}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </>
              ) : (
                item.label
              )}
            </Link>
          ))}
        </div>
      </nav>
      <main className="mx-auto max-w-6xl px-4 py-6 md:py-8">{children}</main>
    </div>
  );
}

import type { Metadata, Viewport } from "next";
import { Geist, Instrument_Serif } from "next/font/google";
import { env } from "@/lib/env";
import "./globals.css";

/** Texte et titres : une seule famille variable. */
const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

/** Mots mis en valeur (en or) : serif italique. */
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(env.SITE_URL),
  title: { default: "KOPNOSTOP — Streetwear", template: "%s · KOPNOSTOP" },
  description:
    "T-shirts oversize KOPNOSTOP. Choisis ta pièce, compose ton panier, commande sur WhatsApp.",
  openGraph: { type: "website", siteName: "KOPNOSTOP", locale: "fr_FR" },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geist.variable} ${instrument.variable}`}
      data-scroll-behavior="smooth"
    >
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}

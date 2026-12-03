import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { env } from "@/lib/env";
import "./globals.css";

/** Une seule famille variable : largeur normale pour le texte, condensée pour les titres. */
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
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
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={archivo.variable} data-scroll-behavior="smooth">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-4 text-center">
      <p className="eyebrow text-violet">Erreur 404</p>
      <h1 className="display mt-3 text-6xl">Page introuvable</h1>
      <p className="text-mute mt-4">
        Cette page n&apos;existe pas ou ce produit n&apos;est plus en vente.
      </p>
      <Link href="/boutique" className="btn-primary mt-10">
        Voir la boutique
      </Link>
    </div>
  );
}

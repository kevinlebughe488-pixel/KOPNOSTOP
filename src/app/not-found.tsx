import Link from "next/link";

export default function NotFound() {
  return (
    <div className="bg-ink grain relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 text-center">
      {/* Grand « 404 » en or, en filigrane */}
      <p
        aria-hidden="true"
        className="display text-gold animate-shimmer pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[46vw] leading-none opacity-[0.13] select-none md:text-[34vw]"
      >
        404
      </p>
      <div className="relative z-10 flex max-w-xl flex-col items-center">
        <p className="eyebrow text-gold-300 animate-fade-up">Erreur 404</p>
        <h1
          className="display animate-fade-up mt-4 text-6xl text-white md:text-8xl"
          style={{ animationDelay: "0.08s" }}
        >
          Page <span className="accent text-gold">introuvable</span>
        </h1>
        <p className="text-mute animate-fade-up mt-5" style={{ animationDelay: "0.16s" }}>
          Cette page n&apos;existe pas ou ce produit n&apos;est plus en vente.
        </p>
        <div
          className="animate-fade-up mt-10 flex flex-wrap justify-center gap-3"
          style={{ animationDelay: "0.24s" }}
        >
          <Link href="/boutique" className="btn-gold">
            Voir la boutique
          </Link>
          <Link href="/" className="btn-outline">
            Accueil
          </Link>
        </div>
      </div>
    </div>
  );
}

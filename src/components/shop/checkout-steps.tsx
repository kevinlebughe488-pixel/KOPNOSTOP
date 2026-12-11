import Link from "next/link";

const STEPS = [
  { href: "/panier", label: "Panier" },
  { href: "/commande", label: "Récapitulatif" },
] as const;

/** En-tête des pages panier et récapitulatif : étapes, puis grand titre avec un mot en or. */
export function CheckoutHeader({
  step,
  title,
  accent,
}: {
  step: 1 | 2;
  title: string;
  accent: string;
}) {
  return (
    <header className="border-ink/10 border-b pb-8 md:pb-10">
      <ol
        className="eyebrow animate-fade-up flex items-center gap-3"
        aria-label={`Étape ${step} sur 2`}
      >
        {STEPS.map((s, i) => {
          const n = i + 1;
          const label = `${String(n).padStart(2, "0")} ${s.label}`;
          return (
            <li key={s.href} className="flex items-center gap-3">
              {i > 0 && (
                <span aria-hidden="true" className="bg-ink/15 relative h-px w-10 overflow-hidden">
                  {step > 1 && <span className="bg-gold-500 absolute inset-0" />}
                </span>
              )}
              {n === step ? (
                <span className="text-ink" aria-current="step">
                  {label}
                </span>
              ) : n < step ? (
                <Link href={s.href} className="text-gold-ink hover:text-ink transition-colors">
                  {label}
                </Link>
              ) : (
                <span className="text-stone/70">{label}</span>
              )}
            </li>
          );
        })}
      </ol>
      <h1
        className="display animate-fade-up mt-5 text-[13vw] md:text-7xl"
        style={{ animationDelay: "0.08s" }}
      >
        {title} <span className="accent text-gold-ink">{accent}</span>
      </h1>
    </header>
  );
}

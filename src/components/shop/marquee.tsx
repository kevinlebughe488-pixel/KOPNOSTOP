/** Bandeau de slogans qui défile (CSS uniquement, arrêté si l'utilisateur réduit les animations). */
export function Marquee({ items }: { items: string[] }) {
  const line = items.join("  /  ") + "  /  ";
  return (
    <div className="overflow-hidden border-y border-line bg-ink py-4" aria-label={items.join(", ")}>
      <div className="flex w-max animate-marquee whitespace-pre" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="display pr-0 text-2xl text-white md:text-3xl">
            {line}
          </span>
        ))}
      </div>
    </div>
  );
}

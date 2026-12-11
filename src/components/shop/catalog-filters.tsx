"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition, type FormEvent } from "react";
import { SearchIcon } from "@/components/ui/icons";
import type { CatalogFilters } from "@/lib/catalog-filter";

type Options = {
  colors: { slug: string; name: string; hex: string }[];
  sizes: { value: string; label: string }[];
};

/**
 * Formulaire GET : fonctionne sans JavaScript (bouton « Filtrer »),
 * et se soumet tout seul au changement quand JavaScript est disponible.
 * Téléphone : pastilles qui défilent à l'horizontale. Ordinateur : colonne encadrée.
 */
export function CatalogFiltersForm({
  filters,
  options,
  autoFocus,
}: {
  filters: CatalogFilters;
  options: Options;
  autoFocus: boolean;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (autoFocus) searchRef.current?.focus();
  }, [autoFocus]);

  const apply = () => {
    const form = formRef.current;
    if (!form) return;
    const params = new URLSearchParams();
    for (const [k, v] of new FormData(form).entries()) {
      if (typeof v === "string" && v.trim() !== "") params.set(k, v.trim());
    }
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `/boutique?${qs}` : "/boutique", { scroll: false }));
  };

  const resetAll = () => {
    const form = formRef.current;
    if (!form) return;
    for (const el of Array.from(form.elements) as HTMLInputElement[]) {
      if (el.type === "radio") el.checked = el.value === "";
      else if (el.type === "checkbox") el.checked = false;
      else if (el.name === "q") el.value = "";
    }
    apply();
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    apply();
  };

  const hasFilters = Boolean(filters.q || filters.couleur || filters.taille || filters.dispo);

  /* Une option (radio) : pastille sur téléphone, ligne avec case carrée sur ordinateur */
  const option =
    "group/opt relative flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-ink/15 px-3.5 text-[12px] font-medium whitespace-nowrap transition-colors has-checked:border-ink has-checked:bg-ink has-checked:text-paper md:h-auto md:rounded-none md:border-0 md:px-0 md:py-1.5 md:text-[14px] md:font-normal md:has-checked:bg-transparent md:has-checked:text-ink md:hover:text-gold-ink";
  const box = (
    <span className="border-ink hidden h-4 w-4 shrink-0 place-items-center border md:grid">
      <span className="bg-ink h-2 w-2 scale-0 transition-transform group-has-checked/opt:scale-100" />
    </span>
  );
  const legend = "eyebrow text-stone sr-only md:not-sr-only md:mb-3 md:block";
  const row =
    "no-scrollbar -mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 md:mx-0 md:block md:overflow-visible md:px-0";

  return (
    <form
      ref={formRef}
      action="/boutique"
      method="get"
      onSubmit={onSubmit}
      onChange={(e) => {
        if ((e.target as HTMLElement).getAttribute("name") === "q") {
          if (debounce.current) clearTimeout(debounce.current);
          debounce.current = setTimeout(apply, 350);
        } else apply();
      }}
      className={`md:border-ink transition-opacity md:border ${pending ? "opacity-60" : ""}`}
      role="search"
    >
      <div className="bg-ink text-paper hidden h-11 items-center justify-between px-4 md:flex">
        <span className="text-[13px] font-semibold tracking-wide">Filtres</span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M3 6h18M7 12h10M10 18h4" strokeLinecap="round" />
        </svg>
      </div>

      <div className="space-y-4 md:space-y-7 md:p-5">
        <label className="border-ink/20 focus-within:border-ink flex h-12 items-center gap-3 border-b transition-colors md:h-10">
          <SearchIcon size={17} className="text-stone" />
          <span className="sr-only">Rechercher un produit</span>
          <input
            ref={searchRef}
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder="Rechercher un T-shirt…"
            className="placeholder:text-stone/70 h-full w-full bg-transparent text-[15px] outline-none md:text-sm"
            enterKeyHint="search"
          />
        </label>

        {options.colors.length > 0 && (
          <fieldset className="min-w-0">
            <legend className={legend}>Couleur</legend>
            <div className={row}>
              <label className={option}>
                <input
                  type="radio"
                  name="couleur"
                  value=""
                  defaultChecked={!filters.couleur}
                  className="sr-only"
                />
                {box}
                Toutes
              </label>
              {options.colors.map((c) => (
                <label key={c.slug} className={option}>
                  <input
                    type="radio"
                    name="couleur"
                    value={c.slug}
                    defaultChecked={filters.couleur === c.slug}
                    className="sr-only"
                  />
                  {box}
                  <span
                    className="ring-ink/20 h-3 w-3 rounded-full ring-1"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {options.sizes.length > 0 && (
          <fieldset className="min-w-0">
            <legend className={legend}>Taille</legend>
            <div className="no-scrollbar -mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
              <label className="border-ink/15 has-checked:border-ink has-checked:bg-ink has-checked:text-paper hover:border-ink flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-full border px-3.5 text-[12px] font-medium whitespace-nowrap transition-colors md:col-span-4 md:h-9 md:rounded-none">
                <input
                  type="radio"
                  name="taille"
                  value=""
                  defaultChecked={!filters.taille}
                  className="sr-only"
                />
                Toutes tailles
              </label>
              {options.sizes.map((s) => (
                <label
                  key={s.value}
                  className="border-ink/15 has-checked:border-ink has-checked:bg-ink has-checked:text-paper hover:border-ink flex h-9 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border px-3 text-[12px] font-semibold transition-colors md:h-10 md:rounded-none"
                >
                  <input
                    type="radio"
                    name="taille"
                    value={s.value}
                    defaultChecked={filters.taille?.toLowerCase() === s.value}
                    className="sr-only"
                  />
                  {s.label}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset className="min-w-0">
          <legend className={legend}>Disponibilité</legend>
          <div className="flex flex-wrap items-center gap-3">
            <label className="has-checked:text-ink text-stone flex cursor-pointer items-center gap-2.5 text-[13px] font-medium md:text-[14px] md:font-normal">
              <input
                type="checkbox"
                name="dispo"
                value="1"
                defaultChecked={filters.dispo}
                className="accent-ink h-4 w-4"
              />
              En stock uniquement
            </label>
            <noscript>
              <button type="submit" className="btn-ink h-9">
                Filtrer
              </button>
            </noscript>
          </div>
        </fieldset>

        {hasFilters && (
          <button
            type="button"
            onClick={resetAll}
            className="eyebrow text-stone hover:text-ink md:bg-ink md:text-paper md:hover:bg-ink-3 underline-offset-4 hover:underline md:h-10 md:w-full md:no-underline md:hover:text-white"
          >
            Effacer les filtres
          </button>
        )}
      </div>
    </form>
  );
}

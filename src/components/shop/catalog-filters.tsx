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
  const chip =
    "relative flex h-9 shrink-0 cursor-pointer items-center gap-2 border px-3 text-xs font-medium uppercase tracking-wider whitespace-nowrap transition-colors";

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
      className={`space-y-5 transition-opacity ${pending ? "opacity-60" : ""}`}
      role="search"
    >
      <label className="border-line bg-ink-2 flex h-12 items-center gap-3 border px-4 focus-within:border-white">
        <SearchIcon size={18} className="text-mute" />
        <span className="sr-only">Rechercher un produit</span>
        <input
          ref={searchRef}
          type="search"
          name="q"
          defaultValue={filters.q}
          placeholder="Rechercher un T-shirt…"
          className="placeholder:text-mute h-full w-full bg-transparent text-sm outline-none"
          enterKeyHint="search"
        />
      </label>

      <div className="space-y-2">
        {options.colors.length > 0 && (
          <fieldset className="no-scrollbar -mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
            <legend className="sr-only">Couleur</legend>
            <label
              className={`${chip} has-checked:text-ink border-line has-checked:border-white has-checked:bg-white`}
            >
              <input
                type="radio"
                name="couleur"
                value=""
                defaultChecked={!filters.couleur}
                className="sr-only"
              />
              Toutes
            </label>
            {options.colors.map((c) => (
              <label
                key={c.slug}
                className={`${chip} has-checked:text-ink border-line has-checked:border-white has-checked:bg-white`}
              >
                <input
                  type="radio"
                  name="couleur"
                  value={c.slug}
                  defaultChecked={filters.couleur === c.slug}
                  className="sr-only"
                />
                <span
                  className="h-3 w-3 border border-white/40"
                  style={{ backgroundColor: c.hex }}
                />
                {c.name}
              </label>
            ))}
          </fieldset>
        )}
        {options.sizes.length > 0 && (
          <fieldset className="no-scrollbar -mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
            <legend className="sr-only">Taille</legend>
            <label
              className={`${chip} has-checked:text-ink border-line has-checked:border-white has-checked:bg-white`}
            >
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
                className={`${chip} has-checked:text-ink border-line min-w-11 justify-center has-checked:border-white has-checked:bg-white`}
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
          </fieldset>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <label
            className={`${chip} has-checked:border-violet has-checked:text-violet border-line`}
          >
            <input
              type="checkbox"
              name="dispo"
              value="1"
              defaultChecked={filters.dispo}
              className="accent-violet"
            />
            En stock
          </label>
          <noscript>
            <button type="submit" className="btn-primary h-9">
              Filtrer
            </button>
          </noscript>
          {hasFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="eyebrow text-mute ml-1 underline-offset-4 hover:text-white hover:underline"
            >
              Réinitialiser
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

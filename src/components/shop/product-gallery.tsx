"use client";

import Image from "next/image";
import { useRef, useState, type PointerEvent } from "react";

type GalleryImage = { url: string; alt: string };

/** Largeur réellement affichée de la colonne photos (grille de la fiche produit). */
const SIZES = "(min-width: 1440px) 720px, (min-width: 768px) 50vw, 100vw";
/** Couche de zoom : demandée en grande définition, et seulement au premier survol. */
const ZOOM_SIZES = "(min-width: 768px) 1600px, 100vw";
/** Grossissement maximal de la loupe ; il est réduit si la photo n'a pas assez de pixels. */
const MAX_ZOOM = 2.2;
/** En dessous de ce grossissement, la loupe n'apporte rien : elle reste désactivée. */
const MIN_ZOOM = 1.25;

/**
 * Galerie de la fiche produit.
 * Téléphone : carrousel à faire glisser, avec compteur.
 * Ordinateur : photos empilées ; au survol, une loupe suit la souris et affiche la photo
 * en pleine définition (chargée uniquement à ce moment-là).
 */
export function ProductGallery({ images }: { images: GalleryImage[] }) {
  const [slide, setSlide] = useState(0);

  return (
    <div className="relative">
      <div
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto md:grid md:gap-4 md:overflow-visible"
        onScroll={(e) => {
          const el = e.currentTarget;
          setSlide(Math.round(el.scrollLeft / el.clientWidth));
        }}
        data-testid="gallery"
      >
        {images.length === 0 && (
          <div className="bg-paper-2 text-stone grid aspect-[4/5] w-full shrink-0 place-items-center text-sm">
            Photo à venir
          </div>
        )}
        {images.map((img, i) => (
          <div
            key={img.url + i}
            className={`w-full shrink-0 snap-center ${i > 0 ? "scroll-reveal-md" : ""}`}
          >
            <ZoomFrame img={img} first={i === 0} />
          </div>
        ))}
      </div>

      {images.length > 1 && (
        <div
          className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between md:hidden"
          aria-hidden="true"
        >
          <div className="flex gap-1.5">
            {images.map((_, i) => (
              <span
                key={i}
                className={`h-[3px] rounded-full transition-all duration-500 ${
                  i === slide ? "bg-paper w-7" : "bg-paper/45 w-3"
                }`}
              />
            ))}
          </div>
          <span className="bg-paper/90 text-ink rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums backdrop-blur">
            {slide + 1} / {images.length}
          </span>
        </div>
      )}
    </div>
  );
}

function ZoomFrame({ img, first }: { img: GalleryImage; first: boolean }) {
  const [armed, setArmed] = useState(false); // la photo haute définition a été demandée
  const [active, setActive] = useState(false); // la souris est sur la photo
  // Grossissement possible sans inventer de pixels : largeur réelle de la photo / largeur affichée
  const [zoom, setZoom] = useState<number | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const zoomable = zoom === null || zoom >= MIN_ZOOM;
  const shown = active && zoom !== null && zoom >= MIN_ZOOM;

  // La loupe suit la souris sans re-rendu : on déplace seulement le point d'origine du zoom
  const follow = (e: PointerEvent<HTMLDivElement>) => {
    const el = layer.current;
    if (!el) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    el.style.transformOrigin = `${x}% ${y}%`;
  };

  return (
    <div
      ref={frame}
      className={`bg-paper-2 relative aspect-[4/5] overflow-hidden ${zoomable ? "md:cursor-zoom-in" : ""}`}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        setArmed(true);
        setActive(true);
      }}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse") follow(e);
      }}
      onPointerLeave={() => setActive(false)}
    >
      <div className={`absolute inset-0 ${first ? "animate-settle" : ""}`}>
        <Image
          src={img.url}
          alt={img.alt}
          fill
          sizes={SIZES}
          loading={first ? "eager" : "lazy"}
          fetchPriority={first ? "high" : undefined}
          className="object-cover"
        />
      </div>
      {armed && (
        <div
          ref={layer}
          aria-hidden="true"
          className="ease-out-expo absolute inset-0 transition-[opacity,scale] duration-500"
          style={{ opacity: shown ? 1 : 0, scale: shown ? (zoom ?? 1) : 1 }}
        >
          <Image
            src={img.url}
            alt=""
            fill
            sizes={ZOOM_SIZES}
            quality={85}
            className="object-cover"
            onLoad={(e) => {
              // naturalWidth d'une image « srcset » est corrigé par la densité choisie :
              // on relit le fichier reçu seul pour connaître sa vraie largeur en pixels.
              const probe = document.createElement("img");
              probe.onload = () => {
                const width = frame.current?.clientWidth ?? 0;
                setZoom(width > 0 ? Math.min(MAX_ZOOM, probe.naturalWidth / width) : 0);
              };
              probe.src = e.currentTarget.currentSrc;
            }}
          />
        </div>
      )}
    </div>
  );
}

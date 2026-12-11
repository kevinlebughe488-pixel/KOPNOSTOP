"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import {
  deleteImageAction,
  moveImageAction,
  setImageColorAction,
  uploadImageAction,
} from "@/app/admin/_actions/products";
import type { FormState } from "@/app/admin/_actions/shared";
import { buttonClass, FormMessage, inputClass } from "./ui";

type Img = { id: string; url: string; colorId: string | null };
type Color = { id: string; name: string };

const MAX_SIDE = 2500;
const TARGET_BYTES = 3.5 * 1024 * 1024;
/** En dessous de cette largeur, la photo paraîtra floue en grand (ordinateur, écran Retina, loupe). */
const SHARP_WIDTH = 1200;

/** Largeur réelle de la photo, si le navigateur sait la lire. */
async function widthOf(file: File): Promise<number | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const w = bitmap.width;
    bitmap.close();
    return w;
  } catch {
    return null;
  }
}

/**
 * Les photos de téléphone dépassent souvent 4 Mo : on les réduit dans le navigateur
 * avant l'envoi (le serveur revalide et reconvertit de toute façon).
 */
async function shrink(file: File): Promise<File> {
  if (file.size <= TARGET_BYTES) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
    return blob
      ? new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" })
      : file;
  } catch {
    return file; // format non décodable par le navigateur : le serveur décidera
  }
}

export function ImageManager({
  productId,
  images,
  colors,
}: {
  productId: string;
  images: Img[];
  colors: Color[];
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadColor, setUploadColor] = useState("");
  const [state, setState] = useState<FormState>(undefined);
  const [progress, setProgress] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<FormState>) =>
    startTransition(async () => {
      const res = await fn();
      if (res?.message) setState(res);
      router.refresh();
    });

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files);
    const messages: string[] = [];
    let ok = true;
    for (const [i, original] of list.entries()) {
      setProgress(`Envoi ${i + 1}/${list.length}…`);
      const width = await widthOf(original);
      if (width !== null && width < SHARP_WIDTH) {
        messages.push(
          `${original.name} : ${width} px de large seulement, la photo risque d'être floue en grand (2000 px conseillés).`,
        );
      }
      const fd = new FormData();
      fd.set("productId", productId);
      fd.set("colorId", uploadColor);
      fd.set("file", await shrink(original));
      try {
        const res = await uploadImageAction(fd);
        if (res && !res.ok) ok = false;
        if (res?.message) messages.push(res.message);
      } catch {
        ok = false;
        messages.push(`${original.name} : échec de l'envoi (fichier trop lourd ?)`);
      }
    }
    setProgress(null);
    setState({ ok, message: messages.join(" ") });
    if (fileRef.current) fileRef.current.value = "";
    router.refresh();
  };

  const colorName = (id: string | null) => colors.find((c) => c.id === id)?.name;

  return (
    <div className="space-y-5">
      {images.length === 0 ? (
        <p className="rounded-md bg-zinc-50 px-3 py-6 text-center text-sm text-zinc-500">
          Aucune photo pour l&apos;instant.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((img, i) => (
            <li
              key={img.id}
              className={`rounded-lg border border-zinc-200 bg-white p-2 ${pending ? "opacity-70" : ""}`}
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-zinc-200">
                <Image src={img.url} alt="" fill sizes="200px" className="object-cover" />
                {i === 0 && (
                  <span className="absolute top-1.5 left-1.5 rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    Principale
                  </span>
                )}
              </div>
              <select
                aria-label="Couleur de la photo"
                value={img.colorId ?? ""}
                onChange={(e) => run(() => setImageColorAction(img.id, e.target.value))}
                className={`${inputClass} mt-2 py-1.5 text-sm`}
              >
                <option value="">Toutes couleurs</option>
                {colors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="mt-2 flex items-center justify-between gap-1">
                <div className="flex gap-1">
                  <button
                    type="button"
                    className={`${buttonClass("ghost")} h-8 px-2`}
                    disabled={i === 0 || pending}
                    onClick={() => run(() => moveImageAction(img.id, "up"))}
                    aria-label="Avancer"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className={`${buttonClass("ghost")} h-8 px-2`}
                    disabled={i === images.length - 1 || pending}
                    onClick={() => run(() => moveImageAction(img.id, "down"))}
                    aria-label="Reculer"
                  >
                    →
                  </button>
                </div>
                <button
                  type="button"
                  className="h-8 rounded-md px-2 text-xs font-medium text-red-600 hover:bg-red-50"
                  disabled={pending}
                  onClick={() => {
                    if (
                      confirm(
                        `Supprimer cette photo${colorName(img.colorId) ? ` (${colorName(img.colorId)})` : ""} ?`,
                      )
                    ) {
                      run(() => deleteImageAction(img.id));
                    }
                  }}
                >
                  Supprimer
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-3 rounded-lg border border-dashed border-zinc-300 p-4 sm:flex-row sm:items-end">
        <label className="block sm:w-56">
          <span className="text-sm font-medium text-zinc-800">Couleur des nouvelles photos</span>
          <select
            value={uploadColor}
            onChange={(e) => setUploadColor(e.target.value)}
            className={`${inputClass} mt-1.5`}
          >
            <option value="">Toutes couleurs</option>
            {colors.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex-1">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif"
            multiple
            className="sr-only"
            id="image-upload"
            onChange={(e) => upload(e.target.files)}
            disabled={Boolean(progress)}
          />
          <label
            htmlFor="image-upload"
            className={`${buttonClass("primary")} w-full cursor-pointer sm:w-auto ${progress ? "pointer-events-none opacity-60" : ""}`}
          >
            {progress ?? "Ajouter des photos"}
          </label>
          <p className="mt-1.5 text-xs text-zinc-500">
            JPEG, PNG, WebP ou HEIC, en portrait 4:5 (idéalement 2000 × 2500 px). Converties
            automatiquement en WebP, 2000 px de large au maximum.
          </p>
        </div>
      </div>
      <FormMessage state={state} />
    </div>
  );
}

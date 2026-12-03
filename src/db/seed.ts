/**
 * Données de démonstration (simulation).
 * Usage : npm run db:seed        — refuse de tourner si NODE_ENV=production
 * Remplace TOUT le catalogue (produits, variantes, images, couleurs, tailles) et les paramètres.
 * Les comptes admin ne sont pas touchés.
 */
import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { colors, productImages, products, productVariants, settings, sizes } from "@/db/schema";
import { processAndStoreImage } from "@/lib/images";

if (process.env.NODE_ENV === "production" && !process.argv.includes("--force")) {
  console.error("Refusé : NODE_ENV=production. Ajoutez --force si vous êtes certain.");
  process.exit(1);
}

const asset = (name: string) => readFile(path.join(process.cwd(), "seed-assets", name));

async function main() {
  await db.execute(
    sql`TRUNCATE product_images, product_variants, products, colors, sizes, settings RESTART IDENTITY CASCADE`,
  );

  const sizeRows = await db
    .insert(sizes)
    .values(["S", "M", "L", "XL", "XXL"].map((label, i) => ({ label, sortOrder: i })))
    .returning();
  const size = Object.fromEntries(sizeRows.map((s) => [s.label, s.id]));

  const colorRows = await db
    .insert(colors)
    .values([
      { name: "Noir", hex: "#0b0b0b", sortOrder: 0 },
      { name: "Blanc", hex: "#f2f2f2", sortOrder: 1 },
    ])
    .returning();
  const color = Object.fromEntries(colorRows.map((c) => [c.name, c.id]));

  await db.insert(settings).values({
    id: 1,
    shopName: "KOPNOSTOP",
    whatsappNumber: "", // à renseigner dans /admin/parametres
    instagramHandle: "kopnostop_wear",
    tagline: "Le style se prépare, l'identité se construit.",
  });

  type Seed = {
    name: string;
    slug: string;
    priceCents: number;
    description: string;
    stock: Record<string, Partial<Record<string, number>>>;
    images: { file: string; color: string; alt: string }[];
  };

  const catalog: Seed[] = [
    {
      name: "Classic Chrome",
      slug: "classic-chrome",
      priceCents: 2500,
      description:
        "Le T-shirt signature. Coupe oversize, épaules tombantes, logo KOPNOSTOP chromé sur la poitrine.\n\nCoton épais, col côtelé. Taille large : prenez votre taille habituelle pour un tombé oversize.",
      // Exemple du cahier des charges : Noir S5 M8 L4, Blanc M6 L3
      stock: { Noir: { S: 5, M: 8, L: 4, XL: 2, XXL: 0 }, Blanc: { M: 6, L: 3 } },
      images: [
        { file: "classic-front-noir.webp", color: "Noir", alt: "Classic Chrome noir, face" },
        { file: "classic-front-blanc.webp", color: "Blanc", alt: "Classic Chrome blanc, face" },
      ],
    },
    {
      name: "Time Is Money",
      slug: "time-is-money",
      priceCents: 3000,
      description:
        "« Ne jamais trahir ton boulot. » Grand imprimé au dos, logo chromé devant.\n\nCoupe oversize, coton épais. Le message de la marque, porté dans le dos.",
      stock: { Noir: { S: 3, M: 5, L: 5, XL: 3, XXL: 1 }, Blanc: { S: 0, M: 2, L: 0, XL: 1 } },
      images: [
        { file: "classic-back-noir.webp", color: "Noir", alt: "Time Is Money noir, dos" },
        { file: "classic-front-noir.webp", color: "Noir", alt: "Time Is Money noir, face" },
        { file: "classic-back-blanc.webp", color: "Blanc", alt: "Time Is Money blanc, dos" },
        { file: "classic-front-blanc.webp", color: "Blanc", alt: "Time Is Money blanc, face" },
      ],
    },
  ];

  // Insertion du plus ancien au plus récent (la boutique affiche les plus récents d'abord)
  for (const [index, p] of catalog.entries()) {
    const [product] = await db
      .insert(products)
      .values({
        name: p.name,
        slug: p.slug,
        priceCents: p.priceCents,
        description: p.description,
        status: "active",
        createdAt: new Date(Date.now() - (catalog.length - index) * 60_000),
      })
      .returning();

    const variants = Object.entries(p.stock).flatMap(([colorName, bySize]) =>
      Object.entries(bySize).map(([label, stock]) => ({
        productId: product.id,
        colorId: color[colorName],
        sizeId: size[label],
        stock: stock ?? 0,
      })),
    );
    await db.insert(productVariants).values(variants);

    for (const [i, img] of p.images.entries()) {
      const storageKey = await processAndStoreImage(await asset(img.file));
      await db.insert(productImages).values({
        productId: product.id,
        colorId: color[img.color],
        storageKey,
        alt: img.alt,
        sortOrder: i,
      });
    }
    console.log(`✓ ${p.name} — ${variants.length} variantes, ${p.images.length} photos`);
  }
}

main()
  .then(() => {
    console.log("Données de démonstration chargées.");
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });

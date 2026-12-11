/**
 * Génère les visuels fixes de la page d'accueil (public/brand/) à partir des maquettes de seed-assets/ :
 *   - hero-tee-noir.webp / hero-tee-blanc.webp : t-shirts détourés (fond transparent) ;
 *   - detail-dos.webp : le dos « Time Is Money », pour la section qui s'agrandit au défilement ;
 *   - grain.webp : texture de grain très légère posée sur les sections sombres.
 *
 * Le détourage fonctionne parce que le fond des maquettes est une couleur unie : on « remplit »
 * le fond depuis les bords de l'image. Pour de vraies photos (fond non uni), fournir directement
 * des PNG/WebP détourés sous les mêmes noms.
 *
 * Usage : node scripts/brand-assets.mjs
 */
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SRC = (name) => path.join(ROOT, "seed-assets", name);
const OUT = (name) => path.join(ROOT, "public", "brand", name);

/** Fond uni → transparent, bord adouci et débarrassé de la teinte du fond. */
async function cutout(input, output, { tolerance = 4, maxWidth = 1200 } = {}) {
  const { data, info } = await sharp(input)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const bg = [data[0], data[1], data[2]];
  const isBg = (i) =>
    Math.abs(data[i * 3] - bg[0]) <= tolerance &&
    Math.abs(data[i * 3 + 1] - bg[1]) <= tolerance &&
    Math.abs(data[i * 3 + 2] - bg[2]) <= tolerance;

  // Remplissage depuis les bords : seul le fond relié aux bords est retiré.
  const mask = new Uint8Array(W * H);
  const stack = [];
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const i = stack.pop();
    if (mask[i] || !isBg(i)) continue;
    mask[i] = 1;
    const x = i % W;
    if (x > 0) stack.push(i - 1);
    if (x < W - 1) stack.push(i + 1);
    if (i >= W) stack.push(i - W);
    if (i < W * (H - 1)) stack.push(i + W);
  }

  // Le fond « mange » 1 px du bord : supprime le liseré gris laissé par l'anticrénelage.
  const grown = mask.slice();
  for (let i = 0; i < W * H; i++) {
    if (mask[i]) continue;
    const x = i % W;
    if ((x > 0 && mask[i - 1]) || (x < W - 1 && mask[i + 1]) || mask[i - W] || mask[i + W])
      grown[i] = 1;
  }

  const alpha = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) alpha[i] = grown[i] ? 0 : 255;
  const soft = await sharp(alpha, { raw: { width: W, height: H, channels: 1 } })
    .blur(0.7)
    .extractChannel(0)
    .raw()
    .toBuffer();

  const rgba = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const a = soft[i] / 255;
    for (let c = 0; c < 3; c++) {
      let v = data[i * 3 + c];
      if (a > 0 && a < 1) v = Math.max(0, Math.min(255, (v - bg[c] * (1 - a)) / a));
      rgba[i * 4 + c] = v;
    }
    rgba[i * 4 + 3] = soft[i];
  }

  const trimmed = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
    .trim()
    .png()
    .toBuffer();
  await sharp(trimmed)
    .resize({ width: maxWidth, withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 100, effort: 6 })
    .toFile(output);
  const meta = await sharp(output).metadata();
  console.log(`✓ ${path.relative(ROOT, output)} — ${meta.width} × ${meta.height}`);
}

async function main() {
  await cutout(SRC("classic-front-noir.webp"), OUT("hero-tee-noir.webp"));
  await cutout(SRC("classic-front-blanc.webp"), OUT("hero-tee-blanc.webp"));

  await sharp(SRC("classic-back-noir.webp"))
    .webp({ quality: 86, effort: 6 })
    .toFile(OUT("detail-dos.webp"));
  console.log("✓ public/brand/detail-dos.webp");

  // Grain : bruit gris, utilisé en surimpression très légère (mix-blend-mode).
  await sharp({
    create: {
      width: 180,
      height: 180,
      channels: 3,
      background: "#808080",
      noise: { type: "gaussian", mean: 128, sigma: 42 },
    },
  })
    .greyscale()
    .webp({ quality: 60 })
    .toFile(OUT("grain.webp"));
  console.log("✓ public/brand/grain.webp");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

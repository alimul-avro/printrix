import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { getAllPrinters, updatePrinterImageUrl } from "../db/repository.js";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "../../..");
const IMG_DIR = path.join(PROJECT_ROOT, "assets", "img");

export async function optimizeSingleImage(srcPath: string, outJpgPath: string): Promise<void> {
  const buf = fs.readFileSync(srcPath);
  const outBuf = await sharp(buf, { animated: false })
    .rotate()
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .resize(900, 675, {
      fit: "contain",
      background: { r: 255, g: 255, b: 255, alpha: 1 },
      withoutEnlargement: false,
    })
    .jpeg({ quality: 84, progressive: true, mozjpeg: true })
    .toBuffer();

  fs.writeFileSync(outJpgPath, outBuf);
  if (path.resolve(srcPath) !== path.resolve(outJpgPath) && fs.existsSync(srcPath)) {
    fs.unlinkSync(srcPath);
  }
}

async function main() {
  const files = fs
    .readdirSync(IMG_DIR)
    .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f));

  let converted = 0;
  let failed = 0;

  for (const f of files) {
    const full = path.join(IMG_DIR, f);
    const stem = path.basename(f, path.extname(f));
    const outJpg = path.join(IMG_DIR, `${stem}.jpg`);
    try {
      // Skip already-optimized 900x675 jpegs
      if (path.extname(f).toLowerCase() === ".jpg") {
        const meta = await sharp(full).metadata();
        if (meta.width === 900 && meta.height === 675 && meta.format === "jpeg") {
          continue;
        }
      }
      await optimizeSingleImage(full, outJpg);
      converted++;
    } catch (err: any) {
      failed++;
      console.error(`FAIL ${f}:`, err?.message || err);
    }
  }

  // Sync image_url in SQLite for all printers
  const printers = getAllPrinters();
  let linked = 0;
  const missing: string[] = [];
  for (const p of printers) {
    const jpg = path.join(IMG_DIR, `${p.slug}.jpg`);
    if (fs.existsSync(jpg) && fs.statSync(jpg).size > 3500) {
      updatePrinterImageUrl(p.slug, `/assets/img/${p.slug}.jpg`);
      linked++;
    } else {
      missing.push(p.slug);
    }
  }

  console.log(`Optimized ${converted} new/non-4:3 images (failed: ${failed}).`);
  console.log(`SQLite linked: ${linked} / ${printers.length} printers. Missing: ${missing.length}`);
  if (missing.length > 0) console.log("MISSING:", missing.join(", "));
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

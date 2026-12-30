import fs from "node:fs";
import path from "node:path";
import { getAllPrinters, updatePrinterImageUrl } from "../db/repository.js";
import { optimizeSingleImage } from "./optimizeImages.js";
import type { Printer } from "../../../shared/types.js";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "../../..");
const IMG_DIR = path.join(PROJECT_ROOT, "assets", "img");
const MANIFEST_PATH = path.join(IMG_DIR, "manifest.json");

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const EXT_MAP: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
};

function hasExistingPhoto(slug: string): string | null {
  for (const ext of [".jpg", ".png", ".webp", ".jpeg"]) {
    const p = path.join(IMG_DIR, `${slug}${ext}`);
    if (fs.existsSync(p) && fs.statSync(p).size > 3500) return p;
  }
  return null;
}

function normalizeUrl(raw: string, base: string): string | null {
  if (!raw) return null;
  let u = raw.replace(/&amp;/g, "&").trim();
  if (u.startsWith("//")) u = "https:" + u;
  try {
    const resolved = new URL(u, base).toString();
    if (!resolved.startsWith("http")) return null;
    if (resolved.includes("cdn.shopify.com") && !resolved.includes("width=")) {
      return resolved + (resolved.includes("?") ? "&" : "?") + "width=900";
    }
    return resolved;
  } catch {
    return null;
  }
}

function extractMetaImage(html: string, baseUrl: string): string | null {
  const pats = [
    /<meta[^>]+(?:property|name)=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image(?::secure_url)?["']/i,
    /<meta[^>]+(?:property|name)=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /"image"\s*:\s*\{\s*"@type"\s*:\s*"ImageObject"[^}]*"url"\s*:\s*"([^"]+)"/i,
    /"image"\s*:\s*\[\s*"([^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i,
    /"image"\s*:\s*"(https?:[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i,
  ];
  for (const pat of pats) {
    const m = html.match(pat);
    if (m?.[1]) {
      const candidate = normalizeUrl(m[1], baseUrl);
      if (candidate && !candidate.toLowerCase().includes("favicon") && !candidate.toLowerCase().includes("logo")) {
        return candidate;
      }
    }
  }
  return null;
}

async function fetchImageBytes(imgUrl: string, referer: string): Promise<{ buf: Buffer; ext: string } | null> {
  try {
    const res = await fetch(imgUrl, {
      headers: {
        "User-Agent": UA,
        Accept: "image/jpeg,image/png,image/webp,image/*,*/*;q=0.8",
        Referer: referer,
      },
      signal: AbortSignal.timeout(12000),
      redirect: "follow",
    });
    if (!res.ok) return null;
    const ctype = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    const ext = EXT_MAP[ctype];
    if (!ext) return null;
    const ab = await res.arrayBuffer();
    const buf = Buffer.from(ab);
    if (buf.length < 4000) return null;
    return { buf, ext };
  } catch {
    return null;
  }
}

async function tryShopifyProductJson(storeUrl: string): Promise<string | null> {
  try {
    const u = new URL(storeUrl);
    if (!u.pathname.includes("/products/")) return null;
    const cleanPath = u.pathname.replace(/\/$/, "");
    const jsonUrl = `${u.origin}${cleanPath}.json`;
    const res = await fetch(jsonUrl, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data: any = await res.json();
    const src = data?.product?.image?.src || data?.product?.images?.[0]?.src;
    return src ? normalizeUrl(src, storeUrl) : null;
  } catch {
    return null;
  }
}

async function tryShopifySuggestSearch(originOrUrl: string, query: string, mustContain?: string): Promise<string | null> {
  try {
    const u = new URL(originOrUrl);
    const suggestUrl = `${u.origin}/search/suggest.json?q=${encodeURIComponent(query)}&resources[type]=product&resources[limit]=6`;
    const res = await fetch(suggestUrl, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data: any = await res.json();
    const products = data?.resources?.results?.products || [];
    const tokens = (mustContain || query)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 2);

    // Prefer a product whose title clearly matches the model tokens (and isn't a nozzle/plate/filament)
    const scored = products
      .map((prod: any) => {
        const title = String(prod.title || "").toLowerCase();
        const img = prod.featured_image?.url || prod.image;
        if (!img) return null;
        if (/(nozzle|hotend|plate|sheet|film|fep|resin 1kg|filament|cover|belt|extruder|kit only|fan|heater|screen protector|build plate)/i.test(title) && !/printer|combo|bundle|kit/i.test(title)) {
          return { img, score: -5 };
        }
        let score = 0;
        for (const t of tokens) if (title.includes(t)) score += 2;
        if (title.includes("printer")) score += 1;
        return { img, score };
      })
      .filter((x: any): x is { img: string; score: number } => Boolean(x && x.score >= 2))
      .sort((a: { score: number }, b: { score: number }) => b.score - a.score);

    if (scored.length > 0) {
      return normalizeUrl(scored[0].img, originOrUrl);
    }
    return null;
  } catch {
    return null;
  }
}

const AUTHORIZED_DISTRIBUTORS = [
  "https://www.creality3dofficial.com",
  "https://store.phrozen3d.com",
  "https://shop.raise3d.com",
  "https://store.flsun3d.com",
  "https://www.printedsolid.com",
  "https://3dprintingcanada.com",
  "https://www.phaserfpv.com.au",
  "https://www.fabreeko.com",
  "https://west3d.com",
  "https://digitmakers.ca",
];

const DIRECT_IMAGE_FALLBACKS: Record<string, string[]> = {
  "comgrow-t500": [
    "https://filament2print.com/14574-large_default/sovol-comgrow-t500-fdm-3d-printer.jpg",
    "https://cdn.simplyprint.io/i/printer_types/comgrow/t500/product_photo_md.png",
  ],
  "flsun-v400": [
    "https://cdn.simplyprint.io/i/printer_types/flsun/v400/product_photo_md.png",
    "https://filament2print.com/11919-large_default/flsun-v400.jpg",
  ],
  "lulzbot-taz-sidekick-747": [
    "https://cdn.simplyprint.io/i/printer_types/lulzbot/taz-sidekick-747/product_photo_md.png",
    "https://www.matterhackers.com/r/store/l/lulzbot-taz-sidekick-747-3d-printer",
  ],
  "prusa-mk4": [
    "https://cdn.simplyprint.io/i/printer_types/prusa/mk4/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/prusa/mk4/product_photo_md.png",
  ],
  "prusa-core-one": [
    "https://cdn.simplyprint.io/i/printer_types/prusa/core_one/product_photo_lg.png",
    "https://www.prusa3d.com/content/images/product/default/4114.jpg",
  ],
  "bambu-a1-combo": [
    "https://cdn.simplyprint.io/i/printer_types/bambu_lab/a1/product_photo_lg.png",
    "https://us.store.bambulab.com/cdn/shop/files/A1-combo.png?width=900",
  ],
  "bambu-p1s-combo": [
    "https://cdn.simplyprint.io/i/printer_types/bambu_lab/p1s/product_photo_lg.png",
  ],
  "flashforge-creator-pro-2": [
    "https://cdn.simplyprint.io/i/printer_types/flashforge/creator_pro_2/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/flashforge/creator_pro_2/product_photo_md.png",
  ],
  "elegoo-saturn-4-ultra-12k": [
    "https://cdn.simplyprint.io/i/printer_types/elegoo/saturn_4_ultra/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/elegoo/saturn_4_ultra/product_photo_md.png",
  ],
  "elegoo-mars-4-9k": [
    "https://cdn.simplyprint.io/i/printer_types/elegoo/mars_4/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/elegoo/mars_4/product_photo_md.png",
  ],
  "anycubic-photon-mono-m5s": [
    "https://cdn.simplyprint.io/i/printer_types/anycubic/photon_mono_m5s/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/anycubic/photon_mono_m5s/product_photo_md.png",
  ],
  "anycubic-kobra-2": [
    "https://cdn.simplyprint.io/i/printer_types/anycubic/kobra_2/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/anycubic/kobra_2/product_photo_md.png",
  ],
  "snapmaker-a350t": [
    "https://cdn.simplyprint.io/i/printer_types/snapmaker/a350t/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/snapmaker/2_0_a350t/product_photo_lg.png",
  ],
  "ultimaker-sketch-sprint": [
    "https://cdn.simplyprint.io/i/printer_types/makerbot/sketch/product_photo_lg.png",
  ],
  "raise3d-pro3": [
    "https://cdn.simplyprint.io/i/printer_types/raise3d/pro3/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/raise3d/pro3/product_photo_md.png",
  ],
  "bambu-lab-a1-mini-combo": [
    "https://cdn.simplyprint.io/i/printer_types/bambu_lab/a1_mini/product_photo_lg.png",
  ],
  "bambu-lab-x1c-combo": [
    "https://cdn.simplyprint.io/i/printer_types/bambu_lab/x1_carbon/product_photo_lg.png",
  ],
  "prusa-mk4s-kit": [
    "https://cdn.simplyprint.io/i/printer_types/prusa/mk4s/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/prusa/mk4/product_photo_lg.png",
  ],
  "prusa-core-one-kit": [
    "https://cdn.simplyprint.io/i/printer_types/prusa/core_one/product_photo_lg.png",
  ],
  "prusa-xl-2t": [
    "https://cdn.simplyprint.io/i/printer_types/prusa/xl/product_photo_lg.png",
  ],
  "anycubic-kobra-3-max-combo": [
    "https://cdn.simplyprint.io/i/printer_types/anycubic/kobra_3_max/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/anycubic/kobra_3/product_photo_lg.png",
  ],
  "creality-ender-5-max": [
    "https://cdn.simplyprint.io/i/printer_types/creality/ender_5_max/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/creality/ender_5_s1/product_photo_lg.png",
  ],
  "creality-cr-30-belt": [
    "https://cdn.simplyprint.io/i/printer_types/creality/cr_30/product_photo_lg.png",
  ],
  "creality-sermoon-d3": [
    "https://cdn.simplyprint.io/i/printer_types/creality/sermoon_d3/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/creality/sermoon_d3_pro/product_photo_lg.png",
  ],
  "elegoo-orangestorm-giga": [
    "https://cdn.simplyprint.io/i/printer_types/elegoo/orangestorm_giga/product_photo_lg.png",
  ],
  "sovol-sv04-idex": [
    "https://cdn.simplyprint.io/i/printer_types/sovol/sv04/product_photo_lg.png",
  ],
  "ultimaker-s5": [
    "https://cdn.simplyprint.io/i/printer_types/ultimaker/s5/product_photo_lg.png",
  ],
  "markforged-onyx-one": [
    "https://cdn.simplyprint.io/i/printer_types/markforged/onyx_one/product_photo_lg.png",
  ],
  "lulzbot-taz-pro-xt": [
    "https://cdn.simplyprint.io/i/printer_types/lulzbot/taz_pro/product_photo_lg.png",
  ],
  "anycubic-photon-mono-4-ultra": [
    "https://3d.nice-cdn.com/upload/image/product/large/default/anycubic-photon-mono-4-ultra-664720-en.png",
    "https://cdn.simplyprint.io/i/printer_types/anycubic/photon_mono_4_ultra/product_photo_lg.png",
  ],
  "creality-halot-mage-pro": [
    "https://cdn.simplyprint.io/i/printer_types/creality/halot_mage_pro/product_photo_lg.png",
  ],
  "anycubic-photon-m3-max": [
    "https://cdn.simplyprint.io/i/printer_types/anycubic/photon_m3_max/product_photo_lg.png",
  ],
  "phrozen-sonic-mighty-8k": [
    "https://cdn.simplyprint.io/i/printer_types/phrozen/sonic_mighty_8k/product_photo_lg.png",
  ],
  "elegoo-mars-4-dlp": [
    "https://cdn.simplyprint.io/i/printer_types/elegoo/mars_4_dlp/product_photo_lg.png",
  ],
  "formlabs-fuse-1-plus": [
    "https://cdn.simplyprint.io/i/printer_types/formlabs/fuse_1/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/formlabs/fuse_1_plus/product_photo_lg.png",
  ],
  "creality-ender-3-s1-pro": [
    "https://cdn.simplyprint.io/i/printer_types/creality/ender_3_s1_pro/product_photo_lg.png",
  ],
  "creality-k1-max-cfs": [
    "https://cdn.simplyprint.io/i/printer_types/creality/k1_max/product_photo_lg.png",
  ],
  "creality-k2-pro-combo": [
    "https://cdn.simplyprint.io/i/printer_types/creality/k2_plus/product_photo_lg.png",
  ],
  "prusa-mk3-5s": [
    "https://cdn.simplyprint.io/i/printer_types/prusa/mk3s_plus/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/prusa/mk3_5/product_photo_lg.png",
  ],
  "prusa-core-one-l": [
    "https://cdn.simplyprint.io/i/printer_types/prusa/core_one/product_photo_lg.png",
  ],
  "elegoo-neptune-3-pro": [
    "https://cdn.simplyprint.io/i/printer_types/elegoo/neptune_3_pro/product_photo_lg.png",
  ],
  "elegoo-centauri": [
    "https://cdn.simplyprint.io/i/printer_types/elegoo/centauri_carbon/product_photo_lg.png",
  ],
  "elegoo-saturn-2-8k": [
    "https://cdn.simplyprint.io/i/printer_types/elegoo/saturn_2/product_photo_lg.png",
  ],
  "qidi-x-cf-pro": [
    "https://cdn.simplyprint.io/i/printer_types/qidi/x_cf_pro/product_photo_lg.png",
  ],
  "sovol-sv06-plus": [
    "https://cdn.simplyprint.io/i/printer_types/sovol/sv06_plus/product_photo_lg.png",
  ],
  "ratrig-v-core-4-500": [
    "https://cdn.simplyprint.io/i/printer_types/ratrig/v_core_4/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/ratrig/v_core_3/product_photo_lg.png",
  ],
  "voron-2-4-r2-350": [
    "https://cdn.simplyprint.io/i/printer_types/voron/2_4/product_photo_lg.png",
  ],
  "phrozen-sonic-mega-8k-v2": [
    "https://cdn.simplyprint.io/i/printer_types/phrozen/sonic_mega_8k/product_photo_lg.png",
  ],
  "sinterit-lisa-x": [
    "https://cdn.simplyprint.io/i/printer_types/sinterit/lisa_x/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/sinterit/lisa_pro/product_photo_lg.png",
  ],
  "peopoly-phenom-prime": [
    "https://cdn.simplyprint.io/i/printer_types/peopoly/phenom_prime/product_photo_lg.png",
  ],
  "flashforge-adventurer-4-pro": [
    "https://cdn.simplyprint.io/i/printer_types/flashforge/adventurer_4/product_photo_lg.png",
  ],
  "formlabs-form-4b": [
    "https://cdn.simplyprint.io/i/printer_types/formlabs/form_4/product_photo_lg.png",
  ],
  "ultimaker-s3": [
    "https://cdn.simplyprint.io/i/printer_types/ultimaker/s3/product_photo_lg.png",
  ],
  "flsun-sr": [
    "https://cdn.simplyprint.io/i/printer_types/flsun/sr/product_photo_lg.png",
    "https://cdn.simplyprint.io/i/printer_types/flsun/super_racer/product_photo_lg.png",
  ],
  "lulzbot-mini-3": [
    "https://cdn.simplyprint.io/i/printer_types/lulzbot/mini_2/product_photo_lg.png",
  ],
};

async function tryWikipediaOrBrandPage(p: Printer): Promise<string | null> {
  const extraPages: Record<string, string[]> = {
    "bambu-lab-x1-carbon": ["https://bambulab.com/en-us/x1", "https://us.store.bambulab.com/products/x1-carbon"],
    "bambu-lab-x1e": ["https://bambulab.com/en/x1e", "https://www.matterhackers.com/store/l/bambu-lab-x1e-3d-printer/sk/M6C3A92Z"],
    "bambu-lab-p1p": ["https://bambulab.com/en-us/p1", "https://us.store.bambulab.com/products/p1p"],
    "formlabs-form-4": ["https://formlabs.com/3d-printers/form-4/"],
    "formlabs-form-4l": ["https://formlabs.com/3d-printers/form-4l/"],
    "formlabs-form-3-plus": ["https://formlabs.com/3d-printers/form-3/"],
    "flsun-v400": ["https://us.store.flsun3d.com/products/flsun-v400", "https://store.flsun3d.com/products/flsun-v400"],
    "lulzbot-taz-sidekick-747": ["https://www.matterhackers.com/store/l/lulzbot-taz-sidekick-747-3d-printer/sk/MF2G53D1", "https://lulzbot.com/store/printers/lulzbot-taz-sidekick-747"],
    "prusa-sl1s-speed": ["https://www.prusa3d.com/product/original-prusa-sl1s-speed-3d-printer/"],
    "prusa-xl-5t": ["https://www.prusa3d.com/product/original-prusa-xl-assembled-5-toolhead-3d-printer/"],
    "raise3d-e2cf": ["https://shop.raise3d.com/products/raise3d-e2cf-3d-printer", "https://www.raise3d.com/e2cf/"],
    "voron-switchwire": ["https://vorondesign.com/voron_switchwire"],
    "comgrow-t500": ["https://www.comgrow.com/products/comgrow-t500-3d-printer"],
  };
  for (const url of extraPages[p.slug] || []) {
    const img = await tryPageOgImage(url);
    if (img) return img;
  }
  return null;
}

async function tryPageOgImage(pageUrl: string): Promise<string | null> {
  try {
    const res = await fetch(pageUrl, {
      headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml,*/*;q=0.8" },
      signal: AbortSignal.timeout(10000),
      redirect: "follow",
    });
    if (!res.ok) return null;
    const html = await res.text();
    return extractMetaImage(html, pageUrl);
  } catch {
    return null;
  }
}

async function try3DJakeFallback(brand: string, model: string): Promise<string | null> {
  try {
    const q = encodeURIComponent(`${brand} ${model}`);
    const searchUrl = `https://www.3djake.com/search?keyword=${q}`;
    const res = await fetch(searchUrl, {
      headers: { "User-Agent": UA, Accept: "text/html" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    const imgMatch = html.match(/https:\/\/cdn\.3djake\.com\/[^"'\s]+\.(?:jpg|jpeg|png|webp)/i);
    return imgMatch ? imgMatch[0] : null;
  } catch {
    return null;
  }
}

export async function fetchPhotoForPrinter(p: Printer, force = false): Promise<{ slug: string; status: "had" | "ok" | "miss"; source?: string }> {
  const existing = hasExistingPhoto(p.slug);
  if (!force && existing) {
    const ext = path.extname(existing);
    updatePrinterImageUrl(p.slug, `/assets/img/${p.slug}${ext}`);
    return { slug: p.slug, status: "had", source: existing };
  }

  const candidates: Array<{ label: string; fn: () => Promise<string | null>; ref: string }> = [];
  for (const direct of DIRECT_IMAGE_FALLBACKS[p.slug] || []) {
    candidates.push({ label: "direct", fn: async () => direct, ref: direct });
  }
  if (p.storeUrl) {
    candidates.push({ label: "shopify-json", fn: () => tryShopifyProductJson(p.storeUrl), ref: p.storeUrl });
    candidates.push({ label: "og-image", fn: () => tryPageOgImage(p.storeUrl), ref: p.storeUrl });
    candidates.push({
      label: "shopify-suggest",
      fn: () => tryShopifySuggestSearch(p.storeUrl, p.model),
      ref: p.storeUrl,
    });
  }
  candidates.push({
    label: "brand-page",
    fn: () => tryWikipediaOrBrandPage(p),
    ref: p.storeUrl || "https://printrix.local/",
  });
  for (const dist of AUTHORIZED_DISTRIBUTORS) {
    candidates.push({
      label: `dist:${new URL(dist).hostname}`,
      fn: () => tryShopifySuggestSearch(dist, `${p.brand} ${p.model.replace(/\([^)]*\)/g, "").trim()}`),
      ref: dist,
    });
  }
  candidates.push({
    label: "3djake",
    fn: () => try3DJakeFallback(p.brand, p.model),
    ref: "https://www.3djake.com/",
  });

  for (const c of candidates) {
    const imgUrl = await c.fn();
    if (!imgUrl) continue;
    const downloaded = await fetchImageBytes(imgUrl, c.ref);
    if (!downloaded) continue;
    const rawDest = path.join(IMG_DIR, `${p.slug}${downloaded.ext}`);
    const jpgDest = path.join(IMG_DIR, `${p.slug}.jpg`);
    fs.writeFileSync(rawDest, downloaded.buf);
    try {
      await optimizeSingleImage(rawDest, jpgDest);
      updatePrinterImageUrl(p.slug, `/assets/img/${p.slug}.jpg`);
    } catch {
      updatePrinterImageUrl(p.slug, `/assets/img/${p.slug}${downloaded.ext}`);
    }
    return { slug: p.slug, status: "ok", source: `${c.label}: ${imgUrl}` };
  }

  return { slug: p.slug, status: "miss" };
}

async function main() {
  fs.mkdirSync(IMG_DIR, { recursive: true });
  const force = process.argv.includes("--force");
  const printers = getAllPrinters();
  const manifest: Record<string, any> = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf-8"))
    : {};

  const missing: string[] = [];
  let okCount = 0;
  let hadCount = 0;

  // Run with polite concurrency of 8
  const queue = [...printers];
  const workers = Array.from({ length: 8 }, async () => {
    while (queue.length > 0) {
      const p = queue.shift()!;
      const res = await fetchPhotoForPrinter(p, force);
      if (res.status === "had") {
        hadCount++;
      } else if (res.status === "ok") {
        okCount++;
        manifest[p.slug] = { file: `${p.slug}.jpg`, source: res.source, fetchedAt: new Date().toISOString() };
        console.log(`OK    ${p.slug.padEnd(32)} ${res.source?.slice(0, 75)}`);
      } else {
        missing.push(p.slug);
        console.log(`MISS  ${p.slug.padEnd(32)} (${p.brand} ${p.model})`);
      }
    }
  });

  await Promise.all(workers);
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf-8");
  console.log(`\nDone! Had: ${hadCount}, Newly fetched: ${okCount}, Still missing: ${missing.length}`);
  if (missing.length > 0) {
    console.log("MISSING SLUGS:", missing.join(", "));
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

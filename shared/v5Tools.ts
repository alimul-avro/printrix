import type { CountryConfig, FilterState, Printer, UiLanguage } from "./types.js";

// ==================== 1. REAL BINARY + ASCII .STL MESH PARSER ====================
export interface StlAnalysisResult {
  fileName: string;
  triangles: number;
  dimX: number; // mm
  dimY: number; // mm
  dimZ: number; // mm
  volumeCm3: number;
  estFdmGrams: number; // 15% infill + 2 walls heuristic
  estResinMl: number; // hollowed / solid realistic heuristic
  estFdmHours: number;
  overhangPct?: number;
  previewTris?: Array<[number, number, number, number, number, number, number, number, number, boolean]>;
}

export function parseStlArrayBuffer(buffer: ArrayBuffer, fileName: string): StlAnalysisResult {
  const bytes = new Uint8Array(buffer);
  let triangles = 0;
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  let signedVolumeMm3 = 0;
  let overhangCount = 0;
  const rawTris: Array<[number, number, number, number, number, number, number, number, number, boolean]> = [];

  const isBinary = (() => {
    if (buffer.byteLength < 84) return false;
    const view = new DataView(buffer);
    const triCount = view.getUint32(80, true);
    const expectedSize = 84 + triCount * 50;
    if (expectedSize === buffer.byteLength) return true;
    // Check if header starts with "solid " and contains "facet normal"
    const head = new TextDecoder().decode(bytes.slice(0, Math.min(256, bytes.length)));
    return !(head.trimStart().startsWith("solid") && head.includes("facet"));
  })();

  const accumTri = (
    x1: number, y1: number, z1: number,
    x2: number, y2: number, z2: number,
    x3: number, y3: number, z3: number
  ) => {
    if (x1 < minX) minX = x1; if (x1 > maxX) maxX = x1;
    if (y1 < minY) minY = y1; if (y1 > maxY) maxY = y1;
    if (z1 < minZ) minZ = z1; if (z1 > maxZ) maxZ = z1;

    if (x2 < minX) minX = x2; if (x2 > maxX) maxX = x2;
    if (y2 < minY) minY = y2; if (y2 > maxY) maxY = y2;
    if (z2 < minZ) minZ = z2; if (z2 > maxZ) maxZ = z2;

    if (x3 < minX) minX = x3; if (x3 > maxX) maxX = x3;
    if (y3 < minY) minY = y3; if (y3 > maxY) maxY = y3;
    if (z3 < minZ) minZ = z3; if (z3 > maxZ) maxZ = z3;

    // Signed tetrahedron volume (v1 · (v2 × v3)) / 6
    const v321 = x3 * y2 * z1;
    const v231 = x2 * y3 * z1;
    const v312 = x3 * y1 * z2;
    const v132 = x1 * y3 * z2;
    const v213 = x2 * y1 * z3;
    const v123 = x1 * y2 * z3;
    signedVolumeMm3 += (-v321 + v231 + v312 - v132 - v213 + v123) / 6.0;

    // Face normal Z check for >45° downward overhang detection
    const ux = x2 - x1, uy = y2 - y1, uz = z2 - z1;
    const vx = x3 - x1, vy = y3 - y1, vz = z3 - z1;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    const isOverhang = nz / len < -0.707 && Math.min(z1, z2, z3) > minZ + 0.5;
    if (isOverhang) overhangCount++;
    if (rawTris.length < 700 || triangles % 40 === 0) {
      if (rawTris.length < 800) rawTris.push([x1, y1, z1, x2, y2, z2, x3, y3, z3, isOverhang]);
    }
    triangles++;
  };

  if (isBinary) {
    const view = new DataView(buffer);
    const triCount = Math.min(view.getUint32(80, true), Math.floor((buffer.byteLength - 84) / 50));
    let offset = 84;
    for (let i = 0; i < triCount; i++) {
      // Skip 12-byte normal
      const x1 = view.getFloat32(offset + 12, true);
      const y1 = view.getFloat32(offset + 16, true);
      const z1 = view.getFloat32(offset + 20, true);
      const x2 = view.getFloat32(offset + 24, true);
      const y2 = view.getFloat32(offset + 28, true);
      const z2 = view.getFloat32(offset + 32, true);
      const x3 = view.getFloat32(offset + 36, true);
      const y3 = view.getFloat32(offset + 40, true);
      const z3 = view.getFloat32(offset + 44, true);
      accumTri(x1, y1, z1, x2, y2, z2, x3, y3, z3);
      offset += 50;
    }
  } else {
    const text = new TextDecoder().decode(bytes);
    const verts: Array<[number, number, number]> = [];
    const rx = /vertex\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/gi;
    let m: RegExpExecArray | null;
    while ((m = rx.exec(text)) !== null) {
      verts.push([Number(m[1]), Number(m[2]), Number(m[3])]);
      if (verts.length === 3) {
        accumTri(
          verts[0][0], verts[0][1], verts[0][2],
          verts[1][0], verts[1][1], verts[1][2],
          verts[2][0], verts[2][1], verts[2][2]
        );
        verts.length = 0;
      }
    }
  }

  if (triangles === 0 || !Number.isFinite(minX)) {
    throw new Error("Could not read triangles from this STL file. Make sure it is a valid binary or ASCII .stl mesh.");
  }

  const dimX = Math.max(1, Math.round((maxX - minX) * 10) / 10);
  const dimY = Math.max(1, Math.round((maxY - minY) * 10) / 10);
  const dimZ = Math.max(1, Math.round((maxZ - minZ) * 10) / 10);
  const bboxCm3 = (dimX * dimY * dimZ) / 1000;
  const meshCm3 = Math.abs(signedVolumeMm3) / 1000;
  const volumeCm3 = Math.round((meshCm3 > 0.1 && meshCm3 <= bboxCm3 * 1.1 ? meshCm3 : bboxCm3 * 0.35) * 10) / 10;

  // Typical FDM part uses ~32% of solid volume (walls + 15% gyroid infill) × 1.24 g/cm³ PLA density
  const estFdmGrams = Math.max(3, Math.round(volumeCm3 * 0.34 * 1.24));
  const estResinMl = Math.max(4, Math.round(volumeCm3 * 0.65));
  const estFdmHours = Math.max(0.2, Math.round((estFdmGrams / 28) * 10) / 10);
  const overhangPct = Math.round((overhangCount / Math.max(1, triangles)) * 100);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const previewTris = rawTris.map(([x1, y1, z1, x2, y2, z2, x3, y3, z3, oh]) => [
    x1 - cx, y1 - cy, z1 - minZ,
    x2 - cx, y2 - cy, z2 - minZ,
    x3 - cx, y3 - cy, z3 - minZ,
    oh,
  ] as [number, number, number, number, number, number, number, number, number, boolean]);

  return { fileName, triangles, dimX, dimY, dimZ, volumeCm3, estFdmGrams, estResinMl, estFdmHours, overhangPct, previewTris };
}

export const SAMPLE_STL_OBJECTS: StlAnalysisResult[] = [
  { fileName: "iron_helmet_full.stl", triangles: 148200, dimX: 256, dimY: 282, dimZ: 274, volumeCm3: 1420, estFdmGrams: 540, estResinMl: 860, estFdmHours: 19.5, overhangPct: 24 },
  { fileName: "dnd_paladin_28mm.stl", triangles: 96400, dimX: 32, dimY: 32, dimZ: 44, volumeCm3: 14.5, estFdmGrams: 7, estResinMl: 12, estFdmHours: 0.9, overhangPct: 31 },
  { fileName: "gridfinity_4x3_tray.stl", triangles: 12400, dimX: 168, dimY: 126, dimZ: 48, volumeCm3: 240, estFdmGrams: 102, estResinMl: 165, estFdmHours: 3.1, overhangPct: 2 },
  { fileName: "rc_crawler_body.stl", triangles: 84200, dimX: 345, dimY: 195, dimZ: 142, volumeCm3: 780, estFdmGrams: 315, estResinMl: 510, estFdmHours: 11.4, overhangPct: 18 },
];

// ==================== 2. NATURAL-LANGUAGE BUYER QUERY PARSER ====================
export interface ParsedNlResult {
  patch: Partial<FilterState>;
  goalId?: string;
  chips: string[];
}

export function parseNaturalLanguageQuery(raw: string, country: CountryConfig): ParsedNlResult {
  const q = raw.trim().toLowerCase();
  const patch: Partial<FilterState> = {};
  const chips: string[] = [];
  let goalId: string | undefined;

  if (!q) return { patch, chips };

  // Price detection: "under $600", "under 500", "below £400", "< €800", "budget 1000"
  const priceMatch = q.match(/(?:under|below|max|less than|<|budget(?:\s+of)?)\s*(?:[$£€₹¥৳]|ca\$|a\$|s\$|aed\s*)?\s*(\d[\d,]*)/i);
  if (priceMatch) {
    const val = Number(priceMatch[1].replace(/,/g, ""));
    if (Number.isFinite(val) && val >= 50) {
      patch.maxPriceLocal = val;
      chips.push(`Max ${country.symbol}${val.toLocaleString()}`);
    }
  }

  // Technology
  if (/\b(resin|msla|sla|miniature|minis|d&d|warhammer|jewelry|dental)\b/.test(q)) {
    patch.technology = "Resin";
    goalId = "miniatures";
    chips.push("Resin (MSLA/SLA)");
  } else if (/\b(fdm|filament|pla|petg|tpu)\b/.test(q)) {
    patch.technology = "FDM";
    chips.push("Filament (FDM)");
  }

  // Room & Noise
  if (/\b(bedroom|dorm|quiet|silent|apartment|sleep)\b/.test(q)) {
    patch.roomPlace = "bedroom";
    patch.maxNoiseDb = 49;
    chips.push("Quiet / Bedroom Safe (≤49 dB)");
  } else if (/\b(garage|workshop|vent)\b/.test(q)) {
    patch.roomPlace = "garage";
    chips.push("Workshop / Vented");
  }

  // Multi-color
  if (/\b(toolchanger|zero waste|idex|dual nozzle)\b/.test(q)) {
    patch.multiColor = "toolchanger";
    chips.push("Zero-Waste Toolchanger / Dual");
  } else if (/\b(multi[- ]?colou?r|ams|cfs|ace|color|colour|4[- ]?color)\b/.test(q)) {
    patch.multiColor = "yes";
    chips.push("Multi-Color Capable");
  }

  // Enclosure / Engineering plastics
  if (/\b(abs|asa|nylon|carbon|pa-cf|car part|outdoor|engineering|heated chamber)\b/.test(q)) {
    patch.enclosure = "Enclosed";
    patch.heatedChamberOnly = /\b(heated|nylon|pa-cf|pc|carbon)\b/.test(q);
    patch.hardenedNozzleOnly = /\b(carbon|cf|gf|nylon)\b/.test(q);
    goalId = "strong";
    chips.push(patch.heatedChamberOnly ? "Enclosed + Heated Chamber" : "Enclosed Chamber");
  } else if (/\b(enclosed|closed|kid|pet|cat)\b/.test(q)) {
    patch.enclosure = "Enclosed";
    chips.push("Enclosed Box");
  }

  // Big size / Helmets
  const mmMatch = q.match(/(\d{3})\s*mm/);
  if (mmMatch) {
    patch.minBuildMm = Number(mmMatch[1]);
    chips.push(`Build ≥${mmMatch[1]} mm`);
  } else if (/\b(helmet|cosplay|armor|large|huge|big|xl|giant)\b/.test(q)) {
    patch.minBuildMm = 290;
    goalId = "big";
    chips.push("Big Build ≥290 mm (Helmets)");
  }

  // Ease / Beginner / Open Source
  if (/\b(beginner|easy|plug and play|first printer|gift|kid|student)\b/.test(q)) {
    patch.handsOn = "plugplay";
    if (!goalId) goalId = "learning";
    chips.push("Plug & Play Beginner-Friendly");
  } else if (/\b(klipper|open[- ]?source|voron|diy|offline|lan[- ]?only|privacy)\b/.test(q)) {
    patch.openSourceMin = 8;
    patch.lanOnly = /\b(offline|lan|privacy)\b/.test(q);
    goalId = "opensource";
    chips.push("Open-Source / Offline Ready");
  }

  // Business / Deals / Fastest
  if (/\b(etsy|farm|business|sell|profit)\b/.test(q)) {
    goalId = "business";
    chips.push("Print Farm / Business Ranked");
  }
  if (/\b(deal|sale|discount|cheap|budget|value)\b/.test(q)) {
    patch.sortBy = /\b(deal|sale|discount)\b/.test(q) ? "best_deal" : "budget_champ";
    if (/\b(deal|sale|discount)\b/.test(q)) patch.hotDealsOnly = true;
    chips.push(patch.hotDealsOnly ? "🔥 Below List Price" : "💎 Best Budget Ranked");
  } else if (/\b(best|fastest|flagship|raw|benchmark)\b/.test(q)) {
    patch.sortBy = "raw_benchmark";
    chips.push("👑 Spec Score Order");
  }

  return { patch, goalId, chips };
}

// ==================== 3. "UPGRADE MY CURRENT PRINTER" LEGACY BASELINES ====================
export interface LegacyPrinterBaseline {
  id: string;
  name: string;
  year: number;
  tech: "FDM" | "Resin";
  buildMm: number;
  speedMm: number; // mm/s or mm/hr
  rawEst: number;
  painPoints: string;
}

export const LEGACY_PRINTERS: LegacyPrinterBaseline[] = [
  { id: "ender-3-og", name: "Creality Ender-3 / Ender-3 Pro / V2", year: 2019, tech: "FDM", buildMm: 220, speedMm: 60, rawEst: 36, painPoints: "Manual paper bed leveling, slow 60 mm/s, Bowden tube clogs" },
  { id: "prusa-mk3s", name: "Original Prusa i3 MK3S / MK3S+", year: 2020, tech: "FDM", buildMm: 210, speedMm: 100, rawEst: 54, painPoints: "Reliable workhorse, but no Input Shaping high speed or enclosed chamber" },
  { id: "cr10", name: "Creality CR-10 / Sidewinder X2", year: 2020, tech: "FDM", buildMm: 300, speedMm: 75, rawEst: 42, painPoints: "Heavy sling bed causes ringing & slow multi-day helmets" },
  { id: "anycubic-kobra1", name: "Anycubic Kobra / Vyper / Mega S", year: 2021, tech: "FDM", buildMm: 220, speedMm: 90, rawEst: 44, painPoints: "No Wi-Fi app, slower acceleration, open frame only" },
  { id: "bambu-a1-mini-own", name: "Bambu Lab A1 Mini (Upgrading Larger)", year: 2024, tech: "FDM", buildMm: 180, speedMm: 500, rawEst: 66, painPoints: "Love the ease, but outgrew 180mm bed or want enclosed ABS/ASA" },
  { id: "elegoo-mars-3", name: "Elegoo Mars 2 Pro / Mars 3 (4K)", year: 2021, tech: "Resin", buildMm: 143, speedMm: 40, rawEst: 48, painPoints: "Manual 4-bolt leveling, slower lift speed, 35µm XY detail" },
  { id: "anycubic-mono-4k", name: "Anycubic Photon Mono 4K / Saturn S", year: 2022, tech: "Resin", buildMm: 165, speedMm: 50, rawEst: 52, painPoints: "No Wi-Fi, no heated vat, manual leveling & lower resolution" },
];

export function computeUpgradeLeap(oldModel: LegacyPrinterBaseline, target: Printer) {
  const targetSpeed = target.maxSpeed ?? (target.technology === "Resin" ? 85 : 300);
  const speedMultiplier = Math.max(1.0, Math.round((targetSpeed / Math.max(20, oldModel.speedMm)) * 10) / 10);
  const oldVol = Math.pow(oldModel.buildMm, 3) / 1_000_000;
  const newVol = target.buildLitres ?? ((target.buildX ?? 220) * (target.buildY ?? 220) * (target.buildZ ?? 220)) / 1_000_000;
  const volChangePct = Math.round(((newVol - oldVol) / Math.max(0.5, oldVol)) * 100);
  const rawGain = Math.round((target.rawBenchmarkScore - oldModel.rawEst) * 10) / 10;

  const gains: string[] = [];
  if (speedMultiplier >= 2.0) gains.push(`${speedMultiplier}× faster print speed`);
  if (target.autoLeveling) gains.push("Zero manual paper leveling");
  if (target.enclosure === "Enclosed") gains.push("Enclosed box unlocks warp-free ABS/ASA");
  if (target.multiMaterialBool) gains.push("Automatic multi-color printing");
  if (target.heatedChamber) gains.push(target.technology === "Resin" ? "Built-in heated resin vat" : "Active heated chamber");
  if (target.camera) gains.push("Live Wi-Fi camera monitoring");

  return { speedMultiplier, volChangePct, rawGain, gains: gains.slice(0, 4) };
}

// ==================== 4. LIGHTWEIGHT 7-LANGUAGE UI DICTIONARY ====================
export const UI_STRINGS: Record<
  UiLanguage,
  {
    langLabel: string;
    tabs: Record<"discover" | "catalog" | "compare" | "deals" | "brands" | "garage" | "calculators" | "learn" | "software", string>;
    heroTitle: string;
    beginnerMode: string;
    proMode: string;
    quizCta: string;
    nlPlaceholder: string;
  }
> = {
  en: {
    langLabel: "EN",
    tabs: { discover: "Top Picks", catalog: "All Printers", compare: "Compare", deals: "Deals & Gear", brands: "Brands", garage: "My Garage", calculators: "3D & Tools", learn: "3D Printing 101", software: "Apps & Stores" },
    heroTitle: "Find Your Perfect 3D Printer — In Plain Everyday English",
    beginnerMode: "Beginner",
    proMode: "PRO LAB",
    quizCta: "Start 60-Second Matchmaker",
    nlPlaceholder: 'Try: "quiet enclosed multicolor under $600 for bedroom" or "big 300mm cosplay helmet"...',
  },
  es: {
    langLabel: "ES",
    tabs: { discover: "Mejores", catalog: "Catálogo", compare: "Comparar", deals: "Ofertas", brands: "Marcas", garage: "Mi Garaje", calculators: "3D y Tools", learn: "Guía 101", software: "Apps y Tiendas" },
    heroTitle: "Encuentra tu Impresora 3D Perfecta — En Lenguaje Sencillo",
    beginnerMode: "Principiante",
    proMode: "PRO LAB",
    quizCta: "Quiz Rápido (60s)",
    nlPlaceholder: 'Prueba: "quiet enclosed multicolor under $600" o "big 300mm cosplay helmet"...',
  },
  de: {
    langLabel: "DE",
    tabs: { discover: "Top-Auswahl", catalog: "Alle Drucker", compare: "Vergleich", deals: "Angebote", brands: "Marken", garage: "Werkstatt", calculators: "3D & Tools", learn: "3D-Druck 101", software: "Apps & Shops" },
    heroTitle: "Finde deinen perfekten 3D-Drucker — Klar & Verständlich",
    beginnerMode: "Einsteiger",
    proMode: "PRO LAB",
    quizCta: "60-Sekunden-Berater",
    nlPlaceholder: 'Teste: "quiet enclosed multicolor under €600" oder "300mm cosplay helmet"...',
  },
  fr: {
    langLabel: "FR",
    tabs: { discover: "Sélection", catalog: "Imprimantes", compare: "Comparer", deals: "Promos", brands: "Marques", garage: "Atelier", calculators: "3D & Outils", learn: "Guide 101", software: "Apps & Boutiques" },
    heroTitle: "Trouvez votre Imprimante 3D Idéale — Expliquée Simplement",
    beginnerMode: "Débutant",
    proMode: "PRO LAB",
    quizCta: "Quiz Express (60s)",
    nlPlaceholder: 'Essayez : "quiet enclosed multicolor under €600" ou "resin d&d minis"...',
  },
  bn: {
    langLabel: "বাংলা",
    tabs: { discover: "সেরা পছন্দ", catalog: "সব প্রিন্টার", compare: "তুলনা", deals: "অফার ও গিয়ার", brands: "ব্র্যান্ড", garage: "আমার গ্যারেজ", calculators: "3D ও টুলস", learn: "শিক্ষা ১০১", software: "অ্যাপ ও শপ" },
    heroTitle: "আপনার সেরা 3D প্রিন্টার খুঁজুন — একদম সহজ ভাষায়",
    beginnerMode: "সহজ ভিউ",
    proMode: "প্রো ল্যাব",
    quizCta: "৬০ সেকেন্ডের কুইজ",
    nlPlaceholder: 'লিখুন: "quiet bedroom multicolor under 70000" বা "resin miniatures"...',
  },
  pt: {
    langLabel: "PT",
    tabs: { discover: "Destaques", catalog: "Catálogo", compare: "Comparar", deals: "Ofertas", brands: "Marcas", garage: "Garagem", calculators: "3D & Calc", learn: "Guia 101", software: "Apps e Lojas" },
    heroTitle: "Encontre sua Impressora 3D Perfeita — Em Linguagem Simples",
    beginnerMode: "Iniciante",
    proMode: "PRO LAB",
    quizCta: "Quiz Rápido (60s)",
    nlPlaceholder: 'Ex: "quiet enclosed multicolor under $600" ou "resin miniatures"...',
  },
  ja: {
    langLabel: "日本語",
    tabs: { discover: "おすすめ", catalog: "全機種", compare: "比較", deals: "セール", brands: "ブランド", garage: "ガレージ", calculators: "3D計算", learn: "入門101", software: "アプリ" },
    heroTitle: "あなたに最適な3Dプリンターをわかりやすく比較",
    beginnerMode: "初心者",
    proMode: "PRO LAB",
    quizCta: "60秒診断",
    nlPlaceholder: '例: "quiet enclosed multicolor under $600" または "resin miniatures"...',
  },
};

import type { CountryConfig, Printer, Technology } from "./types.js";
import { formatMoney } from "./regions.js";

export interface FilamentCatalogItem {
  id: string;
  brand: string;
  name: string;
  materialCode: string;
  technology: Technology;
  priceUsdPerUnit: number; // per 1kg spool or 1L bottle
  nozzleMinC: number;
  bedMinC: number;
  needsEnclosure: boolean;
  needsHeatedChamber: boolean;
  needsHardenedNozzle: boolean;
  dryingTempC: number;
  difficulty: "Beginner" | "Intermediate" | "Pro";
  bestFor: string;
  plainTip: string;
}

export const FILAMENT_CATALOG: FilamentCatalogItem[] = [
  // Everyday Beginner PLA
  { id: "bambu-pla-basic", brand: "Bambu Lab", name: "PLA Basic (RFID Spool)", materialCode: "PLA", technology: "FDM", priceUsdPerUnit: 20, nozzleMinC: 200, bedMinC: 55, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 50, difficulty: "Beginner", bestFor: "Toys, desk trays, prototypes, AMS auto-detection", plainTip: "Easiest starter plastic — almost zero odor and sticks cleanly to PEI." },
  { id: "polymaker-polylite-pla", brand: "Polymaker", name: "PolyLite PLA Pro", materialCode: "PLA", technology: "FDM", priceUsdPerUnit: 24, nozzleMinC: 205, bedMinC: 55, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 50, difficulty: "Beginner", bestFor: "Tough cosplay helmets, tools, impact-resistant gifts", plainTip: "Twice the impact toughness of cheap PLA while still printing effortlessly." },
  { id: "esun-pla-plus", brand: "eSUN", name: "PLA+ (High-Speed)", materialCode: "PLA", technology: "FDM", priceUsdPerUnit: 17, nozzleMinC: 210, bedMinC: 60, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 50, difficulty: "Beginner", bestFor: "Budget batch prints, Gridfinity, Etsy products", plainTip: "Widely stocked worldwide and melts fast enough for 300+ mm/s printers." },
  { id: "sunlu-pla-matte", brand: "SUNLU", name: "High-Speed Matte PLA", materialCode: "PLA", technology: "FDM", priceUsdPerUnit: 15, nozzleMinC: 205, bedMinC: 55, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 50, difficulty: "Beginner", bestFor: "Plant pots, modern decor, hiding layer lines", plainTip: "Matte texture visually hides 0.2mm layer lines so prints look store-bought." },
  { id: "prusament-pla", brand: "Prusament", name: "Galaxy Black PLA", materialCode: "PLA", technology: "FDM", priceUsdPerUnit: 30, nozzleMinC: 210, bedMinC: 60, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 50, difficulty: "Beginner", bestFor: "Showpiece functional parts with ultra-tight ±0.02mm tolerance", plainTip: "Subtle sparkle hides seams completely — legendary spool winding." },
  { id: "elegoo-rapid-pla-plus", brand: "Elegoo", name: "Rapid PLA+ 1 kg", materialCode: "PLA", technology: "FDM", priceUsdPerUnit: 14, nozzleMinC: 205, bedMinC: 60, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 50, difficulty: "Beginner", bestFor: "Lowest-cost bulk learning & print farms", plainTip: "Super affordable cardboard spool — tape rim edges before loading into AMS." },
  { id: "amolen-silk-pla", brand: "AMOLEN", name: "Dual-Color Silk PLA", materialCode: "PLA", technology: "FDM", priceUsdPerUnit: 26, nozzleMinC: 215, bedMinC: 60, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 50, difficulty: "Beginner", bestFor: "Articulated dragons, vases, shiny metallic gifts", plainTip: "Print outer walls slowly (~60 mm/s) for maximum mirror-like sheen." },

  // Everyday Durable PETG & TPU
  { id: "bambu-petg-hf", brand: "Bambu Lab", name: "PETG HF (High-Flow)", materialCode: "PETG", technology: "FDM", priceUsdPerUnit: 20, nozzleMinC: 240, bedMinC: 70, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 65, difficulty: "Beginner", bestFor: "Water-resistant brackets, kitchen clips, garden parts", plainTip: "Dry before printing for glossy, spiderweb-free waterproof strength." },
  { id: "prusament-petg", brand: "Prusament", name: "PETG Signal Orange", materialCode: "PETG", technology: "FDM", priceUsdPerUnit: 30, nozzleMinC: 245, bedMinC: 80, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 65, difficulty: "Beginner", bestFor: "3D printer upgrade parts, mechanical mounts", plainTip: "Use textured PEI (never bare smooth glass without glue!) so PETG pops off cleanly." },
  { id: "polymaker-petg-cf", brand: "Polymaker", name: "Fiberon PETG-rCF08", materialCode: "PETG-CF", technology: "FDM", priceUsdPerUnit: 35, nozzleMinC: 255, bedMinC: 75, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: true, dryingTempC: 65, difficulty: "Intermediate", bestFor: "Stiff matte drone arms, camera rigs without enclosure", plainTip: "Requires a hardened steel nozzle — brass nozzles wear out in 1 spool!" },
  { id: "esun-tpu-95a", brand: "eSUN", name: "eTPU-95A Flexible", materialCode: "TPU", technology: "FDM", priceUsdPerUnit: 22, nozzleMinC: 225, bedMinC: 50, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 55, difficulty: "Intermediate", bestFor: "Shockproof phone cases, FPV bumpers, vibration feet", plainTip: "Bypass regular AMS tubes — feed TPU directly from the rear external spool!" },
  { id: "ninjatek-ninjaflex", brand: "NinjaTek", name: "NinjaFlex 85A Ultra-Soft", materialCode: "TPU", technology: "FDM", priceUsdPerUnit: 55, nozzleMinC: 230, bedMinC: 45, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 55, difficulty: "Pro", bestFor: "Rubbery gaskets, watch bands, soft RC tires", plainTip: "Needs a short Direct Drive extruder and slow 25–35 mm/s print speeds." },

  // Outdoor & Engineering FDM (ABS, ASA, PC, Nylon CF)
  { id: "polymaker-asa", brand: "Polymaker", name: "PolyLite ASA (UV-Proof)", materialCode: "ASA", technology: "FDM", priceUsdPerUnit: 28, nozzleMinC: 255, bedMinC: 100, needsEnclosure: true, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 70, difficulty: "Intermediate", bestFor: "Car dashboard mounts, outdoor mailbox & solar brackets", plainTip: "Like LEGO plastic with built-in UV sunscreen — vent fumes outside." },
  { id: "sunlu-abs", brand: "SUNLU", name: "Easy ABS Filament", materialCode: "ABS", technology: "FDM", priceUsdPerUnit: 17, nozzleMinC: 250, bedMinC: 100, needsEnclosure: true, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 70, difficulty: "Intermediate", bestFor: "Voron printer parts, heat-resistant housings", plainTip: "Preheat enclosed bed 15 min so corners stay dead-flat with zero warp." },
  { id: "bambu-abs-gf", brand: "Bambu Lab", name: "ABS-GF (Glass Fiber)", materialCode: "ABS", technology: "FDM", priceUsdPerUnit: 28, nozzleMinC: 260, bedMinC: 100, needsEnclosure: true, needsHeatedChamber: false, needsHardenedNozzle: true, dryingTempC: 75, difficulty: "Intermediate", bestFor: "Rigid enclosures & fixtures with lower warp than raw ABS", plainTip: "Glass fibers drastically reduce warping — just make sure you use hardened steel." },
  { id: "polymaker-pc", brand: "Polymaker", name: "PolyMax PC (Polycarbonate)", materialCode: "PC", technology: "FDM", priceUsdPerUnit: 38, nozzleMinC: 270, bedMinC: 105, needsEnclosure: true, needsHeatedChamber: true, needsHardenedNozzle: false, dryingTempC: 80, difficulty: "Pro", bestFor: "Ultra-tough bulletproof-grade gears & hot-engine brackets", plainTip: "Loves a 55–65°C active heated chamber to prevent tall parts from cracking." },
  { id: "bambu-paht-cf", brand: "Bambu Lab", name: "PAHT-CF (High-Temp Carbon Nylon)", materialCode: "PA-CF", technology: "FDM", priceUsdPerUnit: 95, nozzleMinC: 290, bedMinC: 100, needsEnclosure: true, needsHeatedChamber: true, needsHardenedNozzle: true, dryingTempC: 80, difficulty: "Pro", bestFor: "Aluminum-replacing functional brackets & industrial jigs (190°C heat!)", plainTip: "Must be bone-dry (80°C for 8 hrs) and printed with a 0.4/0.6mm hardened nozzle." },
  { id: "siraya-paht-cf", brand: "Siraya Tech", name: "Fibreheart PAHT-CF", materialCode: "PA-CF", technology: "FDM", priceUsdPerUnit: 68, nozzleMinC: 290, bedMinC: 95, needsEnclosure: true, needsHeatedChamber: false, needsHardenedNozzle: true, dryingTempC: 80, difficulty: "Pro", bestFor: "High-stiffness robotics arms & functional workshop tools", plainTip: "Easier bed adhesion than standard PA6 Nylon; dry thoroughly before use." },
  { id: "polymaker-pa6-cf", brand: "Polymaker", name: "Fiberon PA6-CF20", materialCode: "PA-CF", technology: "FDM", priceUsdPerUnit: 62, nozzleMinC: 295, bedMinC: 95, needsEnclosure: true, needsHeatedChamber: true, needsHardenedNozzle: true, dryingTempC: 85, difficulty: "Pro", bestFor: "Extreme stiffness automotive & aerospace prototyping", plainTip: "Annealing in an oven at 90°C for 6 hrs unlocks insane heat resistance." },
  { id: "bambu-pla-glow", brand: "Bambu Lab", name: "PLA Glow-in-the-Dark", materialCode: "PLA", technology: "FDM", priceUsdPerUnit: 25, nozzleMinC: 210, bedMinC: 55, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: true, dryingTempC: 50, difficulty: "Beginner", bestFor: "Kids room stars, Halloween masks, glowing keychains", plainTip: "Surprise beginner trap: glow pigment acts like sandpaper — use a hardened nozzle!" },

  // Resin (MSLA / SLA)
  { id: "elegoo-abs-like-3", brand: "Elegoo", name: "ABS-Like Resin 3.0", materialCode: "ABS-Like Resin", technology: "Resin", priceUsdPerUnit: 22, nozzleMinC: 0, bedMinC: 0, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 25, difficulty: "Beginner", bestFor: "D&D & Warhammer minis with bendable swords that won't snap", plainTip: "Our #1 beginner resin pick — way tougher than brittle standard resin." },
  { id: "siraya-fast-navy", brand: "Siraya Tech", name: "Fast ABS-Like Navy Grey", materialCode: "ABS-Like Resin", technology: "Resin", priceUsdPerUnit: 33, nozzleMinC: 0, bedMinC: 0, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 25, difficulty: "Beginner", bestFor: "Ultra-crisp miniature photography & pro studio busts", plainTip: "Rich dark grey matte finish reveals every micro-sculpt detail cleanly." },
  { id: "anycubic-water-wash", brand: "Anycubic", name: "Water-Washable Resin+", materialCode: "Water-Wash Resin", technology: "Resin", priceUsdPerUnit: 24, nozzleMinC: 0, bedMinC: 0, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 25, difficulty: "Beginner", bestFor: "Skipping 99% IPA fumes (never pour rinse water down sink!)", plainTip: "Still toxic before UV curing — cure wash water in sunlight before disposal." },
  { id: "elegoo-8k-standard", brand: "Elegoo", name: "8K Standard Photopolymer", materialCode: "Standard Resin", technology: "Resin", priceUsdPerUnit: 25, nozzleMinC: 0, bedMinC: 0, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 25, difficulty: "Beginner", bestFor: "Display collector statues & anime figures", plainTip: "Razor-sharp edges, though brittle if dropped on tile floors." },
  { id: "siraya-blu-tough", brand: "Siraya Tech", name: "Blu Tough Engineering Resin", materialCode: "Tough Resin", technology: "Resin", priceUsdPerUnit: 46, nozzleMinC: 0, bedMinC: 0, needsEnclosure: false, needsHeatedChamber: true, needsHardenedNozzle: false, dryingTempC: 30, difficulty: "Intermediate", bestFor: "Functional snap-fit mechanical resin parts & fixtures", plainTip: "Thick honey-like viscosity — prints dramatically better with a heated 30°C vat!" },
  { id: "siraya-tenacious", brand: "Siraya Tech", name: "Tenacious Flexible Resin", materialCode: "Flexible Resin", technology: "Resin", priceUsdPerUnit: 58, nozzleMinC: 0, bedMinC: 0, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 28, difficulty: "Intermediate", bestFor: "Mixing 15% into normal resin for unbreakable tabletop minis", plainTip: "Secret miniature painter hack: mix 15% Tenacious + 85% Fast Grey!" },
  { id: "phrozen-castable-wax", brand: "Phrozen", name: "Castable Wax-Like Jewelry Resin", materialCode: "Castable Resin", technology: "Resin", priceUsdPerUnit: 98, nozzleMinC: 0, bedMinC: 0, needsEnclosure: false, needsHeatedChamber: false, needsHardenedNozzle: false, dryingTempC: 25, difficulty: "Pro", bestFor: "Lost-wax gold & silver ring investment casting", plainTip: "Clean zero-ash burnout for jewelers — requires strict UV cure timing." },
  { id: "formlabs-tough-2000", brand: "Formlabs", name: "Tough 2000 Resin Cartridge", materialCode: "Engineering Resin", technology: "Resin", priceUsdPerUnit: 175, nozzleMinC: 0, bedMinC: 0, needsEnclosure: false, needsHeatedChamber: true, needsHardenedNozzle: false, dryingTempC: 30, difficulty: "Pro", bestFor: "Formlabs industrial enclosures, clips & production jigs", plainTip: "Proprietary Formlabs cartridge — engineered specifically for Form 3/4/4L." },
];

export interface CompatibilityResult {
  status: "perfect" | "needs_upgrade" | "incompatible";
  badge: string;
  reason: string;
  requirements: string[];
}

export function checkFilamentCompatibility(printer: Printer, mat: FilamentCatalogItem): CompatibilityResult {
  if (printer.technology !== mat.technology) {
    return {
      status: "incompatible",
      badge: "Wrong Printer Type",
      reason: `${mat.name} is for ${mat.technology} printers, while ${printer.brand} ${printer.model} is a ${printer.technology} machine.`,
      requirements: [`Switch to a ${mat.technology} printer`],
    };
  }

  if (mat.id === "formlabs-tough-2000" && printer.brand !== "Formlabs") {
    return {
      status: "incompatible",
      badge: "Formlabs Only",
      reason: "Uses a proprietary Formlabs cartridge system incompatible with open-vat MSLA printers.",
      requirements: ["Use Siraya Tech Blu Tough or Elegoo ABS-Like instead"],
    };
  }

  const blockers: string[] = [];
  const warnings: string[] = [];

  if (mat.technology === "FDM") {
    const hotend = printer.hotendMax ?? 260;
    const bed = printer.bedMax ?? 80;
    if (hotend < mat.nozzleMinC) {
      blockers.push(`Needs ${mat.nozzleMinC}°C hotend (printer max is ${hotend}°C)`);
    }
    if (bed < mat.bedMinC - 5) {
      blockers.push(`Needs ${mat.bedMinC}°C bed (printer max is ${bed}°C)`);
    }
    if (mat.needsEnclosure && printer.enclosure !== "Enclosed") {
      if (mat.needsHeatedChamber) blockers.push("Requires an enclosed chamber to prevent severe cracking/warping");
      else warnings.push("Open frame — add a $50 pop-up enclosure tent to stop corners warping");
    }
    if (mat.needsHeatedChamber && !printer.heatedChamber && printer.enclosure === "Enclosed") {
      warnings.push("No active chamber heater — preheat bed at 100°C for 15–20 min before printing");
    }
    if (mat.needsHardenedNozzle && !printer.hardenedNozzle) {
      warnings.push("Swap to a ~$15 Hardened Steel Nozzle (abrasive fibers eat brass nozzles fast)");
    }
  } else {
    if (mat.needsHeatedChamber && !printer.heatedChamber) {
      warnings.push("No built-in vat heater — warm room to 25°C+ or add a small vat heater band");
    }
  }

  if (blockers.length > 0) {
    return {
      status: "incompatible",
      badge: "Not Compatible",
      reason: blockers.join(" · "),
      requirements: blockers,
    };
  }
  if (warnings.length > 0) {
    return {
      status: "needs_upgrade",
      badge: "Works With Minor Upgrade",
      reason: warnings.join(" · "),
      requirements: warnings,
    };
  }
  return {
    status: "perfect",
    badge: "Ready Out of the Box",
    reason: `${printer.brand} ${printer.model} meets every thermal, nozzle, and chamber requirement for ${mat.name}!`,
    requirements: [`Dry/warm to ${mat.dryingTempC}°C for best results`],
  };
}

export interface WashCureStation {
  id: string;
  brand: string;
  name: string;
  maxX: number;
  maxY: number;
  maxZ: number;
  priceUsd: number;
  url: string;
  note: string;
}

export const WASH_CURE_STATIONS: WashCureStation[] = [
  { id: "mercury-plus-v3", brand: "Elegoo", name: "Mercury Plus V3.0 (7.5L)", maxX: 230, maxY: 135, maxZ: 260, priceUsd: 129, url: "https://us.elegoo.com/", note: "Fits Mars & Saturn 10-inch plates directly on basket mount" },
  { id: "anycubic-wc3-plus", brand: "Anycubic", name: "Wash & Cure 3 Plus", maxX: 228, maxY: 128, maxZ: 260, priceUsd: 139, url: "https://store.anycubic.com/", note: "Gooseneck UV spot light cures deep hollows cleanly" },
  { id: "anycubic-wc-max", brand: "Anycubic", name: "Wash & Cure Max (14.9L)", maxX: 300, maxY: 165, maxZ: 300, priceUsd: 299, url: "https://store.anycubic.com/", note: "Automated spray-wash saves 50% IPA — fits huge 13–14 inch resin plates" },
  { id: "elegoo-mercury-xs", brand: "Elegoo", name: "Mercury XS Bundle (Dual Station)", maxX: 215, maxY: 125, maxZ: 250, priceUsd: 169, url: "https://us.elegoo.com/", note: "Separate wash & cure units so you can wash batch 2 while curing batch 1" },
  { id: "form-wash-cure", brand: "Formlabs", name: "Form Wash (2nd Gen) + Form Cure", maxX: 205, maxY: 145, maxZ: 210, priceUsd: 1498, url: "https://formlabs.com/", note: "Pro heated UV curing + automated lift basket for Form 4" },
];

export function matchWashCureStations(printer: Printer): WashCureStation[] {
  if (printer.technology !== "Resin") return [];
  const px = printer.buildX ?? 150;
  const py = printer.buildY ?? 90;
  return WASH_CURE_STATIONS.filter((st) => st.maxX >= px - 8 && st.maxY >= py - 8);
}

export interface StarterCartItem {
  name: string;
  why: string;
  costLocal: number;
  formatted: string;
  essential: boolean;
}

export function buildStarterCart(printer: Printer, printerPriceLocal: number | null, country: CountryConfig): {
  items: StarterCartItem[];
  dayOneTotal: string;
  ninetyDayTotal: string;
} {
  const fx = country.fxRate;
  const items: StarterCartItem[] = [];

  if (printer.technology === "Resin") {
    const resinBottle = Math.round(country.resinLiterCost * 2);
    const wc = Math.round(135 * fx);
    const safety = Math.round(45 * fx);
    const fep = Math.round(25 * fx);
    items.push(
      { name: "2× 1 L ABS-Like Resin Bottles", why: "Tougher than standard resin so miniature swords don't snap", costLocal: resinBottle, formatted: formatMoney(resinBottle, country), essential: true },
      { name: "Wash & Cure UV Station", why: "Cleans wet resin & hardens parts in 3 min with zero sun waiting", costLocal: wc, formatted: formatMoney(wc, country), essential: true },
      { name: "99% IPA + Nitrile Gloves + Silicone Mat", why: "Mandatory skin & workspace safety kit", costLocal: safety, formatted: formatMoney(safety, country), essential: true },
      { name: "Spare Release Film (ACF/nFEP Pack)", why: "Recommended 90-day wear spare so a puncture doesn't stop printing", costLocal: fep, formatted: formatMoney(fep, country), essential: false }
    );
  } else {
    const spools2 = Math.round(country.filamentKgCost * 2);
    const spoolsExtra = Math.round(country.filamentKgCost * 2);
    const dryer = Math.round(48 * fx);
    const nozzle = Math.round((printer.hardenedNozzle ? 18 : 25) * fx);
    items.push(
      { name: "2× 1 kg Starter PLA / PETG Spools", why: "Enough plastic for ~25–40 toys, trays, or organizers", costLocal: spools2, formatted: formatMoney(spools2, country), essential: true },
      { name: "Spare 0.4 mm Hardened Nozzle + Cutters", why: "Backup nozzle + clean flush support cutters", costLocal: nozzle, formatted: formatMoney(nozzle, country), essential: true },
      { name: "Active Filament Dryer Box", why: "Eliminates humid stringing & brittle PETG/TPU spools", costLocal: dryer, formatted: formatMoney(dryer, country), essential: false },
      { name: "Extra 2 kg Spools (Months 2–3)", why: "Typical hobby consumption over first 90 days", costLocal: spoolsExtra, formatted: formatMoney(spoolsExtra, country), essential: false }
    );
  }

  const base = printerPriceLocal ?? 0;
  const dayOneExtras = items.filter((i) => i.essential).reduce((a, b) => a + b.costLocal, 0);
  const allExtras = items.reduce((a, b) => a + b.costLocal, 0);

  return {
    items,
    dayOneTotal: printerPriceLocal != null ? formatMoney(base + dayOneExtras, country) : formatMoney(dayOneExtras, country),
    ninetyDayTotal: printerPriceLocal != null ? formatMoney(base + allExtras, country) : formatMoney(allExtras, country),
  };
}

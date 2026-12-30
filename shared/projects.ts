import type { CountryConfig, DealSummary, FilterState, PriceHistoryPoint, Printer } from "./types.js";
import { resolveRegionalPrice } from "./regions.js";

export interface ProjectIdea {
  id: string;
  title: string;
  emoji: string;
  subtitle: string;
  recommendedMaterial: string;
  estMaterialGrams: number;
  tech: "FDM" | "Resin";
  filterPatch: Partial<FilterState>;
  goalId: string;
}

export const PROJECT_IDEAS: ProjectIdea[] = [
  {
    id: "cosplay-helmet",
    title: "Cosplay Helmets",
    emoji: "🪖",
    subtitle: "Full adult helmets in 1 solid piece (300mm+)",
    recommendedMaterial: "PLA+ / PETG",
    estMaterialGrams: 520,
    tech: "FDM",
    goalId: "big",
    filterPatch: { technology: "FDM", minBuildMm: 290, enclosure: "any", multiColor: "any" },
  },
  {
    id: "tabletop-minis",
    title: "D&D & Tabletop Minis",
    emoji: "🐉",
    subtitle: "Razor-sharp 28mm figures & smooth busts",
    recommendedMaterial: "ABS-Like Resin",
    estMaterialGrams: 35,
    tech: "Resin",
    goalId: "miniatures",
    filterPatch: { technology: "Resin", minBuildMm: 0, roomPlace: "any" },
  },
  {
    id: "gridfinity-desk",
    title: "Gridfinity Organizers",
    emoji: "🗂️",
    subtitle: "Custom drawer bins, tool trays & cable boxes",
    recommendedMaterial: "PLA / PETG",
    estMaterialGrams: 110,
    tech: "FDM",
    goalId: "all_round",
    filterPatch: { technology: "FDM", minBuildMm: 220 },
  },
  {
    id: "multicolor-gifts",
    title: "Multi-Color Keychains",
    emoji: "🎨",
    subtitle: "Colorful logos, toys & signs with zero painting",
    recommendedMaterial: "4-Color PLA",
    estMaterialGrams: 28,
    tech: "FDM",
    goalId: "learning",
    filterPatch: { technology: "FDM", multiColor: "yes" },
  },
  {
    id: "car-bike-parts",
    title: "Car & Outdoor Parts",
    emoji: "🚗",
    subtitle: "Sunproof brackets that won't melt in summer",
    recommendedMaterial: "ASA / ABS / PA-CF",
    estMaterialGrams: 95,
    tech: "FDM",
    goalId: "strong",
    filterPatch: { technology: "FDM", enclosure: "Enclosed", minHotendC: 300 },
  },
  {
    id: "phone-cases",
    title: "Flexible Phone Cases",
    emoji: "📱",
    subtitle: "Bouncy shockproof grips & watch bands",
    recommendedMaterial: "Flexible TPU",
    estMaterialGrams: 42,
    tech: "FDM",
    goalId: "all_round",
    filterPatch: { technology: "FDM", material: "TPU" },
  },
  {
    id: "jewelry-masters",
    title: "Jewelry & Rings",
    emoji: "💍",
    subtitle: "Castable wax-resin rings & fine masters",
    recommendedMaterial: "Castable Resin",
    estMaterialGrams: 15,
    tech: "Resin",
    goalId: "miniatures",
    filterPatch: { technology: "Resin" },
  },
  {
    id: "articulated-toys",
    title: "Articulated Dragons",
    emoji: "🦖",
    subtitle: "Print-in-place flexi toys & classroom gifts",
    recommendedMaterial: "Silk / Matte PLA",
    estMaterialGrams: 90,
    tech: "FDM",
    goalId: "learning",
    filterPatch: { technology: "FDM", handsOn: "plugplay" },
  },
  {
    id: "planters-decor",
    title: "Modern Plant Pots",
    emoji: "🪴",
    subtitle: "Watertight geometric planters & spiral vases",
    recommendedMaterial: "PETG / Matte PLA",
    estMaterialGrams: 180,
    tech: "FDM",
    goalId: "compact",
    filterPatch: { technology: "FDM", minBuildMm: 220 },
  },
  {
    id: "board-games",
    title: "Board Game Inserts",
    emoji: "🎲",
    subtitle: "Fast custom card & token box organizers",
    recommendedMaterial: "PLA",
    estMaterialGrams: 240,
    tech: "FDM",
    goalId: "all_round",
    filterPatch: { technology: "FDM", minBuildMm: 240 },
  },
  {
    id: "drone-frames",
    title: "FPV Drone Parts",
    emoji: "🚁",
    subtitle: "Stiff carbon-fiber mounts & TPU bumpers",
    recommendedMaterial: "PA-CF / PETG-CF",
    estMaterialGrams: 65,
    tech: "FDM",
    goalId: "strong",
    filterPatch: { technology: "FDM", hardenedNozzleOnly: true, enclosure: "Enclosed" },
  },
  {
    id: "etsy-business",
    title: "Etsy Print Shop",
    emoji: "🏪",
    subtitle: "Fast, ultra-reliable profit workhorses",
    recommendedMaterial: "PLA / PETG",
    estMaterialGrams: 120,
    tech: "FDM",
    goalId: "business",
    filterPatch: { technology: "FDM", sortBy: "match" },
  },
];

export interface AwardCollection {
  id: string;
  title: string;
  badge: string;
  tagline: string;
  matchFn: (p: Printer) => boolean;
  rankFn: (p: Printer) => number;
  applyFilters: (country: CountryConfig) => { goal: string; patch: Partial<FilterState> };
}

export const AWARD_COLLECTIONS: AwardCollection[] = [
  {
    id: "under-300",
    title: "Best Under $300",
    badge: "BUDGET",
    tagline: "Highest-scoring entry printers that punch way above their price",
    matchFn: (p) => !p.isUpcoming && p.priceUsd != null && p.priceUsd <= 310,
    rankFn: (p) => p.budgetScore,
    applyFilters: (c) => ({
      goal: "value",
      patch: { maxPriceLocal: Math.round(310 * c.fxRate * c.taxMultiplier), sortBy: "budget_champ" },
    }),
  },
  {
    id: "best-multicolor",
    title: "Best Multi-Color",
    badge: "COLOR",
    tagline: "AMS, CFS, ACE & zero-waste Toolchangers for colorful prints",
    matchFn: (p) => !p.isUpcoming && p.multiMaterialBool,
    rankFn: (p) => p.rawBenchmarkScore,
    applyFilters: () => ({ goal: "all_round", patch: { technology: "FDM", multiColor: "yes", sortBy: "raw_benchmark" } }),
  },
  {
    id: "quiet-bedroom",
    title: "Best Quiet Bedroom",
    badge: "QUIET",
    tagline: "Low noise (≤48 dB) & clean indoor PLA/PETG operation",
    matchFn: (p) => !p.isUpcoming && p.technology === "FDM" && p.noiseDb != null && p.noiseDb <= 48,
    rankFn: (p) => p.scores.ease * 5 + p.scores.compact * 3 + p.rawBenchmarkScore * 0.4,
    applyFilters: () => ({ goal: "compact", patch: { technology: "FDM", roomPlace: "bedroom", maxNoiseDb: 48 } }),
  },
  {
    id: "resin-minis",
    title: "Best Resin Minis",
    badge: "RESIN",
    tagline: "14K–16K & laser resin champions for invisible layer lines",
    matchFn: (p) => !p.isUpcoming && p.technology === "Resin",
    rankFn: (p) => p.rawBenchmarkScore,
    applyFilters: () => ({ goal: "miniatures", patch: { technology: "Resin", sortBy: "raw_benchmark" } }),
  },
  {
    id: "big-cosplay",
    title: "Best Cosplay 300mm+",
    badge: "XL BED",
    tagline: "Full adult helmets & props printed in one solid piece",
    matchFn: (p) => !p.isUpcoming && p.technology === "FDM" && (p.buildX ?? 0) >= 300 && (p.buildY ?? 0) >= 300,
    rankFn: (p) => p.rawBenchmarkScore,
    applyFilters: () => ({ goal: "big", patch: { technology: "FDM", minBuildMm: 300, sortBy: "raw_benchmark" } }),
  },
  {
    id: "open-klipper",
    title: "Best Open-Source",
    badge: "OPEN OS",
    tagline: "Klipper & open hardware — zero cloud lock-in, fix forever",
    matchFn: (p) => !p.isUpcoming && p.scores.open >= 8.5,
    rankFn: (p) => p.scores.open * 5 + p.rawBenchmarkScore * 0.6,
    applyFilters: () => ({ goal: "opensource", patch: { openSourceMin: 8.5, sortBy: "match" } }),
  },
  {
    id: "print-farm",
    title: "Best Print Farm",
    badge: "PROFIT",
    tagline: "Fast, reliable workhorses for Etsy & commercial batches",
    matchFn: (p) => !p.isUpcoming && p.scores.business >= 8.8 && (p.priceUsd ?? 9999) <= 2600,
    rankFn: (p) => p.scores.business * 6 + p.rawBenchmarkScore * 0.5,
    applyFilters: () => ({ goal: "business", patch: { sortBy: "match" } }),
  },
  {
    id: "carbon-abs",
    title: "Best ABS & Carbon",
    badge: "TOUGH",
    tagline: "Active heated chambers + 300°C+ hardened nozzles",
    matchFn: (p) => !p.isUpcoming && p.technology === "FDM" && p.heatedChamber && p.hardenedNozzle,
    rankFn: (p) => p.rawBenchmarkScore,
    applyFilters: () => ({
      goal: "strong",
      patch: { technology: "FDM", heatedChamberOnly: true, hardenedNozzleOnly: true, sortBy: "raw_benchmark" },
    }),
  },
];

export interface PrintDoctorItem {
  id: string;
  symptom: string;
  emoji: string;
  tech: "FDM" | "Resin";
  plainCause: string;
  quickFix: string[];
  preventFeature: string;
  filterPatch: Partial<FilterState>;
}

export const PRINT_DOCTOR_ITEMS: PrintDoctorItem[] = [
  {
    id: "wont-stick",
    symptom: "First layer won't stick / pops off",
    emoji: "🧊",
    tech: "FDM",
    plainCause: "Invisible skin oils from your fingers make the PEI plate slippery — just like grease on a frying pan.",
    quickFix: [
      "Wash the magnetic PEI plate in the sink with plain Dawn/dish soap & warm water (don't touch the center afterward!).",
      "Turn on a 5 mm Brim in your slicer for skinny/tall parts.",
      "Re-run Auto Bed Leveling before starting.",
    ],
    preventFeature: "Load-cell Auto Bed Leveling + Textured PEI Plate",
    filterPatch: { technology: "FDM", handsOn: "plugplay" },
  },
  {
    id: "stringing",
    symptom: "Fine plastic spiderwebs / stringing",
    emoji: "🕸️",
    tech: "FDM",
    plainCause: "Your plastic spool absorbed air humidity (like stale chips) — water turns to steam inside the hot nozzle and oozes.",
    quickFix: [
      "Dry your spool in a filament dryer (50°C for PLA, 65°C for PETG) for 4–6 hours.",
      "Drop nozzle temperature by 5–10°C in your slicer.",
      "Store open spools in a zip bag with silica gel packets.",
    ],
    preventFeature: "Direct Drive Extruder + Active Drying Multi-Color Box",
    filterPatch: { technology: "FDM", multiColor: "yes" },
  },
  {
    id: "warping",
    symptom: "Bottom corners curl up like a banana",
    emoji: "🍌",
    tech: "FDM",
    plainCause: "Cold room breeze or AC vent cools top layers faster than the warm bed, shrinking corners upward.",
    quickFix: [
      "Move the printer away from open windows or AC vents.",
      "Add a Brim (6–8 mm) and keep enclosure doors closed for ABS/ASA.",
      "For PLA, double-check bed temp is 60°C and plate is soap-clean.",
    ],
    preventFeature: "Enclosed or Active Heated Chamber",
    filterPatch: { technology: "FDM", heatedChamberOnly: true },
  },
  {
    id: "clog",
    symptom: "Extruder clicking / no plastic coming out",
    emoji: "🔧",
    tech: "FDM",
    plainCause: "Dust, wood/glitter flecks, or PLA softening too early inside a closed hot box ('heat creep') jammed the nozzle.",
    quickFix: [
      "Crack the door or top glass open when printing PLA on an enclosed printer!",
      "Heat nozzle to 240°C, push filament through gently, or perform a 3-minute 'Cold Pull'.",
      "Using Carbon Fiber or Glow filament? Switch to a Hardened Steel Nozzle.",
    ],
    preventFeature: "Quick-Swap Hardened Steel Nozzle",
    filterPatch: { technology: "FDM", hardenedNozzleOnly: true },
  },
  {
    id: "overhangs",
    symptom: "Droopy messy undersides on chins/arches",
    emoji: "🫠",
    tech: "FDM",
    plainCause: "Melted plastic had nothing underneath it and wasn't frozen fast enough by cooling fans.",
    quickFix: [
      "Enable 'Tree Supports' (Auto) in your slicer — they snap off easily by hand.",
      "Make sure part-cooling fan is 100% for PLA.",
      "Slow outer wall overhang speed by 30%.",
    ],
    preventFeature: "High-Flow Dual / Auxiliary Part Cooling",
    filterPatch: { technology: "FDM", sortBy: "raw_benchmark" },
  },
  {
    id: "layer-shift",
    symptom: "Print suddenly shifted sideways mid-way",
    emoji: "📐",
    tech: "FDM",
    plainCause: "A loose drive belt slipped, the nozzle bumped a curled corner, or the cable caught on the desk wall.",
    quickFix: [
      "Leave 10 cm (4 in) clearance behind the printer so cables never snag.",
      "Switch infill from 'Grid' (nozzle scrapes crossings) to 'Gyroid' (never crosses itself!).",
      "Check X/Y belt tension.",
    ],
    preventFeature: "Rigid CoreXY Frame + Closed-Loop / AI Monitoring",
    filterPatch: { technology: "FDM", cameraOnly: true },
  },
  {
    id: "resin-fep",
    symptom: "Resin print stuck flat to the tank film",
    emoji: "🧪",
    tech: "Resin",
    plainCause: "Cold room temperature (<20°C / 68°F makes resin thick like honey) or too-thin support tips broke during lift.",
    quickFix: [
      "Warm the room or resin vat to 25–30°C before hitting Print.",
      "Angle flat miniature bases at 30–45° instead of flat parallel to the screen.",
      "Add 2–3 Medium anchor supports at the lowest point of the model.",
    ],
    preventFeature: "Tilting Vat + Built-In Resin Vat Heater",
    filterPatch: { technology: "Resin", heatedChamberOnly: true },
  },
  {
    id: "resin-brittle",
    symptom: "Resin swords snap or statues crack later",
    emoji: "💔",
    tech: "Resin",
    plainCause: "Cheap standard resin is fragile like porcelain, or trapped wet liquid inside a hollow statue expanded over weeks.",
    quickFix: [
      "Switch to ABS-Like or Tough Resin — tiny swords bend instead of snapping!",
      "Always place TWO 3 mm drain holes on hollow models and flush inside with 99% IPA before curing.",
      "Don't over-cure: 2–4 minutes in UV station is plenty for miniatures.",
    ],
    preventFeature: "Precision MSLA with ABS-Like & Tough Resin Support",
    filterPatch: { technology: "Resin" },
  },
];

export const FREE_MODEL_SITES = [
  {
    name: "Printables.com",
    url: "https://www.printables.com/",
    bestFor: "Best all-round free library — functional home fixes, Gridfinity, tools & verified print contests",
    tech: "FDM + Resin",
  },
  {
    name: "MakerWorld.com",
    url: "https://makerworld.com/",
    bestFor: "One-click pre-painted multi-color 3MF files, toys, organizers & phone-app direct printing",
    tech: "FDM Multi-Color",
  },
  {
    name: "MyMiniFactory",
    url: "https://www.myminifactory.com/",
    bestFor: "Sculptor-crafted D&D / Warhammer miniatures, cosplay props & pre-supported resin models",
    tech: "Resin + Cosplay",
  },
  {
    name: "Thangs.com",
    url: "https://thangs.com/",
    bestFor: "Cross-site 3D search engine that indexes models across Printables, Thingiverse & studios",
    tech: "All 3D Models",
  },
  {
    name: "Thingiverse",
    url: "https://www.thingiverse.com/",
    bestFor: "Classic giant archive with millions of spare parts, adapters & retro hobby files",
    tech: "FDM",
  },
  {
    name: "Cults3D",
    url: "https://cults3d.com/",
    bestFor: "Unique artistic sculptures, articulated dragons, jewelry & niche cosplay armor STL packs",
    tech: "FDM + Resin",
  },
];

/**
 * Price position of a printer. Uses prices this copy of PRINTRIX has really recorded (two or more syncs on
 * different days). Without them it falls back to the maker's own list price, and says so in the wording.
 */
export function computeDealStatus(
  currentUsd: number | null,
  history: PriceHistoryPoint[],
  listUsd: number | null = null
): DealSummary {
  const days = new Set(history.map((h) => h.recordedAt.slice(0, 10)));
  if (currentUsd == null || days.size < 2) {
    if (currentUsd != null && listUsd != null && listUsd > currentUsd) {
      const pct = Math.round(((listUsd - currentUsd) / listUsd) * 100);
      return {
        tier: pct >= 4 ? "below_avg" : "fair",
        label: `↓ ${pct}% below list price`,
        avgUsd: listUsd,
        minUsd: currentUsd,
        maxUsd: listUsd,
        savingsPct: pct,
        verdict: `The recorded price is ${pct}% below the maker's list price of $${Math.round(listUsd).toLocaleString("en-US")}. Check the store for today's price.`,
      };
    }
    return {
      tier: "tba",
      label: currentUsd == null ? "Price not announced" : "List price",
      avgUsd: null,
      minUsd: null,
      maxUsd: null,
      savingsPct: 0,
      verdict: "No earlier prices are recorded for this printer yet.",
    };
  }
  const vals = [...history.map((h) => h.priceUsd), currentUsd];
  const avgUsd = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  const minUsd = Math.min(...vals);
  const maxUsd = Math.max(...vals);
  const savingsPct = avgUsd > 0 ? Math.round(((avgUsd - currentUsd) / avgUsd) * 100) : 0;
  const base = { avgUsd, minUsd, maxUsd, savingsPct };

  if (currentUsd <= minUsd && savingsPct >= 5) {
    return { ...base, tier: "all_time_low", label: `🔥 Lowest recorded (-${savingsPct}%)`, verdict: `Lowest price recorded here so far, ${savingsPct}% below the recorded average.` };
  }
  if (savingsPct >= 4) {
    return { ...base, tier: "below_avg", label: `↓ ${savingsPct}% below average`, verdict: `${savingsPct}% below the average of the prices recorded here.` };
  }
  if (savingsPct <= -5) {
    return { ...base, tier: "above_avg", label: "↑ Above average", verdict: "Above the average of the prices recorded here. A sale may bring it down." };
  }
  return { ...base, tier: "fair", label: "✓ Usual price", verdict: "Close to the average of the prices recorded here." };
}

export interface SpeedRacePreset {
  id: string;
  name: string;
  desc: string;
  baseFdmMinutes: number;
  baseResinMinutes: number;
  colorSwaps: number;
  heightMm: number;
  needsBigBed?: boolean;
}

export const SPEED_RACE_PRESETS: SpeedRacePreset[] = [
  {
    id: "benchy",
    name: "3DBenchy Test Boat",
    desc: "Classic 60mm calibration tugboat in single color",
    baseFdmMinutes: 46,
    baseResinMinutes: 72,
    colorSwaps: 0,
    heightMm: 48,
  },
  {
    id: "dragon-4c",
    name: "4-Color Articulated Dragon",
    desc: "Shows huge speed & waste gap between Toolchangers vs AMS!",
    baseFdmMinutes: 155,
    baseResinMinutes: 95,
    colorSwaps: 140,
    heightMm: 42,
  },
  {
    id: "helmet",
    name: "Full Adult Cosplay Helmet",
    desc: "Large 280×260×290 mm wearable helmet shell",
    baseFdmMinutes: 1450,
    baseResinMinutes: 1600,
    colorSwaps: 0,
    heightMm: 290,
    needsBigBed: true,
  },
  {
    id: "minis-12",
    name: "Batch of 12 D&D Miniatures",
    desc: "Resin prints all 12 simultaneously while FDM prints one by one!",
    baseFdmMinutes: 420,
    baseResinMinutes: 88,
    colorSwaps: 0,
    heightMm: 36,
  },
];

export function estimateRaceResult(p: Printer, race: SpeedRacePreset): {
  minutes: number;
  label: string;
  wasteGrams: number;
  note: string;
} {
  if (p.technology === "Resin") {
    const mmHr = Math.max(35, p.maxSpeed ?? 80);
    let mins = Math.round((race.heightMm / mmHr) * 60 + 18);
    if (race.id === "helmet") {
      // Must split into multiple batches on standard resin plates
      const plates = (p.buildX ?? 150) >= 280 ? 2 : 5;
      mins = mins * plates;
      return {
        minutes: mins,
        label: formatDuration(mins),
        wasteGrams: 0,
        note: `Split across ${plates} resin plates (+ wash/cure)`,
      };
    }
    const note =
      race.id === "dragon-4c"
        ? "Single resin color only (hand-paint afterward)"
        : race.id === "minis-12"
        ? "All 12 minis cure simultaneously on 1 plate!"
        : `${mmHr} mm/hr UV cure (+ wash/cure)`;
    return { minutes: mins, label: formatDuration(mins), wasteGrams: 0, note };
  }

  // FDM Physics-Informed Estimate
  const flowFactor = Math.max(0.55, Math.min(2.6, (p.maxFlow ?? 22) / 18));
  const accelFactor = Math.max(0.65, Math.min(2.2, Math.sqrt((p.maxAccel ?? 8000) / 6000)));
  const speedMult = (flowFactor * 0.55 + accelFactor * 0.45);
  let mins = Math.round(race.baseFdmMinutes / speedMult);
  let wasteGrams = 0;
  let note = `${p.maxSpeed ?? 300} mm/s · ${p.maxFlow ?? 22} mm³/s`;

  if (race.colorSwaps > 0) {
    if (p.multiMaterialSystem === "toolchanger") {
      mins += Math.round(race.colorSwaps * 0.14); // ~8 sec tool swap!
      wasteGrams = 8;
      note = "Multi-toolhead: blazing swaps & near-zero waste!";
    } else if (p.multiMaterialSystem === "idex" || p.multiMaterialSystem === "dual_extruder") {
      mins += Math.round(race.colorSwaps * 0.28);
      wasteGrams = 18;
      note = "Dual nozzle: fast 2-color swaps, minimal purge";
    } else if (p.multiMaterialBool) {
      mins += Math.round(race.colorSwaps * 1.35); // ~80s purge cycle per swap
      wasteGrams = Math.round(race.colorSwaps * 0.72);
      note = `Single-nozzle AMS/CFS: +${wasteGrams}g purge waste`;
    } else {
      note = "Single-color only (no auto color changer)";
    }
  } else if (race.needsBigBed && ((p.buildX ?? 220) < 280 || (p.buildY ?? 220) < 260)) {
    mins = Math.round(mins * 1.15);
    note = "Requires splitting helmet into 2–4 glued parts";
  }

  return { minutes: Math.max(11, mins), label: formatDuration(Math.max(11, mins)), wasteGrams, note };
}

export function formatDuration(mins: number): string {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function estimateFiveYearTco(p: Printer, country: CountryConfig): {
  purchase: number;
  materials5Yr: number;
  electricity5Yr: number;
  consumables5Yr: number;
  total5Yr: number;
} {
  const purchase = resolveRegionalPrice(p, country).amount ?? Math.round((p.priceUsd ?? 400) * country.fxRate);
  // Hobby/prosumer benchmark: ~12 spools/yr (60 kg over 5 yrs) FDM, or ~8 L/yr (40 L over 5 yrs) Resin
  const materials5Yr =
    p.technology === "Resin"
      ? Math.round(40 * country.resinLiterCost)
      : Math.round(60 * country.filamentKgCost);
  // ~400 print hrs/yr = 2,000 hrs over 5 yrs
  const avgKw = ((p.powerWatts ?? (p.technology === "Resin" ? 85 : 150)) * 0.48) / 1000;
  const electricity5Yr = Math.round(2000 * avgKw * country.electricityRate);
  // Consumables: FEP/LCD/IPA/gloves for Resin (~$380 USD eq) vs nozzles/belts/plates for FDM (~$130 USD eq)
  const consumables5Yr = Math.round((p.technology === "Resin" ? 380 : 130) * country.fxRate);
  return {
    purchase,
    materials5Yr,
    electricity5Yr,
    consumables5Yr,
    total5Yr: purchase + materials5Yr + electricity5Yr + consumables5Yr,
  };
}

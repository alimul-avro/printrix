import type { Printer } from "./types.js";

// ==================== 1. SEALS WORKED OUT FROM THE SPECS ====================
export interface AwardSeal {
  id: string;
  label: string;
  tone: "green" | "orange" | "cyan" | "purple";
  tip: string;
}

export function computeAwardSeals(p: Printer): AwardSeal[] {
  const seals: AwardSeal[] = [];
  if (p.technology === "FDM" && p.autoLeveling && p.scores.ease >= 8.8 && (p.assemblyMins ?? 30) <= 30) {
    seals.push({ id: "beginner-safe", label: "✓ Beginner friendly", tone: "green", tip: "Auto-leveling, <30m setup, high ease score" });
  }
  if (p.scores.open >= 8.8 && p.software.lanOnly) {
    seals.push({ id: "open-hw", label: "🛠️ Open and repairable", tone: "cyan", tip: "Open firmware + offline LAN + repairable parts" });
  }
  if (p.noiseDb != null && p.noiseDb <= 47 && p.technology === "FDM") {
    seals.push({ id: "bedroom-quiet", label: "🤫 Bedroom-Quiet ≤47 dB", tone: "green", tip: "Library/fridge quiet for desk or dorm use" });
  }
  if (p.multiMaterialSystem === "toolchanger" || p.multiMaterialSystem === "idex") {
    seals.push({ id: "zero-waste", label: "♻️ Zero-Waste Multi-Head", tone: "purple", tip: "Dedicated heads eliminate AMS purge poop" });
  }
  if (p.heatedChamber && (p.chamberTempC ?? 0) >= 55 && p.hardenedNozzle) {
    seals.push({ id: "furnace", label: "🔥 Engineering Furnace", tone: "orange", tip: "Active 55°C+ heated chamber + hardened nozzle" });
  }
  if (p.scores.business >= 9.1 && p.scores.reliability >= 9.0) {
    seals.push({ id: "farm-ready", label: "🏭 Print-Farm Workhorse", tone: "orange", tip: "High uptime & commercial throughput score" });
  }
  return seals.slice(0, 4);
}

// ==================== 2. RIGHT-TO-REPAIR & PRIVACY FREEDOM SCORECARD ====================
export interface FreedomScore {
  score: number; // 0-100
  grade: "A+" | "A" | "B" | "C" | "D";
  offlineLan: boolean;
  openFirmware: boolean;
  thirdPartySlicer: boolean;
  repairScore: number;
  summary: string;
}

export function computeFreedomScore(p: Printer): FreedomScore {
  const offlineLan = Boolean(p.software.lanOnly && !p.software.cloudRequired);
  const openFirmware = p.scores.open >= 8.0 || /klipper|marlin|buddy|ratos/i.test(p.firmware);
  const thirdPartySlicer = !/only/i.test(p.software.altSlicers);
  const repair = p.scores.repair;

  let pts = 0;
  pts += offlineLan ? 28 : 5;
  pts += openFirmware ? 26 : p.scores.open * 1.8;
  pts += thirdPartySlicer ? 16 : 4;
  pts += repair * 3.0;
  const score = Math.max(15, Math.min(100, Math.round(pts)));
  const grade = score >= 90 ? "A+" : score >= 80 ? "A" : score >= 68 ? "B" : score >= 55 ? "C" : "D";

  const summary =
    score >= 85
      ? "Outstanding owner freedom — works 100% offline, accepts open slicers, and uses easy-to-find spare parts."
      : score >= 68
      ? "Balanced modern ecosystem — supports offline LAN mode and OrcaSlicer, with brand-specific hotend parts."
      : "Walled-garden ecosystem — polished software, but tighter firmware lock-in and proprietary consumables.";

  return { score, grade, offlineLan, openFirmware, thirdPartySlicer, repairScore: repair, summary };
}

// ==================== 3. MAKER'S CLAIM VS. ESTIMATED SPEED METER ====================
export interface SpeedReality {
  claimed: string;
  realWorld: string;
  efficiencyPct: number;
  explanation: string;
}

export function computeSpeedReality(p: Printer): SpeedReality {
  if (p.technology === "Resin") {
    const claimed = p.maxSpeed ?? 80;
    const real = Math.round(claimed * 0.62);
    return {
      claimed: `${claimed} mm/hr peak`,
      realWorld: `~${real} mm/hr detailed`,
      efficiencyPct: 62,
      explanation: "Brochure resin speeds assume thick 0.05–0.10mm fast resin; crisp 0.03mm miniature detail runs ~35% slower (plus wash/cure).",
    };
  }
  const claimed = p.maxSpeed ?? 250;
  // Physics reality: 0.4mm nozzle × 0.2mm layer = 0.08 mm² cross-section => real flow-limited speed = flow / 0.08 * 0.72
  const flow = p.maxFlow ?? 20;
  const flowCapSpeed = Math.round((flow / 0.08) * 0.68);
  const realOuter = Math.max(45, Math.min(claimed, Math.min(flowCapSpeed, Math.round(claimed * 0.48 + 30))));
  const efficiencyPct = Math.max(25, Math.min(95, Math.round((realOuter / Math.max(1, claimed)) * 100)));
  return {
    claimed: `${claimed} mm/s brochure`,
    realWorld: `~${realOuter} mm/s quality walls`,
    efficiencyPct,
    explanation: `Volumetric flow (${flow} mm³/s) & acceleration govern real print times — glossy outer walls run near ${realOuter} mm/s while infill hits higher bursts.`,
  };
}

// ==================== 4. "WHY SPEND MORE?" PRICE-STEP LADDER ====================
export interface PriceLadderRung {
  direction: "step_down" | "step_up";
  printer: Printer;
  deltaUsd: number;
  highlights: string[];
}

export function findPriceLadder(target: Printer, allPrinters: Printer[]): PriceLadderRung[] {
  if (target.priceUsd == null) return [];
  const base = target.priceUsd;
  const pool = allPrinters.filter(
    (p) => !p.isUpcoming && p.slug !== target.slug && p.technology === target.technology && p.priceUsd != null
  );

  const down = pool
    .filter((p) => p.priceUsd! >= base * 0.45 && p.priceUsd! <= base * 0.85)
    .sort((a, b) => b.budgetScore - a.budgetScore)[0];

  const up = pool
    .filter((p) => p.priceUsd! >= base * 1.18 && p.priceUsd! <= base * 1.85 && p.rawBenchmarkScore >= target.rawBenchmarkScore)
    .sort((a, b) => b.rawBenchmarkScore - a.rawBenchmarkScore)[0];

  const rungs: PriceLadderRung[] = [];
  if (down) {
    const h: string[] = [`Saves $${Math.round(base - down.priceUsd!)} USD upfront`];
    if (down.rawBenchmarkScore >= target.rawBenchmarkScore - 8) h.push("Has a very similar spec score");
    else h.push(`Trades ${Math.round(target.rawBenchmarkScore - down.rawBenchmarkScore)} spec score points for big savings`);
    if (target.enclosure === "Enclosed" && down.enclosure !== "Enclosed") h.push("Gives up enclosed chamber (stick to PLA/PETG)");
    rungs.push({ direction: "step_down", printer: down, deltaUsd: Math.round(down.priceUsd! - base), highlights: h });
  }
  if (up) {
    const h: string[] = [`+${Math.round(up.rawBenchmarkScore - target.rawBenchmarkScore)} points higher Spec Score`];
    if (up.heatedChamber && !target.heatedChamber) h.push("Adds Active Heated Chamber for warp-free ABS/Nylon");
    if ((up.buildLitres ?? 0) > (target.buildLitres ?? 0) * 1.25) h.push(`Bigger ${up.buildX}×${up.buildY}×${up.buildZ} mm volume`);
    if (up.multiMaterialBool && !target.multiMaterialBool) h.push("Unlocks automatic Multi-Color printing");
    rungs.push({ direction: "step_up", printer: up, deltaUsd: Math.round(up.priceUsd! - base), highlights: h });
  }
  return rungs;
}

// ==================== 5. PRINTER FAMILY GENERATION TIMELINES ====================
export const PRINTER_FAMILIES: Array<{ name: string; slugs: string[] }> = [
  { name: "Bambu Lab CoreXY Lineup", slugs: ["bambu-lab-p1p", "bambu-p1s", "bambu-p1s-combo", "bambu-lab-x1-carbon", "bambu-lab-x1c-combo", "bambu-lab-h2d", "bambu-h3c"] },
  { name: "Bambu Lab A-Series Bedslingers", slugs: ["bambu-a1-mini", "bambu-lab-a1-mini-combo", "bambu-a1", "bambu-a1-combo"] },
  { name: "Original Prusa Evolution", slugs: ["prusa-mini-plus", "prusa-mk3-5s", "prusa-mk4", "prusa-mk4s-kit", "prusa-core-one", "prusa-core-one-l", "prusa-xl-2t", "prusa-xl-5t"] },
  { name: "Elegoo Saturn Resin Lineup", slugs: ["elegoo-saturn-2-8k", "elegoo-saturn-3-ultra", "elegoo-saturn-4-ultra-12k", "elegoo-saturn-4-ultra-16k"] },
  { name: "Elegoo Mars Resin Lineup", slugs: ["elegoo-mars-4-9k", "elegoo-mars-4-dlp", "elegoo-mars-5-ultra"] },
  { name: "Creality K-Series CoreXY", slugs: ["creality-k1-se", "creality-k1c", "creality-k1-max-cfs", "creality-k2-pro-combo", "creality-k2-plus-combo"] },
  { name: "Anycubic Kobra Lineup", slugs: ["anycubic-kobra-2", "anycubic-kobra-3-combo", "anycubic-kobra-3-max-combo", "anycubic-kobra-x"] },
];

export function getFamilyTimeline(slug: string, allPrinters: Printer[]): { name: string; members: Printer[] } | null {
  const fam = PRINTER_FAMILIES.find((f) => f.slugs.includes(slug));
  if (!fam) return null;
  const members = fam.slugs
    .map((s) => allPrinters.find((p) => p.slug === s))
    .filter((p): p is Printer => Boolean(p));
  return members.length >= 2 ? { name: fam.name, members } : null;
}

// ==================== 6. 30-DAY ZERO-TO-HERO ACADEMY & 6-QUESTION READINESS QUIZ ====================
export const ACADEMY_WEEKS = [
  {
    week: "Week 1",
    title: "Unboxing, Bed Wash & First 3 Prints",
    tasks: [
      "Wash magnetic PEI plate with warm dish soap (never touch the center with oily fingers!)",
      "Run full Auto Bed Leveling + Input Shaper vibration calibration",
      "Print a 3DBenchy tugboat & cable clip using standard 0.20mm PLA preset",
    ],
  },
  {
    week: "Week 2",
    title: "Mastering Supports, Infill & Slicer Tricks",
    tasks: [
      "Enable Auto Tree Supports on an overhang model & snap them off cleanly",
      "Switch Grid infill → Gyroid infill so your nozzle never scrapes cross-lines",
      "Try a 5mm Brim on a tall skinny print for bulletproof bed adhesion",
    ],
  },
  {
    week: "Week 3",
    title: "Stronger Plastics (PETG/TPU) & Multi-Color",
    tasks: [
      "Dry a spool of PETG at 65°C for 5 hours and print an outdoor/kitchen part",
      "Fill your plate with 4–6 copies on multi-color prints to cut purge waste 5×",
      "Learn Cold-Pull nozzle cleaning before your first ever clog happens",
    ],
  },
  {
    week: "Week 4",
    title: "Design Your First Custom Useful Part",
    tasks: [
      "Create a custom desk hook or name badge in free browser Tinkercad (15 min)",
      "Measure a real household item with a ruler & model a Gridfinity bin in Onshape/Fusion",
      "Log your machine's print hours in My Garage & schedule your first 150h checkup",
    ],
  },
];

export const READINESS_QUIZ = [
  {
    q: "Should you print everyday PLA with an enclosed printer's glass lid & front door sealed completely shut?",
    options: ["Yes — always keep doors shut for PLA", "No — crack the lid/door open so PLA doesn't soften & clog ('heat creep')"],
    correct: 1,
    explain: "PLA softens at ~55°C! Keeping enclosed doors slightly cracked prevents heat-creep extruder jams.",
  },
  {
    q: "What is the #1 fastest fix when PLA stops sticking to a Textured PEI magnetic build plate?",
    options: ["Sand the plate with rough sandpaper", "Wash it in the sink with plain dish soap & warm water"],
    correct: 1,
    explain: "Invisible finger oils make PEI slippery — plain dish soap dissolves grease better than wiping with alcohol alone.",
  },
  {
    q: "Which nozzle material do you need for Carbon-Fiber (CF) or Glow-in-the-Dark filaments?",
    options: ["Standard Brass Nozzle", "Hardened Steel (or Ruby/Tungsten) Nozzle"],
    correct: 1,
    explain: "Carbon fibers and glow pigments act like liquid sandpaper and chew through soft brass nozzles in a single spool!",
  },
  {
    q: "How does printing 10 D&D miniatures at once affect print time on a Resin MSLA printer?",
    options: ["Takes 10× longer than printing 1", "Takes the exact same time as printing 1 (same height!)"],
    correct: 1,
    explain: "Resin screens flash an entire layer at once — print time depends only on height, not how many models fill the plate!",
  },
  {
    q: "Which infill pattern prevents the hot nozzle from bumping into crossed plastic lines at high speed?",
    options: ["Grid infill", "Gyroid infill"],
    correct: 1,
    explain: "Grid crosses itself on the same layer causing knocks; Gyroid never intersects itself and is strong in every direction.",
  },
  {
    q: "Can you safely pour Water-Washable Resin rinse water straight down your kitchen sink?",
    options: ["No — uncured resin is toxic to aquatic life; cure rinse water in sunlight first", "Yes — because it says water-washable"],
    correct: 0,
    explain: "Water-washable resin simply lets you rinse with water instead of IPA — you must still UV-cure and evaporate waste water safely.",
  },
];

export const FILAMENT_DRYING_TABLE = [
  { material: "PLA / PLA+ / Silk", tempC: "45–50°C", hours: "4–6 hrs", humidityWarn: ">50% RH", symptom: "Snaps like dry spaghetti" },
  { material: "PETG / PETG-CF", tempC: "60–65°C", hours: "6–8 hrs", humidityWarn: ">40% RH", symptom: "Fine spiderweb stringing & pimples" },
  { material: "TPU (Flexible)", tempC: "50–55°C", hours: "6–8 hrs", humidityWarn: ">35% RH", symptom: "Foamy bubbles & popping sounds" },
  { material: "ABS / ASA", tempC: "65–70°C", hours: "4–6 hrs", humidityWarn: ">45% RH", symptom: "Weak layer adhesion & surface zits" },
  { material: "Nylon / PA-CF / PAHT-CF", tempC: "75–85°C", hours: "8–12 hrs", humidityWarn: ">20% RH", symptom: "Steam hiss, fuzzy rough walls" },
  { material: "Polycarbonate (PC)", tempC: "75–80°C", hours: "6–8 hrs", humidityWarn: ">25% RH", symptom: "Cloudy brittle layers" },
];

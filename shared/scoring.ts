import type { CountryConfig, Printer, RawBenchmarkBreakdown, RegionCode, ScoreKey, ScoreMap } from "./types.js";
import { formatMoney, getRegionalSupportScore, resolveRegionalPrice } from "./regions.js";

export const SCORE_KEYS: ScoreKey[] = [
  "quality",
  "speed",
  "ease",
  "reliability",
  "business",
  "eng",
  "compact",
  "repair",
  "regional",
  "open",
  "future",
  "value",
];

export const SCORE_LABELS: Record<ScoreKey, { pro: string; beginner: string; help: string }> = {
  quality: {
    pro: "Print quality",
    beginner: "Smooth, clean prints",
    help: "How sharp, crisp, and clean finished objects look.",
  },
  speed: {
    pro: "Speed",
    beginner: "Fast print times",
    help: "How quickly jobs finish in real-world printing.",
  },
  ease: {
    pro: "Beginner ease",
    beginner: "Easy on day one",
    help: "Fast unboxing, automatic setup, and forgiving controls.",
  },
  reliability: {
    pro: "Reliability",
    beginner: "Fewer failed prints",
    help: "Prints finish cleanly over months with minimal babysitting.",
  },
  business: {
    pro: "Business fit",
    beginner: "Ready to sell prints",
    help: "Consistent repeat output, fleet management, and low downtime.",
  },
  eng: {
    pro: "Engineering materials",
    beginner: "Tough car & outdoor parts",
    help: "Ability to print heat-resistant ABS, ASA, nylon, PC, or engineering resins.",
  },
  compact: {
    pro: "Compactness",
    beginner: "Fits a small desk",
    help: "Small footprint and low noise for bedrooms, apartments, or studios.",
  },
  repair: {
    pro: "Repairability",
    beginner: "Easy to fix yourself",
    help: "Off-the-shelf spare parts and DIY maintenance guides.",
  },
  regional: {
    pro: "Regional support",
    beginner: "Local warranty & parts",
    help: "Warehouse stock, customer support, and spare parts in your chosen country.",
  },
  open: {
    pro: "Open-source",
    beginner: "No company lock-in",
    help: "Open firmware (Klipper/Marlin), third-party slicers, and offline privacy.",
  },
  future: {
    pro: "Future-proof",
    beginner: "Lasts 3–5+ years",
    help: "Active community, firmware updates, and long-term upgrade paths.",
  },
  value: {
    pro: "Value for money",
    beginner: "Best bang for your buck",
    help: "How much real performance and features you get per dollar.",
  },
};

export const PRESETS: Record<string, ScoreMap> = {
  "Balanced — home & small business": {
    quality: 9, speed: 6, ease: 7, reliability: 9, business: 8, eng: 6,
    compact: 5, repair: 6, regional: 7, open: 5, future: 8, value: 6,
  },
  "Complete beginner, easy start": {
    quality: 8, speed: 4, ease: 10, reliability: 9, business: 4, eng: 2,
    compact: 7, repair: 5, regional: 8, open: 3, future: 6, value: 8,
  },
  "Miniatures, jewelry & ultra-detail": {
    quality: 10, speed: 5, ease: 7, reliability: 8, business: 6, eng: 3,
    compact: 8, repair: 5, regional: 7, open: 3, future: 7, value: 6,
  },
  "Sell prints — business first": {
    quality: 8, speed: 9, ease: 6, reliability: 10, business: 10, eng: 5,
    compact: 3, repair: 6, regional: 8, open: 4, future: 8, value: 5,
  },
  "Engineering materials (ABS/nylon/CF)": {
    quality: 7, speed: 5, ease: 4, reliability: 10, business: 8, eng: 10,
    compact: 2, repair: 5, regional: 6, open: 4, future: 6, value: 0,
  },
  "Compact desk, quiet room": {
    quality: 6, speed: 3, ease: 9, reliability: 7, business: 2, eng: 0,
    compact: 10, repair: 5, regional: 7, open: 4, future: 6, value: 6,
  },
  "Best hardware, no budget limit": {
    quality: 10, speed: 8, ease: 5, reliability: 10, business: 10, eng: 8,
    compact: 2, repair: 7, regional: 6, open: 6, future: 10, value: 0,
  },
  "Open-source & repair it yourself": {
    quality: 8, speed: 6, ease: 5, reliability: 9, business: 7, eng: 5,
    compact: 4, repair: 10, regional: 5, open: 10, future: 10, value: 4,
  },
  "Lowest cost, best value": {
    quality: 5, speed: 3, ease: 7, reliability: 7, business: 2, eng: 0,
    compact: 5, repair: 5, regional: 6, open: 3, future: 4, value: 10,
  },
};

export interface GoalOption {
  id: string;
  label: string;
  shortLabel: string;
  icon: string;
  description: string;
  preset: string;
  recommendedTech?: "FDM" | "Resin" | "all";
}

export const GOALS: GoalOption[] = [
  {
    id: "all_round",
    label: "All-round: home fixes, gifts & side projects",
    shortLabel: "All-round Home",
    icon: "home",
    description: "Reliable everyday printer that handles decor, organizers, repairs, and light selling.",
    preset: "Balanced — home & small business",
    recommendedTech: "FDM",
  },
  {
    id: "learning",
    label: "First printer: toys, gifts & learning easily",
    shortLabel: "First Printer",
    icon: "sparkles",
    description: "Plug-and-play setup with zero tinkering so you print happily on day one.",
    preset: "Complete beginner, easy start",
    recommendedTech: "FDM",
  },
  {
    id: "miniatures",
    label: "Ultra-fine miniatures, figurines & jewelry",
    shortLabel: "Miniatures / Detail",
    icon: "gem",
    description: "Razor-sharp tabletop minis, collectibles, and dental/jewelry masters (Resin shines here).",
    preset: "Miniatures, jewelry & ultra-detail",
    recommendedTech: "Resin",
  },
  {
    id: "business",
    label: "Selling prints: Etsy shop or print farm",
    shortLabel: "Sell Prints",
    icon: "store",
    description: "Fast, ultra-reliable workhorses built for consistent repeat orders.",
    preset: "Sell prints — business first",
    recommendedTech: "all",
  },
  {
    id: "strong",
    label: "Strong parts: car, bike, drone & outdoors",
    shortLabel: "Strong Parts",
    icon: "shield",
    description: "Heat-resistant ABS, ASA, nylon, and carbon-fiber parts that won't melt in the sun.",
    preset: "Engineering materials (ABS/nylon/CF)",
    recommendedTech: "FDM",
  },
  {
    id: "big",
    label: "Big models: cosplay helmets, props & large vases",
    shortLabel: "Big Helmets",
    icon: "box",
    description: "Huge build volume (30 cm / 12 in+) so helmets and props print in one solid piece.",
    preset: "Best hardware, no budget limit",
    recommendedTech: "FDM",
  },
  {
    id: "compact",
    label: "Small desk, apartment or quiet bedroom",
    shortLabel: "Small & Quiet",
    icon: "volume",
    description: "Compact footprint, low noise, and safe everyday materials for living spaces.",
    preset: "Compact desk, quiet room",
    recommendedTech: "FDM",
  },
  {
    id: "opensource",
    label: "Repair & upgrade it myself for years",
    shortLabel: "Open-Source DIY",
    icon: "wrench",
    description: "Open firmware, off-the-shelf spare parts, and zero cloud lock-in.",
    preset: "Open-source & repair it yourself",
    recommendedTech: "FDM",
  },
  {
    id: "value",
    label: "Best value for money on a budget",
    shortLabel: "Best Value",
    icon: "tag",
    description: "Maximum print quality and features per dollar spent.",
    preset: "Lowest cost, best value",
    recommendedTech: "all",
  },
];

export const DEFAULT_GOAL_ID = "all_round";

export function getGoalPresetWeights(goalId: string): ScoreMap {
  const goal = GOALS.find((g) => g.id === goalId) ?? GOALS[0];
  return { ...PRESETS[goal.preset] };
}

export function getEffectiveScores(printer: Printer, region: RegionCode): ScoreMap {
  return {
    ...printer.scores,
    regional: getRegionalSupportScore(printer, region),
  };
}

export function weightedScore(scores: ScoreMap, weights: ScoreMap): number {
  let sum = 0;
  let total = 0;
  for (const k of SCORE_KEYS) {
    const w = Math.max(0, Number(weights[k] ?? 0));
    sum += Number(scores[k] ?? 5) * w;
    total += w;
  }
  if (total <= 0) {
    return SCORE_KEYS.reduce((acc, k) => acc + Number(scores[k] ?? 5), 0) / SCORE_KEYS.length;
  }
  return sum / total;
}

export function getBuildCube(printer: Printer): number | null {
  if (printer.buildX == null || printer.buildY == null || printer.buildZ == null) return null;
  return Math.min(printer.buildX, printer.buildY, printer.buildZ);
}

export function bigFactor(cubeMm: number | null): number {
  if (cubeMm == null || cubeMm <= 0) return 0.4;
  return Math.max(0.4, Math.min(1.0, cubeMm / 300.0));
}

export function computeMatchScore(
  printer: Printer,
  weights: ScoreMap,
  region: RegionCode,
  goalId?: string
): number {
  const scores = getEffectiveScores(printer, region);
  let fit = Math.round(weightedScore(scores, weights) * 100) / 10; // 0-100 rounded to 1 decimal

  if (goalId === "big") {
    fit = Math.round(fit * bigFactor(getBuildCube(printer)) * 10) / 10;
  } else if (goalId === "miniatures") {
    // Resin printers excel dramatically at 28mm miniatures & jewelry; FDM gets a realistic detail cap
    if (printer.technology === "Resin") {
      fit = Math.min(99.5, Math.round((fit + 5.5) * 10) / 10);
    } else {
      fit = Math.round(fit * 0.88 * 10) / 10;
    }
  } else if (goalId === "compact" && printer.technology === "Resin") {
    // Resin needs ventilation / isn't bedroom-safe despite small desk footprint
    fit = Math.round(fit * 0.78 * 10) / 10;
  } else if (goalId === "strong" && printer.technology === "FDM" && printer.enclosure === "Open") {
    fit = Math.round(fit * 0.82 * 10) / 10;
  }

  return Math.max(0, Math.min(100, fit));
}

export function explainWhyWinner(
  winner: Printer,
  runnerUp: Printer | undefined,
  winnerScore: number,
  runnerUpScore: number | undefined,
  country: CountryConfig
): string {
  const parts: string[] = [];
  const ws = getEffectiveScores(winner, country.code);
  if (ws.ease >= 8.8) parts.push("sets up effortlessly on day one");
  else if (ws.eng >= 8.8) parts.push("handles tough high-temp plastics cleanly");
  else if (ws.business >= 9.0) parts.push("is built for dependable repeat print jobs");
  else if (ws.quality >= 9.2) parts.push("delivers class-leading print detail");

  if (winner.technology === "Resin") {
    parts.push("produces razor-sharp resin smoothness impossible on filament");
  } else if (winner.heatedChamber) {
    parts.push("includes an active heated chamber to stop warping");
  } else if (winner.multiMaterialBool) {
    parts.push("supports multi-color printing");
  }

  if (runnerUp) {
    const wp = resolveRegionalPrice(winner, country).amount;
    const rp = resolveRegionalPrice(runnerUp, country).amount;
    if (wp != null && rp != null) {
      const diffLocal = rp - wp;
      const threshold = 50 * country.fxRate;
      if (diffLocal >= threshold) {
        parts.push(
          `costs about ${formatMoney(diffLocal, country)} less than #2 (${runnerUp.brand} ${runnerUp.model})`
        );
      } else if (runnerUpScore != null && winnerScore - runnerUpScore <= 2.5) {
        parts.push(
          `edges out #2 (${runnerUp.brand} ${runnerUp.model}) by ${(winnerScore - runnerUpScore).toFixed(1)} pts — check both Cons lists before deciding`
        );
      }
    }
  }

  if (parts.length === 0) {
    return `${winner.brand} ${winner.model} scores ${winnerScore}/100 across your chosen priorities.`;
  }
  return `${winner.brand} ${winner.model} takes #1 (${winnerScore}/100) because it ${parts.slice(0, 3).join(", and ")}.`;
}

const ENG_MAT_SET = new Set([
  "ABS", "ASA", "PA", "PC", "CF", "PEEK", "PPS", "PA-CF", "PET-CF", "PP-CF",
  "Onyx (PA-CF)", "Continuous Carbon Fiber", "Kevlar", "Engineering Resin", "Dental Resin", "Castable Resin",
]);

/**
 * Hardware Spec Score (0–100).
 * Explicitly IGNORES price, budget value, regional availability, and desk compactness.
 * Measures pure engineering performance: precision, real speed/flow, thermal/materials,
 * mechanical kinematics/reliability, and build + multi-material capability.
 */
export function computeRawBenchmark(p: Printer): { score: number; breakdown: RawBenchmarkBreakdown } {
  if (p.priceUsd == null && p.buildX == null && p.maxSpeed == null) {
    return {
      score: 0,
      breakdown: { precision: 0, speedFlow: 0, thermalMaterials: 0, mechanics: 0, capability: 0 },
    };
  }

  const s = p.scores;
  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v * 10) / 10));
  const motionLow = (p.motion || "").toLowerCase();

  // 1. Precision & Optical / Layer Quality (0–100)
  let precision = s.quality * 9.3;
  if (p.technology === "Resin") {
    const xy = p.xyResolutionUm ?? 35;
    if (xy <= 18) precision += 6.5;
    else if (xy <= 25) precision += 4.5;
    else if (xy <= 35) precision += 2.5;
  } else {
    if (p.aiDetection) precision += 2.5;
    if (p.autoLeveling) precision += 1.5;
  }

  // 2. Real Speed, Acceleration & Volumetric Flow (0–100)
  let speedFlow = 0;
  if (p.technology === "Resin") {
    const cureRate = p.maxSpeed ?? 70;
    const tiltBonus = motionLow.includes("tilting") || motionLow.includes("lfd") ? 9 : 0;
    speedFlow = s.speed * 6.4 + Math.min(26, cureRate / 6.2) + tiltBonus;
  } else {
    const spd = p.maxSpeed ?? 250;
    const accel = p.maxAccel ?? 6000;
    const flow = p.maxFlow ?? 20;
    speedFlow =
      s.speed * 6.0 +
      Math.min(14, spd / 48) +
      Math.min(13, accel / 2200) +
      Math.min(13, flow / 3.4);
  }

  // 3. Thermal & Engineering Material Envelope (0–100)
  let thermalMaterials = 0;
  const engMatCount = p.materials.filter((m) => ENG_MAT_SET.has(m)).length;
  if (p.technology === "Resin") {
    thermalMaterials =
      s.eng * 7.2 +
      (p.heatedChamber ? 14 : 0) +
      Math.min(14, engMatCount * 4.5);
  } else {
    const hot = p.hotendMax ?? 260;
    const hotBonus = hot >= 350 ? 16 : hot >= 320 ? 13 : hot >= 300 ? 10 : hot >= 280 ? 6 : 2;
    const chamberBonus = p.heatedChamber ? 17 : p.enclosure === "Enclosed" ? 8 : 0;
    thermalMaterials =
      s.eng * 5.2 +
      hotBonus +
      chamberBonus +
      (p.hardenedNozzle ? 5 : 0) +
      Math.min(10, engMatCount * 2.2);
  }

  // 4. Mechanical Architecture, Kinematics & Reliability (0–100)
  let kinBonus = 4;
  if (
    p.multiMaterialSystem === "toolchanger" ||
    motionLow.includes("toolchanger") ||
    motionLow.includes("magnetic") ||
    motionLow.includes("lfd")
  ) {
    kinBonus = 15;
  } else if (p.multiMaterialSystem === "idex" || motionLow.includes("idex") || motionLow.includes("tilting")) {
    kinBonus = 12;
  } else if (motionLow.includes("corexy")) {
    kinBonus = 9.5;
  } else if (motionLow.includes("delta") || motionLow.includes("corexz")) {
    kinBonus = 7;
  }
  const mechanics =
    s.reliability * 7.1 +
    kinBonus +
    (p.autoLeveling ? 4.5 : 0) +
    (p.aiDetection ? 5.5 : 0) +
    (p.camera ? 3.5 : 0);

  // 5. Build Capacity & Multi-Material Capability (0–100)
  const litres = p.buildLitres ?? (p.technology === "Resin" ? 3 : 12);
  const volScore =
    p.technology === "Resin" ? Math.min(58, litres * 5.2) : Math.min(58, Math.pow(litres, 0.72) * 3.1);
  const mmScore =
    p.multiMaterialSystem === "toolchanger"
      ? 42
      : p.multiMaterialSystem === "idex" || p.multiMaterialSystem === "dual_extruder"
      ? 35
      : p.multiMaterialSystem === "ams_box"
      ? 26
      : p.technology === "Resin"
      ? 22
      : 10;
  const capability = volScore + mmScore;

  const breakdown: RawBenchmarkBreakdown = {
    precision: clamp(precision),
    speedFlow: clamp(speedFlow),
    thermalMaterials: clamp(thermalMaterials),
    mechanics: clamp(mechanics),
    capability: clamp(capability),
  };

  const score = clamp(
    breakdown.precision * 0.26 +
      breakdown.speedFlow * 0.24 +
      breakdown.thermalMaterials * 0.22 +
      breakdown.mechanics * 0.16 +
      breakdown.capability * 0.12
  );

  return { score, breakdown };
}

/**
 * Best Budget Champion Index (0–100).
 * Crowns the printer delivering maximum real-world performance, quality, and ease
 * at an accessible budget price (strongly favoring sub-$500 mainstream machines).
 */
export function computeBudgetChampionScore(p: Printer): number {
  if (p.priceUsd == null || p.priceUsd <= 0 || p.isUpcoming) return 0;
  const raw = computeRawBenchmark(p).score;
  const s = p.scores;

  let priceFactor = 1.0;
  if (p.priceUsd <= 350) priceFactor = 1.0;
  else if (p.priceUsd <= 450) priceFactor = 0.96;
  else if (p.priceUsd <= 550) priceFactor = 0.88;
  else if (p.priceUsd <= 750) priceFactor = 0.72;
  else priceFactor = Math.max(0.22, 0.58 * (750 / p.priceUsd));

  const merit =
    raw * 0.34 +
    s.value * 10 * 0.28 +
    s.reliability * 10 * 0.2 +
    s.ease * 10 * 0.18;

  return Math.max(0, Math.min(100, Math.round(merit * priceFactor * 10) / 10));
}

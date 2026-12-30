import type { CountryConfig, Printer } from "./types.js";
import { formatMoney, resolveRegionalPrice } from "./regions.js";
import { computeRawBenchmark } from "./scoring.js";

const STRONG_MATS = new Set(["ABS", "ASA", "PA", "PC"]);

function mentions(text: string, words: string[]): boolean {
  const low = text.toLowerCase();
  return words.some((w) => low.includes(w));
}

function cleanLegacyBdText(text: string, regionCode: string): string {
  if (!text) return "";
  if (regionCode === "BD") return text;
  // Strip Bangladesh-specific taka price clauses from legacy notes for US/UK/EU/Global viewers
  return text
    .replace(/;\s*[\d,]+\s*taka[^.;]*\.?/gi, ".")
    .replace(/,\s*[\d,]+\s*taka[^.;]*\.?/gi, "")
    .replace(/in\s+Bangladesh/gi, "locally")
    .replace(/\s+\./g, ".")
    .trim();
}

export function computeProsCons(
  p: Printer,
  country: CountryConfig
): { pros: string[]; cons: string[] } {
  const note = cleanLegacyBdText(p.note, country.code);
  const watch = cleanLegacyBdText(p.watch, country.code);

  if (p.priceUsd == null && p.buildX == null) {
    return {
      pros: note ? [note] : ["Upcoming next-generation release"],
      cons: watch ? [watch] : ["Not released yet — specs and real-world reviews pending"],
    };
  }

  const priceInfo = resolveRegionalPrice(p, country);
  const s = p.scores;
  const hasStrong = p.materials.some((m) => STRONG_MATS.has(m));
  const pros: string[] = [];
  const cons: string[] = [];

  const addPro = (text: string, skipWords: string[]) => {
    if (!mentions(note, skipWords)) pros.push(text);
  };
  const addCon = (text: string, skipWords: string[]) => {
    if (!mentions(watch, skipWords)) cons.push(text);
  };

  // --- Pros ---
  if (priceInfo.isVerifiedLocal && country.code !== "GLOBAL") {
    addPro(
      `Sold in ${country.name} (${priceInfo.badgeText}).`,
      ["warehouse", "stock", "locally", "bangladesh", "taka"]
    );
  }

  if (p.technology === "Resin") {
    addPro(
      `Ultra-crisp ${p.xyResolutionUm ?? 22} µm resin detail — invisible layer lines for miniatures & jewelry.`,
      ["micron", "µm", "detail", "miniature", "16k", "14k", "12k", "8k"]
    );
  } else {
    if (p.heatedChamber) {
      addPro(
        `Active heated chamber (${p.chamberTempC ?? 60}°C) stops warping on ABS, ASA, nylon & large flat parts.`,
        ["chamber", "heated"]
      );
    } else if (p.enclosure === "Enclosed") {
      addPro(
        hasStrong
          ? "Closed enclosure traps heat for strong plastics (ABS/ASA) and keeps pets/dust out."
          : "Closed enclosure keeps dust and curious hands out while reducing noise.",
        ["closed box", "enclosed", "enclosure", "chamber"]
      );
    }
  }

  if (s.ease >= 8.6) {
    addPro(
      "Beginner-friendly out of the box — fast calibration and minimal troubleshooting.",
      ["easy", "easiest", "beginner", "setup", "calibration", "plug"]
    );
  }

  if (p.multiMaterialBool && p.technology === "FDM") {
    addPro(
      p.multiMaterialSystem === "toolchanger"
        ? "Multi-toolhead design swaps colors/materials fast with almost zero purge waste."
        : "Supports multi-color printing for signs, gifts, and logos (color unit may be sold as combo).",
      ["color", "colour", "ams", "cfs", "ace", "multi", "toolchanger", "idex"]
    );
  }

  if (p.camera) {
    addPro("Built-in camera lets you monitor long prints remotely.", ["camera", "timelapse"]);
  }

  if (p.noiseDb != null && p.noiseDb <= 47 && p.technology === "FDM") {
    addPro(`Quiet operation (~${Math.round(p.noiseDb)} dB) — comfortable next to a desk.`, [
      "quiet",
      "db",
      "silent",
    ]);
  }

  if (p.buildX != null && p.buildY != null && p.buildX >= 300 && p.buildY >= 300) {
    addPro(
      `Large ${Math.round(p.buildX)}×${Math.round(p.buildY)} mm bed prints full cosplay helmets in one piece.`,
      ["300", "350", "helmet", "huge", "large", "big"]
    );
  }

  if (s.open >= 8.5) {
    addPro("Open-source ecosystem — easy DIY repairs and zero cloud lock-in.", [
      "open-source",
      "open source",
      "klipper",
      "diy",
    ]);
  }

  // --- Cons ---
  if (priceInfo.isImportEstimate) {
    addCon(
      `No verified domestic retailer listed in ${country.name} — price shown is an import estimate.`,
      ["import", "abroad", "customs", "no shop"]
    );
  }

  if (p.technology === "Resin") {
    addCon(
      "Needs gloves, room ventilation & an alcohol wash/cure routine — not safe for bedrooms.",
      ["fume", "ventilation", "wash", "messy", "glove", "toxic"]
    );
  } else {
    if (p.enclosure === "Open") {
      addCon(
        "Open frame — sticks to PLA/PETG/TPU; strong plastics like ABS/ASA tend to warp or crack.",
        ["open frame", "open-frame", "not enclosed", "no enclosure", "no box", "open;"]
      );
    }
    if (!p.multiMaterialBool) {
      addCon("Single-color only (no automatic multi-color filament changer).", [
        "multi-color",
        "multi-colour",
        "single color",
        "no ams",
      ]);
    }
  }

  if (!p.camera) {
    addCon("No built-in camera for remote phone check-ins.", ["camera"]);
  }

  if (p.weightKg != null && p.weightKg >= 24) {
    addCon(`Heavy machine (~${Math.round(p.weightKg)} kg) — needs a sturdy desk and two people to lift.`, [
      "heavy",
      "kg",
      "lb",
    ]);
  }

  if (p.software.cloudRequired) {
    addCon("Relies on manufacturer cloud/app ecosystem rather than fully open firmware.", [
      "closed",
      "cloud",
      "locked",
      "proprietary",
    ]);
  }

  return {
    pros: [...(note ? [note] : []), ...pros.slice(0, 4)],
    cons: [...(watch ? [watch] : []), ...cons.slice(0, 4)],
  };
}

export interface ComparedProsConsInsight {
  slug: string;
  pros: string[];
  cons: string[];
  uniqueWins: string[];
  dealBreakers: string[];
  buyIf: string;
  rawBenchmark: number;
  priceLocal: number | null;
}

/**
 * Computes comparative Pros & Cons battle insights across 2–4 pinned printers:
 * highlights what ONLY a given printer wins, what deal-breakers to accept, and
 * a plain-English "Choose this if..." buyer profile.
 */
export function analyzeComparisonProsCons(
  printers: Printer[],
  country: CountryConfig
): ComparedProsConsInsight[] {
  const enriched = printers.map((p) => {
    const raw = p.rawBenchmarkScore || computeRawBenchmark(p).score;
    const priceInfo = resolveRegionalPrice(p, country);
    const pc = computeProsCons(p, country);
    return { p, raw, priceInfo, pc };
  });

  const maxRaw = enriched.length ? Math.max(...enriched.map((e) => e.raw)) : 0;
  const priced = enriched.filter((e) => e.priceInfo.amount != null);
  const minPrice = priced.length ? Math.min(...priced.map((e) => e.priceInfo.amount!)) : null;
  const maxLitres = enriched.length ? Math.max(...enriched.map((e) => e.p.buildLitres ?? 0)) : 0;
  const minDb = enriched.filter((e) => e.p.noiseDb != null).length
    ? Math.min(...enriched.filter((e) => e.p.noiseDb != null).map((e) => e.p.noiseDb!))
    : null;

  const heatedCount = enriched.filter((e) => e.p.heatedChamber).length;
  const multiCount = enriched.filter((e) => e.p.multiMaterialBool).length;
  const tcCount = enriched.filter((e) => e.p.multiMaterialSystem === "toolchanger").length;
  const resinCount = enriched.filter((e) => e.p.technology === "Resin").length;

  return enriched.map(({ p, raw, priceInfo, pc }) => {
    const uniqueWins: string[] = [];
    const dealBreakers: string[] = [];

    if (enriched.length > 1) {
      if (raw === maxRaw && enriched.filter((e) => e.raw === maxRaw).length === 1) {
        const secondRaw = Math.max(...enriched.filter((e) => e.p.slug !== p.slug).map((e) => e.raw));
        uniqueWins.push(`#1 Hardware Spec Score (+${(raw - secondRaw).toFixed(1)} pts)`);
      }
      if (minPrice != null && priceInfo.amount === minPrice && priced.length > 1) {
        const nextPrice = Math.min(...priced.filter((e) => e.p.slug !== p.slug).map((e) => e.priceInfo.amount!));
        const diff = nextPrice - minPrice;
        if (diff > 5 * country.fxRate) {
          uniqueWins.push(`Lowest price here — saves ${formatMoney(diff, country)} vs next cheapest`);
        }
      }
      if (p.heatedChamber && heatedCount === 1) {
        uniqueWins.push(`Only contender with an active heated chamber (${p.chamberTempC ?? 60}°C)`);
      }
      if (p.multiMaterialSystem === "toolchanger" && tcCount === 1) {
        uniqueWins.push("Only zero-waste multi-toolhead system in this lineup");
      } else if (p.multiMaterialBool && multiCount === 1) {
        uniqueWins.push("Only printer here capable of automatic multi-color printing");
      }
      if (p.technology === "Resin" && resinCount === 1) {
        uniqueWins.push(`Only Resin machine here (${p.xyResolutionUm ?? 20} µm smooth miniature detail)`);
      }
      if ((p.buildLitres ?? 0) === maxLitres && maxLitres > 0 && enriched.filter((e) => (e.p.buildLitres ?? 0) === maxLitres).length === 1) {
        uniqueWins.push(`Largest print volume (${maxLitres} L — ${p.buildX}×${p.buildY}×${p.buildZ} mm)`);
      }
      if (minDb != null && p.noiseDb === minDb && enriched.filter((e) => e.p.noiseDb === minDb).length === 1) {
        uniqueWins.push(`Quietest operation (${Math.round(minDb)} dB)`);
      }
    }

    // Key deal-breakers
    if (p.technology === "Resin") {
      dealBreakers.push("Requires gloves, room ventilation & alcohol wash/cure station");
    } else if (p.enclosure === "Open") {
      dealBreakers.push("Open frame — skip if you want car/outdoor ABS or ASA parts");
    }
    if (!p.multiMaterialBool && multiCount > 0) {
      dealBreakers.push("Single-color only while the other printer supports multi-colour");
    }
    if (priceInfo.amount != null && minPrice != null && priceInfo.amount > minPrice * 1.8) {
      dealBreakers.push(`Costs ${formatMoney(priceInfo.amount - minPrice, country)} more than the budget pick here`);
    }
    if (p.software.cloudRequired) {
      dealBreakers.push("Tied to proprietary cloud/slicer ecosystem");
    }
    if (dealBreakers.length === 0 && pc.cons[0]) {
      dealBreakers.push(pc.cons[0]);
    }

    // Tailored "Choose this if..." plain-English buyer profile
    let buyIf = `Choose ${p.brand} ${p.model} if you want a well-rounded ${p.technology} machine.`;
    if (p.technology === "Resin") {
      buyIf = `Choose ${p.brand} ${p.model} if razor-sharp miniatures, statues, or jewelry matter most and you have a ventilated workspace.`;
    } else if (raw === maxRaw && enriched.length > 1) {
      buyIf = `Choose ${p.brand} ${p.model} if you want the highest spec score here.`;
    } else if (minPrice != null && priceInfo.amount === minPrice && enriched.length > 1) {
      buyIf = `Choose ${p.brand} ${p.model} if you want to spend the least money and it does the jobs you need.`;
    } else if (p.scores.ease >= 9.0) {
      buyIf = `Choose ${p.brand} ${p.model} if you want the easiest first day and simple software.`;
    } else if (p.scores.open >= 8.8) {
      buyIf = `Choose ${p.brand} ${p.model} if open-source longevity, DIY repairs, and zero cloud lock-in matter most to you.`;
    } else if (p.heatedChamber) {
      buyIf = `Choose ${p.brand} ${p.model} if printing tough heat-resistant car, bike, or outdoor parts (ABS/ASA/Nylon) is a priority.`;
    }

    return {
      slug: p.slug,
      pros: pc.pros,
      cons: pc.cons,
      uniqueWins: uniqueWins.slice(0, 3),
      dealBreakers: dealBreakers.slice(0, 2),
      buyIf,
      rawBenchmark: raw,
      priceLocal: priceInfo.amount,
    };
  });
}

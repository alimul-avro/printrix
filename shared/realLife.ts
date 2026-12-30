import type { FilterState, Printer, RegionCode, UnitSystem } from "./types.js";
import { getBuildCube } from "./scoring.js";

const STRONG_MATS = new Set(["ABS", "ASA", "PA", "PC", "PEEK", "PPS", "Tough Resin", "Engineering Resin"]);

export interface RealLifeSummary {
  jobs: string[];
  jobsText: string;
  canMake: string;
  sizeObjectLabel: string;
  firstDay: string;
  assemblyLabel: string;
  strongPlastic: string;
  multiColor: string;
  quietAtHome: string;
  noiseTier: "quiet" | "moderate" | "loud" | "unknown";
  noiseAnalogy: string;
  phoneCamera: string;
  deskSpace: string;
  roomSafety: {
    bedroomSafe: boolean;
    kidPetSafe: boolean;
    ventilationNeeded: boolean;
    summary: string;
  };
  benchyEstimate: string;
  slicerSummary: string;
  phoneAppSummary: string;
}

export function formatLength(mm: number | null, units: UnitSystem): string {
  if (mm == null) return "TBA";
  if (units === "imperial") {
    const inches = (mm / 25.4).toFixed(1);
    return `${inches} in (${Math.round(mm)} mm)`;
  }
  return `${Math.round(mm)} mm (${(mm / 10).toFixed(1)} cm)`;
}

export function formatVolumeDims(p: Printer, units: UnitSystem): string {
  if (p.buildX == null || p.buildY == null || p.buildZ == null) return "Not published yet";
  if (units === "imperial") {
    const x = (p.buildX / 25.4).toFixed(1);
    const y = (p.buildY / 25.4).toFixed(1);
    const z = (p.buildZ / 25.4).toFixed(1);
    return `${x} × ${y} × ${z} in (${Math.round(p.buildX)}×${Math.round(p.buildY)}×${Math.round(p.buildZ)} mm)`;
  }
  return `${Math.round(p.buildX)} × ${Math.round(p.buildY)} × ${Math.round(p.buildZ)} mm`;
}

export function formatTemp(c: number | null, units: UnitSystem): string {
  if (c == null) return "—";
  if (units === "imperial") {
    const f = Math.round((c * 9) / 5 + 32);
    return `${f} °F (${Math.round(c)} °C)`;
  }
  return `${Math.round(c)} °C`;
}

export function formatWeight(kg: number | null, units: UnitSystem): string {
  if (kg == null) return "—";
  if (units === "imperial") {
    return `${(kg * 2.2046).toFixed(1)} lb (${kg.toFixed(1)} kg)`;
  }
  return `${kg.toFixed(1)} kg`;
}

export function computeRealLife(p: Printer, units: UnitSystem = "imperial"): RealLifeSummary {
  if (p.priceUsd == null && p.buildX == null) {
    return {
      jobs: ["Upcoming release"],
      jobsText: "Specs pending release",
      canMake: "Not published yet",
      sizeObjectLabel: "TBA",
      firstDay: "Not published yet",
      assemblyLabel: "TBA",
      strongPlastic: "Not published yet",
      multiColor: p.multiMaterialBool ? "Multi-color planned" : "Not published yet",
      quietAtHome: "Not published yet",
      noiseTier: "unknown",
      noiseAnalogy: "Not tested yet",
      phoneCamera: p.camera ? "Camera planned" : "Not published yet",
      deskSpace: "Dimensions not published yet",
      roomSafety: {
        bedroomSafe: false,
        kidPetSafe: false,
        ventilationNeeded: false,
        summary: "Wait for launch specs before deciding room placement.",
      },
      benchyEstimate: "TBA",
      slicerSummary: p.software.slicer,
      phoneAppSummary: p.software.phoneSummary,
    };
  }

  const s = p.scores;
  const mats = new Set(p.materials);
  const hasStrong = p.materials.some((m) => STRONG_MATS.has(m));
  const cube = getBuildCube(p);

  // 1. Everyday Jobs
  const jobs: string[] = [];
  if (p.technology === "Resin") {
    jobs.push("Ultra-detailed miniatures & figurines");
    if (p.materials.includes("Castable Resin") || p.materials.includes("Dental Resin") || (p.xyResolutionUm ?? 50) <= 25) {
      jobs.push("Jewelry, dental & master models");
    }
    if ((p.buildX ?? 0) >= 210) jobs.push("Large statues & batch minis");
    if (s.business >= 8.4) jobs.push("Small studio / Etsy minis");
  } else {
    if (s.ease >= 8.5 && s.quality >= 8.4) jobs.push("First printer & learning");
    if (s.business >= 8.8) jobs.push("Selling prints (Etsy / print farm)");
    if (hasStrong && (p.enclosure === "Enclosed" || p.heatedChamber) && (p.hotendMax ?? 0) >= 300) {
      jobs.push("Strong car, bike & outdoor parts");
    }
    if (cube != null && cube >= 300) jobs.push("Full cosplay helmets & big props");
    if (mats.has("PETG") && s.quality >= 8.0 && s.ease >= 7.5) jobs.push("Home repairs & functional brackets");
    if (p.multiMaterialBool) jobs.push("Multi-color toys, signs & logos");
    if (s.open >= 8.0) jobs.push("DIY tinkering & long-term upgrades");
  }
  const topJobs = jobs.length ? jobs.slice(0, 3) : ["Everyday home projects"];

  // 2. What it can make (in everyday objects + units)
  let canMake = "Not published yet";
  let sizeObjectLabel = "Everyday parts";
  if (cube != null) {
    const sizeUnit = units === "imperial" ? `${(cube / 25.4).toFixed(1)} in` : `${Math.floor(cube / 10)} cm`;
    if (p.technology === "Resin") {
      if ((p.buildX ?? 0) < 160) {
        sizeObjectLabel = "4–8 tabletop minis at once";
        canMake = `4–8 D&D miniatures, rings, or small busts (up to ${sizeUnit} tall/wide)`;
      } else if ((p.buildX ?? 0) < 230) {
        sizeObjectLabel = "15+ minis or detailed statue";
        canMake = `A full squad of 15+ miniatures or a 1:8 collectible statue (plate ${Math.round(p.buildX ?? 0)} mm wide)`;
      } else {
        sizeObjectLabel = "Large busts & studio batches";
        canMake = `Large collectible statues, props, or 30+ miniatures in one batch (${Math.round(p.buildX ?? 0)} mm plate)`;
      }
    } else if (cube < 200) {
      sizeObjectLabel = "Coffee mug or phone stand";
      canMake = `A coffee mug, phone stand, desk organizer, or small toy (up to ${sizeUnit})`;
    } else if (cube < 240) {
      sizeObjectLabel = "Sneaker or toy car";
      canMake = `A toy car, tool holder, or spare home parts (up to ${sizeUnit})`;
    } else if (cube < 270) {
      sizeObjectLabel = "Soccer ball / large vase";
      canMake = `A soccer-ball-sized model, plant pot, or split helmet (up to ${sizeUnit})`;
    } else if (cube < 300) {
      sizeObjectLabel = "Drone frame or big vase";
      canMake = `A large vase, drone frame, or medium mask in one piece (up to ${sizeUnit})`;
    } else if (cube < 340) {
      sizeObjectLabel = "Full adult cosplay helmet";
      canMake = `A full adult cosplay helmet in one solid piece (up to ${sizeUnit})`;
    } else {
      sizeObjectLabel = "Cosplay armor & big prototypes";
      canMake = `Full cosplay armor, huge helmets, or industrial prototypes (up to ${sizeUnit})`;
    }
  }

  // 3. First day experience
  const mins = p.assemblyMins ?? (s.ease >= 9 ? 15 : s.ease >= 8 ? 30 : s.ease >= 7 ? 60 : 240);
  const assemblyLabel =
    mins <= 20
      ? `~${mins} min unbox & print`
      : mins <= 60
      ? `~${mins} min light assembly`
      : mins <= 180
      ? `~${Math.round(mins / 60)} hrs setup & tuning`
      : `Full DIY kit (${Math.round(mins / 60)}+ hrs build)`;

  let firstDay = "Needs patient tuning first";
  if (p.technology === "Resin") {
    firstDay =
      s.ease >= 8.3
        ? `Easy setup (${assemblyLabel}), plus gloves, ventilation & wash/cure cleanup`
        : `Moderate learning curve — plan time for resin safety, supports & wash/cure`;
  } else if (s.ease >= 9.0) {
    firstDay = `Plug-and-play (${assemblyLabel}) — unbox and print the same hour`;
  } else if (s.ease >= 8.4) {
    firstDay = `Beginner-friendly (${assemblyLabel}) — quick guided setup, then print`;
  } else if (s.ease >= 7.5) {
    firstDay = `Fairly easy (${assemblyLabel}) — follow setup guide, then steady printing`;
  } else if (s.ease >= 6.5) {
    firstDay = `Hands-on setup (${assemblyLabel}) — best if you enjoy learning mechanics`;
  } else {
    firstDay = `Enthusiast kit (${assemblyLabel}) — you build & calibrate it yourself`;
  }

  // 4. Strong plastic / materials
  let strongPlastic = "Everyday plastics only (PLA, PETG)";
  if (p.technology === "Resin") {
    strongPlastic =
      "Resin parts (Standard, ABS-like, Tough/Engineering) — ultra-smooth but more brittle than nylon";
  } else if (p.heatedChamber) {
    strongPlastic = `Yes — active heated chamber (${p.chamberTempC ?? 60}°C): great for ABS, ASA, nylon & hot car parts`;
  } else if (p.enclosure === "Enclosed") {
    strongPlastic = hasStrong
      ? "Yes — enclosed passive chamber: prints ABS, ASA & outdoor parts reliably"
      : "No — closed box keeps dust out, but rated for PLA/PETG/TPU only";
  } else if (p.enclosure === "Optional") {
    strongPlastic = hasStrong
      ? "With add-on enclosure (sold separately): can unlock ABS & ASA later"
      : "Everyday plastics (PLA, PETG, TPU) — enclosure add-on optional";
  } else {
    strongPlastic = hasStrong
      ? "Not advised — open frame lets cool air crack/warp ABS & ASA"
      : "No — open frame is built for safe everyday PLA, PETG & flexible TPU";
  }

  // 5. Multi-color
  let multiColor = "Single color per print (manual spool swap possible)";
  if (p.technology === "Resin") {
    multiColor = "Single resin color per print (most users prime & hand-paint miniatures)";
  } else if (p.multiMaterialSystem === "toolchanger") {
    multiColor = `Yes — true multi-toolhead (${p.multiMaterial}): ultra-fast color swaps with almost zero waste`;
  } else if (p.multiMaterialSystem === "idex" || p.multiMaterialSystem === "dual_extruder") {
    multiColor = `Yes — dual nozzle (${p.multiMaterial}): 2 colors or dissolvable supports cleanly`;
  } else if (p.multiMaterialBool) {
    multiColor = `Yes — ${p.multiMaterial || "multi-color box compatible"} (adds small purge waste on color swaps)`;
  }

  // 6. Quietness + real-life sound analogy
  const db = p.noiseDb;
  let noiseTier: RealLifeSummary["noiseTier"] = "unknown";
  let quietAtHome = "Noise level not published by maker";
  let noiseAnalogy = "Ask reviews before bedroom use";
  if (db != null) {
    if (db <= 46) {
      noiseTier = "quiet";
      quietAtHome = `Very quiet (${Math.round(db)} dB) — comfortable next to a desk`;
      noiseAnalogy = "Like a quiet library or soft refrigerator hum";
    } else if (db <= 50) {
      noiseTier = "quiet";
      quietAtHome = `Quiet (${Math.round(db)} dB) — fine in a home office or living room`;
      noiseAnalogy = "Like quiet rain or a modern dishwasher in the next room";
    } else if (db <= 55) {
      noiseTier = "moderate";
      quietAtHome = `Moderate (${Math.round(db)} dB) — noticeable in a quiet bedroom`;
      noiseAnalogy = "Like a desk fan or quiet conversation";
    } else {
      noiseTier = "loud";
      quietAtHome = `Loud (${Math.round(db)} dB) — best in a spare room, studio, or garage`;
      noiseAnalogy = "Like an air conditioner or loud box fan";
    }
  }

  // 7. Phone camera
  let phoneCamera = "No built-in camera";
  if (p.camera) {
    if (p.software.appKind === "yes") phoneCamera = `Yes — live watch & pause via ${p.software.phoneApp}`;
    else if (p.software.appKind === "web") phoneCamera = "Yes — watch live in your phone browser on home Wi-Fi";
    else phoneCamera = "Built-in camera (check app support)";
  }

  // 8. Desk space
  let deskSpace = "Footprint not published";
  if (p.footprintW && p.footprintD) {
    const maxSide = Math.max(p.footprintW, p.footprintD);
    const dims =
      units === "imperial"
        ? `${(p.footprintW / 25.4).toFixed(1)} × ${(p.footprintD / 25.4).toFixed(1)} in`
        : `${Math.round(p.footprintW / 10)} × ${Math.round(p.footprintD / 10)} cm`;
    const analogy =
      maxSide <= 360
        ? "Small coffee-maker spot"
        : maxSide <= 450
        ? "About a 16-inch laptop spot"
        : maxSide <= 540
        ? "About a countertop microwave"
        : maxSide <= 630
        ? "Needs its own sturdy side table"
        : "Needs a heavy workbench or dedicated stand";
    deskSpace = `${analogy} (${dims})`;
  }

  // 9. Room safety ratings
  const isResin = p.technology === "Resin";
  const bedroomSafe = !isResin && (db == null || db <= 50) && (p.weightKg ?? 10) <= 22;
  const kidPetSafe = !isResin && p.enclosure === "Enclosed";
  const ventilationNeeded = isResin || p.heatedChamber || hasStrong;
  let safetySummary = "Safe for desk/office printing with PLA/PETG.";
  if (isResin) {
    safetySummary =
      "Liquid resin emits strong fumes & irritates skin — use in a ventilated room or garage away from bedrooms, pets & food.";
  } else if (kidPetSafe && bedroomSafe) {
    safetySummary = "Enclosed doors keep curious fingers & pets away from hot parts; quiet enough for a home office.";
  } else if (p.enclosure === "Open") {
    safetySummary =
      "Open frame has exposed hot nozzle & moving bed — great for low-odor PLA in a room, keep away from small kids/pets.";
  } else if (p.heatedChamber) {
    safetySummary = "Enclosed chamber — ventilate room when printing ABS, ASA, or Nylon.";
  }

  // 10. Speed reality check (Benchy boat estimate)
  let benchyEstimate = "~45–60 min standard print";
  if (p.technology === "Resin") {
    const mmHr = p.maxSpeed ?? 70;
    benchyEstimate =
      mmHr >= 120
        ? "~35–50 min for a full plate of miniatures (height sets time, not count!)"
        : "~1.5–2.5 hrs for a full plate of miniatures (prints 1 or 15 in the same time!)";
  } else {
    const spd = p.maxSpeed ?? 250;
    const accel = p.maxAccel ?? 5000;
    if (spd >= 500 && accel >= 15000) benchyEstimate = "~14–18 min speed Benchy (very fast)";
    else if (spd >= 400 && accel >= 10000) benchyEstimate = "~18–25 min Benchy (fast modern speed)";
    else if (spd >= 250) benchyEstimate = "~28–40 min Benchy (solid everyday speed)";
    else benchyEstimate = "~50–70 min Benchy (steady classic pace)";
  }

  return {
    jobs: topJobs,
    jobsText: topJobs.join(" · "),
    canMake,
    sizeObjectLabel,
    firstDay,
    assemblyLabel,
    strongPlastic,
    multiColor,
    quietAtHome,
    noiseTier,
    noiseAnalogy,
    phoneCamera,
    deskSpace,
    roomSafety: {
      bedroomSafe,
      kidPetSafe,
      ventilationNeeded,
      summary: safetySummary,
    },
    benchyEstimate,
    slicerSummary: p.software.slicer,
    phoneAppSummary: p.software.phoneSummary,
  };
}

export interface GuardrailWarning {
  id: string;
  title: string;
  message: string;
  fixLabel?: string;
  fixAction?: Partial<FilterState>;
}

export function detectBeginnerGuardrails(filters: FilterState, region: RegionCode): GuardrailWarning[] {
  const warnings: GuardrailWarning[] = [];

  if (filters.goal === "strong" && filters.enclosure === "Open") {
    warnings.push({
      id: "strong-open",
      title: "Strong plastics (ABS/ASA) hate open breezes",
      message:
        "You picked strong car/outdoor parts AND an Open Frame. In real life, ABS and ASA cool unevenly in open air and crack or peel off the bed. Switch to Enclosed for reliable tough parts.",
      fixLabel: "Switch to Enclosed",
      fixAction: { enclosure: "Enclosed" },
    });
  }

  if (filters.roomPlace === "bedroom" && (filters.technology === "Resin" || filters.goal === "miniatures")) {
    warnings.push({
      id: "resin-bedroom",
      title: "Resin printers are NOT bedroom-safe",
      message:
        "Liquid 3D printing resin releases irritating fumes and requires alcohol washing + nitrile gloves. Never put a resin printer where you sleep. Either place it in a ventilated garage/spare room, or choose a quiet enclosed Filament printer with a 0.2 mm nozzle.",
      fixLabel: "Filter Filament Only",
      fixAction: { technology: "FDM" },
    });
  }

  if (filters.goal === "big" && filters.technology === "Resin") {
    warnings.push({
      id: "big-resin",
      title: "Helmets & big props are much better on Filament (FDM)",
      message:
        "Resin printers excel at ultra-fine small miniatures, but large resin helmets are heavy, brittle, and expensive in liquid resin. Filament printers handle 30 cm+ helmets effortlessly.",
      fixLabel: "Switch to Filament",
      fixAction: { technology: "FDM" },
    });
  }

  if (filters.multiColor === "yes" && filters.technology === "Resin") {
    warnings.push({
      id: "multicolor-resin",
      title: "Resin prints one color at a time",
      message:
        "All consumer resin printers cure a single liquid vat at a time (miniature painters prime & paint them afterward). For automatic multi-color prints, switch to Filament.",
      fixLabel: "Show Multi-Color Filament",
      fixAction: { technology: "FDM" },
    });
  }

  if (filters.localOnly && region === "BD" && filters.technology === "Resin") {
    warnings.push({
      id: "bd-resin",
      title: "Limited local BD resin stock listed",
      message:
        "Most local Bangladesh shop prices tracked here are Filament models. Turn off 'Available locally' to compare global resin models with estimated landed cost.",
      fixLabel: "Include Global Models",
      fixAction: { localOnly: false },
    });
  }

  return warnings;
}

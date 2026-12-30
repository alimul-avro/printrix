import fs from "node:fs";
import path from "node:path";
import { getDb, rebuildFtsIndex } from "./schema.js";
import { DEFAULT_COUNTRIES, brandStocksInRegion } from "../../../shared/regions.js";
import { GLOSSARY_TERMS } from "../../../shared/glossary.js";
import { computeBudgetChampionScore, computeRawBenchmark } from "../../../shared/scoring.js";
import { EXTRA_GLOBAL_PRINTERS } from "./catalogExtra.js";
import type { Printer, PrinterSoftware, RegionCode, ScoreMap } from "../../../shared/types.js";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "../../..");
const LEGACY_JSON_PATH = path.join(PROJECT_ROOT, "data", "printers.json");
const IMG_DIR = path.join(PROJECT_ROOT, "assets", "img");

/** The day the specs and prices in this file set were last collected. Change it only when the data changes. */
const CATALOG_RECORDED_ON = "2026-12-28";

const BRAND_SOFTWARE: Record<string, { slicer: string; alt: string; app: string; kind: PrinterSoftware["appKind"]; lanOnly: boolean; cloudReq: boolean }> = {
  Anycubic: { slicer: "Anycubic Slicer Next", alt: "OrcaSlicer", app: "Anycubic app", kind: "yes", lanOnly: true, cloudReq: false },
  "Bambu Lab": { slicer: "Bambu Studio", alt: "OrcaSlicer", app: "Bambu Handy", kind: "yes", lanOnly: true, cloudReq: false },
  Creality: { slicer: "Creality Print", alt: "OrcaSlicer", app: "Creality Cloud", kind: "yes", lanOnly: true, cloudReq: false },
  Elegoo: { slicer: "Elegoo Slicer", alt: "OrcaSlicer", app: "Elegoo Matrix", kind: "yes", lanOnly: true, cloudReq: false },
  Flashforge: { slicer: "Flash Studio Desktop", alt: "OrcaSlicer", app: "Flash Studio Mobile", kind: "yes", lanOnly: true, cloudReq: false },
  Prusa: { slicer: "PrusaSlicer", alt: "OrcaSlicer", app: "Prusa app", kind: "yes", lanOnly: true, cloudReq: false },
  QIDI: { slicer: "QIDI Studio", alt: "OrcaSlicer", app: "QIDI Maker", kind: "yes", lanOnly: true, cloudReq: false },
  Snapmaker: { slicer: "Snapmaker Orca", alt: "PrusaSlicer", app: "Snapmaker app", kind: "yes", lanOnly: true, cloudReq: false },
  Sovol: { slicer: "Sovol OrcaSlicer", alt: "OrcaSlicer", app: "Mainsail / Fluidd Web", kind: "web", lanOnly: true, cloudReq: false },
  Raise3D: { slicer: "ideaMaker", alt: "PrusaSlicer", app: "RaiseCloud", kind: "yes", lanOnly: true, cloudReq: false },
  UltiMaker: { slicer: "UltiMaker Cura", alt: "Cura", app: "Digital Factory Web", kind: "web", lanOnly: true, cloudReq: false },
  FLSUN: { slicer: "FLSUN Slicer", alt: "OrcaSlicer", app: "Fluidd Web UI", kind: "web", lanOnly: true, cloudReq: false },
  RatRig: { slicer: "OrcaSlicer", alt: "PrusaSlicer", app: "Mainsail Web UI", kind: "web", lanOnly: true, cloudReq: false },
  Voron: { slicer: "OrcaSlicer", alt: "PrusaSlicer", app: "Mainsail / Fluidd Web", kind: "web", lanOnly: true, cloudReq: false },
  Longer: { slicer: "OrcaSlicer", alt: "Cura", app: "Web UI", kind: "web", lanOnly: true, cloudReq: false },
};

function resolveLegacySoftware(p: any): PrinterSoftware {
  const brand = p.brand as string;
  const model = p.model as string;
  if (!p.price_usd) {
    return {
      slicer: BRAND_SOFTWARE[brand]?.slicer ?? "TBA",
      altSlicers: "OrcaSlicer",
      phoneApp: "TBA",
      appKind: "unknown",
      phoneSummary: "App support announced closer to launch",
      lanOnly: true,
      cloudRequired: false,
    };
  }
  if (brand === "Creality" && model === "Ender-3 V3 SE") {
    return {
      slicer: "Creality Print",
      altSlicers: "OrcaSlicer, Cura",
      phoneApp: "No Wi-Fi (SD card)",
      appKind: "none",
      phoneSummary: "No built-in Wi-Fi — load files via SD card or USB",
      lanOnly: true,
      cloudRequired: false,
    };
  }
  if (brand === "Elegoo" && model.startsWith("Neptune 4")) {
    return {
      slicer: "Elegoo Slicer",
      altSlicers: "OrcaSlicer, Cura",
      phoneApp: "Fluidd Web UI",
      appKind: "web",
      phoneSummary: "Open printer's Fluidd web page in phone browser on Wi-Fi",
      lanOnly: true,
      cloudRequired: false,
    };
  }
  const base = BRAND_SOFTWARE[brand] ?? {
    slicer: "OrcaSlicer",
    alt: "PrusaSlicer",
    app: "Web UI",
    kind: "web" as const,
    lanOnly: true,
    cloudReq: false,
  };
  const note = p.status !== "Available" ? " (check at launch)" : "";
  const phoneSummary =
    base.kind === "yes"
      ? `Yes — ${base.app}: watch & control prints from phone${note}`
      : base.kind === "web"
      ? `No app needed — control via printer's web page on Wi-Fi${note}`
      : `No Wi-Fi — SD card only${note}`;

  return {
    slicer: base.slicer,
    altSlicers: base.alt,
    phoneApp: base.app,
    appKind: base.kind,
    phoneSummary,
    lanOnly: base.lanOnly,
    cloudRequired: base.cloudReq,
  };
}

function inferMultiSystem(p: any): Printer["multiMaterialSystem"] {
  const mm = String(p.multi_material || "").toLowerCase();
  const motion = String(p.motion || "").toLowerCase();
  if (!p.multi_material_bool) return "none";
  if (motion.includes("toolchanger") || mm.includes("toolchanger") || mm.includes("toolhead") || mm.includes("vortek")) {
    return "toolchanger";
  }
  if (motion.includes("idex") || mm.includes("idex")) return "idex";
  if (motion.includes("dual") || mm.includes("dual nozzle") || mm.includes("dual extruder")) return "dual_extruder";
  return "ams_box";
}

function computeRegionalSupportMap(brand: string, bdLegacyScore: number, hasBdShop: boolean): Partial<Record<RegionCode, number>> {
  const map: Partial<Record<RegionCode, number>> = {
    BD: hasBdShop ? Math.max(7.8, bdLegacyScore) : Math.min(6.5, bdLegacyScore),
  };
  for (const r of ["US", "UK", "EU", "DE", "NL", "PL", "CA", "AU", "BR", "IN", "JP", "KR", "SG", "AE", "GLOBAL"] as RegionCode[]) {
    if ((r === "EU" || r === "DE" || r === "NL" || r === "PL") && ["Prusa", "UltiMaker", "RatRig", "Sinterit"].includes(brand)) map[r] = 9.7;
    else if (r === "US" && ["Bambu Lab", "Creality", "Elegoo", "Anycubic", "Prusa", "QIDI", "Formlabs", "LulzBot", "Markforged"].includes(brand)) map[r] = 9.2;
    else if (r === "UK" && ["Bambu Lab", "Creality", "Elegoo", "Anycubic", "Prusa", "Flashforge", "Formlabs"].includes(brand)) map[r] = 9.0;
    else if (brandStocksInRegion(brand, r)) map[r] = 8.4;
    else map[r] = 6.2;
  }
  return map;
}

export function seedDatabase(force = false): { printerCount: number; glossaryCount: number; countryCount: number } {
  const db = getDb();

  const existingCount = (db.prepare("SELECT COUNT(*) as c FROM printers").get() as { c: number }).c;
  if (existingCount > 0 && !force) {
    const gCount = (db.prepare("SELECT COUNT(*) as c FROM glossary_terms").get() as { c: number }).c;
    const cCount = (db.prepare("SELECT COUNT(*) as c FROM countries").get() as { c: number }).c;
    return { printerCount: existingCount, glossaryCount: gCount, countryCount: cCount };
  }

  db.exec("BEGIN TRANSACTION;");
  try {
    // 1. Seed Countries
    const upsertCountry = db.prepare(`
      INSERT OR REPLACE INTO countries (
        code, name, short_name, flag, priority, currency, symbol, fx_rate,
        tax_note, tax_multiplier, import_multiplier, voltage, plug_type,
        default_units, electricity_rate, filament_kg_cost, resin_liter_cost,
        top_retailers_json, google_domain
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const c of DEFAULT_COUNTRIES) {
      upsertCountry.run(
        c.code, c.name, c.shortName, c.flag, c.priority ? 1 : 0, c.currency, c.symbol, c.fxRate,
        c.taxNote, c.taxMultiplier, c.importMultiplier, c.voltage, c.plugType,
        c.defaultUnits, c.electricityRate, c.filamentKgCost, c.resinLiterCost,
        JSON.stringify(c.topRetailers), c.googleDomain
      );
    }

    // 2. Seed Glossary Terms
    const upsertTerm = db.prepare(`
      INSERT OR REPLACE INTO glossary_terms (
        id, term, aliases_json, grp, verdict, meaning, real_life_example, why_it_matters
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const t of GLOSSARY_TERMS) {
      upsertTerm.run(t.id, t.term, JSON.stringify(t.aliases), t.group, t.verdict, t.meaning, t.realLifeExample, t.whyItMatters);
    }

    // 3. Prepare Printer & Regional Listing inserts
    const upsertPrinter = db.prepare(`
      INSERT OR REPLACE INTO printers (
        slug, brand, model, technology, status, released, price_usd, list_usd,
        image_url, store_url, spec_url, review_url,
        motion, enclosure, chamber_heating, heated_chamber, chamber_temp_c,
        build_x, build_y, build_z, build_litres, footprint_w, footprint_d, footprint_h, weight_kg,
        max_speed, max_accel, max_flow, hotend_max, bed_max, nozzle, hardened_nozzle,
        extruder_type, quick_swap_nozzle, layer_res_microns, xy_resolution_um, power_watts,
        materials_json, materials_text, multi_material, multi_material_bool, multi_material_system,
        auto_leveling, camera, ai_detection, air_filter, bed_surface, connectivity, firmware,
        noise_db, assembly_mins, warranty,
        scores_json, raw_benchmark_score, budget_score, regional_support_json, software_json,
        note, watch, upcoming_note, is_upcoming, data_note
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?
      )
    `);

    const clearListings = db.prepare("DELETE FROM printer_regional_listings WHERE printer_slug = ?");
    const insertListing = db.prepare(`
      INSERT INTO printer_regional_listings (
        printer_slug, region_code, retailer, price_local, currency, url, deal_type, in_stock, is_official, note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertedSlugs = new Set<string>();

    // 3A. Load 73 legacy printers from data/printers.json
    if (fs.existsSync(LEGACY_JSON_PATH)) {
      const legacy = JSON.parse(fs.readFileSync(LEGACY_JSON_PATH, "utf-8"));
      for (const p of legacy.printers ?? []) {
        const slug = String(p.slug);
        insertedSlugs.add(slug);

        const localImgPath = path.join(IMG_DIR, `${slug}.jpg`);
        const imageUrl = fs.existsSync(localImgPath) ? `/assets/img/${slug}.jpg` : null;

        const oldScores = p.scores ?? {};
        const scores: ScoreMap = {
          quality: Number(oldScores.quality ?? 7.5),
          speed: Number(oldScores.speed ?? 7.5),
          ease: Number(oldScores.ease ?? 7.5),
          reliability: Number(oldScores.reliability ?? 7.5),
          business: Number(oldScores.business ?? 7.0),
          eng: Number(oldScores.eng ?? 6.0),
          compact: Number(oldScores.compact ?? 7.0),
          repair: Number(oldScores.repair ?? 7.0),
          regional: Number(oldScores.local ?? 7.5),
          open: Number(oldScores.open ?? 6.0),
          future: Number(oldScores.future ?? 7.5),
          value: Number(oldScores.value ?? 7.5),
        };

        const hasBdShop = Boolean(p.bd_shop && p.price_bdt);
        const regionalSupport = computeRegionalSupportMap(p.brand, scores.regional, hasBdShop);
        const software = resolveLegacySoftware(p);
        const isDiy = p.brand === "Voron" || p.brand === "RatRig";
        const quickSwap = ["Bambu Lab", "Prusa", "Creality", "Flashforge", "Snapmaker"].includes(p.brand);
        const aiDetection = Boolean(p.camera && (p.brand === "Bambu Lab" || p.brand === "Creality" || p.brand === "QIDI" || p.brand === "Anycubic"));
        const airFilter = p.enclosure === "Enclosed" ? (p.heated_chamber ? "HEPA + Activated Carbon" : "Activated Carbon") : "None";
        const assemblyMins = isDiy ? 900 : scores.ease >= 9 ? 15 : scores.ease >= 8.2 ? 25 : 45;
        const powerWatts = p.heated_chamber ? 850 : (p.build_x ?? 250) >= 320 ? 550 : 350;

        const multiSys = inferMultiSystem(p);
        const tempPrinterObj = {
          slug,
          brand: p.brand,
          model: p.model,
          technology: "FDM" as const,
          status: p.status || "Available",
          released: p.released ?? null,
          priceUsd: p.price_usd ?? null,
          listUsd: p.list_usd ?? null,
          imageUrl,
          storeUrl: p.store_url || "",
          specUrl: p.spec_url || p.store_url || "",
          reviewUrl: p.review_url || "",
          motion: p.motion || "CoreXY",
          enclosure: p.enclosure || "Open",
          chamberHeating: p.chamber_heating || (p.heated_chamber ? "Active" : "No"),
          heatedChamber: Boolean(p.heated_chamber),
          chamberTempC: p.chamber_temp_c ?? null,
          buildX: p.build_x ?? null,
          buildY: p.build_y ?? null,
          buildZ: p.build_z ?? null,
          buildLitres: p.build_litres ?? null,
          footprintW: p.footprint_w ?? null,
          footprintD: p.footprint_d ?? null,
          footprintH: p.footprint_h ?? null,
          weightKg: p.weight_kg ?? null,
          maxSpeed: p.max_speed ?? null,
          maxAccel: p.max_accel ?? null,
          maxFlow: p.max_flow ?? null,
          hotendMax: p.hotend_max ?? null,
          bedMax: p.bed_max ?? null,
          nozzle: p.nozzle || "0.4 mm",
          hardenedNozzle: Boolean(p.hardened_nozzle),
          extruderType: "Direct Drive",
          quickSwapNozzle: quickSwap,
          layerResMicrons: "50–300 µm (0.05–0.30 mm)",
          xyResolutionUm: null,
          powerWatts,
          materials: p.materials ?? [],
          materialsText: p.materials_text || (p.materials ?? []).join(", "),
          multiMaterial: p.multi_material || "No",
          multiMaterialBool: Boolean(p.multi_material_bool),
          multiMaterialSystem: multiSys,
          autoLeveling: Boolean(p.auto_leveling),
          camera: Boolean(p.camera),
          aiDetection,
          airFilter,
          bedSurface: p.bed_surface || "Textured PEI",
          connectivity: p.connectivity || "Wi-Fi, USB",
          firmware: p.firmware || "",
          noiseDb: p.noise_db ?? null,
          assemblyMins,
          warranty: p.brand === "Prusa" ? "2-year warranty (EU/Global)" : "1-year regional warranty (2-year EU)",
          scores,
          rawBenchmarkScore: 0,
          budgetScore: 0,
          regionalSupport,
          software,
          note: p.note || "",
          watch: p.watch || "",
          upcomingNote: p.upcoming_note || "",
          isUpcoming: Boolean(p.is_upcoming),
          dataNote: p.data_note || "",
          listings: [],
        };
        const rawBenchmarkScore = computeRawBenchmark(tempPrinterObj).score;
        const budgetScore = computeBudgetChampionScore(tempPrinterObj);

        upsertPrinter.run(
          slug,
          p.brand,
          p.model,
          "FDM",
          p.status || "Available",
          p.released ?? null,
          p.price_usd ?? null,
          p.list_usd ?? null,
          imageUrl,
          p.store_url || "",
          p.spec_url || p.store_url || "",
          p.review_url || "",
          p.motion || "CoreXY",
          p.enclosure || "Open",
          p.chamber_heating || (p.heated_chamber ? "Active" : "No"),
          p.heated_chamber ? 1 : 0,
          p.chamber_temp_c ?? null,
          p.build_x ?? null,
          p.build_y ?? null,
          p.build_z ?? null,
          p.build_litres ?? null,
          p.footprint_w ?? null,
          p.footprint_d ?? null,
          p.footprint_h ?? null,
          p.weight_kg ?? null,
          p.max_speed ?? null,
          p.max_accel ?? null,
          p.max_flow ?? null,
          p.hotend_max ?? null,
          p.bed_max ?? null,
          p.nozzle || "0.4 mm",
          p.hardened_nozzle ? 1 : 0,
          "Direct Drive",
          quickSwap ? 1 : 0,
          "50–300 µm (0.05–0.30 mm)",
          null,
          powerWatts,
          JSON.stringify(p.materials ?? []),
          p.materials_text || (p.materials ?? []).join(", "),
          p.multi_material || "No",
          p.multi_material_bool ? 1 : 0,
          multiSys,
          p.auto_leveling ? 1 : 0,
          p.camera ? 1 : 0,
          aiDetection ? 1 : 0,
          airFilter,
          p.bed_surface || "Textured PEI",
          p.connectivity || "Wi-Fi, USB",
          p.firmware || "",
          p.noise_db ?? null,
          assemblyMins,
          p.brand === "Prusa" ? "2-year warranty (EU/Global)" : "1-year regional warranty (2-year EU)",
          JSON.stringify(scores),
          rawBenchmarkScore,
          budgetScore,
          JSON.stringify(regionalSupport),
          JSON.stringify(software),
          p.note || "",
          p.watch || "",
          p.upcoming_note || "",
          p.is_upcoming ? 1 : 0,
          p.data_note || ""
        );

        // Seed verified regional listings (US Official + BD verified local shop if present)
        clearListings.run(slug);
        if (p.store_url) {
          insertListing.run(
            slug,
            "US",
            `${p.brand} Official US`,
            p.price_usd ?? null,
            "USD",
            p.store_url,
            p.status === "Pre-order / new" ? "pre-order" : "printer only",
            p.status === "Available" ? 1 : 0,
            1,
            "Official US MSRP / sale price"
          );
        }
        if (p.bd_shop && p.bd_url) {
          insertListing.run(
            slug,
            "BD",
            p.bd_shop,
            p.price_bdt ?? null,
            "BDT",
            p.bd_url,
            p.bd_deal || "printer only",
            1,
            0,
            p.bd_note || "Bangladesh shop"
          );
        }
      }
    }

    // 3B. Seed 42 newly curated global Resin + FDM printers
    for (const p of EXTRA_GLOBAL_PRINTERS) {
      if (insertedSlugs.has(p.slug)) continue;
      insertedSlugs.add(p.slug);

      const localImgPath = path.join(IMG_DIR, `${p.slug}.jpg`);
      const imageUrl = p.imageUrl ?? (fs.existsSync(localImgPath) ? `/assets/img/${p.slug}.jpg` : null);
      const regionalSupport = {
        ...computeRegionalSupportMap(p.brand, 6.0, false),
        ...(p.regionalSupport ?? {}),
      };
      const fullObj: Printer = {
        ...p,
        imageUrl,
        regionalSupport,
        upcomingNote: p.upcomingNote ?? "",
        isUpcoming: Boolean(p.isUpcoming),
        dataNote: p.dataNote ?? "",
        rawBenchmarkScore: 0,
        budgetScore: 0,
        listings: [],
      };
      const rawBenchmarkScore = computeRawBenchmark(fullObj).score;
      const budgetScore = computeBudgetChampionScore(fullObj);

      upsertPrinter.run(
        p.slug,
        p.brand,
        p.model,
        p.technology,
        p.status,
        p.released ?? null,
        p.priceUsd ?? null,
        p.listUsd ?? null,
        imageUrl,
        p.storeUrl,
        p.specUrl,
        p.reviewUrl,
        p.motion,
        p.enclosure,
        p.chamberHeating,
        p.heatedChamber ? 1 : 0,
        p.chamberTempC ?? null,
        p.buildX ?? null,
        p.buildY ?? null,
        p.buildZ ?? null,
        p.buildLitres ?? null,
        p.footprintW ?? null,
        p.footprintD ?? null,
        p.footprintH ?? null,
        p.weightKg ?? null,
        p.maxSpeed ?? null,
        p.maxAccel ?? null,
        p.maxFlow ?? null,
        p.hotendMax ?? null,
        p.bedMax ?? null,
        p.nozzle,
        p.hardenedNozzle ? 1 : 0,
        p.extruderType,
        p.quickSwapNozzle ? 1 : 0,
        p.layerResMicrons,
        p.xyResolutionUm ?? null,
        p.powerWatts ?? null,
        JSON.stringify(p.materials),
        p.materialsText,
        p.multiMaterial,
        p.multiMaterialBool ? 1 : 0,
        p.multiMaterialSystem,
        p.autoLeveling ? 1 : 0,
        p.camera ? 1 : 0,
        p.aiDetection ? 1 : 0,
        p.airFilter,
        p.bedSurface,
        p.connectivity,
        p.firmware,
        p.noiseDb ?? null,
        p.assemblyMins ?? null,
        p.warranty,
        JSON.stringify(p.scores),
        rawBenchmarkScore,
        budgetScore,
        JSON.stringify(regionalSupport),
        JSON.stringify(p.software),
        p.note,
        p.watch,
        p.upcomingNote ?? "",
        p.isUpcoming ? 1 : 0,
        p.dataNote ?? ""
      );

      clearListings.run(p.slug);
      if (p.storeUrl) {
        insertListing.run(
          p.slug,
          "US",
          `${p.brand} Official Store`,
          p.priceUsd ?? null,
          "USD",
          p.storeUrl,
          "printer only",
          p.status === "Available" ? 1 : 0,
          1,
          "Official US MSRP / online price"
        );
      }
    }

    // 4. Default app settings
    const upsertSetting = db.prepare("INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)");
    upsertSetting.run("admin_pin", "");
    upsertSetting.run("default_region", "US");
    upsertSetting.run("catalog_updated", CATALOG_RECORDED_ON);
    upsertSetting.run("auto_sync_enabled", "1");
    upsertSetting.run("auto_sync_interval_hours", "24");

    // Price history, owner reviews, questions, polls, view counts and the wishlist all start EMPTY on purpose.
    // They are filled only by real price syncs and real people. Never seed them with sample entries:
    // sample reviews and invented prices would be shown to readers as if they were real.

    // 5. Rebuild FTS5 index
    rebuildFtsIndex(db);
    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }

  const printerCount = (db.prepare("SELECT COUNT(*) as c FROM printers").get() as { c: number }).c;
  const glossaryCount = (db.prepare("SELECT COUNT(*) as c FROM glossary_terms").get() as { c: number }).c;
  const countryCount = (db.prepare("SELECT COUNT(*) as c FROM countries").get() as { c: number }).c;
  return { printerCount, glossaryCount, countryCount };
}

// Allow running directly via `npm run seed`
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isMain) {
  const force = process.argv.includes("--force");
  const result = seedDatabase(force);
  console.log(
    `[PRINTRIX SQLite] Seeded ${result.printerCount} printers, ${result.glossaryCount} glossary terms, ${result.countryCount} countries.`
  );
}

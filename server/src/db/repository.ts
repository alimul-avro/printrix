import fs from "node:fs";
import path from "node:path";
import { getDb, rebuildFtsIndex } from "./schema.js";
import { computeBudgetChampionScore, computeRawBenchmark } from "../../../shared/scoring.js";
import { computeDealStatus } from "../../../shared/projects.js";
import { brandStocksInRegion } from "../../../shared/regions.js";
import type {
  BrandSummary,
  ChangelogEntry,
  CommunityPoll,
  CountryConfig,
  DealSummary,
  GaragePrinter,
  GlossaryTerm,
  HealthAuditReport,
  PriceAlert,
  PriceHistoryPoint,
  Printer,
  PrinterQuestion,
  PrinterReview,
  RegionCode,
  RegionalListing,
  SavedComparison,
  SavedPreset,
  ScoreMap,
  ShortlistItem,
  SpecCorrection,
  SpoolItem,
  SyncRunRecord,
  TrendingPrinter,
  WishlistItem,
} from "../../../shared/types.js";

function mapCountry(r: any): CountryConfig {
  return {
    code: r.code as RegionCode,
    name: r.name,
    shortName: r.short_name,
    flag: r.flag,
    priority: Boolean(r.priority),
    currency: r.currency,
    symbol: r.symbol,
    fxRate: Number(r.fx_rate),
    taxNote: r.tax_note,
    taxMultiplier: Number(r.tax_multiplier),
    importMultiplier: Number(r.import_multiplier),
    voltage: r.voltage,
    plugType: r.plug_type,
    defaultUnits: r.default_units === "imperial" ? "imperial" : "metric",
    electricityRate: Number(r.electricity_rate),
    filamentKgCost: Number(r.filament_kg_cost),
    resinLiterCost: Number(r.resin_liter_cost),
    topRetailers: JSON.parse(r.top_retailers_json || "[]"),
    googleDomain: r.google_domain,
  };
}

function mapListing(r: any): RegionalListing {
  return {
    id: Number(r.id),
    printerSlug: r.printer_slug,
    regionCode: r.region_code as RegionCode,
    retailer: r.retailer,
    priceLocal: r.price_local != null ? Number(r.price_local) : null,
    currency: r.currency,
    url: r.url,
    dealType: r.deal_type,
    inStock: Boolean(r.in_stock),
    isOfficial: Boolean(r.is_official),
    note: r.note || "",
  };
}

function mapPrinter(
  r: any,
  listingsBySlug: Map<string, RegionalListing[]>,
  dealsBySlug?: Map<string, DealSummary>,
  reviewsBySlug?: Map<string, { avg: number; count: number }>
): Printer {
  const revStat = reviewsBySlug?.get(r.slug);
  return {
    slug: r.slug,
    brand: r.brand,
    model: r.model,
    technology: r.technology === "Resin" ? "Resin" : "FDM",
    status: r.status,
    released: r.released != null ? Number(r.released) : null,
    priceUsd: r.price_usd != null ? Number(r.price_usd) : null,
    listUsd: r.list_usd != null ? Number(r.list_usd) : null,
    imageUrl: r.image_url || null,
    storeUrl: r.store_url || "",
    specUrl: r.spec_url || "",
    reviewUrl: r.review_url || "",
    motion: r.motion || "",
    enclosure: r.enclosure,
    chamberHeating: r.chamber_heating || "No",
    heatedChamber: Boolean(r.heated_chamber),
    chamberTempC: r.chamber_temp_c != null ? Number(r.chamber_temp_c) : null,
    buildX: r.build_x != null ? Number(r.build_x) : null,
    buildY: r.build_y != null ? Number(r.build_y) : null,
    buildZ: r.build_z != null ? Number(r.build_z) : null,
    buildLitres: r.build_litres != null ? Number(r.build_litres) : null,
    footprintW: r.footprint_w != null ? Number(r.footprint_w) : null,
    footprintD: r.footprint_d != null ? Number(r.footprint_d) : null,
    footprintH: r.footprint_h != null ? Number(r.footprint_h) : null,
    weightKg: r.weight_kg != null ? Number(r.weight_kg) : null,
    maxSpeed: r.max_speed != null ? Number(r.max_speed) : null,
    maxAccel: r.max_accel != null ? Number(r.max_accel) : null,
    maxFlow: r.max_flow != null ? Number(r.max_flow) : null,
    hotendMax: r.hotend_max != null ? Number(r.hotend_max) : null,
    bedMax: r.bed_max != null ? Number(r.bed_max) : null,
    nozzle: r.nozzle || "",
    hardenedNozzle: Boolean(r.hardened_nozzle),
    extruderType: r.extruder_type || "Direct Drive",
    quickSwapNozzle: Boolean(r.quick_swap_nozzle),
    layerResMicrons: r.layer_res_microns || "",
    xyResolutionUm: r.xy_resolution_um != null ? Number(r.xy_resolution_um) : null,
    powerWatts: r.power_watts != null ? Number(r.power_watts) : null,
    materials: JSON.parse(r.materials_json || "[]"),
    materialsText: r.materials_text || "",
    multiMaterial: r.multi_material || "No",
    multiMaterialBool: Boolean(r.multi_material_bool),
    multiMaterialSystem: r.multi_material_system || "none",
    autoLeveling: Boolean(r.auto_leveling),
    camera: Boolean(r.camera),
    aiDetection: Boolean(r.ai_detection),
    airFilter: r.air_filter || "None",
    bedSurface: r.bed_surface || "",
    connectivity: r.connectivity || "",
    firmware: r.firmware || "",
    noiseDb: r.noise_db != null ? Number(r.noise_db) : null,
    assemblyMins: r.assembly_mins != null ? Number(r.assembly_mins) : null,
    warranty: r.warranty || "",
    scores: JSON.parse(r.scores_json),
    rawBenchmarkScore: Number(r.raw_benchmark_score || 0),
    budgetScore: Number(r.budget_score || 0),
    regionalSupport: JSON.parse(r.regional_support_json || "{}"),
    software: JSON.parse(r.software_json),
    note: r.note || "",
    watch: r.watch || "",
    upcomingNote: r.upcoming_note || "",
    isUpcoming: Boolean(r.is_upcoming),
    dataNote: r.data_note || "",
    lastSyncedAt: r.last_synced_at || null,
    listings: listingsBySlug.get(r.slug) ?? [],
    deal: dealsBySlug?.get(r.slug),
    ratingAvg: revStat ? Math.round(revStat.avg * 10) / 10 : null,
    reviewCount: revStat ? revStat.count : 0,
  };
}

export function getAllCountries(): CountryConfig[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM countries ORDER BY priority DESC, rowid ASC").all();
  return rows.map(mapCountry);
}

export function updateCountry(code: RegionCode, patch: Partial<Pick<CountryConfig, "fxRate" | "taxMultiplier" | "importMultiplier" | "electricityRate" | "filamentKgCost" | "resinLiterCost">>): CountryConfig | null {
  const db = getDb();
  const existing = db.prepare("SELECT * FROM countries WHERE code = ?").get(code);
  if (!existing) return null;
  db.prepare(`
    UPDATE countries
    SET fx_rate = ?, tax_multiplier = ?, import_multiplier = ?, electricity_rate = ?, filament_kg_cost = ?, resin_liter_cost = ?
    WHERE code = ?
  `).run(
    patch.fxRate ?? Number((existing as any).fx_rate),
    patch.taxMultiplier ?? Number((existing as any).tax_multiplier),
    patch.importMultiplier ?? Number((existing as any).import_multiplier),
    patch.electricityRate ?? Number((existing as any).electricity_rate),
    patch.filamentKgCost ?? Number((existing as any).filament_kg_cost),
    patch.resinLiterCost ?? Number((existing as any).resin_liter_cost),
    code
  );
  const updated = db.prepare("SELECT * FROM countries WHERE code = ?").get(code);
  return updated ? mapCountry(updated) : null;
}

export function getAllPrinters(search?: string): Printer[] {
  const db = getDb();
  const listingRows = db.prepare("SELECT * FROM printer_regional_listings ORDER BY is_official DESC, id ASC").all();
  const listingsBySlug = new Map<string, RegionalListing[]>();
  for (const lr of listingRows) {
    const item = mapListing(lr);
    const arr = listingsBySlug.get(item.printerSlug) ?? [];
    arr.push(item);
    listingsBySlug.set(item.printerSlug, arr);
  }

  let rows: any[];
  const q = (search ?? "").trim();
  if (q.length > 0) {
    // Sanitize FTS5 tokens cleanly (alphanumeric prefix match)
    const tokens = q
      .replace(/[^\w\s-]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 0)
      .map((t) => `"${t.replace(/"/g, "")}"*`);

    if (tokens.length > 0) {
      const ftsQuery = tokens.join(" AND ");
      try {
        rows = db
          .prepare(`
            SELECT p.* FROM printers p
            JOIN printers_fts f ON f.slug = p.slug
            WHERE printers_fts MATCH ?
            ORDER BY bm25(printers_fts), p.brand, p.model
          `)
          .all(ftsQuery);
      } catch {
        rows = [];
      }
      // Fallback substring LIKE search if FTS had zero hits (e.g., hyphenated numbers like "e3" or "3d")
      if (rows.length === 0) {
        const like = `%${q.toLowerCase()}%`;
        rows = db
          .prepare(`
            SELECT * FROM printers
            WHERE lower(brand || ' ' || model || ' ' || materials_text || ' ' || motion || ' ' || firmware || ' ' || note) LIKE ?
            ORDER BY brand, model
          `)
          .all(like);
      }
    } else {
      rows = db.prepare("SELECT * FROM printers ORDER BY brand, model").all();
    }
  } else {
    rows = db.prepare("SELECT * FROM printers ORDER BY brand, model").all();
  }

  const historyBySlug = new Map<string, PriceHistoryPoint[]>();
  const historyRows = db
    .prepare("SELECT id, printer_slug, price_usd, recorded_at, source FROM price_history ORDER BY recorded_at ASC, id ASC")
    .all();
  for (const hr of historyRows as any[]) {
    const pt: PriceHistoryPoint = {
      id: Number(hr.id),
      printerSlug: hr.printer_slug,
      priceUsd: Number(hr.price_usd),
      recordedAt: hr.recorded_at,
      source: hr.source || "tracked",
    };
    const arr = historyBySlug.get(pt.printerSlug) ?? [];
    arr.push(pt);
    historyBySlug.set(pt.printerSlug, arr);
  }

  const dealsBySlug = new Map<string, DealSummary>();
  for (const r of rows) {
    const curUsd = r.price_usd != null ? Number(r.price_usd) : null;
    dealsBySlug.set(r.slug, computeDealStatus(curUsd, historyBySlug.get(r.slug) ?? [], r.list_usd != null ? Number(r.list_usd) : null));
  }

  const reviewStatsBySlug = new Map<string, { avg: number; count: number }>();
  const revRows = db
    .prepare("SELECT printer_slug, AVG(rating) as avg_rating, COUNT(*) as cnt FROM printer_reviews GROUP BY printer_slug")
    .all();
  for (const rr of revRows as any[]) {
    reviewStatsBySlug.set(rr.printer_slug, { avg: Number(rr.avg_rating), count: Number(rr.cnt) });
  }

  return rows.map((r) => mapPrinter(r, listingsBySlug, dealsBySlug, reviewStatsBySlug));
}

export function getPrinterBySlug(slug: string): Printer | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM printers WHERE slug = ?").get(slug) as any;
  if (!row) return null;
  const listings = db
    .prepare("SELECT * FROM printer_regional_listings WHERE printer_slug = ? ORDER BY is_official DESC, id ASC")
    .all(slug)
    .map(mapListing);
  const map = new Map<string, RegionalListing[]>([[slug, listings]]);
  const hist = getPriceHistory(slug);
  const curUsd = row.price_usd != null ? Number(row.price_usd) : null;
  const deals = new Map<string, DealSummary>([[slug, computeDealStatus(curUsd, hist, row.list_usd != null ? Number(row.list_usd) : null)]]);
  const revRow = db
    .prepare("SELECT AVG(rating) as avg_rating, COUNT(*) as cnt FROM printer_reviews WHERE printer_slug = ?")
    .get(slug) as any;
  const reviews = new Map<string, { avg: number; count: number }>();
  if (revRow && Number(revRow.cnt) > 0) {
    reviews.set(slug, { avg: Number(revRow.avg_rating), count: Number(revRow.cnt) });
  }
  return mapPrinter(row, map, deals, reviews);
}

export function upsertPrinterRecord(p: Printer): Printer {
  const db = getDb();
  const rawBenchmarkScore = computeRawBenchmark(p).score;
  const budgetScore = computeBudgetChampionScore(p);
  db.prepare(`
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
      note, watch, upcoming_note, is_upcoming, data_note, last_synced_at, updated_at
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
      ?, ?, ?, ?, ?, ?, datetime('now')
    )
  `).run(
    p.slug, p.brand, p.model, p.technology, p.status, p.released, p.priceUsd, p.listUsd,
    p.imageUrl, p.storeUrl, p.specUrl, p.reviewUrl,
    p.motion, p.enclosure, p.chamberHeating, p.heatedChamber ? 1 : 0, p.chamberTempC,
    p.buildX, p.buildY, p.buildZ, p.buildLitres, p.footprintW, p.footprintD, p.footprintH, p.weightKg,
    p.maxSpeed, p.maxAccel, p.maxFlow, p.hotendMax, p.bedMax, p.nozzle, p.hardenedNozzle ? 1 : 0,
    p.extruderType, p.quickSwapNozzle ? 1 : 0, p.layerResMicrons, p.xyResolutionUm, p.powerWatts,
    JSON.stringify(p.materials), p.materialsText, p.multiMaterial, p.multiMaterialBool ? 1 : 0, p.multiMaterialSystem,
    p.autoLeveling ? 1 : 0, p.camera ? 1 : 0, p.aiDetection ? 1 : 0, p.airFilter, p.bedSurface, p.connectivity, p.firmware,
    p.noiseDb, p.assemblyMins, p.warranty,
    JSON.stringify(p.scores), rawBenchmarkScore, budgetScore, JSON.stringify(p.regionalSupport), JSON.stringify(p.software),
    p.note, p.watch, p.upcomingNote, p.isUpcoming ? 1 : 0, p.dataNote, p.lastSyncedAt ?? null
  );
  rebuildFtsIndex(db);
  return getPrinterBySlug(p.slug)!;
}

export function updatePrinterImageUrl(slug: string, imageUrl: string): void {
  const db = getDb();
  db.prepare("UPDATE printers SET image_url = ?, updated_at = datetime('now') WHERE slug = ?").run(imageUrl, slug);
}

export function updatePrinterLivePrice(slug: string, priceUsd: number, listUsd: number | null): void {
  const db = getDb();
  const p = getPrinterBySlug(slug);
  if (!p) return;
  const updated: Printer = { ...p, priceUsd, listUsd: listUsd ?? p.listUsd, lastSyncedAt: new Date().toISOString() };
  const rawScore = computeRawBenchmark(updated).score;
  const budScore = computeBudgetChampionScore(updated);
  db.prepare(`
    UPDATE printers
    SET price_usd = ?, list_usd = ?, raw_benchmark_score = ?, budget_score = ?, last_synced_at = datetime('now'), updated_at = datetime('now')
    WHERE slug = ?
  `).run(priceUsd, updated.listUsd, rawScore, budScore, slug);
  recordPriceSnapshot(slug, priceUsd, "auto_sync");
}

// --- V4 Price History, Community Reviews, Q&A & Brand Leaderboard ---
export function getPriceHistory(slug: string): PriceHistoryPoint[] {
  const db = getDb();
  return db
    .prepare("SELECT id, printer_slug, price_usd, recorded_at, source FROM price_history WHERE printer_slug = ? ORDER BY recorded_at ASC, id ASC")
    .all(slug)
    .map((r: any) => ({
      id: Number(r.id),
      printerSlug: r.printer_slug,
      priceUsd: Number(r.price_usd),
      recordedAt: r.recorded_at,
      source: r.source || "tracked",
    }));
}

export function recordPriceSnapshot(slug: string, priceUsd: number, source = "auto_sync", recordedAt?: string): void {
  const db = getDb();
  const dt = recordedAt || new Date().toISOString().slice(0, 10);
  db.prepare("INSERT INTO price_history (printer_slug, price_usd, recorded_at, source) VALUES (?, ?, ?, ?)").run(
    slug,
    Math.round(priceUsd),
    dt,
    source
  );
}

export function getReviews(slug: string): PrinterReview[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM printer_reviews WHERE printer_slug = ? ORDER BY helpful_count DESC, id DESC")
    .all(slug)
    .map((r: any) => ({
      id: Number(r.id),
      printerSlug: r.printer_slug,
      author: r.author,
      regionCode: (r.region_code || "US") as RegionCode,
      skillLevel: (r.skill_level || "Beginner") as PrinterReview["skillLevel"],
      rating: Number(r.rating),
      title: r.title,
      pros: r.pros || "",
      cons: r.cons || "",
      monthsOwned: Number(r.months_owned || 1),
      helpfulCount: Number(r.helpful_count || 0),
      createdAt: r.created_at,
    }));
}

export function createReview(input: {
  printerSlug: string;
  author: string;
  regionCode: RegionCode;
  skillLevel: PrinterReview["skillLevel"];
  rating: number;
  title: string;
  pros: string;
  cons: string;
  monthsOwned: number;
}): PrinterReview {
  const db = getDb();
  const res = db
    .prepare(`
      INSERT INTO printer_reviews (printer_slug, author, region_code, skill_level, rating, title, pros, cons, months_owned)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      input.printerSlug,
      input.author.trim(),
      input.regionCode,
      input.skillLevel,
      input.rating,
      input.title.trim(),
      input.pros.trim(),
      input.cons.trim(),
      input.monthsOwned
    );
  const row = db.prepare("SELECT * FROM printer_reviews WHERE id = ?").get(Number(res.lastInsertRowid)) as any;
  return {
    id: Number(row.id),
    printerSlug: row.printer_slug,
    author: row.author,
    regionCode: row.region_code as RegionCode,
    skillLevel: row.skill_level as PrinterReview["skillLevel"],
    rating: Number(row.rating),
    title: row.title,
    pros: row.pros,
    cons: row.cons,
    monthsOwned: Number(row.months_owned),
    helpfulCount: Number(row.helpful_count),
    createdAt: row.created_at,
  };
}

export function upvoteReview(id: number): PrinterReview | null {
  const db = getDb();
  db.prepare("UPDATE printer_reviews SET helpful_count = helpful_count + 1 WHERE id = ?").run(id);
  const row = db.prepare("SELECT * FROM printer_reviews WHERE id = ?").get(id) as any;
  if (!row) return null;
  return {
    id: Number(row.id),
    printerSlug: row.printer_slug,
    author: row.author,
    regionCode: row.region_code as RegionCode,
    skillLevel: row.skill_level as PrinterReview["skillLevel"],
    rating: Number(row.rating),
    title: row.title,
    pros: row.pros,
    cons: row.cons,
    monthsOwned: Number(row.months_owned),
    helpfulCount: Number(row.helpful_count),
    createdAt: row.created_at,
  };
}

export function deleteReview(id: number): boolean {
  const db = getDb();
  return Number(db.prepare("DELETE FROM printer_reviews WHERE id = ?").run(id).changes) > 0;
}

export function getQuestions(slug: string): PrinterQuestion[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM printer_questions WHERE printer_slug = ? ORDER BY CASE WHEN answer IS NOT NULL THEN 0 ELSE 1 END, id DESC")
    .all(slug)
    .map((r: any) => ({
      id: Number(r.id),
      printerSlug: r.printer_slug,
      author: r.author,
      question: r.question,
      answer: r.answer || null,
      answeredBy: r.answered_by || null,
      createdAt: r.created_at,
    }));
}

export function createQuestion(printerSlug: string, author: string, question: string): PrinterQuestion {
  const db = getDb();
  const res = db
    .prepare("INSERT INTO printer_questions (printer_slug, author, question) VALUES (?, ?, ?)")
    .run(printerSlug, author.trim(), question.trim());
  const row = db.prepare("SELECT * FROM printer_questions WHERE id = ?").get(Number(res.lastInsertRowid)) as any;
  return {
    id: Number(row.id),
    printerSlug: row.printer_slug,
    author: row.author,
    question: row.question,
    answer: row.answer || null,
    answeredBy: row.answered_by || null,
    createdAt: row.created_at,
  };
}

export function answerQuestion(id: number, answer: string, answeredBy: string): PrinterQuestion | null {
  const db = getDb();
  db.prepare("UPDATE printer_questions SET answer = ?, answered_by = ? WHERE id = ?").run(answer.trim(), answeredBy.trim(), id);
  const row = db.prepare("SELECT * FROM printer_questions WHERE id = ?").get(id) as any;
  if (!row) return null;
  return {
    id: Number(row.id),
    printerSlug: row.printer_slug,
    author: row.author,
    question: row.question,
    answer: row.answer || null,
    answeredBy: row.answered_by || null,
    createdAt: row.created_at,
  };
}

export function deleteQuestion(id: number): boolean {
  const db = getDb();
  return Number(db.prepare("DELETE FROM printer_questions WHERE id = ?").run(id).changes) > 0;
}

const BRAND_PROFILES: Record<string, { summary: string; watchOut: string }> = {
  "Bambu Lab": {
    summary: "The 'Apple' of 3D printing — effortless out-of-the-box speed, polished phone app, and industry-leading AMS multi-color combos.",
    watchOut: "Closed-source firmware & tighter ecosystem security compared to open Klipper printers.",
  },
  Prusa: {
    summary: "Legendary European engineering, 24/7 live human support, multi-year upgrade paths, and zero-waste 5-toolhead multi-material mastery.",
    watchOut: "Costs more upfront than Chinese rivals, though resale value and repairability are unmatched.",
  },
  Creality: {
    summary: "Massive global parts availability everywhere on Earth — from sub-$200 starter bedslingers to the flagship K2 Plus 350mm CoreXY.",
    watchOut: "Quality control varies across product lines; stick to newer K1C / K2 / Hi / Ender-3 V3 series.",
  },
  Elegoo: {
    summary: "Value kings in both ultra-sharp MSLA resin (Mars/Saturn) and CoreXY FDM (Centauri Carbon) with friendly support.",
    watchOut: "Resin models require careful room ventilation & IPA washing gear.",
  },
  Anycubic: {
    summary: "Pioneers of affordable heated-dryer ACE Pro multi-color bundles and ultra-fast 14K resin machines.",
    watchOut: "Slicer/app ecosystem isn't quite as polished as Bambu Studio or PrusaSlicer yet.",
  },
  QIDI: {
    summary: "Engineering-filament specialists — active heated chambers (60–65°C) and 350°C hotends for warp-free ABS, ASA, and Carbon Nylon.",
    watchOut: "Built for strength and heat first rather than silent bedroom aesthetics.",
  },
  Sovol: {
    summary: "Best bang-for-buck open-source Klipper hardware (including Voron-inspired SV08 and Zero) with zero cloud lock-in.",
    watchOut: "Slightly more DIY tuning than plug-and-play consumer boxes.",
  },
  Formlabs: {
    summary: "Professional dental, jewelry, and engineering resin workhorses with cartridge ecosystems and certified medical/tough resins.",
    watchOut: "Proprietary resin cartridges and tanks cost significantly more than hobby MSLA bottles.",
  },
  Flashforge: {
    summary: "Classroom & beginner-safe enclosed workhorses with ultra-fast 3-second snap-in nozzles and rock-solid reliability.",
    watchOut: "Smaller build volumes on entry Adventurer models compared to 256mm rivals.",
  },
  Phrozen: {
    summary: "Boutique miniature-sculpting leaders pushing extreme XY detail (14K–16K) and massive Mega resin plates.",
    watchOut: "Replacement LCD screens and nFEP films are pricier than budget brands.",
  },
  Snapmaker: {
    summary: "All-metal modular 3-in-1 (3D print + Laser + CNC) and groundbreaking 4-toolhead U1 multi-color engineering.",
    watchOut: "Modular 3-in-1 rigs print slower than dedicated CoreXY speed machines.",
  },
  Voron: {
    summary: "Gold-standard open-source DIY CoreXY machines built from scratch with pure Klipper and infinite community mods.",
    watchOut: "Requires 15–30+ hours of self-assembly, wiring, and Klipper tuning — not for first-day beginners.",
  },
  RatRig: {
    summary: "Industrial-rigid European open-source kit beasts (up to 500mm beds & dual-head IDEX) built for speed and scale.",
    watchOut: "Kit assembly required; hefty footprint needs a sturdy workbench.",
  },
  FLSUN: {
    summary: "Hypnotic high-speed Delta towers capable of blistering 1,000+ mm/s showcase speed on tall cylindrical prints.",
    watchOut: "Round build plates waste space on rectangular boxes; louder high-RPM cooling blowers.",
  },
  Raise3D: {
    summary: "Enterprise dual-extruder & industrial IDEX workhorses designed for factory floors, jigs, and 24/7 commercial uptime.",
    watchOut: "Enterprise pricing ($2,500–$6,000+) is overkill for home hobbyists.",
  },
  UltiMaker: {
    summary: "Trusted university, school, and corporate office ecosystem backed by UltiMaker Cura and 300+ verified material profiles.",
    watchOut: "Uses 2.85mm filament on S-series (harder to find cheap hobby spools) and carries enterprise pricing.",
  },
};

export function getBrandSummaries(): BrandSummary[] {
  const printers = getAllPrinters();
  const byBrand = new Map<string, Printer[]>();
  for (const p of printers) {
    const arr = byBrand.get(p.brand) ?? [];
    arr.push(p);
    byBrand.set(p.brand, arr);
  }

  const regions: RegionCode[] = ["US", "UK", "EU", "DE", "NL", "PL", "CA", "AU", "BR", "IN", "JP", "KR", "SG", "AE", "BD"];
  const list: BrandSummary[] = [];

  for (const [brand, items] of byBrand.entries()) {
    const sortedByRaw = [...items].sort((a, b) => b.rawBenchmarkScore - a.rawBenchmarkScore);
    const flagship = sortedByRaw[0];
    const priced = items.map((p) => p.priceUsd).filter((v): v is number => v != null && v > 0);
    const avg = (fn: (p: Printer) => number) =>
      Math.round((items.reduce((acc, p) => acc + fn(p), 0) / items.length) * 10) / 10;

    const profile = BRAND_PROFILES[brand] ?? {
      summary: `Specialized 3D printer maker with ${items.length} cataloged model${items.length > 1 ? "s" : ""} (flagship: ${flagship.model}).`,
      watchOut: "Check local spare-part availability and community slicer profiles before purchasing.",
    };

    list.push({
      brand,
      totalModels: items.length,
      fdmCount: items.filter((p) => p.technology === "FDM").length,
      resinCount: items.filter((p) => p.technology === "Resin").length,
      topRawBenchmark: flagship.rawBenchmarkScore,
      avgRawBenchmark: avg((p) => p.rawBenchmarkScore),
      avgEase: avg((p) => p.scores.ease),
      avgOpenSource: avg((p) => p.scores.open),
      avgValue: avg((p) => p.scores.value),
      flagshipSlug: flagship.slug,
      flagshipModel: flagship.model,
      flagshipImage: flagship.imageUrl,
      minPriceUsd: priced.length ? Math.min(...priced) : null,
      maxPriceUsd: priced.length ? Math.max(...priced) : null,
      warehouses: regions.filter((r) => brandStocksInRegion(brand, r)),
      summary: profile.summary,
      watchOut: profile.watchOut,
    });
  }

  return list.sort((a, b) => b.totalModels - a.totalModels || b.topRawBenchmark - a.topRawBenchmark);
}

// --- V5 Price Alerts, Community Polls, Spec Corrections & Local Popularity Telemetry ---
export function getPriceAlerts(): PriceAlert[] {
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT a.*, p.price_usd AS current_usd
      FROM price_alerts a
      LEFT JOIN printers p ON p.slug = a.printer_slug
      ORDER BY a.id DESC
    `)
    .all();
  return rows.map((r: any) => ({
    id: Number(r.id),
    printerSlug: r.printer_slug,
    targetUsd: Number(r.target_usd),
    regionCode: (r.region_code || "US") as RegionCode,
    note: r.note || "",
    triggered: r.current_usd != null && Number(r.current_usd) <= Number(r.target_usd),
    createdAt: r.created_at,
  }));
}

export function createPriceAlert(printerSlug: string, targetUsd: number, regionCode: RegionCode, note: string): PriceAlert {
  const db = getDb();
  const res = db
    .prepare("INSERT INTO price_alerts (printer_slug, target_usd, region_code, note) VALUES (?, ?, ?, ?)")
    .run(printerSlug, Math.round(targetUsd), regionCode, note.trim());
  const all = getPriceAlerts();
  return all.find((a) => a.id === Number(res.lastInsertRowid)) ?? all[0];
}

export function deletePriceAlert(id: number): boolean {
  const db = getDb();
  return Number(db.prepare("DELETE FROM price_alerts WHERE id = ?").run(id).changes) > 0;
}

export function getCommunityPolls(): CommunityPoll[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM community_polls ORDER BY id ASC").all();
  return rows.map((r: any) => {
    const options = JSON.parse(r.options_json || "[]") as Array<{ slug: string; label: string; votes: number }>;
    const totalVotes = options.reduce((s, o) => s + Number(o.votes || 0), 0);
    return {
      id: r.id,
      title: r.title,
      subtitle: r.subtitle || "",
      options,
      totalVotes,
    };
  });
}

export function voteCommunityPoll(pollId: string, optionSlug: string): CommunityPoll | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM community_polls WHERE id = ?").get(pollId) as any;
  if (!row) return null;
  const options = JSON.parse(row.options_json || "[]") as Array<{ slug: string; label: string; votes: number }>;
  const target = options.find((o) => o.slug === optionSlug);
  if (!target) return null;
  target.votes = Number(target.votes || 0) + 1;
  db.prepare("UPDATE community_polls SET options_json = ? WHERE id = ?").run(JSON.stringify(options), pollId);
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle || "",
    options,
    totalVotes: options.reduce((s, o) => s + Number(o.votes || 0), 0),
  };
}

export function getSpecCorrections(): SpecCorrection[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM spec_corrections ORDER BY id DESC LIMIT 50")
    .all()
    .map((r: any) => ({
      id: Number(r.id),
      printerSlug: r.printer_slug,
      field: r.field,
      suggestedValue: r.suggested_value,
      sourceUrl: r.source_url || "",
      submittedBy: r.submitted_by || "Community",
      status: r.status === "reviewed" ? "reviewed" : "open",
      createdAt: r.created_at,
    }));
}

export function createSpecCorrection(input: {
  printerSlug: string;
  field: string;
  suggestedValue: string;
  sourceUrl: string;
  submittedBy: string;
}): SpecCorrection {
  const db = getDb();
  const res = db
    .prepare(`
      INSERT INTO spec_corrections (printer_slug, field, suggested_value, source_url, submitted_by)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(input.printerSlug, input.field.trim(), input.suggestedValue.trim(), input.sourceUrl.trim(), input.submittedBy.trim());
  const row = db.prepare("SELECT * FROM spec_corrections WHERE id = ?").get(Number(res.lastInsertRowid)) as any;
  return {
    id: Number(row.id),
    printerSlug: row.printer_slug,
    field: row.field,
    suggestedValue: row.suggested_value,
    sourceUrl: row.source_url || "",
    submittedBy: row.submitted_by,
    status: "open",
    createdAt: row.created_at,
  };
}

export function deleteSpecCorrection(id: number): boolean {
  const db = getDb();
  return Number(db.prepare("DELETE FROM spec_corrections WHERE id = ?").run(id).changes) > 0;
}

export function recordPopularityEvent(slug: string, kind: "view" | "compare"): void {
  const db = getDb();
  const exists = db.prepare("SELECT 1 FROM printers WHERE slug = ?").get(slug);
  if (!exists) return;
  if (kind === "view") {
    db.prepare(`
      INSERT INTO popularity_events (printer_slug, views, compares, updated_at)
      VALUES (?, 1, 0, datetime('now'))
      ON CONFLICT(printer_slug) DO UPDATE SET views = views + 1, updated_at = datetime('now')
    `).run(slug);
  } else {
    db.prepare(`
      INSERT INTO popularity_events (printer_slug, views, compares, updated_at)
      VALUES (?, 0, 1, datetime('now'))
      ON CONFLICT(printer_slug) DO UPDATE SET compares = compares + 1, updated_at = datetime('now')
    `).run(slug);
  }
}

export function getTrendingPrinters(limit = 8): TrendingPrinter[] {
  const db = getDb();
  return db
    .prepare(`
      SELECT printer_slug, views, compares, (views + compares * 2) AS score
      FROM popularity_events
      ORDER BY score DESC, updated_at DESC
      LIMIT ?
    `)
    .all(limit)
    .map((r: any) => ({
      printerSlug: r.printer_slug,
      views: Number(r.views || 0),
      compares: Number(r.compares || 0),
      score: Number(r.score || 0),
    }));
}

// --- V6 My Garage, Spool Inventory, Wishlist, Moderation & Health Audit ---
export function getGaragePrinters(): GaragePrinter[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM my_garage ORDER BY id DESC")
    .all()
    .map((r: any) => ({
      id: Number(r.id),
      printerSlug: r.printer_slug,
      nickname: r.nickname || "",
      purchasedAt: r.purchased_at || "",
      nozzleMm: Number(r.nozzle_mm || 0.4),
      printHours: Number(r.print_hours || 0),
      lastMaintainedHours: Number(r.last_maintained_hours || 0),
      notes: r.notes || "",
      createdAt: r.created_at,
    }));
}

export function createGaragePrinter(input: {
  printerSlug: string;
  nickname: string;
  purchasedAt: string;
  nozzleMm: number;
  printHours: number;
  notes: string;
}): GaragePrinter {
  const db = getDb();
  const res = db
    .prepare(`
      INSERT INTO my_garage (printer_slug, nickname, purchased_at, nozzle_mm, print_hours, last_maintained_hours, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      input.printerSlug,
      input.nickname.trim(),
      input.purchasedAt.trim(),
      input.nozzleMm,
      input.printHours,
      input.printHours,
      input.notes.trim()
    );
  return getGaragePrinters().find((g) => g.id === Number(res.lastInsertRowid))!;
}

export function updateGaragePrinter(
  id: number,
  patch: Partial<{ printHours: number; lastMaintainedHours: number; nozzleMm: number; notes: string; nickname: string }>
): GaragePrinter | null {
  const db = getDb();
  const existing = db.prepare("SELECT * FROM my_garage WHERE id = ?").get(id) as any;
  if (!existing) return null;
  db.prepare(`
    UPDATE my_garage
    SET nickname = ?, nozzle_mm = ?, print_hours = ?, last_maintained_hours = ?, notes = ?
    WHERE id = ?
  `).run(
    patch.nickname ?? existing.nickname,
    patch.nozzleMm ?? Number(existing.nozzle_mm),
    patch.printHours ?? Number(existing.print_hours),
    patch.lastMaintainedHours ?? Number(existing.last_maintained_hours),
    patch.notes ?? existing.notes,
    id
  );
  return getGaragePrinters().find((g) => g.id === id) ?? null;
}

export function deleteGaragePrinter(id: number): boolean {
  const db = getDb();
  return Number(db.prepare("DELETE FROM my_garage WHERE id = ?").run(id).changes) > 0;
}

export function getSpools(): SpoolItem[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM spool_inventory ORDER BY remaining_g ASC, id DESC")
    .all()
    .map((r: any) => ({
      id: Number(r.id),
      brand: r.brand,
      material: r.material,
      colorName: r.color_name,
      colorHex: r.color_hex || "#FF5A00",
      remainingG: Number(r.remaining_g),
      totalG: Number(r.total_g),
      costLocal: Number(r.cost_local || 20),
      driedAt: r.dried_at || "",
      createdAt: r.created_at,
    }));
}

export function createSpool(input: {
  brand: string;
  material: string;
  colorName: string;
  colorHex: string;
  remainingG: number;
  totalG: number;
  costLocal: number;
  driedAt: string;
}): SpoolItem {
  const db = getDb();
  const res = db
    .prepare(`
      INSERT INTO spool_inventory (brand, material, color_name, color_hex, remaining_g, total_g, cost_local, dried_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      input.brand.trim(),
      input.material.trim(),
      input.colorName.trim(),
      input.colorHex.trim() || "#FF5A00",
      input.remainingG,
      input.totalG,
      input.costLocal,
      input.driedAt.trim()
    );
  return getSpools().find((s) => s.id === Number(res.lastInsertRowid))!;
}

export function updateSpool(id: number, patch: Partial<{ remainingG: number; driedAt: string }>): SpoolItem | null {
  const db = getDb();
  const existing = db.prepare("SELECT * FROM spool_inventory WHERE id = ?").get(id) as any;
  if (!existing) return null;
  db.prepare("UPDATE spool_inventory SET remaining_g = ?, dried_at = ? WHERE id = ?").run(
    Math.max(0, patch.remainingG ?? Number(existing.remaining_g)),
    patch.driedAt ?? existing.dried_at,
    id
  );
  return getSpools().find((s) => s.id === id) ?? null;
}

export function deleteSpool(id: number): boolean {
  const db = getDb();
  return Number(db.prepare("DELETE FROM spool_inventory WHERE id = ?").run(id).changes) > 0;
}

export function getWishlist(): WishlistItem[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM feature_wishlist ORDER BY votes DESC, id DESC")
    .all()
    .map((r: any) => ({
      id: Number(r.id),
      title: r.title,
      category: (r.category || "Printer") as WishlistItem["category"],
      description: r.description || "",
      votes: Number(r.votes || 1),
      createdAt: r.created_at,
    }));
}

export function createWishlistItem(title: string, category: WishlistItem["category"], description: string): WishlistItem {
  const db = getDb();
  const res = db
    .prepare("INSERT INTO feature_wishlist (title, category, description, votes) VALUES (?, ?, ?, 1)")
    .run(title.trim(), category, description.trim());
  return getWishlist().find((w) => w.id === Number(res.lastInsertRowid))!;
}

export function voteWishlistItem(id: number): WishlistItem | null {
  const db = getDb();
  db.prepare("UPDATE feature_wishlist SET votes = votes + 1 WHERE id = ?").run(id);
  return getWishlist().find((w) => w.id === id) ?? null;
}

export function resolveSpecCorrection(id: number): boolean {
  const db = getDb();
  return Number(db.prepare("UPDATE spec_corrections SET status = 'reviewed' WHERE id = ?").run(id).changes) > 0;
}

export function computeHealthAudit(): HealthAuditReport {
  const db = getDb();
  const printers = getAllPrinters();
  const imgDir = path.resolve(import.meta.dirname, "../../..", "assets", "img");
  const missingPhotos: string[] = [];
  let validPhotos = 0;

  for (const p of printers) {
    if (!p.imageUrl || !p.imageUrl.startsWith("/assets/img/")) {
      missingPhotos.push(p.slug);
      continue;
    }
    const full = path.join(imgDir, path.basename(p.imageUrl));
    if (fs.existsSync(full) && fs.statSync(full).size >= 4000) validPhotos++;
    else missingPhotos.push(p.slug);
  }

  const totalReviews = (db.prepare("SELECT COUNT(*) as c FROM printer_reviews").get() as { c: number }).c;
  const totalQuestions = (db.prepare("SELECT COUNT(*) as c FROM printer_questions").get() as { c: number }).c;
  const openCorrections = (db.prepare("SELECT COUNT(*) as c FROM spec_corrections WHERE status = 'open'").get() as { c: number }).c;
  const activeAlerts = (db.prepare("SELECT COUNT(*) as c FROM price_alerts").get() as { c: number }).c;
  const lastSyncIso = getSetting("last_sync_iso");

  const photoPct = printers.length > 0 ? (validPhotos / printers.length) * 100 : 100;
  const healthScore = Math.max(0, Math.min(100, Math.round(photoPct - openCorrections * 2)));

  return {
    totalPrinters: printers.length,
    validPhotos,
    missingPhotos,
    totalReviews,
    totalQuestions,
    openCorrections,
    activeAlerts,
    lastSyncIso,
    healthScore,
  };
}

export function buildWeeklyMarketDigest(): string {
  const printers = getAllPrinters();
  const topDeals = printers
    .filter((p) => !p.isUpcoming && (p.deal?.savingsPct ?? 0) >= 5)
    .sort((a, b) => (b.deal?.savingsPct ?? 0) - (a.deal?.savingsPct ?? 0))
    .slice(0, 6);
  const changelog = getRecentChangelog(8);
  const today = new Date().toISOString().slice(0, 10);

  const lines = [
    `# PRINTRIX Weekly 3D Printer Market Digest (${today})`,
    `Catalog Coverage: **${printers.length} models**, ranked by published specs.`,
    "",
    "## 🔥 Biggest discounts",
    ...topDeals.map(
      (p) =>
        `- **${p.brand} ${p.model}** (${p.technology}) — **$${Math.round(p.priceUsd ?? 0)} USD** (${p.deal?.label}, Spec Score ${p.rawBenchmarkScore}/100)`
    ),
    "",
    "## 📡 Recent Auto-Sync Updates",
    ...(changelog.length > 0
      ? changelog.map((c) => `- [${c.createdAt.slice(0, 10)}] **${c.title}** — ${c.details}`)
      : ["- No changes recorded yet."]),
    "",
    "_Generated locally by PRINTRIX Precision Lab (COMPARE. CREATE. PRINT.)_",
  ];
  return lines.join("\n");
}

export function createSyncRun(trigger: SyncRunRecord["trigger"]): number {
  const db = getDb();
  const res = db
    .prepare("INSERT INTO sync_runs (trigger, status) VALUES (?, 'running')")
    .run(trigger);
  return Number(res.lastInsertRowid);
}

export function finishSyncRun(
  id: number,
  patch: Pick<SyncRunRecord, "status" | "fxUpdated" | "pricesChecked" | "pricesUpdated" | "newReleasesAdded" | "summary">
): void {
  const db = getDb();
  db.prepare(`
    UPDATE sync_runs
    SET finished_at = datetime('now'), status = ?, fx_updated = ?, prices_checked = ?, prices_updated = ?, new_releases_added = ?, summary = ?
    WHERE id = ?
  `).run(patch.status, patch.fxUpdated, patch.pricesChecked, patch.pricesUpdated, patch.newReleasesAdded, patch.summary, id);
}

export function addChangelogEntry(entry: Omit<ChangelogEntry, "id" | "createdAt">): void {
  const db = getDb();
  db.prepare(`
    INSERT INTO catalog_changelog (sync_run_id, event_type, printer_slug, title, details)
    VALUES (?, ?, ?, ?, ?)
  `).run(entry.syncRunId, entry.eventType, entry.printerSlug, entry.title, entry.details);
}

export function getRecentSyncRuns(limit = 10): SyncRunRecord[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM sync_runs ORDER BY id DESC LIMIT ?")
    .all(limit)
    .map((r: any) => ({
      id: Number(r.id),
      startedAt: r.started_at,
      finishedAt: r.finished_at,
      trigger: r.trigger,
      status: r.status,
      fxUpdated: Number(r.fx_updated || 0),
      pricesChecked: Number(r.prices_checked || 0),
      pricesUpdated: Number(r.prices_updated || 0),
      newReleasesAdded: Number(r.new_releases_added || 0),
      summary: r.summary || "",
    }));
}

export function getRecentChangelog(limit = 30): ChangelogEntry[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM catalog_changelog ORDER BY id DESC LIMIT ?")
    .all(limit)
    .map((r: any) => ({
      id: Number(r.id),
      syncRunId: r.sync_run_id != null ? Number(r.sync_run_id) : null,
      eventType: r.event_type,
      printerSlug: r.printer_slug || null,
      title: r.title,
      details: r.details || "",
      createdAt: r.created_at,
    }));
}

export function deletePrinterRecord(slug: string): boolean {
  const db = getDb();
  const info = db.prepare("DELETE FROM printers WHERE slug = ?").run(slug);
  rebuildFtsIndex(db);
  return Number(info.changes) > 0;
}

export function addRegionalListing(listing: Omit<RegionalListing, "id">): RegionalListing {
  const db = getDb();
  const res = db
    .prepare(`
      INSERT INTO printer_regional_listings (
        printer_slug, region_code, retailer, price_local, currency, url, deal_type, in_stock, is_official, note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      listing.printerSlug,
      listing.regionCode,
      listing.retailer,
      listing.priceLocal,
      listing.currency,
      listing.url,
      listing.dealType,
      listing.inStock ? 1 : 0,
      listing.isOfficial ? 1 : 0,
      listing.note || ""
    );
  const row = db.prepare("SELECT * FROM printer_regional_listings WHERE id = ?").get(Number(res.lastInsertRowid));
  return mapListing(row);
}

export function deleteRegionalListing(id: number): boolean {
  const db = getDb();
  const info = db.prepare("DELETE FROM printer_regional_listings WHERE id = ?").run(id);
  return Number(info.changes) > 0;
}

export function getAllGlossary(): GlossaryTerm[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM glossary_terms ORDER BY grp, term").all();
  return rows.map((r: any) => ({
    id: r.id,
    term: r.term,
    aliases: JSON.parse(r.aliases_json || "[]"),
    group: r.grp,
    verdict: r.verdict,
    meaning: r.meaning,
    realLifeExample: r.real_life_example,
    whyItMatters: r.why_it_matters,
  }));
}

export function getShortlist(): ShortlistItem[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM user_shortlist ORDER BY updated_at DESC").all();
  return rows.map((r: any) => ({
    printerSlug: r.printer_slug,
    note: r.note || "",
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

export function upsertShortlist(printerSlug: string, note: string): ShortlistItem {
  const db = getDb();
  db.prepare(`
    INSERT INTO user_shortlist (printer_slug, note, created_at, updated_at)
    VALUES (?, ?, datetime('now'), datetime('now'))
    ON CONFLICT(printer_slug) DO UPDATE SET note = excluded.note, updated_at = datetime('now')
  `).run(printerSlug, note);
  const row = db.prepare("SELECT * FROM user_shortlist WHERE printer_slug = ?").get(printerSlug) as any;
  return {
    printerSlug: row.printer_slug,
    note: row.note || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function removeShortlist(printerSlug: string): boolean {
  const db = getDb();
  const info = db.prepare("DELETE FROM user_shortlist WHERE printer_slug = ?").run(printerSlug);
  return Number(info.changes) > 0;
}

export function getSavedComparisons(): SavedComparison[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM saved_comparisons ORDER BY id DESC").all();
  return rows.map((r: any) => ({
    id: Number(r.id),
    name: r.name,
    slugs: JSON.parse(r.slugs_json || "[]"),
    regionCode: (r.region_code || "US") as RegionCode,
    createdAt: r.created_at,
  }));
}

export function createSavedComparison(name: string, slugs: string[], regionCode: RegionCode): SavedComparison {
  const db = getDb();
  const res = db
    .prepare("INSERT INTO saved_comparisons (name, slugs_json, region_code) VALUES (?, ?, ?)")
    .run(name, JSON.stringify(slugs), regionCode);
  const row = db.prepare("SELECT * FROM saved_comparisons WHERE id = ?").get(Number(res.lastInsertRowid)) as any;
  return {
    id: Number(row.id),
    name: row.name,
    slugs: JSON.parse(row.slugs_json),
    regionCode: row.region_code as RegionCode,
    createdAt: row.created_at,
  };
}

export function deleteSavedComparison(id: number): boolean {
  const db = getDb();
  const info = db.prepare("DELETE FROM saved_comparisons WHERE id = ?").run(id);
  return Number(info.changes) > 0;
}

export function getSavedPresets(): SavedPreset[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM saved_presets ORDER BY id DESC").all();
  return rows.map((r: any) => ({
    id: Number(r.id),
    name: r.name,
    weights: JSON.parse(r.weights_json) as ScoreMap,
    createdAt: r.created_at,
  }));
}

export function createSavedPreset(name: string, weights: ScoreMap): SavedPreset {
  const db = getDb();
  const res = db
    .prepare("INSERT INTO saved_presets (name, weights_json) VALUES (?, ?)")
    .run(name, JSON.stringify(weights));
  const row = db.prepare("SELECT * FROM saved_presets WHERE id = ?").get(Number(res.lastInsertRowid)) as any;
  return {
    id: Number(row.id),
    name: row.name,
    weights: JSON.parse(row.weights_json),
    createdAt: row.created_at,
  };
}

export function deleteSavedPreset(id: number): boolean {
  const db = getDb();
  const info = db.prepare("DELETE FROM saved_presets WHERE id = ?").run(id);
  return Number(info.changes) > 0;
}

export function getSetting(key: string): string | null {
  const db = getDb();
  const row = db.prepare("SELECT value FROM app_settings WHERE key = ?").get(key) as { value: string } | undefined;
  return row ? row.value : null;
}

export function setSetting(key: string, value: string): void {
  const db = getDb();
  db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)").run(key, value);
}

export function exportFullBackup() {
  return {
    exportedAt: new Date().toISOString(),
    app: "PRINTRIX",
    version: "2.0.0",
    countries: getAllCountries(),
    printers: getAllPrinters(),
    shortlist: getShortlist(),
    savedComparisons: getSavedComparisons(),
    savedPresets: getSavedPresets(),
  };
}

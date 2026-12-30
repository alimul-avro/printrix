import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "../../..");
export const DB_PATH = path.join(PROJECT_ROOT, "data", "printrix.db");

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  initSchema(db);
  dbInstance = db;
  return db;
}

export function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS countries (
      code TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      short_name TEXT NOT NULL,
      flag TEXT NOT NULL,
      priority INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL,
      symbol TEXT NOT NULL,
      fx_rate REAL NOT NULL,
      tax_note TEXT NOT NULL,
      tax_multiplier REAL NOT NULL DEFAULT 1.0,
      import_multiplier REAL NOT NULL DEFAULT 1.25,
      voltage TEXT NOT NULL,
      plug_type TEXT NOT NULL,
      default_units TEXT NOT NULL DEFAULT 'metric',
      electricity_rate REAL NOT NULL DEFAULT 0.18,
      filament_kg_cost REAL NOT NULL DEFAULT 20,
      resin_liter_cost REAL NOT NULL DEFAULT 28,
      top_retailers_json TEXT NOT NULL DEFAULT '[]',
      google_domain TEXT NOT NULL DEFAULT 'google.com'
    );

    CREATE TABLE IF NOT EXISTS printers (
      slug TEXT PRIMARY KEY,
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      technology TEXT NOT NULL DEFAULT 'FDM',
      status TEXT NOT NULL DEFAULT 'Available',
      released INTEGER,
      price_usd REAL,
      list_usd REAL,
      image_url TEXT,
      store_url TEXT NOT NULL DEFAULT '',
      spec_url TEXT NOT NULL DEFAULT '',
      review_url TEXT NOT NULL DEFAULT '',

      motion TEXT NOT NULL DEFAULT '',
      enclosure TEXT NOT NULL DEFAULT 'Open',
      chamber_heating TEXT NOT NULL DEFAULT 'No',
      heated_chamber INTEGER NOT NULL DEFAULT 0,
      chamber_temp_c REAL,

      build_x REAL,
      build_y REAL,
      build_z REAL,
      build_litres REAL,
      footprint_w REAL,
      footprint_d REAL,
      footprint_h REAL,
      weight_kg REAL,

      max_speed REAL,
      max_accel REAL,
      max_flow REAL,
      hotend_max REAL,
      bed_max REAL,
      nozzle TEXT NOT NULL DEFAULT '',
      hardened_nozzle INTEGER NOT NULL DEFAULT 0,
      extruder_type TEXT NOT NULL DEFAULT 'Direct Drive',
      quick_swap_nozzle INTEGER NOT NULL DEFAULT 0,
      layer_res_microns TEXT NOT NULL DEFAULT '50–300 µm',
      xy_resolution_um REAL,
      power_watts REAL,

      materials_json TEXT NOT NULL DEFAULT '[]',
      materials_text TEXT NOT NULL DEFAULT '',
      multi_material TEXT NOT NULL DEFAULT 'No',
      multi_material_bool INTEGER NOT NULL DEFAULT 0,
      multi_material_system TEXT NOT NULL DEFAULT 'none',
      auto_leveling INTEGER NOT NULL DEFAULT 1,
      camera INTEGER NOT NULL DEFAULT 0,
      ai_detection INTEGER NOT NULL DEFAULT 0,
      air_filter TEXT NOT NULL DEFAULT 'None',
      bed_surface TEXT NOT NULL DEFAULT 'Textured PEI',
      connectivity TEXT NOT NULL DEFAULT 'Wi-Fi, USB',
      firmware TEXT NOT NULL DEFAULT '',
      noise_db REAL,
      assembly_mins INTEGER,
      warranty TEXT NOT NULL DEFAULT '1-year regional warranty',

      scores_json TEXT NOT NULL,
      raw_benchmark_score REAL NOT NULL DEFAULT 0,
      budget_score REAL NOT NULL DEFAULT 0,
      regional_support_json TEXT NOT NULL DEFAULT '{}',
      software_json TEXT NOT NULL,

      note TEXT NOT NULL DEFAULT '',
      watch TEXT NOT NULL DEFAULT '',
      upcoming_note TEXT NOT NULL DEFAULT '',
      is_upcoming INTEGER NOT NULL DEFAULT 0,
      data_note TEXT NOT NULL DEFAULT '',
      last_synced_at TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sync_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      finished_at TEXT,
      trigger TEXT NOT NULL DEFAULT 'manual',
      status TEXT NOT NULL DEFAULT 'running',
      fx_updated INTEGER NOT NULL DEFAULT 0,
      prices_checked INTEGER NOT NULL DEFAULT 0,
      prices_updated INTEGER NOT NULL DEFAULT 0,
      new_releases_added INTEGER NOT NULL DEFAULT 0,
      summary TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS catalog_changelog (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sync_run_id INTEGER REFERENCES sync_runs(id) ON DELETE SET NULL,
      event_type TEXT NOT NULL,
      printer_slug TEXT,
      title TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      printer_slug TEXT NOT NULL REFERENCES printers(slug) ON DELETE CASCADE,
      price_usd REAL NOT NULL,
      recorded_at TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'msrp'
    );

    CREATE INDEX IF NOT EXISTS idx_price_history_slug
      ON price_history(printer_slug, recorded_at);

    CREATE TABLE IF NOT EXISTS printer_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      printer_slug TEXT NOT NULL REFERENCES printers(slug) ON DELETE CASCADE,
      author TEXT NOT NULL,
      region_code TEXT NOT NULL DEFAULT 'US',
      skill_level TEXT NOT NULL DEFAULT 'Beginner',
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      title TEXT NOT NULL,
      pros TEXT NOT NULL DEFAULT '',
      cons TEXT NOT NULL DEFAULT '',
      months_owned INTEGER NOT NULL DEFAULT 3,
      helpful_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_reviews_slug
      ON printer_reviews(printer_slug, created_at DESC);

    CREATE TABLE IF NOT EXISTS printer_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      printer_slug TEXT NOT NULL REFERENCES printers(slug) ON DELETE CASCADE,
      author TEXT NOT NULL,
      question TEXT NOT NULL,
      answer TEXT,
      answered_by TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_questions_slug
      ON printer_questions(printer_slug, created_at DESC);

    CREATE TABLE IF NOT EXISTS printer_regional_listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      printer_slug TEXT NOT NULL REFERENCES printers(slug) ON DELETE CASCADE,
      region_code TEXT NOT NULL,
      retailer TEXT NOT NULL,
      price_local REAL,
      currency TEXT NOT NULL,
      url TEXT NOT NULL,
      deal_type TEXT NOT NULL DEFAULT 'printer only',
      in_stock INTEGER NOT NULL DEFAULT 1,
      is_official INTEGER NOT NULL DEFAULT 0,
      note TEXT NOT NULL DEFAULT ''
    );

    CREATE INDEX IF NOT EXISTS idx_listings_slug_region
      ON printer_regional_listings(printer_slug, region_code);

    CREATE TABLE IF NOT EXISTS glossary_terms (
      id TEXT PRIMARY KEY,
      term TEXT NOT NULL,
      aliases_json TEXT NOT NULL DEFAULT '[]',
      grp TEXT NOT NULL,
      verdict TEXT NOT NULL,
      meaning TEXT NOT NULL,
      real_life_example TEXT NOT NULL,
      why_it_matters TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_shortlist (
      printer_slug TEXT PRIMARY KEY REFERENCES printers(slug) ON DELETE CASCADE,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS saved_comparisons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slugs_json TEXT NOT NULL,
      region_code TEXT NOT NULL DEFAULT 'US',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS saved_presets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      weights_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS price_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      printer_slug TEXT NOT NULL REFERENCES printers(slug) ON DELETE CASCADE,
      target_usd REAL NOT NULL,
      region_code TEXT NOT NULL DEFAULT 'US',
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS community_polls (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      options_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS spec_corrections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      printer_slug TEXT NOT NULL REFERENCES printers(slug) ON DELETE CASCADE,
      field TEXT NOT NULL,
      suggested_value TEXT NOT NULL,
      source_url TEXT NOT NULL DEFAULT '',
      submitted_by TEXT NOT NULL DEFAULT 'Community',
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS popularity_events (
      printer_slug TEXT PRIMARY KEY REFERENCES printers(slug) ON DELETE CASCADE,
      views INTEGER NOT NULL DEFAULT 0,
      compares INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS my_garage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      printer_slug TEXT NOT NULL REFERENCES printers(slug) ON DELETE CASCADE,
      nickname TEXT NOT NULL DEFAULT '',
      purchased_at TEXT NOT NULL DEFAULT '',
      nozzle_mm REAL NOT NULL DEFAULT 0.4,
      print_hours INTEGER NOT NULL DEFAULT 0,
      last_maintained_hours INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS spool_inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      brand TEXT NOT NULL,
      material TEXT NOT NULL DEFAULT 'PLA',
      color_name TEXT NOT NULL,
      color_hex TEXT NOT NULL DEFAULT '#FF5A00',
      remaining_g INTEGER NOT NULL DEFAULT 1000,
      total_g INTEGER NOT NULL DEFAULT 1000,
      cost_local REAL NOT NULL DEFAULT 20,
      dried_at TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS feature_wishlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Printer',
      description TEXT NOT NULL DEFAULT '',
      votes INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS printers_fts USING fts5(
      slug UNINDEXED,
      brand,
      model,
      technology,
      motion,
      enclosure,
      materials_text,
      firmware,
      note,
      watch
    );
  `);

  // Safe migrations for existing printrix.db files created before V3
  const cols = (db.prepare("PRAGMA table_info(printers)").all() as Array<{ name: string }>).map((c) => c.name);
  if (!cols.includes("raw_benchmark_score")) {
    db.exec("ALTER TABLE printers ADD COLUMN raw_benchmark_score REAL NOT NULL DEFAULT 0;");
  }
  if (!cols.includes("budget_score")) {
    db.exec("ALTER TABLE printers ADD COLUMN budget_score REAL NOT NULL DEFAULT 0;");
  }
  if (!cols.includes("last_synced_at")) {
    db.exec("ALTER TABLE printers ADD COLUMN last_synced_at TEXT;");
  }
}

export function rebuildFtsIndex(db: DatabaseSync): void {
  db.exec("DELETE FROM printers_fts;");
  db.exec(`
    INSERT INTO printers_fts (slug, brand, model, technology, motion, enclosure, materials_text, firmware, note, watch)
    SELECT slug, brand, model, technology, motion, enclosure, materials_text, firmware, note, watch
    FROM printers;
  `);
}

import path from "node:path";
import {
  addChangelogEntry,
  createSyncRun,
  finishSyncRun,
  getAllCountries,
  getAllPrinters,
  getRecentChangelog,
  getRecentSyncRuns,
  getSetting,
  setSetting,
  updateCountry,
  updatePrinterLivePrice,
  upsertPrinterRecord,
} from "./db/repository.js";
import { fetchPhotoForPrinter } from "./scripts/fetchImages.js";
import type { Printer, RegionCode, SyncRunRecord } from "../../shared/types.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

let activeSyncPromise: Promise<SyncRunRecord> | null = null;
let schedulerTimer: NodeJS.Timeout | null = null;

async function syncLiveFxRates(syncRunId: number): Promise<number> {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return 0;
    const data: any = await res.json();
    const rates: Record<string, number> = data?.rates || {};
    const countries = getAllCountries();
    let updatedCount = 0;
    const diffs: string[] = [];

    for (const c of countries) {
      if (c.currency === "USD") continue;
      const liveRate = rates[c.currency];
      if (typeof liveRate !== "number" || !Number.isFinite(liveRate) || liveRate <= 0) continue;
      const rounded = c.currency === "BDT" ? Math.round(liveRate * 10) / 10 : Math.round(liveRate * 1000) / 1000;
      const pctDiff = Math.abs(rounded - c.fxRate) / Math.max(0.001, c.fxRate);
      if (pctDiff >= 0.004) {
        updateCountry(c.code as RegionCode, { fxRate: rounded });
        diffs.push(`${c.currency}: ${c.fxRate} → ${rounded}`);
        updatedCount++;
      }
    }

    if (updatedCount > 0) {
      addChangelogEntry({
        syncRunId,
        eventType: "fx_update",
        printerSlug: null,
        title: `Live FX Rates Updated (${updatedCount} currencies)`,
        details: diffs.join(" · "),
      });
    }
    return updatedCount;
  } catch {
    return 0;
  }
}

async function fetchLiveShopifyPrice(p: Printer): Promise<{ price: number; compareAt: number | null } | null> {
  if (!p.storeUrl) return null;
  try {
    const u = new URL(p.storeUrl);
    if (!u.pathname.includes("/products/")) return null;
    const jsonUrl = `${u.origin}${u.pathname.replace(/\/$/, "")}.json`;
    const res = await fetch(jsonUrl, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(6500),
    });
    if (!res.ok) return null;
    const data: any = await res.json();
    const variants: any[] = data?.product?.variants || [];
    if (variants.length === 0) return null;

    // Filter out cheap spare-part/accessory variants; pick lowest realistic base printer variant
    const baseExpected = p.priceUsd ?? 350;
    const validPrices = variants
      .map((v) => ({
        price: Number(v.price),
        compareAt: v.compare_at_price ? Number(v.compare_at_price) : null,
      }))
      .filter(
        (v) =>
          Number.isFinite(v.price) &&
          v.price >= Math.max(99, baseExpected * 0.55) &&
          v.price <= Math.max(3000, baseExpected * 1.65)
      );

    if (validPrices.length === 0) return null;
    validPrices.sort((a, b) => a.price - b.price);
    return validPrices[0];
  } catch {
    return null;
  }
}

async function syncLiveStorePrices(syncRunId: number): Promise<{ checked: number; updated: number }> {
  const printers = getAllPrinters().filter((p) => !p.isUpcoming && p.storeUrl.includes("/products/"));
  // Check up to 36 Shopify product feeds politely in parallel batches of 6
  const sample = printers.slice(0, 36);
  let checked = 0;
  let updated = 0;

  const queue = [...sample];
  const workers = Array.from({ length: 6 }, async () => {
    while (queue.length > 0) {
      const p = queue.shift()!;
      const live = await fetchLiveShopifyPrice(p);
      checked++;
      if (!live) continue;
      const oldPrice = p.priceUsd ?? 0;
      const diff = Math.abs(live.price - oldPrice);
      if (oldPrice > 0 && diff >= 10) {
        updatePrinterLivePrice(p.slug, live.price, live.compareAt);
        updated++;
        const dropped = live.price < oldPrice;
        addChangelogEntry({
          syncRunId,
          eventType: dropped ? "price_drop" : "price_change",
          printerSlug: p.slug,
          title: dropped
            ? `Price Drop: ${p.brand} ${p.model} ($${Math.round(oldPrice)} → $${Math.round(live.price)})`
            : `Price Updated: ${p.brand} ${p.model} ($${Math.round(oldPrice)} → $${Math.round(live.price)})`,
          details: `Verified via official store feed (${p.storeUrl})`,
        });
      }
    }
  });

  await Promise.all(workers);
  return { checked, updated };
}

async function discoverLatestReleases(syncRunId: number): Promise<number> {
  try {
    const res = await fetch("https://thecoldpull.com/printers/", {
      headers: { "User-Agent": UA, Accept: "text/html" },
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return 0;
    const html = await res.text();
    const matches = Array.from(html.matchAll(/href=["']\/printers\/([a-z0-9-]+)\/?["']/gi)).map((m) => m[1].toLowerCase());
    const uniqueSlugs = Array.from(new Set(matches));

    const existing = new Set(getAllPrinters().map((p) => p.slug.toLowerCase()));
    const brandNew = uniqueSlugs.filter((s) => s.length > 4 && !existing.has(s)).slice(0, 4);
    let added = 0;

    for (const slug of brandNew) {
      try {
        const pageUrl = `https://thecoldpull.com/printers/${slug}/`;
        const pr = await fetch(pageUrl, {
          headers: { "User-Agent": UA, Accept: "text/html" },
          signal: AbortSignal.timeout(8000),
        });
        if (!pr.ok) continue;
        const pHtml = await pr.text();
        const h1 = pHtml.match(/<h1[^>]*>([^<]+)<\/h1>/i)?.[1]?.trim();
        if (!h1 || h1.length < 3) continue;

        const parts = h1.split(/\s+/);
        const brand = parts[0] === "Bambu" && parts[1] === "Lab" ? "Bambu Lab" : parts[0];
        const model = h1.slice(brand.length).trim() || h1;

        const priceMatch = pHtml.match(/\$([\d,]+(?:\.\d{2})?)/);
        const priceUsd = priceMatch ? Number(priceMatch[1].replace(/,/g, "")) : null;
        const volMatch = pHtml.match(/(\d{3})\s*[×x]\s*(\d{3})\s*[×x]\s*(\d{3})\s*mm/i);
        const bx = volMatch ? Number(volMatch[1]) : 250;
        const by = volMatch ? Number(volMatch[2]) : 250;
        const bz = volMatch ? Number(volMatch[3]) : 250;
        const isEnclosed = /enclosed|chamber/i.test(pHtml);
        const isHeated = /heated chamber|active chamber/i.test(pHtml);
        const isMulti = /multi-?colou?r|ams|cfs|ace|toolchanger/i.test(pHtml);

        const newPrinter: Printer = {
          slug,
          brand,
          model,
          technology: /resin|msla|sla/i.test(pHtml) ? "Resin" : "FDM",
          status: "Available",
          released: new Date().getFullYear(),
          priceUsd: priceUsd && priceUsd >= 100 && priceUsd <= 50000 ? priceUsd : null,
          listUsd: null,
          imageUrl: null,
          storeUrl: pageUrl,
          specUrl: pageUrl,
          reviewUrl: pageUrl,
          motion: /delta/i.test(pHtml) ? "Delta" : /bedslinger/i.test(pHtml) ? "Bedslinger" : "CoreXY",
          enclosure: isEnclosed ? "Enclosed" : "Open",
          chamberHeating: isHeated ? "Active" : isEnclosed ? "Passive" : "No",
          heatedChamber: isHeated,
          chamberTempC: isHeated ? 60 : null,
          buildX: bx,
          buildY: by,
          buildZ: bz,
          buildLitres: Math.round(((bx * by * bz) / 1_000_000) * 10) / 10,
          footprintW: bx + 150,
          footprintD: by + 160,
          footprintH: bz + 190,
          weightKg: 14,
          maxSpeed: 500,
          maxAccel: 15000,
          maxFlow: 28,
          hotendMax: 300,
          bedMax: 100,
          nozzle: "0.4 mm hardened steel",
          hardenedNozzle: true,
          extruderType: "Direct Drive",
          quickSwapNozzle: true,
          layerResMicrons: "50–300 µm",
          xyResolutionUm: null,
          powerWatts: 350,
          materials: isEnclosed ? ["PLA", "PETG", "TPU", "ABS", "ASA"] : ["PLA", "PETG", "TPU"],
          materialsText: isEnclosed ? "PLA, PETG, TPU, ABS, ASA" : "PLA, PETG, TPU",
          multiMaterial: isMulti ? "Multi-Color Compatible" : "No",
          multiMaterialBool: isMulti,
          multiMaterialSystem: isMulti ? "ams_box" : "none",
          autoLeveling: true,
          camera: true,
          aiDetection: false,
          airFilter: isEnclosed ? "Activated Carbon" : "None",
          bedSurface: "Textured PEI",
          connectivity: "Wi-Fi, USB",
          firmware: "Klipper",
          noiseDb: 49,
          assemblyMins: 25,
          warranty: "1-year regional warranty",
          scores: {
            quality: 8.6, speed: 8.6, ease: 8.5, reliability: 8.4, business: 8.2,
            eng: isHeated ? 9.0 : isEnclosed ? 7.8 : 5.8, compact: 7.5, repair: 7.6,
            regional: 8.4, open: 6.5, future: 8.4, value: 8.5,
          },
          rawBenchmarkScore: 0,
          budgetScore: 0,
          regionalSupport: {},
          software: {
            slicer: "OrcaSlicer",
            altSlicers: "PrusaSlicer",
            phoneApp: "Official App / Web UI",
            appKind: "web",
            phoneSummary: "Control over Wi-Fi / official app",
            lanOnly: true,
            cloudRequired: false,
          },
          note: `Auto-discovered latest release (${new Date().getFullYear()}) from live printer spec directory.`,
          watch: "Newly discovered model — verify full owner reviews before buying.",
          upcomingNote: "",
          isUpcoming: false,
          dataNote: `Auto-synced from ${pageUrl}`,
          lastSyncedAt: new Date().toISOString(),
          listings: [],
        };

        const saved = upsertPrinterRecord(newPrinter);
        await fetchPhotoForPrinter(saved, false);
        added++;
        addChangelogEntry({
          syncRunId,
          eventType: "new_release",
          printerSlug: saved.slug,
          title: `New Release Discovered: ${saved.brand} ${saved.model}`,
          details: `Auto-added from live release feed (${bx}×${by}×${bz} mm${saved.priceUsd ? ` · $${saved.priceUsd}` : ""}).`,
        });
      } catch {
        // continue to next discovered slug
      }
    }
    return added;
  } catch {
    return 0;
  }
}

export async function runCatalogSync(trigger: SyncRunRecord["trigger"] = "manual"): Promise<SyncRunRecord> {
  if (activeSyncPromise) return activeSyncPromise;

  activeSyncPromise = (async () => {
    const runId = createSyncRun(trigger);
    try {
      const [fxUpdated, priceRes, newReleasesAdded] = await Promise.all([
        syncLiveFxRates(runId),
        syncLiveStorePrices(runId),
        discoverLatestReleases(runId),
      ]);

      const summary = `FX updated: ${fxUpdated} · Store prices checked: ${priceRes.checked} (${priceRes.updated} changed) · New releases: ${newReleasesAdded}`;
      finishSyncRun(runId, {
        status: "success",
        fxUpdated,
        pricesChecked: priceRes.checked,
        pricesUpdated: priceRes.updated,
        newReleasesAdded,
        summary,
      });
      setSetting("catalog_updated", new Date().toISOString().slice(0, 10));
      setSetting("last_sync_iso", new Date().toISOString());
      console.log(`[PRINTRIX Auto-Sync] Completed (${trigger}): ${summary}`);
    } catch (err: any) {
      finishSyncRun(runId, {
        status: "error",
        fxUpdated: 0,
        pricesChecked: 0,
        pricesUpdated: 0,
        newReleasesAdded: 0,
        summary: err?.message || "Sync failed",
      });
    } finally {
      activeSyncPromise = null;
    }

    return getRecentSyncRuns(1)[0];
  })();

  return activeSyncPromise;
}

export function getSyncDashboardState() {
  const enabled = (getSetting("auto_sync_enabled") ?? "1") === "1";
  const intervalHours = Math.max(1, Number(getSetting("auto_sync_interval_hours") || "24"));
  const lastSyncIso = getSetting("last_sync_iso");
  return {
    enabled,
    intervalHours,
    lastSyncIso,
    isRunning: activeSyncPromise !== null,
    runs: getRecentSyncRuns(8),
    changelog: getRecentChangelog(25),
  };
}

export function startAutoSyncScheduler(): void {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }

  const enabled = (getSetting("auto_sync_enabled") ?? "1") === "1";
  if (!enabled) return;

  const hours = Math.max(1, Number(getSetting("auto_sync_interval_hours") || "24"));
  const intervalMs = hours * 60 * 60 * 1000;

  // Check if overdue (> intervalHours since last sync) and run quietly 15s after boot
  const lastIso = getSetting("last_sync_iso");
  const lastMs = lastIso ? Date.parse(lastIso) : 0;
  if (!lastMs || Date.now() - lastMs > intervalMs) {
    setTimeout(() => {
      if ((getSetting("auto_sync_enabled") ?? "1") === "1") {
        runCatalogSync("auto").catch(() => {});
      }
    }, 15_000).unref();
  }

  schedulerTimer = setInterval(() => {
    if ((getSetting("auto_sync_enabled") ?? "1") === "1") {
      runCatalogSync("auto").catch(() => {});
    }
  }, intervalMs);
  schedulerTimer.unref();
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isMain) {
  runCatalogSync("cli").then((res) => {
    console.log("Sync Result:", res);
    process.exit(0);
  });
}

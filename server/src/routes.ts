import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import {
  addRegionalListing,
  answerQuestion,
  buildWeeklyMarketDigest,
  computeHealthAudit,
  createGaragePrinter,
  createPriceAlert,
  createQuestion,
  createReview,
  createSavedComparison,
  createSavedPreset,
  createSpecCorrection,
  createSpool,
  createWishlistItem,
  deleteGaragePrinter,
  deletePriceAlert,
  deletePrinterRecord,
  deleteQuestion,
  deleteRegionalListing,
  deleteReview,
  deleteSavedComparison,
  deleteSavedPreset,
  deleteSpecCorrection,
  deleteSpool,
  exportFullBackup,
  getAllCountries,
  getAllGlossary,
  getAllPrinters,
  getBrandSummaries,
  getCommunityPolls,
  getGaragePrinters,
  getPriceAlerts,
  getPriceHistory,
  getPrinterBySlug,
  getQuestions,
  getReviews,
  getSavedComparisons,
  getSavedPresets,
  getSetting,
  getShortlist,
  getSpecCorrections,
  getSpools,
  getTrendingPrinters,
  getWishlist,
  recordPopularityEvent,
  removeShortlist,
  resolveSpecCorrection,
  setSetting,
  updateCountry,
  updateGaragePrinter,
  updateSpool,
  upsertPrinterRecord,
  upsertShortlist,
  upvoteReview,
  voteCommunityPoll,
  voteWishlistItem,
} from "./db/repository.js";
import { computeDealStatus } from "../../shared/projects.js";
import { tunnelManager } from "./tunnel.js";
import { getSyncDashboardState, runCatalogSync, startAutoSyncScheduler } from "./updater.js";
import type { Printer, RegionCode, ScoreMap } from "../../shared/types.js";

function isLocalRequest(req: Request): boolean {
  const host = (req.headers.host || "").toLowerCase();
  const fwd = (req.headers["cf-connecting-ip"] || req.headers["x-forwarded-for"] || "") as string;
  if (fwd) return false; // Came through Cloudflare tunnel or reverse proxy
  const ip = req.socket.remoteAddress || "";
  const localHost = host.startsWith("127.0.0.1") || host.startsWith("localhost") || host.startsWith("[::1]");
  const localIp = ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1";
  return localHost && localIp;
}

function adminGuard(req: Request, res: Response, next: NextFunction): void {
  const configuredPin = (getSetting("admin_pin") || "").trim();
  const providedPin = String(req.headers["x-admin-pin"] || "").trim();

  if (isLocalRequest(req)) {
    // On localhost, allow freely unless user set a PIN and specifically passed a wrong one
    if (!configuredPin || !providedPin || providedPin === configuredPin) {
      next();
      return;
    }
  }

  // Over remote tunnel (trycloudflare.com): require a configured PIN to match
  if (!configuredPin) {
    res.status(403).json({
      error: "Admin editing is locked over the public tunnel until you set an Admin PIN on localhost.",
      code: "TUNNEL_ADMIN_LOCKED",
    });
    return;
  }

  if (providedPin !== configuredPin) {
    res.status(401).json({
      error: "Invalid Admin PIN.",
      code: "INVALID_PIN",
    });
    return;
  }

  next();
}

const scoreMapSchema = z.object({
  quality: z.number().min(0).max(10),
  speed: z.number().min(0).max(10),
  ease: z.number().min(0).max(10),
  reliability: z.number().min(0).max(10),
  business: z.number().min(0).max(10),
  eng: z.number().min(0).max(10),
  compact: z.number().min(0).max(10),
  repair: z.number().min(0).max(10),
  regional: z.number().min(0).max(10),
  open: z.number().min(0).max(10),
  future: z.number().min(0).max(10),
  value: z.number().min(0).max(10),
});

const regionCodeSchema = z.enum(["US", "UK", "EU", "DE", "NL", "PL", "CA", "AU", "BR", "IN", "JP", "KR", "SG", "AE", "BD", "GLOBAL"]);

export function createApiRouter(port: number): Router {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.json({
      ok: true,
      app: "PRINTRIX",
      version: "2.0.0",
      database: "sqlite",
      timestamp: new Date().toISOString(),
    });
  });

  router.get("/bootstrap", (req, res) => {
    const printers = getAllPrinters();
    const countries = getAllCountries();
    const glossary = getAllGlossary();
    const brands = getBrandSummaries();
    const alerts = getPriceAlerts();
    const polls = getCommunityPolls();
    const trending = getTrendingPrinters(8);
    const garage = getGaragePrinters();
    const spools = getSpools();
    const wishlist = getWishlist();
    const shortlist = getShortlist();
    const savedComparisons = getSavedComparisons();
    const savedPresets = getSavedPresets();
    const hasAdminPin = Boolean((getSetting("admin_pin") || "").trim());
    const catalogUpdated = getSetting("catalog_updated") || new Date().toISOString().slice(0, 10);

    res.json({
      printers,
      countries,
      glossary,
      brands,
      alerts,
      polls,
      trending,
      garage,
      spools,
      wishlist,
      shortlist,
      savedComparisons,
      savedPresets,
      tunnel: tunnelManager.getStatus(),
      sync: getSyncDashboardState(),
      meta: {
        isLocalClient: isLocalRequest(req),
        hasAdminPin,
        catalogUpdated,
        totalPrinters: printers.length,
        fdmCount: printers.filter((p) => p.technology === "FDM").length,
        resinCount: printers.filter((p) => p.technology === "Resin").length,
      },
    });
  });

  router.get("/printers", (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q : undefined;
    const printers = getAllPrinters(q);
    res.json({ count: printers.length, printers });
  });

  router.get("/printers/:slug", (req, res) => {
    const printer = getPrinterBySlug(String(req.params.slug));
    if (!printer) {
      res.status(404).json({ error: "Printer not found" });
      return;
    }
    res.json({ printer });
  });

  // --- V4 Price History, Community Owner Reviews, Q&A & Brands ---
  router.get("/brands", (_req, res) => {
    res.json({ brands: getBrandSummaries() });
  });

  router.get("/printers/:slug/community", (req, res) => {
    const slug = String(req.params.slug);
    const printer = getPrinterBySlug(slug);
    if (!printer) {
      res.status(404).json({ error: "Printer not found" });
      return;
    }
    const history = getPriceHistory(slug);
    const deal = computeDealStatus(printer.priceUsd, history);
    const reviews = getReviews(slug);
    const questions = getQuestions(slug);
    res.json({ history, deal, reviews, questions });
  });

  router.post("/printers/:slug/reviews", (req, res) => {
    const slug = String(req.params.slug);
    const printer = getPrinterBySlug(slug);
    if (!printer) {
      res.status(404).json({ error: "Printer not found" });
      return;
    }
    const parsed = z
      .object({
        author: z.string().min(2).max(60),
        regionCode: regionCodeSchema.default("US"),
        skillLevel: z.enum(["Beginner", "Intermediate", "Pro"]).default("Beginner"),
        rating: z.number().int().min(1).max(5),
        title: z.string().min(3).max(120),
        pros: z.string().max(600).default(""),
        cons: z.string().max(600).default(""),
        monthsOwned: z.number().int().min(0).max(120).default(1),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please fill out your name, star rating (1–5), and review title." });
      return;
    }
    const review = createReview({ printerSlug: slug, ...parsed.data });
    res.status(201).json({ review, reviews: getReviews(slug), printer: getPrinterBySlug(slug) });
  });

  router.post("/reviews/:id/helpful", (req, res) => {
    const updated = upvoteReview(Number(req.params.id));
    if (!updated) {
      res.status(404).json({ error: "Review not found" });
      return;
    }
    res.json({ review: updated });
  });

  router.delete("/admin/reviews/:id", adminGuard, (req, res) => {
    deleteReview(Number(req.params.id));
    res.json({ ok: true });
  });

  router.post("/printers/:slug/questions", (req, res) => {
    const slug = String(req.params.slug);
    const printer = getPrinterBySlug(slug);
    if (!printer) {
      res.status(404).json({ error: "Printer not found" });
      return;
    }
    const parsed = z
      .object({
        author: z.string().min(2).max(60),
        question: z.string().min(5).max(500),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please include your name and a clear question (at least 5 characters)." });
      return;
    }
    const item = createQuestion(slug, parsed.data.author, parsed.data.question);
    res.status(201).json({ question: item, questions: getQuestions(slug) });
  });

  router.post("/questions/:id/answer", (req, res) => {
    const parsed = z
      .object({
        answer: z.string().min(3).max(1000),
        answeredBy: z.string().min(2).max(60).default("Community Owner"),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please provide a helpful answer (at least 3 characters)." });
      return;
    }
    const updated = answerQuestion(Number(req.params.id), parsed.data.answer, parsed.data.answeredBy);
    if (!updated) {
      res.status(404).json({ error: "Question not found" });
      return;
    }
    res.json({ question: updated, questions: getQuestions(updated.printerSlug) });
  });

  router.delete("/admin/questions/:id", adminGuard, (req, res) => {
    deleteQuestion(Number(req.params.id));
    res.json({ ok: true });
  });

  // --- V5 Target Price Alerts, Community Polls, Spec Corrections, Popularity & OpenAPI ---
  router.get("/alerts", (_req, res) => {
    res.json({ alerts: getPriceAlerts() });
  });

  router.post("/alerts", (req, res) => {
    const parsed = z
      .object({
        printerSlug: z.string().min(1),
        targetUsd: z.number().positive(),
        regionCode: regionCodeSchema.default("US"),
        note: z.string().max(200).default(""),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Provide a valid printer and positive target price." });
      return;
    }
    if (!getPrinterBySlug(parsed.data.printerSlug)) {
      res.status(404).json({ error: "Printer not found" });
      return;
    }
    const alert = createPriceAlert(parsed.data.printerSlug, parsed.data.targetUsd, parsed.data.regionCode, parsed.data.note);
    res.status(201).json({ alert, alerts: getPriceAlerts() });
  });

  router.delete("/alerts/:id", (req, res) => {
    deletePriceAlert(Number(req.params.id));
    res.json({ alerts: getPriceAlerts() });
  });

  router.get("/polls", (_req, res) => {
    res.json({ polls: getCommunityPolls() });
  });

  router.post("/polls/:id/vote", (req, res) => {
    const parsed = z.object({ optionSlug: z.string().min(1) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Missing optionSlug" });
      return;
    }
    const updated = voteCommunityPoll(String(req.params.id), parsed.data.optionSlug);
    if (!updated) {
      res.status(404).json({ error: "Poll or option not found" });
      return;
    }
    res.json({ poll: updated, polls: getCommunityPolls() });
  });

  router.get("/corrections", (_req, res) => {
    res.json({ corrections: getSpecCorrections() });
  });

  router.post("/corrections", (req, res) => {
    const parsed = z
      .object({
        printerSlug: z.string().min(1),
        field: z.string().min(2).max(80),
        suggestedValue: z.string().min(1).max(300),
        sourceUrl: z.string().max(300).default(""),
        submittedBy: z.string().min(2).max(60).default("Community"),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please enter the spec field and suggested correction." });
      return;
    }
    if (!getPrinterBySlug(parsed.data.printerSlug)) {
      res.status(404).json({ error: "Printer not found" });
      return;
    }
    const item = createSpecCorrection(parsed.data);
    res.status(201).json({ correction: item });
  });

  router.delete("/admin/corrections/:id", adminGuard, (req, res) => {
    deleteSpecCorrection(Number(req.params.id));
    res.json({ ok: true });
  });

  router.post("/admin/corrections/:id/resolve", adminGuard, (req, res) => {
    resolveSpecCorrection(Number(req.params.id));
    res.json({ ok: true, corrections: getSpecCorrections() });
  });

  // --- V6 My Garage, Spool Inventory, Community Wishlist, Health Audit & Market Digest ---
  router.get("/garage", (_req, res) => {
    res.json({ garage: getGaragePrinters() });
  });

  router.post("/garage", (req, res) => {
    const parsed = z
      .object({
        printerSlug: z.string().min(1),
        nickname: z.string().max(80).default(""),
        purchasedAt: z.string().max(30).default(""),
        nozzleMm: z.number().min(0.1).max(2.0).default(0.4),
        printHours: z.number().int().min(0).max(50000).default(0),
        notes: z.string().max(400).default(""),
      })
      .safeParse(req.body);
    if (!parsed.success || !getPrinterBySlug(parsed.data.printerSlug)) {
      res.status(400).json({ error: "Select a valid printer to add to My Garage." });
      return;
    }
    const item = createGaragePrinter(parsed.data);
    res.status(201).json({ item, garage: getGaragePrinters() });
  });

  router.patch("/garage/:id", (req, res) => {
    const parsed = z
      .object({
        nickname: z.string().max(80).optional(),
        nozzleMm: z.number().min(0.1).max(2.0).optional(),
        printHours: z.number().int().min(0).max(50000).optional(),
        lastMaintainedHours: z.number().int().min(0).max(50000).optional(),
        notes: z.string().max(400).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid garage update." });
      return;
    }
    const updated = updateGaragePrinter(Number(req.params.id), parsed.data);
    if (!updated) {
      res.status(404).json({ error: "Garage entry not found" });
      return;
    }
    res.json({ item: updated, garage: getGaragePrinters() });
  });

  router.delete("/garage/:id", (req, res) => {
    deleteGaragePrinter(Number(req.params.id));
    res.json({ garage: getGaragePrinters() });
  });

  router.get("/spools", (_req, res) => {
    res.json({ spools: getSpools() });
  });

  router.post("/spools", (req, res) => {
    const parsed = z
      .object({
        brand: z.string().min(1).max(60),
        material: z.string().min(1).max(40).default("PLA"),
        colorName: z.string().min(1).max(60),
        colorHex: z.string().max(20).default("#FF5A00"),
        remainingG: z.number().int().min(0).max(10000).default(1000),
        totalG: z.number().int().min(100).max(10000).default(1000),
        costLocal: z.number().nonnegative().default(20),
        driedAt: z.string().max(30).default(""),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please enter spool brand, material, and color name." });
      return;
    }
    const item = createSpool(parsed.data);
    res.status(201).json({ item, spools: getSpools() });
  });

  router.patch("/spools/:id", (req, res) => {
    const parsed = z
      .object({
        remainingG: z.number().int().min(0).max(10000).optional(),
        driedAt: z.string().max(30).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid spool update" });
      return;
    }
    const updated = updateSpool(Number(req.params.id), parsed.data);
    if (!updated) {
      res.status(404).json({ error: "Spool not found" });
      return;
    }
    res.json({ item: updated, spools: getSpools() });
  });

  router.delete("/spools/:id", (req, res) => {
    deleteSpool(Number(req.params.id));
    res.json({ spools: getSpools() });
  });

  router.get("/wishlist", (_req, res) => {
    res.json({ wishlist: getWishlist() });
  });

  router.post("/wishlist", (req, res) => {
    const parsed = z
      .object({
        title: z.string().min(3).max(120),
        category: z.enum(["Printer", "Feature", "Material"]).default("Printer"),
        description: z.string().max(400).default(""),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Enter a clear wishlist title (3+ chars)." });
      return;
    }
    const item = createWishlistItem(parsed.data.title, parsed.data.category, parsed.data.description);
    res.status(201).json({ item, wishlist: getWishlist() });
  });

  router.post("/wishlist/:id/vote", (req, res) => {
    const updated = voteWishlistItem(Number(req.params.id));
    if (!updated) {
      res.status(404).json({ error: "Wishlist item not found" });
      return;
    }
    res.json({ item: updated, wishlist: getWishlist() });
  });

  router.get("/health-audit", (_req, res) => {
    res.json(computeHealthAudit());
  });

  router.get("/digest", (_req, res) => {
    res.json({ markdown: buildWeeklyMarketDigest() });
  });

  router.post("/telemetry", (req, res) => {
    const parsed = z
      .object({
        slug: z.string().min(1),
        kind: z.enum(["view", "compare"]),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid telemetry payload" });
      return;
    }
    recordPopularityEvent(parsed.data.slug, parsed.data.kind);
    res.json({ ok: true, trending: getTrendingPrinters(8) });
  });

  router.get("/trending", (_req, res) => {
    res.json({ trending: getTrendingPrinters(10) });
  });

  router.get("/openapi.json", (_req, res) => {
    res.json({
      openapi: "3.0.3",
      info: {
        title: "PRINTRIX Precision Lab Public API",
        version: "6.0.0",
        description: "Independent 200-model global 3D printer catalog, Pure Raw Hardware Benchmarks, 16-country pricing, 6-month price history, reviews, Q&A, deals, My Garage, Spool Inventory, Wishlist & embeddable widgets.",
      },
      paths: {
        "/api/health": { get: { summary: "Server & SQLite health check" } },
        "/api/health-audit": { get: { summary: "200-model photo integrity & catalog health audit" } },
        "/api/bootstrap": { get: { summary: "Full catalog, 16 countries, glossary, brands, deals, polls, garage & wishlist" } },
        "/api/printers": { get: { summary: "Search all 200 printers using SQLite FTS5 (?q=)" } },
        "/api/printers/{slug}": { get: { summary: "Single printer full specification & regional listings" } },
        "/api/printers/{slug}/community": { get: { summary: "6-month price history, deal tier, owner reviews & beginner Q&A" } },
        "/api/brands": { get: { summary: "30+ brand ecosystem leaderboard & flagship summaries" } },
        "/api/garage": { get: { summary: "List owned printers in My Garage" }, post: { summary: "Register a printer in My Garage" } },
        "/api/spools": { get: { summary: "List filament/resin spool inventory" }, post: { summary: "Add a spool to inventory" } },
        "/api/wishlist": { get: { summary: "Community printer & feature wishlist" }, post: { summary: "Nominate a new printer/feature" } },
        "/api/digest": { get: { summary: "Auto-generated Weekly Market Digest Markdown" } },
        "/og/{slug}.svg": { get: { summary: "Dynamic 1200x630 OpenGraph social preview card SVG" } },
        "/embed/printer/{slug}": { get: { summary: "Embeddable responsive HTML benchmark card iframe" } },
      },
    });
  });

  router.get("/docs", (_req, res) => {
    res.type("text/html").send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>PRINTRIX V6 OpenAPI Sandbox</title>
<style>body{font-family:system-ui,sans-serif;max-width:920px;margin:36px auto;padding:0 20px;background:#0e1015;color:#eef1f6}
code{background:#1b202c;padding:2px 6px;border-radius:4px;color:#ff7b33}button{background:#ff5a00;color:#fff;border:0;padding:5px 12px;border-radius:5px;font-weight:700;cursor:pointer;margin-left:8px}
pre{background:#161a24;padding:16px;border-radius:8px;overflow:auto;border:1px solid #2b3142;max-height:360px}a{color:#00a8e8}li{margin:10px 0}</style></head><body>
<h1>PRINTRIX Precision Lab — Interactive API Sandbox (V6)</h1>
<p>OpenAPI 3.0 Spec: <a href="/api/openapi.json">/api/openapi.json</a> · Embed Demo: <a href="/embed/printer/bambu-p1s">/embed/printer/bambu-p1s</a></p>
<ul>
<li><code>GET /api/health-audit</code> <button onclick="tryApi('/api/health-audit')">Try It</button></li>
<li><code>GET /api/printers?q=prusa</code> <button onclick="tryApi('/api/printers?q=prusa')">Try It</button></li>
<li><code>GET /api/printers/bambu-p1s/community</code> <button onclick="tryApi('/api/printers/bambu-p1s/community')">Try It</button></li>
<li><code>GET /api/brands</code> <button onclick="tryApi('/api/brands')">Try It</button></li>
<li><code>GET /api/wishlist</code> <button onclick="tryApi('/api/wishlist')">Try It</button></li>
<li><code>GET /api/digest</code> <button onclick="tryApi('/api/digest')">Try It</button></li>
</ul>
<pre id="out">Click any "Try It" button above to inspect live JSON from your local SQLite server...</pre>
<script>async function tryApi(u){document.getElementById('out').textContent='Loading '+u+'...';const r=await fetch(u);document.getElementById('out').textContent=JSON.stringify(await r.json(),null,2);}</script>
</body></html>`);
  });

  router.get("/countries", (_req, res) => {
    res.json({ countries: getAllCountries() });
  });

  router.get("/glossary", (_req, res) => {
    res.json({ terms: getAllGlossary() });
  });

  // --- User Shortlist & Personal Notes ---
  router.get("/shortlist", (_req, res) => {
    res.json({ shortlist: getShortlist() });
  });

  router.put("/shortlist/:slug", (req, res) => {
    const parsed = z.object({ note: z.string().max(2000).default("") }).safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid shortlist payload" });
      return;
    }
    const printer = getPrinterBySlug(req.params.slug);
    if (!printer) {
      res.status(404).json({ error: "Printer not found" });
      return;
    }
    const item = upsertShortlist(req.params.slug, parsed.data.note);
    res.json({ item, shortlist: getShortlist() });
  });

  router.delete("/shortlist/:slug", (req, res) => {
    removeShortlist(req.params.slug);
    res.json({ shortlist: getShortlist() });
  });

  // --- Saved Comparisons ---
  router.get("/comparisons", (_req, res) => {
    res.json({ savedComparisons: getSavedComparisons() });
  });

  router.post("/comparisons", (req, res) => {
    const parsed = z
      .object({
        name: z.string().min(1).max(120),
        slugs: z.array(z.string().min(1)).min(2).max(4),
        regionCode: regionCodeSchema.default("US"),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Provide a name and 2–4 printers to save a comparison." });
      return;
    }
    const created = createSavedComparison(parsed.data.name, parsed.data.slugs, parsed.data.regionCode);
    res.status(201).json({ comparison: created, savedComparisons: getSavedComparisons() });
  });

  router.delete("/comparisons/:id", (req, res) => {
    deleteSavedComparison(Number(req.params.id));
    res.json({ savedComparisons: getSavedComparisons() });
  });

  // --- Saved Weight Presets ---
  router.get("/presets", (_req, res) => {
    res.json({ savedPresets: getSavedPresets() });
  });

  router.post("/presets", (req, res) => {
    const parsed = z
      .object({
        name: z.string().min(1).max(80),
        weights: scoreMapSchema,
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Provide a preset name and valid 0–10 weights." });
      return;
    }
    const created = createSavedPreset(parsed.data.name, parsed.data.weights as ScoreMap);
    res.status(201).json({ preset: created, savedPresets: getSavedPresets() });
  });

  router.delete("/presets/:id", (req, res) => {
    deleteSavedPreset(Number(req.params.id));
    res.json({ savedPresets: getSavedPresets() });
  });

  // --- Tunnel Status & Controls ---
  router.get("/tunnel", (req, res) => {
    res.json({
      tunnel: tunnelManager.getStatus(),
      isLocalClient: isLocalRequest(req),
    });
  });

  router.post("/tunnel/start", adminGuard, async (_req, res) => {
    const status = await tunnelManager.start(port);
    res.json({ tunnel: status });
  });

  router.post("/tunnel/stop", adminGuard, (_req, res) => {
    const status = tunnelManager.stop();
    res.json({ tunnel: status });
  });

  // --- Automated Catalog Sync & Live Changelog Routes ---
  router.get("/sync/status", (_req, res) => {
    res.json(getSyncDashboardState());
  });

  router.post("/sync/run", adminGuard, async (_req, res) => {
    const run = await runCatalogSync("manual");
    res.json({ run, sync: getSyncDashboardState() });
  });

  router.patch("/sync/config", adminGuard, (req, res) => {
    const parsed = z
      .object({
        enabled: z.boolean().optional(),
        intervalHours: z.number().int().min(1).max(168).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid auto-sync schedule settings" });
      return;
    }
    if (typeof parsed.data.enabled === "boolean") {
      setSetting("auto_sync_enabled", parsed.data.enabled ? "1" : "0");
    }
    if (typeof parsed.data.intervalHours === "number") {
      setSetting("auto_sync_interval_hours", String(parsed.data.intervalHours));
    }
    startAutoSyncScheduler();
    res.json(getSyncDashboardState());
  });

  // --- Admin / Catalog Editor Routes (Protected by localhost / PIN) ---
  router.post("/admin/pin", adminGuard, (req, res) => {
    const parsed = z.object({ pin: z.string().max(32) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid PIN format" });
      return;
    }
    setSetting("admin_pin", parsed.data.pin.trim());
    res.json({ ok: true, hasAdminPin: Boolean(parsed.data.pin.trim()) });
  });

  router.patch("/admin/countries/:code", adminGuard, (req, res) => {
    const codeParsed = regionCodeSchema.safeParse(req.params.code);
    if (!codeParsed.success) {
      res.status(400).json({ error: "Invalid country code" });
      return;
    }
    const bodyParsed = z
      .object({
        fxRate: z.number().positive().optional(),
        taxMultiplier: z.number().positive().optional(),
        importMultiplier: z.number().positive().optional(),
        electricityRate: z.number().nonnegative().optional(),
        filamentKgCost: z.number().positive().optional(),
        resinLiterCost: z.number().positive().optional(),
      })
      .safeParse(req.body);
    if (!bodyParsed.success) {
      res.status(400).json({ error: "Invalid country settings" });
      return;
    }
    const updated = updateCountry(codeParsed.data, bodyParsed.data);
    if (!updated) {
      res.status(404).json({ error: "Country not found" });
      return;
    }
    res.json({ country: updated, countries: getAllCountries() });
  });

  router.post("/admin/printers", adminGuard, (req, res) => {
    const schema = z.object({
      slug: z.string().min(2).max(120).optional(),
      brand: z.string().min(1).max(80),
      model: z.string().min(1).max(120),
      technology: z.enum(["FDM", "Resin"]).default("FDM"),
      status: z.enum(["Available", "Pre-order / new", "Announced"]).default("Available"),
      released: z.number().int().nullable().optional(),
      priceUsd: z.number().nonnegative().nullable().optional(),
      storeUrl: z.string().default(""),
      motion: z.string().default("CoreXY"),
      enclosure: z.enum(["Enclosed", "Open", "Optional", "Hood (UV)", "Unknown"]).default("Enclosed"),
      heatedChamber: z.boolean().default(false),
      chamberTempC: z.number().nullable().optional(),
      buildX: z.number().positive().nullable().optional(),
      buildY: z.number().positive().nullable().optional(),
      buildZ: z.number().positive().nullable().optional(),
      maxSpeed: z.number().positive().nullable().optional(),
      maxAccel: z.number().positive().nullable().optional(),
      maxFlow: z.number().positive().nullable().optional(),
      hotendMax: z.number().positive().nullable().optional(),
      bedMax: z.number().positive().nullable().optional(),
      xyResolutionUm: z.number().positive().nullable().optional(),
      noiseDb: z.number().positive().nullable().optional(),
      weightKg: z.number().positive().nullable().optional(),
      materials: z.array(z.string()).default(["PLA", "PETG"]),
      multiMaterialBool: z.boolean().default(false),
      multiMaterial: z.string().default("No"),
      camera: z.boolean().default(true),
      autoLeveling: z.boolean().default(true),
      hardenedNozzle: z.boolean().default(false),
      firmware: z.string().default("Klipper"),
      note: z.string().default(""),
      watch: z.string().default(""),
      scores: scoreMapSchema.optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid printer fields", details: parsed.error.flatten() });
      return;
    }

    const d = parsed.data;
    const slug =
      d.slug?.trim() ||
      `${d.brand}-${d.model}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

    const existing = getPrinterBySlug(slug);
    const buildLitres =
      d.buildX && d.buildY && d.buildZ ? Math.round(((d.buildX * d.buildY * d.buildZ) / 1_000_000) * 10) / 10 : existing?.buildLitres ?? null;

    const merged: Printer = {
      slug,
      brand: d.brand.trim(),
      model: d.model.trim(),
      technology: d.technology,
      status: d.status,
      released: d.released ?? existing?.released ?? new Date().getFullYear(),
      priceUsd: d.priceUsd ?? null,
      listUsd: existing?.listUsd ?? null,
      imageUrl: existing?.imageUrl ?? null,
      storeUrl: d.storeUrl || existing?.storeUrl || "",
      specUrl: d.storeUrl || existing?.specUrl || "",
      reviewUrl: existing?.reviewUrl ?? "",
      motion: d.motion,
      enclosure: d.technology === "Resin" ? "Hood (UV)" : d.enclosure,
      chamberHeating: d.heatedChamber ? `Active (${d.chamberTempC ?? 60}°C)` : d.enclosure === "Enclosed" ? "Passive" : "No",
      heatedChamber: d.heatedChamber,
      chamberTempC: d.chamberTempC ?? null,
      buildX: d.buildX ?? null,
      buildY: d.buildY ?? null,
      buildZ: d.buildZ ?? null,
      buildLitres,
      footprintW: existing?.footprintW ?? (d.buildX ? Math.round(d.buildX + 150) : null),
      footprintD: existing?.footprintD ?? (d.buildY ? Math.round(d.buildY + 160) : null),
      footprintH: existing?.footprintH ?? (d.buildZ ? Math.round(d.buildZ + 190) : null),
      weightKg: d.weightKg ?? existing?.weightKg ?? null,
      maxSpeed: d.maxSpeed ?? existing?.maxSpeed ?? null,
      maxAccel: d.maxAccel ?? existing?.maxAccel ?? null,
      maxFlow: d.maxFlow ?? existing?.maxFlow ?? null,
      hotendMax: d.hotendMax ?? existing?.hotendMax ?? null,
      bedMax: d.bedMax ?? existing?.bedMax ?? null,
      nozzle: existing?.nozzle ?? (d.technology === "Resin" ? `${d.xyResolutionUm ?? 22} µm UV LCD` : "0.4 mm"),
      hardenedNozzle: d.hardenedNozzle,
      extruderType: existing?.extruderType ?? (d.technology === "Resin" ? "UV Photopolymer Vat" : "Direct Drive"),
      quickSwapNozzle: existing?.quickSwapNozzle ?? false,
      layerResMicrons: existing?.layerResMicrons ?? (d.technology === "Resin" ? "10–100 µm" : "50–300 µm"),
      xyResolutionUm: d.xyResolutionUm ?? existing?.xyResolutionUm ?? null,
      powerWatts: existing?.powerWatts ?? (d.technology === "Resin" ? 95 : 350),
      materials: d.materials,
      materialsText: d.materials.join(", "),
      multiMaterial: d.multiMaterialBool ? d.multiMaterial || "Multi-Color Compatible" : "No",
      multiMaterialBool: d.multiMaterialBool,
      multiMaterialSystem: existing?.multiMaterialSystem ?? (d.multiMaterialBool ? "ams_box" : "none"),
      autoLeveling: d.autoLeveling,
      camera: d.camera,
      aiDetection: existing?.aiDetection ?? false,
      airFilter: existing?.airFilter ?? (d.enclosure === "Enclosed" ? "Activated Carbon" : "None"),
      bedSurface: existing?.bedSurface ?? (d.technology === "Resin" ? "Laser-Etched Aluminum" : "Textured PEI"),
      connectivity: existing?.connectivity ?? "Wi-Fi, USB",
      firmware: d.firmware,
      noiseDb: d.noiseDb ?? existing?.noiseDb ?? null,
      assemblyMins: existing?.assemblyMins ?? 25,
      warranty: existing?.warranty ?? "1-year regional warranty",
      scores: d.scores ?? existing?.scores ?? {
        quality: 8.5, speed: 8.0, ease: 8.5, reliability: 8.5, business: 8.0,
        eng: d.heatedChamber ? 9.0 : 6.5, compact: 7.5, repair: 7.5, regional: 8.5, open: 7.0, future: 8.0, value: 8.5,
      },
      rawBenchmarkScore: 0,
      budgetScore: 0,
      regionalSupport: existing?.regionalSupport ?? {},
      software: existing?.software ?? {
        slicer: d.technology === "Resin" ? "Chitubox / Lychee Slicer" : "OrcaSlicer",
        altSlicers: d.technology === "Resin" ? "PrusaSlicer" : "PrusaSlicer",
        phoneApp: "Web UI",
        appKind: "web",
        phoneSummary: "Control via local network / official app",
        lanOnly: true,
        cloudRequired: false,
      },
      note: d.note,
      watch: d.watch,
      upcomingNote: existing?.upcomingNote ?? "",
      isUpcoming: d.status !== "Available",
      dataNote: "Added/updated via PRINTRIX SQLite Catalog Editor",
      listings: existing?.listings ?? [],
    };

    const saved = upsertPrinterRecord(merged);
    setSetting("catalog_updated", new Date().toISOString().slice(0, 10));
    res.status(existing ? 200 : 201).json({ printer: saved });
  });

  router.delete("/admin/printers/:slug", adminGuard, (req, res) => {
    const ok = deletePrinterRecord(String(req.params.slug));
    if (!ok) {
      res.status(404).json({ error: "Printer not found" });
      return;
    }
    res.json({ ok: true });
  });

  router.post("/admin/listings", adminGuard, (req, res) => {
    const parsed = z
      .object({
        printerSlug: z.string().min(1),
        regionCode: regionCodeSchema,
        retailer: z.string().min(1).max(100),
        priceLocal: z.number().nonnegative().nullable(),
        currency: z.string().min(3).max(5),
        url: z.string().url(),
        dealType: z.string().default("printer only"),
        inStock: z.boolean().default(true),
        isOfficial: z.boolean().default(false),
        note: z.string().default(""),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid regional store listing", details: parsed.error.flatten() });
      return;
    }
    const created = addRegionalListing(parsed.data);
    res.status(201).json({ listing: created, printer: getPrinterBySlug(parsed.data.printerSlug) });
  });

  router.delete("/admin/listings/:id", adminGuard, (req, res) => {
    deleteRegionalListing(Number(req.params.id));
    res.json({ ok: true });
  });

  router.get("/backup", (_req, res) => {
    const backup = exportFullBackup();
    res.setHeader("Content-Disposition", `attachment; filename="printrix-backup-${new Date().toISOString().slice(0, 10)}.json"`);
    res.json(backup);
  });

  return router;
}

import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { seedDatabase } from "../db/seed.js";
import { getAllCountries, getAllGlossary, getAllPrinters } from "../db/repository.js";
import { createApp } from "../index.js";
import { getCountryByCode, resolveRegionalPrice } from "../../../shared/regions.js";
import { computeBudgetChampionScore, computeMatchScore, computeRawBenchmark, getGoalPresetWeights } from "../../../shared/scoring.js";
import { analyzeComparisonProsCons, computeProsCons } from "../../../shared/prosCons.js";
import { computeRealLife } from "../../../shared/realLife.js";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "../../..");
const IMG_DIR = path.join(PROJECT_ROOT, "assets", "img");

async function runTests() {
  console.log("=== PRINTRIX V6 Automated Verification Suite ===");

  // 1. Database Seed & Expanded 200-Model Global Catalog Integrity
  const counts = seedDatabase(false);
  assert.ok(counts.printerCount >= 199, `Expected >= 199 printers, got ${counts.printerCount}`);
  assert.ok(counts.glossaryCount >= 100, `Expected >= 100 glossary terms, got ${counts.glossaryCount}`);
  assert.equal(counts.countryCount, 16, "Expected 16 global countries");

  const allPrinters = getAllPrinters();
  const fdm = allPrinters.filter((p) => p.technology === "FDM");
  const resin = allPrinters.filter((p) => p.technology === "Resin");
  assert.ok(fdm.length >= 158, `Expected >= 158 FDM printers, got ${fdm.length}`);
  assert.ok(resin.length >= 39, `Expected >= 39 Resin printers, got ${resin.length}`);
  console.log(`✓ SQLite global catalog verified: ${allPrinters.length} total (${fdm.length} FDM, ${resin.length} Resin, 16 regions)`);

  // 2. Every photo that is listed must exist and be a valid JPEG. Printers without the right photo have none.
  const badPhotos: string[] = [];
  let photoCount = 0;
  for (const p of allPrinters) {
    if (!p.imageUrl) continue;
    photoCount++;
    const fname = path.basename(p.imageUrl);
    const full = path.join(IMG_DIR, fname);
    if (!fs.existsSync(full)) {
      badPhotos.push(`${p.slug} (missing file ${fname})`);
      continue;
    }
    const stat = fs.statSync(full);
    if (stat.size < 4000) {
      badPhotos.push(`${p.slug} (tiny file ${stat.size}B)`);
      continue;
    }
    const hdr = Buffer.alloc(2);
    const fd = fs.openSync(full, "r");
    fs.readSync(fd, hdr, 0, 2, 0);
    fs.closeSync(fd);
    if (hdr[0] !== 0xff || hdr[1] !== 0xd8) {
      badPhotos.push(`${p.slug} (not valid JPEG header)`);
    }
  }
  assert.equal(badPhotos.length, 0, `Photo verification failed: ${badPhotos.join(", ")}`);
  console.log(`✓ Photos: ${photoCount} of ${allPrinters.length} printers have one, all valid JPEGs`);

  // 3. FTS5 Search Tests
  const ftsBambu = getAllPrinters("bambu");
  assert.ok(ftsBambu.length >= 10, `Expected >= 10 Bambu matches, got ${ftsBambu.length}`);
  const ftsResin = getAllPrinters("16k resin");
  assert.ok(ftsResin.length >= 3, `Expected >= 3 16K resin matches, got ${ftsResin.length}`);
  console.log(`✓ SQLite FTS5 search verified: 'bambu' (${ftsBambu.length}), '16k resin' (${ftsResin.length})`);

  // 4. Pure Spec Score vs Best Budget Champion Verification
  const h3c = allPrinters.find((p) => p.slug === "bambu-h3c")!;
  const enderSe = allPrinters.find((p) => p.slug === "creality-ender-3-v3-se")!;
  const centauri = allPrinters.find((p) => p.slug === "elegoo-centauri-carbon")!;
  const ultimaker = allPrinters.find((p) => p.slug === "ultimaker-method-xl")!;
  assert.ok(h3c && enderSe && centauri && ultimaker, "Expected reference benchmark models");

  assert.ok(
    h3c.rawBenchmarkScore > enderSe.rawBenchmarkScore + 20,
    `Spec Score must rank flagship hardware far above entry budget (${h3c.rawBenchmarkScore} vs ${enderSe.rawBenchmarkScore})`
  );
  assert.ok(
    computeRawBenchmark(h3c).score === h3c.rawBenchmarkScore,
    "Stored SQLite rawBenchmarkScore must match live computeRawBenchmark"
  );
  assert.ok(
    centauri.budgetScore > ultimaker.budgetScore + 30,
    `Budget Champion must strongly favor accessible value machines (${centauri.budgetScore} vs ${ultimaker.budgetScore})`
  );
  assert.equal(computeBudgetChampionScore(centauri), centauri.budgetScore);
  console.log(
    `✓ Spec Score & Budget Champion verified (H3C RAW=${h3c.rawBenchmarkScore} vs Ender-3 SE RAW=${enderSe.rawBenchmarkScore}; Centauri BUD=${centauri.budgetScore})`
  );

  // 5. Glossary 4-Part Structure Verification
  const glossary = getAllGlossary();
  for (const t of glossary) {
    assert.ok(t.meaning.length > 10, `Term ${t.id} missing meaning`);
    assert.ok(t.realLifeExample.length > 10, `Term ${t.id} missing realLifeExample`);
    assert.ok(t.whyItMatters.length > 10, `Term ${t.id} missing whyItMatters`);
  }
  console.log(`✓ Glossary verified: ${glossary.length} plain-English terms with real-life examples`);

  // 6. Multi-Country Global-First Pricing & Pros/Cons Battle Engine
  const countries = getAllCountries();
  const us = getCountryByCode(countries, "US");
  const uk = getCountryByCode(countries, "UK");
  const eu = getCountryByCode(countries, "EU");
  const bd = getCountryByCode(countries, "BD");

  const kobraX = allPrinters.find((p) => p.slug === "anycubic-kobra-x")!;
  assert.ok(resolveRegionalPrice(kobraX, us).formatted.startsWith("$"), "US price must be USD $");
  assert.ok(resolveRegionalPrice(kobraX, uk).formatted.startsWith("£"), "UK price must be GBP £");
  assert.ok(resolveRegionalPrice(kobraX, eu).formatted.startsWith("€"), "EU price must be EUR €");
  assert.ok(resolveRegionalPrice(kobraX, bd).formatted.startsWith("৳"), "BD price must be BDT ৳");

  const usProsCons = computeProsCons(kobraX, us);
  const combinedUsText = [...usProsCons.pros, ...usProsCons.cons].join(" ").toLowerCase();
  assert.ok(!combinedUsText.includes("bangladesh") && !combinedUsText.includes("taka"), "US Pros/Cons must not leak BD text");

  const duel = analyzeComparisonProsCons([h3c, centauri], uk);
  assert.equal(duel.length, 2);
  assert.ok(duel[0].uniqueWins.some((w) => w.includes("Hardware Spec Score")), "Flagship must win Spec Score unique win");
  assert.ok(duel[1].uniqueWins.some((w) => w.includes("£")), "Budget contender unique win must show local UK £ currency");
  console.log("✓ Global multi-country currency & Pros/Cons-first Battle Analyzer verified");

  // 7. Scoring Engine & Real-Life Translator
  const miniWeights = getGoalPresetWeights("miniatures");
  const saturn = allPrinters.find((p) => p.slug === "elegoo-saturn-4-ultra-16k")!;
  const a1 = allPrinters.find((p) => p.slug === "bambu-a1")!;
  const saturnMiniScore = computeMatchScore(saturn, miniWeights, "US", "miniatures");
  const a1MiniScore = computeMatchScore(a1, miniWeights, "US", "miniatures");
  assert.ok(saturnMiniScore > a1MiniScore, "Resin flagship should outscore FDM on miniatures goal");

  const rlImp = computeRealLife(a1, "imperial");
  assert.ok(rlImp.canMake.includes("in"), "Imperial mode should show inches");
  const rlMet = computeRealLife(a1, "metric");
  assert.ok(rlMet.canMake.includes("cm"), "Metric mode should show cm");
  console.log(`✓ Scoring & real-life engine verified (Miniatures: Saturn 4 Ultra ${saturnMiniScore} vs A1 ${a1MiniScore})`);

  // 8. Live Express HTTP API, SEO Publishing Endpoints & Security Guard Tests
  const app = createApp(0);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address() as { port: number };
  const base = `http://127.0.0.1:${addr.port}`;

  try {
    const health = await fetch(`${base}/api/health`).then((r) => r.json());
    assert.equal(health.ok, true);

    const boot = await fetch(`${base}/api/bootstrap`).then((r) => r.json());
    assert.ok(boot.printers.length >= 199);
    assert.equal(boot.countries.length, 16);
    assert.equal(boot.countries[0].code, "US");
    assert.ok(boot.sync, "Bootstrap must include auto-sync state");
    assert.ok(Array.isArray(boot.brands) && boot.brands.length >= 28, `Expected >= 28 brands, got ${boot.brands?.length}`);
    assert.ok(Array.isArray(boot.polls) && boot.polls.length === 0, "Polls must not be seeded with invented votes");
    assert.ok(Array.isArray(boot.trending) && boot.trending.length === 0, "View counts must not be seeded");
    assert.ok(Array.isArray(boot.wishlist) && boot.wishlist.length === 0, "The wishlist must not be seeded with invented votes");

    // V6 My Garage, Spool Inventory, Health Audit, Market Digest, Embed Widget & SSR JSON-LD
    const gPost = await fetch(`${base}/api/garage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ printerSlug: "bambu-p1s", nickname: "QA Rig", purchasedAt: "2026-01-01", nozzleMm: 0.4, printHours: 25, notes: "" }),
    }).then((r) => r.json());
    assert.ok(gPost.item?.id, "Garage printer must persist in SQLite");
    await fetch(`${base}/api/garage/${gPost.item.id}`, { method: "DELETE" });

    const spPost = await fetch(`${base}/api/spools`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ brand: "QA Brand", material: "PLA", colorName: "Test Orange", colorHex: "#FF5A00", remainingG: 900, totalG: 1000, costLocal: 20, driedAt: "" }),
    }).then((r) => r.json());
    assert.ok(spPost.item?.id, "Spool must persist in SQLite");
    await fetch(`${base}/api/spools/${spPost.item.id}`, { method: "DELETE" });

    const audit = await fetch(`${base}/api/health-audit`).then((r) => r.json());
    assert.equal(audit.totalPrinters, allPrinters.length);
    assert.equal(audit.validPhotos, photoCount, "Every listed photo must pass the live health check");

    const digest = await fetch(`${base}/api/digest`).then((r) => r.json());
    assert.ok(digest.markdown.includes("PRINTRIX Weekly"), "Weekly Market Digest Markdown must generate");

    const embedRes = await fetch(`${base}/embed/printer/bambu-p1s`);
    assert.equal(embedRes.status, 200);
    assert.ok((await embedRes.text()).includes("PRINTRIX SPEC SCORE"), "Embed widget HTML must render");

    const ssrRes = await fetch(`${base}/printer/bambu-p1s`);
    assert.equal(ssrRes.status, 200);
    const ssrHtml = await ssrRes.text();
    assert.ok(ssrHtml.includes('"@type":"Product"'), "SSR /printer/:slug must inject Product JSON-LD");

    // V5 Price Alerts CRUD + Cleanup
    const alertRes = await fetch(`${base}/api/alerts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ printerSlug: "bambu-p1s", targetUsd: 450, regionCode: "US", note: "QA alert" }),
    }).then((r) => r.json());
    assert.ok(alertRes.alert?.id, "Alert must persist in SQLite");
    await fetch(`${base}/api/alerts/${alertRes.alert.id}`, { method: "DELETE" });

    // V5 Spec Correction + Cleanup
    const corrRes = await fetch(`${base}/api/corrections`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        printerSlug: "bambu-p1s",
        field: "Noise",
        suggestedValue: "50 dB in Silent Mode",
        sourceUrl: "",
        submittedBy: "QA Bot",
      }),
    }).then((r) => r.json());
    assert.ok(corrRes.correction?.id, "Spec correction must persist in SQLite");
    await fetch(`${base}/api/admin/corrections/${corrRes.correction.id}`, { method: "DELETE" });

    // V5 OpenAPI Spec, Docs & Dynamic OG SVG Card
    const openapi = await fetch(`${base}/api/openapi.json`).then((r) => r.json());
    assert.equal(openapi.info.version, "6.0.0");
    const docsRes = await fetch(`${base}/api/docs`);
    assert.equal(docsRes.status, 200);
    const ogRes = await fetch(`${base}/og/bambu-p1s.svg`);
    assert.equal(ogRes.status, 200);
    assert.ok((await ogRes.text()).includes("SPEC SCORE"), "Dynamic OG SVG card must include Spec Score");

    // V4 Brands Leaderboard API
    const brandsRes = await fetch(`${base}/api/brands`).then((r) => r.json());
    assert.ok(brandsRes.brands.length >= 25, "Expected >= 25 brand summaries");

    // V4 Price History, Deal Intelligence, Owner Reviews & Beginner Q&A
    const comm = await fetch(`${base}/api/printers/bambu-p1s/community`).then((r) => r.json());
    assert.ok(Array.isArray(comm.history) && comm.history.length === 0, "Price history must not be seeded");
    assert.ok(comm.deal && comm.deal.tier, "Expected computed deal status");
    assert.ok(Array.isArray(comm.reviews) && comm.reviews.length === 0, "Reviews must not be seeded");
    assert.ok(Array.isArray(comm.questions) && comm.questions.length === 0, "Questions must not be seeded");

    // Live Review POST + Helpful Upvote + Cleanup
    const revPost = await fetch(`${base}/api/printers/bambu-p1s/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        author: "QA Bot",
        regionCode: "US",
        skillLevel: "Beginner",
        rating: 5,
        title: "V4 Automated Review Test",
        pros: "Super clean prints",
        cons: "Noisy fan at 100%",
        monthsOwned: 2,
      }),
    }).then((r) => r.json());
    assert.ok(revPost.review?.id, "Review should be created in SQLite");
    const upRes = await fetch(`${base}/api/reviews/${revPost.review.id}/helpful`, { method: "POST" }).then((r) => r.json());
    assert.equal(upRes.review.helpfulCount, 1, "Helpful upvote must increment");
    await fetch(`${base}/api/admin/reviews/${revPost.review.id}`, { method: "DELETE" });

    // Live Question POST + Answer + Cleanup
    const qPost = await fetch(`${base}/api/printers/bambu-p1s/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ author: "QA Buyer", question: "Does this fit on a 60cm desk?" }),
    }).then((r) => r.json());
    assert.ok(qPost.question?.id, "Question should be created in SQLite");
    const aPost = await fetch(`${base}/api/questions/${qPost.question.id}/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer: "Yes, comfortably with rear cable room!", answeredBy: "QA Owner" }),
    }).then((r) => r.json());
    assert.equal(aPost.question.answeredBy, "QA Owner");
    await fetch(`${base}/api/admin/questions/${qPost.question.id}`, { method: "DELETE" });

    // SEO & PWA Publishing endpoints
    const robots = await fetch(`${base}/robots.txt`);
    assert.equal(robots.status, 200);
    assert.ok((await robots.text()).includes("Sitemap:"));

    const sitemap = await fetch(`${base}/sitemap.xml`);
    assert.equal(sitemap.status, 200);
    const smText = await sitemap.text();
    assert.ok(smText.includes("/printer/bambu-p1s"), "Sitemap must include printer deep links");
    assert.ok(smText.includes("tab=brands"), "Sitemap must include Brands Leaderboard tab");

    const manifest = await fetch(`${base}/manifest.json`).then((r) => r.json());
    assert.equal(manifest.short_name, "PRINTRIX");

    const syncStatus = await fetch(`${base}/api/sync/status`).then((r) => r.json());
    assert.equal(typeof syncStatus.intervalHours, "number");

    // Test Shortlist persistence
    const slPut = await fetch(`${base}/api/shortlist/bambu-p1s`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note: "V3 verified note" }),
    }).then((r) => r.json());
    assert.equal(slPut.item.note, "V3 verified note");
    await fetch(`${base}/api/shortlist/bambu-p1s`, { method: "DELETE" });

    // Test Saved Comparison persistence
    const cmpPost = await fetch(`${base}/api/comparisons`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Verify Duel", slugs: ["bambu-h3c", "elegoo-centauri-carbon"], regionCode: "US" }),
    }).then((r) => r.json());
    assert.equal(cmpPost.comparison.name, "Verify Duel");
    await fetch(`${base}/api/comparisons/${cmpPost.comparison.id}`, { method: "DELETE" });

    // Test Admin remote tunnel guard (must reject forwarded tunnel request when no PIN set)
    const blocked = await fetch(`${base}/api/admin/printers`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "cf-connecting-ip": "203.0.113.42",
      },
      body: JSON.stringify({ brand: "Evil", model: "Hack" }),
    });
    assert.equal(blocked.status, 403, "Remote tunnel admin mutation must be blocked by default");

    console.log("✓ Live Express API, SEO (/sitemap.xml, /robots.txt, /manifest.json), Auto-Sync & security guard verified");
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  console.log("=== ALL PRINTRIX V6 VERIFICATION CHECKS PASSED ===");
}

runTests().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});

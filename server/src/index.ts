import express from "express";
import cors from "cors";
import compression from "compression";
import fs from "node:fs";
import path from "node:path";
import { seedDatabase } from "./db/seed.js";
import { getAllPrinters, getPrinterBySlug } from "./db/repository.js";
import { createApiRouter } from "./routes.js";
import { tunnelManager } from "./tunnel.js";
import { startAutoSyncScheduler } from "./updater.js";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "../..");
const CLIENT_DIST = path.join(PROJECT_ROOT, "client", "dist");
const ASSETS_DIR = path.join(PROJECT_ROOT, "assets");
const PORT = Number(process.env.PORT || 4000);
const AUTO_TUNNEL = process.argv.includes("--tunnel") || process.env.PRINTRIX_TUNNEL === "1";

// Lightweight in-memory sliding-window rate limiter for public publishing safety
const rateHits = new Map<string, { count: number; resetAt: number }>();
function publicRateLimit(req: express.Request, res: express.Response, next: express.NextFunction): void {
  if (req.method === "GET" && !req.path.startsWith("/backup")) {
    next();
    return;
  }
  const ip = String(req.headers["cf-connecting-ip"] || req.ip || "local");
  const now = Date.now();
  const entry = rateHits.get(ip);
  if (!entry || now > entry.resetAt) {
    rateHits.set(ip, { count: 1, resetAt: now + 60_000 });
    next();
    return;
  }
  entry.count++;
  if (entry.count > 90) {
    res.status(429).json({ error: "Too many requests — please pause a moment and try again." });
    return;
  }
  next();
}

export function createApp(port = PORT) {
  // Ensure SQLite database exists and is seeded
  seedDatabase(false);

  const app = express();
  app.set("trust proxy", true);

  app.use(compression());
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));

  // Clean security headers compatible with Cloudflare Quick Tunnel
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    next();
  });

  // Public SEO & PWA Publishing Endpoints
  app.get("/robots.txt", (req, res) => {
    const base = `${req.protocol}://${req.get("host")}`;
    res.type("text/plain").send(`User-agent: *\nAllow: /\nDisallow: /api/admin/\nSitemap: ${base}/sitemap.xml\n`);
  });

  app.get("/sitemap.xml", (req, res) => {
    const base = `${req.protocol}://${req.get("host")}`;
    const printers = getAllPrinters();
    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      `<url><loc>${base}/</loc><lastmod>${today}</lastmod><priority>1.0</priority></url>`,
      `<url><loc>${base}/?tab=catalog</loc><lastmod>${today}</lastmod><priority>0.9</priority></url>`,
      `<url><loc>${base}/?tab=compare</loc><lastmod>${today}</lastmod><priority>0.9</priority></url>`,
      `<url><loc>${base}/?tab=deals</loc><lastmod>${today}</lastmod><priority>0.9</priority></url>`,
      `<url><loc>${base}/?tab=brands</loc><lastmod>${today}</lastmod><priority>0.85</priority></url>`,
      `<url><loc>${base}/?tab=garage</loc><lastmod>${today}</lastmod><priority>0.8</priority></url>`,
      `<url><loc>${base}/?tab=calculators</loc><lastmod>${today}</lastmod><priority>0.8</priority></url>`,
      `<url><loc>${base}/?tab=learn</loc><lastmod>${today}</lastmod><priority>0.9</priority></url>`,
      ...printers.map(
        (p) => `<url><loc>${base}/printer/${encodeURIComponent(p.slug)}</loc><lastmod>${today}</lastmod><priority>0.7</priority></url>`
      ),
    ];
    res
      .type("application/xml")
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`);
  });

  app.get("/manifest.json", (_req, res) => {
    res.json({
      name: "PRINTRIX — Global 3D Printer Buying Guide",
      short_name: "PRINTRIX",
      description: "COMPARE. CREATE. PRINT. 3D printer specs, scores, prices and a plain-English buying guide.",
      start_url: "/",
      display: "standalone",
      background_color: "#F7F7F5",
      theme_color: "#FF5A00",
      icons: [
        { src: "/assets/brand/printrix-mark-512.png", sizes: "512x512", type: "image/png" },
        { src: "/assets/brand/favicon.png", sizes: "64x64", type: "image/png" },
      ],
    });
  });

  // Dynamic V5 OpenGraph Social Preview Card SVG (/og/:slug.svg)
  app.get("/og/:slug.svg", (req, res) => {
    const slug = String(req.params.slug || "").replace(/\.svg$/i, "");
    const p = getPrinterBySlug(slug);
    if (!p) {
      res.status(404).type("text/plain").send("Not found");
      return;
    }
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const priceLabel = p.priceUsd != null ? `$${Math.round(p.priceUsd).toLocaleString()} USD` : "Price TBA";
    const volLabel = p.buildX && p.buildY && p.buildZ ? `${p.buildX}×${p.buildY}×${p.buildZ} mm` : "TBA";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#101318"/>
  <rect x="36" y="36" width="1128" height="558" rx="18" fill="#171b24" stroke="#2d3445" stroke-width="2"/>
  <rect x="36" y="36" width="1128" height="10" fill="#FF5A00"/>
  <text x="80" y="106" font-family="monospace" font-size="22" font-weight="800" fill="#FF5A00">PRINTRIX PRECISION LAB // COMPARE. CREATE. PRINT.</text>
  <text x="80" y="172" font-family="sans-serif" font-size="30" font-weight="700" fill="#94a3b8">${esc(p.brand.toUpperCase())} · ${esc(p.technology)} · ${esc(p.enclosure)}</text>
  <text x="80" y="246" font-family="sans-serif" font-size="60" font-weight="900" fill="#ffffff">${esc(p.model.slice(0, 32))}</text>
  <text x="80" y="314" font-family="sans-serif" font-size="26" fill="#cbd5e1">${esc((p.note || "").slice(0, 74))}</text>
  <g transform="translate(80, 375)">
    <rect width="240" height="150" rx="12" fill="#231814" stroke="#FF5A00" stroke-width="2"/>
    <text x="24" y="42" font-family="monospace" font-size="18" font-weight="700" fill="#FF5A00">SPEC SCORE</text>
    <text x="24" y="114" font-family="monospace" font-size="56" font-weight="900" fill="#ffffff">${p.rawBenchmarkScore.toFixed(1)}</text>
    <text x="160" y="114" font-family="monospace" font-size="22" fill="#94a3b8">/100</text>
  </g>
  <g transform="translate(345, 375)">
    <rect width="240" height="150" rx="12" fill="#12231c" stroke="#10B981" stroke-width="2"/>
    <text x="24" y="42" font-family="monospace" font-size="18" font-weight="700" fill="#10B981">BUDGET INDEX</text>
    <text x="24" y="114" font-family="monospace" font-size="56" font-weight="900" fill="#ffffff">${p.budgetScore.toFixed(1)}</text>
    <text x="160" y="114" font-family="monospace" font-size="22" fill="#94a3b8">/100</text>
  </g>
  <g transform="translate(610, 375)">
    <rect width="250" height="150" rx="12" fill="#111d29" stroke="#00A8E8" stroke-width="2"/>
    <text x="24" y="42" font-family="monospace" font-size="18" font-weight="700" fill="#00A8E8">EST. BASE MSRP</text>
    <text x="24" y="108" font-family="monospace" font-size="40" font-weight="900" fill="#ffffff">${esc(priceLabel)}</text>
  </g>
  <g transform="translate(885, 375)">
    <rect width="240" height="150" rx="12" fill="#1b202b" stroke="#334155" stroke-width="2"/>
    <text x="24" y="42" font-family="monospace" font-size="18" font-weight="700" fill="#94a3b8">BUILD VOLUME</text>
    <text x="24" y="104" font-family="monospace" font-size="26" font-weight="800" fill="#ffffff">${esc(volLabel)}</text>
  </g>
</svg>`;
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.type("image/svg+xml").send(svg);
  });

  // Embeddable Standalone PRINTRIX Mini-Widget (/embed/printer/:slug)
  app.get("/embed/printer/:slug", (req, res) => {
    const p = getPrinterBySlug(String(req.params.slug || ""));
    if (!p) {
      res.status(404).type("text/plain").send("Printer not found");
      return;
    }
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const base = `${req.protocol}://${req.get("host")}`;
    res.removeHeader("X-Frame-Options");
    res.type("text/html").send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.brand)} ${esc(p.model)} — PRINTRIX Widget</title>
<style>*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#111317;color:#f3f5f8;padding:12px}
.card{border:1px solid #2a303c;border-top:4px solid #ff5a00;border-radius:10px;background:#181b21;padding:14px;display:flex;gap:14px;align-items:center}
img{width:110px;height:84px;object-fit:contain;background:#fff;border-radius:6px;padding:4px;flex-shrink:0}
.meta{font-family:monospace;font-size:11px;color:#ff6a1a;font-weight:800}.title{font-size:17px;font-weight:900;margin:2px 0 6px}
.pills{display:flex;flex-wrap:wrap;gap:6px;font-family:monospace;font-size:11px}.pill{background:#20242d;padding:3px 7px;border-radius:5px;border:1px solid #2a303c}
.cta{display:inline-block;margin-top:8px;color:#22c1f7;font-size:12px;font-weight:700;text-decoration:none}</style></head><body>
<div class="card">
${p.imageUrl ? `<img src="${esc(p.imageUrl)}" alt="${esc(p.brand)} ${esc(p.model)}">` : ""}
<div><div class="meta">PRINTRIX SPEC SCORE · ${esc(p.technology)}</div>
<div class="title">${esc(p.brand)} ${esc(p.model)}</div>
<div class="pills"><span class="pill">SPEC ${p.rawBenchmarkScore.toFixed(1)}/100</span><span class="pill">VALUE ${p.budgetScore.toFixed(1)}/100</span><span class="pill">${p.priceUsd ? `$${Math.round(p.priceUsd)} USD` : "TBA"}</span><span class="pill">${p.buildX ?? "?"}×${p.buildY ?? "?"}×${p.buildZ ?? "?"} mm</span></div>
<a class="cta" href="${base}/printer/${encodeURIComponent(p.slug)}" target="_blank" rel="noopener">Full Pros, Cons &amp; Local Prices on PRINTRIX →</a>
</div></div></body></html>`);
  });

  // Static brand & product photography assets with caching
  app.use(
    "/assets",
    express.static(ASSETS_DIR, {
      maxAge: "7d",
      etag: true,
    })
  );

  // API Routes
  app.use("/api", publicRateLimit, createApiRouter(port));

  // Production Frontend Bundle (Single-Port Serving)
  if (fs.existsSync(CLIENT_DIST)) {
    app.use(
      express.static(CLIENT_DIST, {
        maxAge: "1d",
        etag: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith("index.html")) {
            res.setHeader("Cache-Control", "no-cache");
          }
        },
      })
    );
    app.get("/{*splat}", (req, res, next) => {
      if (req.path.startsWith("/api/") || req.path.startsWith("/assets/") || req.path.startsWith("/og/") || req.path.startsWith("/embed/")) {
        next();
        return;
      }
      res.setHeader("Cache-Control", "no-cache");
      const indexPath = path.join(CLIENT_DIST, "index.html");
      // Server-side dynamic SEO meta & Product JSON-LD injection for /printer/:slug
      const match = req.path.match(/^\/printer\/([^/]+)\/?$/);
      if (match?.[1]) {
        const p = getPrinterBySlug(decodeURIComponent(match[1]));
        if (p) {
          const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
          const html = fs.readFileSync(indexPath, "utf-8");
          const title = `${p.brand} ${p.model} — Spec Score ${p.rawBenchmarkScore}/100, Pros & Cons | PRINTRIX`;
          const desc = `${p.brand} ${p.model} (${p.technology}) specs, spec score, pros and cons, and store prices. ${p.note || ""}`.slice(0, 160);
          const jsonLd = JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: `${p.brand} ${p.model}`,
            brand: { "@type": "Brand", name: p.brand },
            description: desc,
            image: p.imageUrl || "/assets/brand/printrix-logo.png",
            ...(p.priceUsd != null
              ? { offers: { "@type": "Offer", priceCurrency: "USD", price: Math.round(p.priceUsd) } }
              : {}),
          });
          const injected = html
            .replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(title)}</title>`)
            .replace(/property="og:title" content="[^"]*"/i, `property="og:title" content="${esc(title)}"`)
            .replace(/property="og:image" content="[^"]*"/i, `property="og:image" content="/og/${encodeURIComponent(p.slug)}.svg"`)
            .replace("</head>", `<script type="application/ld+json">${jsonLd}</script></head>`);
          res.type("text/html").send(injected);
          return;
        }
      }
      res.sendFile(indexPath);
    });
  } else {
    app.get("/", (_req, res) => {
      res.send(
        "<h1>PRINTRIX API is running</h1><p>Run <code>npm run build:client</code> or start the Vite dev server on port 5173.</p>"
      );
    });
  }

  return app;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);

if (isMain) {
  const app = createApp(PORT);
  const localUrl = `http://127.0.0.1:${PORT}`;
  tunnelManager.setLocalUrl(localUrl);
  startAutoSyncScheduler();

  const server = app.listen(PORT, "127.0.0.1", async () => {
    console.log(`\n[PRINTRIX] Precision Lab running locally at ${localUrl}`);
    console.log(`[PRINTRIX] SQLite DB: ${path.join(PROJECT_ROOT, "data", "printrix.db")}`);
    console.log("[PRINTRIX] Background Auto-Sync scheduler active (Live FX + Prices + Latest Releases)");
    if (AUTO_TUNNEL) {
      console.log("[PRINTRIX] Launching private cloudflared tunnel...");
      const t = await tunnelManager.start(PORT);
      if (t.error) {
        console.error(`[PRINTRIX] Tunnel warning: ${t.error}`);
      }
    }
  });

  const shutdown = () => {
    tunnelManager.stop();
    server.close(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

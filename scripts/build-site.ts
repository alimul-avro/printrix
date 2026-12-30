/**
 * Builds the public website into site-dist/ after `vite build --mode static`.
 * Reads the seeded database, writes the catalog file for the app and plain HTML pages that need no JavaScript.
 *
 *   npm run build:site
 *
 * SITE_ORIGIN  default https://printrix.github.io
 * SITE_BASE    default /
 * GOOGLE_SITE_VERIFICATION / BING_SITE_VERIFICATION  optional codes for the search consoles
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import type { Printer, BrandSummary, CountryConfig } from "../shared/types.js";
import { DEFAULT_REGION, getCountryByCode, resolveRegionalPrice } from "../shared/regions.js";
import { computeRawBenchmark, SCORE_KEYS, SCORE_LABELS } from "../shared/scoring.js";
import { analyzeComparisonProsCons, computeProsCons } from "../shared/prosCons.js";
import { computeRealLife, formatWeight } from "../shared/realLife.js";
import { computeSpeedReality } from "../shared/v6Tools.js";
import { getAllCountries, getAllGlossary, getAllPrinters, getBrandSummaries, getSetting } from "../server/src/db/repository.js";
import { GUIDES, PAIRS, type Guide } from "./site/content.js";
import { CSS, esc, footerHtml, jsonLd, renderPage, type PageInput, type SiteConfig } from "./site/layout.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "site-dist");
const cfg: SiteConfig = {
  origin: (process.env.SITE_ORIGIN ?? "https://printrix.github.io").replace(/\/$/, ""),
  base: process.env.SITE_BASE ?? "/",
  verification: process.env.GOOGLE_SITE_VERIFICATION || "N7VmVLHfwZoTqvNGZ6bnftA8G7-6awojKQahcxHjrnQ",
  bingVerification: process.env.BING_SITE_VERIFICATION,
};
const B = cfg.base;
const REPO = "https://github.com/alimul-avro/printrix";
// Public by design: search engines read this file to confirm that update notices come from this site.
const INDEXNOW_KEY = "7c1f0e5b9a3d4c62b8e7a9d04f5316ce";

if (!fs.existsSync(path.join(OUT, "index.html"))) {
  throw new Error("site-dist/index.html is missing. Run `npm run build:site`, which builds the app first.");
}

const printers = getAllPrinters();
const countries = getAllCountries();
const glossary = getAllGlossary();
const brands = getBrandSummaries();
const updated = getSetting("catalog_updated") ?? "2026-12-28";
const updatedText = new Date(`${updated}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const US = getCountryByCode(countries, DEFAULT_REGION);
const bySlug = new Map(printers.map((p) => [p.slug, p]));
const need = (slug: string): Printer => {
  const p = bySlug.get(slug);
  if (!p) throw new Error(`Unknown printer in scripts/site/content.ts: ${slug}`);
  return p;
};
const pages: Array<{ path: string; priority: string; image?: string }> = [];
const footer = footerHtml(B, GUIDES);

// ---------- helpers
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const isSls = (p: Printer) => /SLS/i.test(p.model);
const tech = (p: Printer) => (isSls(p) ? "SLS powder" : p.technology === "Resin" ? "resin" : "filament");
const shortModel = (p: Printer) => {
  const s = p.model.replace(/\s*\([^)]*\)/g, "").trim();
  return printers.some((q) => q !== p && q.brand === p.brand && q.model.replace(/\s*\([^)]*\)/g, "").trim() === s) ? p.model : s;
};
const name = (p: Printer) => `${p.brand} ${shortModel(p)}`;
const usd = (p: Printer) => (p.priceUsd == null ? "Not announced" : `$${Math.round(p.priceUsd).toLocaleString("en-US")}`);
const link = (p: Printer) => `${B}printer/${p.slug}/`;
const dims = (p: Printer) => (p.buildX && p.buildY && p.buildZ ? `${Math.round(p.buildX)} × ${Math.round(p.buildY)} × ${Math.round(p.buildZ)} mm` : "Not published");
const speed = (p: Printer) => (p.maxSpeed ? `${p.maxSpeed} ${p.technology === "Resin" ? "mm/h" : "mm/s"}` : "Not published");
const bothTemps = (c: number) => `${c} °C (${Math.round(c * 1.8 + 32)} °F)`;
const cut = (s: string, n: number) => {
  if (s.length <= n) return s;
  const t = s.slice(0, n - 1);
  return `${t.slice(0, t.lastIndexOf(" ")).replace(/[\s,;:.–—-]+$/, "")}…`;
};
const article = (w: string) => (/^([aeiou]|SLS)/i.test(w) ? "an" : "a");
const photo = (p: Printer, w: number, h: number, lazy = true) =>
  p.imageUrl
    ? `<img src="${B}${p.imageUrl.slice(1)}" alt="${esc(`${name(p)} 3D printer`)}" width="${w}" height="${h}"${lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"'}>`
    : `<div class="nophoto">${esc(name(p))}<br>No photo yet</div>`;
const card = (p: Printer, extra?: string) =>
  `<li><a href="${link(p)}">${photo(p, 300, 225)}<b>${esc(name(p))}</b><span>${extra ?? `${usd(p)} · ${dims(p)}`}</span></a></li>`;
const list = (items: string[], cls: string) => `<ul class="plain ${cls}">${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
const priceNote = `Prices were recorded in ${updatedText}. Check the store for today's price.`;

function write(p: PageInput, priority = "0.6"): void {
  const file = path.join(OUT, p.path, "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, renderPage(cfg, p, footer));
  if (!p.noindex) pages.push({ path: p.path, priority, image: p.image });
}

function enclosureWord(p: Printer): string {
  if (p.technology === "Resin" || isSls(p)) return "";
  return p.enclosure === "Enclosed" ? "enclosed " : p.enclosure === "Open" ? "open-frame " : "";
}

function summary(p: Printer): string {
  const bits = [`The ${name(p)} is ${article(enclosureWord(p) || tech(p))} ${enclosureWord(p)}${tech(p)} 3D printer`];
  if (p.buildX && p.buildY && p.buildZ) bits.push(` with a build volume of ${dims(p)}`);
  let s = `${bits.join("")}.`;
  if (p.isUpcoming) s += " It has been announced but was not on general sale when this page was written.";
  if (p.priceUsd != null) {
    s += ` The US price was ${usd(p)} in ${updatedText}`;
    s += p.listUsd && p.listUsd > p.priceUsd ? `, against a list price of $${Math.round(p.listUsd).toLocaleString("en-US")}.` : ".";
  }
  return s;
}

// ---------- alternatives, comparisons and guides that mention a printer
const guideResults = new Map<string, Printer[]>();
for (const g of GUIDES) {
  const rows = printers.filter((p) => !p.isUpcoming && p.priceUsd != null && g.filter(p));
  rows.sort((a, b) => (g.ascending ? g.score(a) - g.score(b) : g.score(b) - g.score(a)) || a.priceUsd! - b.priceUsd!);
  guideResults.set(g.slug, rows.slice(0, 10));
  if (rows.length < 5) throw new Error(`Guide ${g.slug} matches only ${rows.length} printers`);
}
const pairs = PAIRS.map(([a, b]) => ({ a: need(a), b: need(b), path: `compare/${a}-vs-${b}/` }));

function alternatives(p: Printer): Printer[] {
  const pool = printers.filter((q) => q !== p && !q.isUpcoming && q.technology === p.technology && isSls(q) === isSls(p) && q.priceUsd != null);
  const base = p.priceUsd ?? 500;
  const dist = (q: Printer) =>
    Math.abs(Math.log(q.priceUsd! / base)) * 2 +
    Math.abs(q.rawBenchmarkScore - p.rawBenchmarkScore) / 25 +
    Math.abs(Math.cbrt(q.buildLitres ?? 10) - Math.cbrt(p.buildLitres ?? 10)) / 2;
  return pool.sort((x, y) => dist(x) - dist(y)).slice(0, 4);
}

function questions(p: Printer): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  const n = name(p);
  if (p.technology === "FDM" && !isSls(p)) {
    const listed = p.materials.filter((m) => /^(ABS|ASA|PA|PC|Nylon)/i.test(m));
    out.push([
      `Can the ${n} print ABS, ASA or nylon?`,
      listed.length === 0
        ? `None of these are in the material list we have for it. The listed materials are ${p.materialsText}.`
        : p.enclosure === "Enclosed"
          ? `Yes. Its material list includes ${listed.join(", ")}, and the enclosure helps to stop these plastics from warping.${p.heatedChamber ? ` The chamber is heated${p.chamberTempC ? ` to ${p.chamberTempC} °C` : ""}, which helps with large parts.` : ""}`
          : `Its material list includes ${listed.join(", ")}, but the printer has no full enclosure, so larger parts can warp. It suits PLA and PETG better.`,
    ]);
    out.push([
      `Does the ${n} print in more than one colour?`,
      p.multiMaterialBool ? `Yes. Multi-colour system: ${p.multiMaterial}. Check whether the unit is in the box or sold separately.` : "Not by itself. You can still pause a print and change the filament by hand.",
    ]);
  } else if (p.technology === "Resin" && !isSls(p)) {
    out.push([
      `What else do I need to use the ${n}?`,
      "Nitrile gloves, a ventilated room, isopropyl alcohol or washable resin for cleaning, and a UV light or curing station. Uncured resin irritates skin, so keep it away from children and pets.",
    ]);
    if (p.xyResolutionUm) out.push([`How detailed are prints from the ${n}?`, `Its XY resolution is ${p.xyResolutionUm} microns. Lower numbers give finer edges, and anything under about 35 microns is fine for tabletop miniatures.`]);
  }
  out.push([
    `Does the ${n} work without the internet?`,
    p.software.lanOnly && !p.software.cloudRequired
      ? "Yes. It is listed as able to print over a local network, USB or a memory card without a cloud account."
      : "It is listed as needing the maker's cloud service for normal use. Check the maker's page if you need offline printing.",
  ]);
  return out;
}

// ---------- printer pages
for (const p of printers) {
  const { pros, cons } = computeProsCons(p, US);
  const life = computeRealLife(p, "metric");
  const score = computeRawBenchmark(p);
  const alts = alternatives(p);
  const n = name(p);
  const inGuides = GUIDES.filter((g) => guideResults.get(g.slug)!.includes(p));
  const inPairs = pairs.filter((x) => x.a === p || x.b === p);
  const real = p.technology === "FDM" && !isSls(p) && p.maxSpeed ? computeSpeedReality(p) : null;
  const specs: Array<[string, string]> = [
    ["Printing method", isSls(p) ? "SLS (laser on powder)" : p.technology === "Resin" ? "Resin (MSLA / SLA)" : "Filament (FDM)"],
    ["Released", p.released ? String(p.released) : p.isUpcoming ? "Announced" : "Not recorded"],
    ["Build volume", p.buildX ? `${dims(p)} (${[p.buildX, p.buildY, p.buildZ].map((v) => (v! / 25.4).toFixed(1)).join(" × ")} in)` : "Not published"],
    ["Motion system", p.motion],
    ["Enclosure", p.enclosure],
    ["Chamber", p.chamberHeating],
    ["Top speed (maker's figure)", speed(p)],
    ["Acceleration", p.maxAccel ? `${p.maxAccel.toLocaleString("en-US")} mm/s²` : ""],
    ["Material flow", p.maxFlow ? `${p.maxFlow} mm³/s` : ""],
    ["Hotend maximum", p.hotendMax ? bothTemps(p.hotendMax) : ""],
    ["Bed maximum", p.bedMax ? bothTemps(p.bedMax) : ""],
    ["Nozzle", p.technology === "FDM" ? p.nozzle : ""],
    ["XY resolution", p.xyResolutionUm ? `${p.xyResolutionUm} microns` : ""],
    ["Layer height", p.layerResMicrons],
    ["Materials", p.materialsText],
    ["Multi-colour", p.multiMaterial],
    ["Automatic leveling", p.autoLeveling ? "Yes" : "No"],
    ["Camera", p.camera ? "Yes" : "No"],
    ["Air filter", p.airFilter],
    ["Connections", p.connectivity],
    ["Firmware", p.firmware],
    ["Slicer software", p.software.slicer],
    ["Noise", p.noiseDb ? `${Math.round(p.noiseDb)} dB` : ""],
    ["Printer size", p.footprintW && p.footprintD && p.footprintH ? `${p.footprintW} × ${p.footprintD} × ${p.footprintH} mm` : ""],
    ["Weight", p.weightKg ? `${p.weightKg} kg (${(p.weightKg * 2.2046).toFixed(1)} lb)` : ""],
    ["Warranty", p.warranty],
  ];
  const pillars: Array<[string, number]> = [
    ["Precision", score.breakdown.precision],
    ["Speed and flow", score.breakdown.speedFlow],
    ["Heat and materials", score.breakdown.thermalMaterials],
    ["Mechanics", score.breakdown.mechanics],
    ["Size and multi-material", score.breakdown.capability],
  ];
  const body = `
<div class="hero"><div>
<p class="lead">${esc(summary(p))}</p>
<p>${esc(p.note)}</p>
${p.watch ? `<p><strong>Watch out for:</strong> ${esc(p.watch)}</p>` : ""}
<div class="price">${usd(p)}</div><p class="small">US price. ${priceNote}</p>
<div class="btns"><a class="btn" href="${B}?printer=${p.slug}">Open in the comparison tool</a>${p.storeUrl ? `<a class="btn alt" href="${esc(p.storeUrl)}" rel="noopener">Maker's page</a>` : ""}</div>
</div><div class="shot">${photo(p, 900, 675, false)}</div></div>
<dl class="facts">
<div><dt>Build volume</dt><dd>${dims(p)}</dd></div>
<div><dt>Top speed</dt><dd>${speed(p)}</dd></div>
${p.technology === "Resin" ? `<div><dt>XY resolution</dt><dd>${p.xyResolutionUm ? `${p.xyResolutionUm} microns` : "Not published"}</dd></div>` : `<div><dt>Hotend maximum</dt><dd>${p.hotendMax ? `${p.hotendMax} °C` : "Not published"}</dd></div>`}
<div><dt>Enclosure</dt><dd>${esc(p.enclosure)}</dd></div>
<div><dt>Spec score</dt><dd>${p.rawBenchmarkScore ? `${p.rawBenchmarkScore.toFixed(1)} / 100` : "Too few specs"}</dd></div>
</dl>
<h2>Pros and cons</h2>
<div class="two"><div><h3>Pros</h3>${list(pros, "pro")}</div><div><h3>Cons</h3>${list(cons, "con")}</div></div>
<h2>Who it suits</h2>
<p>${esc(`${life.jobsText.replace(/\.$/, "")}.`)}</p>
<div class="scroll"><table><tbody>
<tr><th scope="row">What it can make</th><td>${esc(life.canMake)}</td></tr>
<tr><th scope="row">First day</th><td>${esc(life.firstDay)}</td></tr>
<tr><th scope="row">Room and safety</th><td>${esc(life.roomSafety.summary)}</td></tr>
<tr><th scope="row">Desk space</th><td>${esc(life.deskSpace)}</td></tr>
${real ? `<tr><th scope="row">Speed in practice</th><td>The maker lists ${p.maxSpeed} mm/s. We estimate about ${esc(real.realWorld.replace(/^~/, "").replace(" quality walls", ""))} on visible outer walls, worked out from flow and top speed.</td></tr>` : ""}
</tbody></table></div>
<h2>Full specifications</h2>
<div class="scroll"><table><tbody>${specs.filter(([, v]) => v && v !== "null").map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table></div>
${
  p.priceUsd != null
    ? `<h2>Price by country</h2>
<p>Store prices are shown where we have one. The rest are estimates from the US price, exchange rate, tax and import cost.</p>
<div class="scroll"><table><thead><tr><th scope="col">Country or region</th><th scope="col">Price</th><th scope="col">Source</th></tr></thead><tbody>${countries
        .map((c) => {
          const r = resolveRegionalPrice(p, c);
          const direct = p.listings.find((l) => l.regionCode === c.code && l.priceLocal != null);
          return `<tr><td>${esc(c.name)}</td><td class="num">${esc(r.formatted)}</td><td>${direct ? `Store price, ${esc(direct.retailer)}` : c.code === "GLOBAL" ? "US price" : r.isImportEstimate ? "Estimate with import cost" : "Estimate"}</td></tr>`;
        })
        .join("")}</tbody></table></div>`
    : ""
}
${
  p.rawBenchmarkScore
    ? `<h2>Spec score: ${p.rawBenchmarkScore.toFixed(1)} out of 100</h2>
<p>The score is worked out from published specs. It is not a lab test. <a href="${B}methodology/">See how scores work</a>.</p>
<div class="scroll"><table><tbody>${pillars.map(([k, v]) => `<tr><th scope="row">${k}</th><td class="num">${v.toFixed(0)}</td><td style="width:50%"><div class="bar"><i style="width:${Math.round(v)}%"></i></div></td></tr>`).join("")}</tbody></table></div>`
    : ""
}
<h2>Similar printers</h2>
<ul class="cards">${alts.map((q) => card(q)).join("")}</ul>
${inPairs.length || inGuides.length ? `<p style="margin-top:18px">${inPairs.map((x) => `<a href="${B}${x.path}">${esc(`${name(x.a)} vs ${name(x.b)}`)}</a>`).concat(inGuides.map((g) => `<a href="${B}best/${g.slug}/">${esc(g.h1)}</a>`)).join(" · ")}</p>` : ""}
<h2>Common questions</h2>
${questions(p).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}
<div class="note"><p><strong>Where this data comes from.</strong> ${esc(p.dataNote)}</p><p><a href="${REPO}/issues/new?template=data-correction.yml&amp;title=${encodeURIComponent(`Correction: ${n}`)}&amp;printer=${encodeURIComponent(n)}">Report a wrong spec, price or link</a></p></div>`;

  const desc = cut(
    `${n} specs and price: ${p.buildX ? `${dims(p)} build volume, ` : ""}${p.maxSpeed ? `${speed(p)}, ` : ""}${p.priceUsd != null ? `${usd(p)} in the US. ` : ""}Pros, cons, prices in ${countries.length} regions and similar printers.`,
    165
  );
  let title = `${n}: Specs, Price, Pros and Cons`;
  if (title.length < 50) title += " | PRINTRIX";
  write(
    {
      path: `printer/${p.slug}/`,
      title,
      description: desc,
      h1: `${n}: specs, price, pros and cons`,
      crumbs: [["All printers", "printers/"], ...((brands.find((b) => b.brand === p.brand)?.totalModels ?? 0) > 1 ? [[p.brand, `brand/${slugify(p.brand)}/`] as [string, string]] : [])],
      image: p.imageUrl?.slice(1),
      imageAlt: `${n} 3D printer`,
      body,
      ld: [
        {
          "@context": "https://schema.org",
          "@type": "Product",
          name: n,
          description: summary(p),
          brand: { "@type": "Brand", name: p.brand },
          category: "3D printers",
          url: cfg.origin + link(p),
          ...(p.imageUrl ? { image: `${cfg.origin}${B}${p.imageUrl.slice(1)}` } : {}),
          ...(p.priceUsd != null ? { offers: { "@type": "Offer", priceCurrency: "USD", price: p.priceUsd.toFixed(2), url: p.storeUrl || cfg.origin + link(p), seller: { "@type": "Organization", name: p.brand } } } : {}),
          additionalProperty: specs
            .filter(([k, v]) => v && ["Build volume", "Top speed (maker's figure)", "Hotend maximum", "XY resolution", "Enclosure", "Weight"].includes(k))
            .map(([k, v]) => ({ "@type": "PropertyValue", name: k, value: v })),
        },
      ],
    },
    "0.7"
  );
}

// ---------- index of all printers
const sorted = [...printers].sort((a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model, "en", { numeric: true }));
const specTable = (rows: Printer[]) => `<div class="scroll"><table><thead><tr><th scope="col">Printer</th><th scope="col">Type</th><th scope="col">US price</th><th scope="col">Build volume</th><th scope="col">Enclosure</th><th scope="col">Spec score</th></tr></thead><tbody>${rows
  .map((p) => `<tr><td><a href="${link(p)}">${esc(name(p))}</a></td><td>${tech(p)}</td><td class="num">${usd(p)}</td><td class="num">${dims(p)}</td><td>${esc(p.enclosure)}</td><td class="num">${p.rawBenchmarkScore ? p.rawBenchmarkScore.toFixed(1) : "–"}</td></tr>`)
  .join("")}</tbody></table></div>`;
write(
  {
    path: "printers/",
    title: `All ${printers.length} 3D Printers: Specs and Prices Compared`,
    description: `Full list of ${printers.length} filament and resin 3D printers from ${brands.length} brands, with US price, build volume, enclosure and spec score for each.`,
    h1: `All ${printers.length} 3D printers`,
    crumbs: [],
    body: `<p class="lead">Every printer in PRINTRIX, by brand. Open one for its full specs, or use the <a href="${B}?tab=catalog">comparison tool</a> to filter and sort.</p><p class="small">${priceNote}</p>${specTable(sorted)}`,
    ld: [{ "@context": "https://schema.org", "@type": "ItemList", name: "3D printers", numberOfItems: sorted.length, itemListElement: sorted.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: cfg.origin + link(p), name: name(p) })) }],
  },
  "0.9"
);

// ---------- brands
const range = (rows: Printer[]) => {
  const v = rows.filter((p) => p.priceUsd != null).map((p) => p.priceUsd!);
  return v.length ? `$${Math.round(Math.min(...v)).toLocaleString("en-US")} to $${Math.round(Math.max(...v)).toLocaleString("en-US")}` : "not announced";
};
const brandList = [...brands].sort((a, b) => b.totalModels - a.totalModels || a.brand.localeCompare(b.brand));
write(
  {
    path: "brands/",
    title: `3D Printer Brands Compared: ${brands.length} Makers | PRINTRIX`,
    description: `Compare ${brands.length} 3D printer brands by number of models, price range and best spec score, including Bambu Lab, Creality, Prusa, Elegoo and Anycubic.`,
    h1: "3D printer brands",
    crumbs: [],
    body: `<p class="lead">All ${brands.length} makers in the catalog, with the number of models we cover and what they cost in the US.</p><div class="scroll"><table><thead><tr><th scope="col">Brand</th><th scope="col">Models</th><th scope="col">US price range</th><th scope="col">Highest spec score</th></tr></thead><tbody>${brandList
      .map((b: BrandSummary) => {
        const rows = printers.filter((p) => p.brand === b.brand);
        const top = [...rows].sort((x, y) => y.rawBenchmarkScore - x.rawBenchmarkScore)[0];
        return `<tr><td>${rows.length > 1 ? `<a href="${B}brand/${slugify(b.brand)}/">${esc(b.brand)}</a>` : esc(b.brand)}</td><td class="num">${rows.length}</td><td class="num">${range(rows)}</td><td><a href="${link(top)}">${esc(shortModel(top))}</a> (${top.rawBenchmarkScore.toFixed(1)})</td></tr>`;
      })
      .join("")}</tbody></table></div>`,
  },
  "0.8"
);
for (const b of brandList.filter((x) => x.totalModels > 1)) {
  const rows = printers.filter((p) => p.brand === b.brand).sort((x, y) => (x.priceUsd ?? 1e9) - (y.priceUsd ?? 1e9));
  const sale = rows.filter((p) => !p.isUpcoming && p.priceUsd != null);
  const top = [...sale].sort((x, y) => y.rawBenchmarkScore - x.rawBenchmarkScore)[0];
  const value = [...sale].sort((x, y) => y.budgetScore - x.budgetScore)[0];
  const big = [...sale].sort((x, y) => (y.buildLitres ?? 0) - (x.buildLitres ?? 0))[0];
  const fil = rows.filter((p) => tech(p) === "filament").length;
  const res = rows.filter((p) => tech(p) === "resin").length;
  const parts = [fil && `${fil} filament`, res && `${res} resin`, rows.length - fil - res && `${rows.length - fil - res} powder`].filter(Boolean).join(" and ");
  write(
    {
      path: `brand/${slugify(b.brand)}/`,
      title: `${b.brand} 3D Printers: ${rows.length} Models Compared`,
      description: cut(`Compare ${rows.length} ${b.brand} 3D printers from ${range(rows)}. Prices, build volume, enclosure and spec score, with the cheapest, largest and highest-scoring models.`, 165),
      h1: `${b.brand} 3D printers`,
      crumbs: [["Brands", "brands/"]],
      image: (top.imageUrl ?? rows.find((p) => p.imageUrl)?.imageUrl)?.slice(1),
      body: `<p class="lead">PRINTRIX covers ${rows.length} ${esc(b.brand)} printers (${parts}). US prices run from ${range(rows)}.</p>
<dl class="facts"><div><dt>Lowest price</dt><dd><a href="${link(sale[0])}">${esc(shortModel(sale[0]))}</a>, ${usd(sale[0])}</dd></div><div><dt>Best value score</dt><dd><a href="${link(value)}">${esc(shortModel(value))}</a></dd></div><div><dt>Highest spec score</dt><dd><a href="${link(top)}">${esc(shortModel(top))}</a></dd></div><div><dt>Largest build volume</dt><dd><a href="${link(big)}">${esc(shortModel(big))}</a></dd></div></dl>
<h2>All ${esc(b.brand)} models by price</h2>${specTable(rows)}<p class="small" style="margin-top:12px">${priceNote}</p>
<h2>Pictures</h2><ul class="cards">${rows.filter((p) => p.imageUrl).slice(0, 12).map((p) => card(p)).join("")}</ul>`,
      ld: [{ "@context": "https://schema.org", "@type": "ItemList", name: `${b.brand} 3D printers`, itemListElement: rows.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: cfg.origin + link(p), name: name(p) })) }],
    },
    "0.7"
  );
}

// ---------- buying guides
const scoreText = (g: Guide, p: Printer) => (g.scoreText ? g.scoreText(p) : g.score(p).toFixed(1));
write(
  {
    path: "best/",
    title: "3D Printer Buying Guides by Price and Use | PRINTRIX",
    description: "Buying guides that rank 3D printers by budget and by use: beginners, miniatures, large prints, strong parts, colour, quiet rooms and open source.",
    h1: "3D printer buying guides",
    crumbs: [],
    body: `<p class="lead">Each guide filters the same catalog and ranks it with a published formula. No maker pays for a place.</p><ul class="cards">${GUIDES.map((g) => {
      const t = guideResults.get(g.slug)![0];
      return `<li><a href="${B}best/${g.slug}/">${photo(guideResults.get(g.slug)!.find((p) => p.imageUrl) ?? t, 300, 225)}<b>${esc(g.h1)}</b><span>First: ${esc(name(t))}</span></a></li>`;
    }).join("")}</ul>`,
  },
  "0.9"
);
for (const g of GUIDES) {
  const rows = guideResults.get(g.slug)!;
  write(
    {
      path: `best/${g.slug}/`,
      title: g.title,
      description: cut(g.description, 165),
      h1: g.h1,
      crumbs: [["Guides", "best/"]],
      ogType: "article",
      image: rows.find((p) => p.imageUrl)?.imageUrl?.slice(1),
      body: `${g.intro.map((t, i) => `<p${i === 0 ? ' class="lead"' : ""}>${esc(t)}</p>`).join("")}
<p class="small">Ranked by ${esc(g.rankedBy)}. The order comes from published specs and our own ratings, not from hands-on testing. ${priceNote}</p>
<h2>Quick comparison</h2>
<div class="scroll"><table><thead><tr><th scope="col">Printer</th><th scope="col">US price</th><th scope="col">Build volume</th><th scope="col">Top speed</th><th scope="col">${g.scoreLabel}</th></tr></thead><tbody>${rows
        .map((p) => `<tr><td><a href="${link(p)}">${esc(name(p))}</a></td><td class="num">${usd(p)}</td><td class="num">${dims(p)}</td><td class="num">${speed(p)}</td><td class="num">${scoreText(g, p)}</td></tr>`)
        .join("")}</tbody></table></div>
<h2>What to look for</h2><div class="two">${g.tips.map(([t, d]) => `<div><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join("")}</div>
<h2>The printers in detail</h2>
<ol class="rank">${rows
        .map((p) => {
          const pc = computeProsCons(p, US);
          return `<li><div class="shot">${photo(p, 300, 225)}</div><div><h3><a href="${link(p)}">${esc(name(p))}</a></h3><p class="small">${usd(p)} · ${dims(p)} · ${g.scoreLabel} ${scoreText(g, p)}</p><p>${esc(p.note)}</p>${pc.cons[0] ? `<p><strong>Main catch:</strong> ${esc(pc.cons[0])}</p>` : ""}</div></li>`;
        })
        .join("")}</ol>
<div class="btns"><a class="btn" href="${B}?tab=compare&amp;compare=${rows.slice(0, 3).map((p) => p.slug).join(",")}">Compare the first three side by side</a><a class="btn alt" href="${B}methodology/">How scores work</a></div>`,
      ld: [
        {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: g.h1,
          description: g.description,
          datePublished: updated,
          dateModified: updated,
          author: { "@type": "Person", name: "Alimul Avro", url: "https://github.com/alimul-avro" },
          mainEntityOfPage: `${cfg.origin}${B}best/${g.slug}/`,
        },
        { "@context": "https://schema.org", "@type": "ItemList", name: g.h1, itemListOrder: "https://schema.org/ItemListOrderDescending", itemListElement: rows.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: cfg.origin + link(p), name: name(p) })) },
      ],
    },
    "0.8"
  );
}

// ---------- head-to-head pages
write(
  {
    path: "compare/",
    title: "3D Printer Comparisons, Head to Head | PRINTRIX",
    description: "Side-by-side 3D printer comparisons: Bambu Lab P1S vs Elegoo Centauri Carbon, A1 vs A1 mini, Prusa CORE One vs MK4S and more, with specs and prices.",
    h1: "3D printers head to head",
    crumbs: [],
    body: `<p class="lead">Pairs that buyers often choose between. To compare any other two, three or four printers, use the <a href="${B}?tab=compare">comparison tool</a>.</p><ul class="links">${pairs.map((x) => `<li><a href="${B}${x.path}">${esc(`${name(x.a)} vs ${name(x.b)}`)}</a></li>`).join("")}</ul>`,
  },
  "0.8"
);
for (const x of pairs) {
  const { a, b } = x;
  const [ia, ib] = analyzeComparisonProsCons([a, b], US);
  const row = (label: string, va: string, vb: string, better?: -1 | 0 | 1) =>
    `<tr><th scope="row">${label}</th><td class="${better === -1 ? "win" : ""}">${esc(va)}</td><td class="${better === 1 ? "win" : ""}">${esc(vb)}</td></tr>`;
  const cmp = (va?: number | null, vb?: number | null, lower = false): -1 | 0 | 1 =>
    va == null || vb == null || va === vb ? 0 : va > vb !== lower ? -1 : 1;
  const sameTech = a.technology === b.technology;
  const diff = Math.abs((a.priceUsd ?? 0) - (b.priceUsd ?? 0));
  const cheap = (a.priceUsd ?? 0) <= (b.priceUsd ?? 0) ? a : b;
  const higher = a.rawBenchmarkScore >= b.rawBenchmarkScore ? a : b;
  const lead = `${diff === 0 ? `Both cost ${usd(a)} in the US.` : `The ${name(cheap)} costs $${Math.round(diff).toLocaleString("en-US")} less in the US.`} ${higher === cheap && diff !== 0 ? "It also" : `The ${name(higher)}`} has the higher spec score, ${higher.rawBenchmarkScore.toFixed(1)} against ${(higher === a ? b : a).rawBenchmarkScore.toFixed(1)}.`;
  const yes = (v: boolean) => (v ? "Yes" : "No");
  const title = `${name(a)} vs ${name(b)}: Specs and Price`;
  const side = (p: Printer, i: typeof ia) =>
    `<div><div class="shot" style="margin-bottom:14px">${photo(p, 600, 450, false)}</div><h3><a href="${link(p)}">${esc(name(p))}</a></h3><p class="price">${usd(p)}</p><p>${esc(i.buyIf)}</p>${i.uniqueWins.length ? list(i.uniqueWins, "pro") : ""}${i.dealBreakers.length ? list(i.dealBreakers, "con") : ""}</div>`;
  write(
    {
      path: x.path,
      title: title.length > 62 ? `${name(a)} vs ${name(b)}` : title,
      description: cut(`${name(a)} (${usd(a)}) or ${name(b)} (${usd(b)})? Compare build volume, speed, enclosure, materials, noise and spec score, and see who each one suits.`, 165),
      h1: `${name(a)} vs ${name(b)}`,
      crumbs: [["Comparisons", "compare/"]],
      image: (a.imageUrl ?? b.imageUrl)?.slice(1),
      body: `<p class="lead">${esc(lead)}</p>
<div class="two">${side(a, ia)}${side(b, ib)}</div>
<h2>Specs side by side</h2>
<div class="scroll"><table><thead><tr><th scope="col">Spec</th><th scope="col">${esc(name(a))}</th><th scope="col">${esc(name(b))}</th></tr></thead><tbody>
${row("US price", usd(a), usd(b), cmp(a.priceUsd, b.priceUsd, true))}
${row("Build volume", dims(a), dims(b), cmp(a.buildLitres, b.buildLitres))}
${row("Top speed (maker's figure)", speed(a), speed(b), sameTech ? cmp(a.maxSpeed, b.maxSpeed) : 0)}
${sameTech && a.technology === "FDM" ? row("Material flow", a.maxFlow ? `${a.maxFlow} mm³/s` : "Not published", b.maxFlow ? `${b.maxFlow} mm³/s` : "Not published", cmp(a.maxFlow, b.maxFlow)) + row("Hotend maximum", a.hotendMax ? `${a.hotendMax} °C` : "Not published", b.hotendMax ? `${b.hotendMax} °C` : "Not published", cmp(a.hotendMax, b.hotendMax)) : ""}
${sameTech && a.technology === "Resin" ? row("XY resolution", a.xyResolutionUm ? `${a.xyResolutionUm} microns` : "Not published", b.xyResolutionUm ? `${b.xyResolutionUm} microns` : "Not published", cmp(a.xyResolutionUm, b.xyResolutionUm, true)) : ""}
${row("Enclosure", a.enclosure, b.enclosure)}
${row("Heated chamber", yes(a.heatedChamber), yes(b.heatedChamber))}
${row("Multi-colour", a.multiMaterial, b.multiMaterial)}
${row("Materials", a.materialsText, b.materialsText)}
${row("Camera", yes(a.camera), yes(b.camera))}
${row("Firmware", a.firmware, b.firmware)}
${row("Noise", a.noiseDb ? `${Math.round(a.noiseDb)} dB` : "Not published", b.noiseDb ? `${Math.round(b.noiseDb)} dB` : "Not published", cmp(a.noiseDb, b.noiseDb, true))}
${row("Weight", formatWeight(a.weightKg, "metric"), formatWeight(b.weightKg, "metric"))}
${row("Spec score", a.rawBenchmarkScore.toFixed(1), b.rawBenchmarkScore.toFixed(1), cmp(a.rawBenchmarkScore, b.rawBenchmarkScore))}
${row("Value score", a.budgetScore.toFixed(1), b.budgetScore.toFixed(1), cmp(a.budgetScore, b.budgetScore))}
</tbody></table></div><p class="small" style="margin-top:12px">The better figure in each row is in green. ${priceNote}</p>
<div class="btns"><a class="btn" href="${B}?tab=compare&amp;compare=${a.slug},${b.slug}">Open this pair in the comparison tool</a></div>
<h2>Other comparisons</h2><ul class="links">${pairs.filter((y) => y !== x && [y.a, y.b].some((p) => p === a || p === b)).concat(pairs.filter((y) => ![y.a, y.b].some((p) => p === a || p === b))).slice(0, 8).map((y) => `<li><a href="${B}${y.path}">${esc(`${name(y.a)} vs ${name(y.b)}`)}</a></li>`).join("")}</ul>`,
    },
    "0.7"
  );
}

// ---------- glossary
const groups = [...new Set(glossary.map((g) => g.group))];
write(
  {
    path: "glossary/",
    title: `3D Printing Glossary: ${glossary.length} Terms in Plain English`,
    description: `${glossary.length} 3D printing terms explained in plain English with everyday examples: bed leveling, CoreXY, volumetric flow, PLA, resin, slicers and more.`,
    h1: "3D printing glossary",
    crumbs: [],
    body: `<p class="lead">${glossary.length} terms in plain English, each with an everyday comparison.</p>${groups
      .map((gr) => `<h2>${esc(gr.replace(/^\d+\.\s*/, ""))}</h2><dl>${glossary.filter((t) => t.group === gr).map((t) => `<div id="${esc(t.id)}" style="padding:12px 0;border-bottom:1px solid var(--line)"><dt><h3>${esc(t.term)}</h3></dt><dd style="margin:0"><p>${esc(t.meaning)}</p><p>${esc(t.realLifeExample)}</p><p class="small">${esc(t.whyItMatters)}</p></dd></div>`).join("")}</dl>`)
      .join("")}`,
    ld: [{ "@context": "https://schema.org", "@type": "DefinedTermSet", name: "3D printing glossary", hasDefinedTerm: glossary.map((t) => ({ "@type": "DefinedTerm", name: t.term, description: t.meaning, url: `${cfg.origin}${B}glossary/#${t.id}` })) }],
  },
  "0.8"
);

// ---------- method and about
write(
  {
    path: "methodology/",
    title: "How PRINTRIX Scores 3D Printers",
    description: "How the PRINTRIX spec score, value score and fit score are worked out, what goes into each, and what they cannot tell you.",
    h1: "How scores work",
    crumbs: [],
    body: `<p class="lead">PRINTRIX gives each printer three scores from 0 to 100. They are worked out from published specs and our own ratings. We have not tested these printers in a lab.</p>
<h2>Spec score</h2><p>This looks only at the hardware. Price, stock and desk space do not count.</p>
<div class="scroll"><table><thead><tr><th scope="col">Part</th><th scope="col">Share</th><th scope="col">What goes in</th></tr></thead><tbody>
<tr><td>Precision</td><td class="num">26%</td><td>Print quality rating, XY resolution for resin, load-cell and AI sensing</td></tr>
<tr><td>Speed and flow</td><td class="num">24%</td><td>Top speed, acceleration and how much plastic the hotend can melt</td></tr>
<tr><td>Heat and materials</td><td class="num">22%</td><td>Hotend temperature, heated chamber, hardened nozzle and supported plastics</td></tr>
<tr><td>Mechanics</td><td class="num">16%</td><td>Motion system, reliability rating and automatic leveling</td></tr>
<tr><td>Size and multi-material</td><td class="num">12%</td><td>Build volume and colour or multi-tool printing</td></tr></tbody></table></div>
<h2>Value score</h2><p>34% spec score, 28% value for money, 20% reliability and 18% ease of use. The formula favours printers under about $500, so expensive machines score low here even when they are very good.</p>
<h2>Fit score</h2><p>This one changes with you. It weighs ${SCORE_KEYS.length} ratings by the goal you pick, such as miniatures, large prints or a small desk, and by how well a brand is supported in your country. In Pro mode you can set every weight yourself.</p>
<p class="small">The ratings are: ${SCORE_KEYS.map((k) => esc(SCORE_LABELS[k].pro.toLowerCase())).join(", ")}.</p>
<h2>What the scores cannot tell you</h2>
<ul><li>Quality, reliability and ease are editorial ratings. They are opinions based on specs and reputation, not measurements.</li><li>Speed figures come from the makers and are usually peak values. Real prints are slower.</li><li>A gap of two or three points means very little. Compare the specs that matter for what you want to print.</li><li>Some entries have no recorded source page. Their pages say so.</li></ul>
<p>The code for every formula is in <a href="${REPO}/blob/main/shared/scoring.ts">shared/scoring.ts</a>.</p>`,
  },
  "0.5"
);
const credits = printers.filter((p) => p.imageUrl);
write(
  {
    path: "about/",
    title: "About PRINTRIX, Data Sources and Photo Credits",
    description: "Who makes PRINTRIX, where its 3D printer specs, prices and photos come from, how to report a mistake, and what the site stores about you.",
    h1: "About PRINTRIX",
    crumbs: [],
    body: `<p class="lead">PRINTRIX is a free tool that helps you choose a 3D printer. It covers ${printers.length} printers from ${brands.length} brands and shows prices for ${countries.length} regions.</p>
<p>It is made by <a href="https://github.com/alimul-avro">Alimul Avro</a> and the code is on <a href="${REPO}">GitHub</a>. No maker or shop pays for a place, and the store links are not affiliate links.</p>
<h2>Data</h2><p>Specs and prices were collected in ${updatedText}. Some came from makers' own pages, some through The Cold Pull, and some have no recorded source. Each printer page says which. Prices outside the US are often estimates, and those are marked.</p>
<h2>Mistakes</h2><p>If a spec, price or link is wrong, <a href="${REPO}/issues/new?template=data-correction.yml">report it on GitHub</a> with a link to the maker's page.</p>
<h2>Photos</h2><p>Product photos belong to the makers of the printers and are used here only to identify each product. ${printers.length - credits.length} printers have no photo because we did not have the right one. If you own a photo and want it changed or removed, <a href="${REPO}/issues/new?template=photo-request.yml">open a photo request</a> and it will be taken down.</p>
<h2>Privacy</h2><p>There are no accounts, ads, cookies or tracking scripts. Your shortlist, notes, spools and settings stay in your own browser. GitHub Pages hosts the site and may log visits, as described in <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub's privacy statement</a>.</p>`,
    ld: [{ "@context": "https://schema.org", "@type": "AboutPage", name: "About PRINTRIX", url: `${cfg.origin}${B}about/` }],
  },
  "0.4"
);

// ---------- 404
fs.writeFileSync(
  path.join(OUT, "404.html"),
  renderPage(cfg, { path: "404.html", noindex: true, title: "Page not found | PRINTRIX", description: "This address does not lead to a page. See the full list of 3D printers or open the comparison tool.", h1: "Page not found", body: `<p class="lead">This address does not lead to a page. The printer may have a different name here.</p><div class="btns"><a class="btn" href="${B}printers/">See all printers</a><a class="btn alt" href="${B}">Open the comparison tool</a></div>` }, footer)
);

// ---------- home page: real content before the app starts, and links below it
const homeTitle = "Compare 3D Printers by Specs, Price and Size | PRINTRIX";
const homeDesc = `Free tool to compare ${printers.length} filament and resin 3D printers. See specs, pros and cons, build volume and prices in ${countries.length} regions, and find the right printer.`;
const picks = guideResults.get("3d-printers-for-beginners")!.slice(0, 4);
const homeIntro = `<div class="pre" style="max-width:1120px;margin:0 auto;padding:24px 20px"><h1 style="font-size:32px;font-weight:850;letter-spacing:-.02em;line-height:1.2;margin:0 0 10px">Compare ${printers.length} 3D printers by specs, price and size</h1><p style="max-width:70ch;margin:0">PRINTRIX compares filament and resin 3D printers from ${brands.length} brands, with prices for ${countries.length} regions and the pros and cons of each. The comparison tool is loading.</p></div>`;
const homeLinks = `<section class="pxl" aria-label="Browse the catalog"><div>
<h2>Buying guides</h2><ul>${GUIDES.map((g) => `<li><a href="${B}best/${g.slug}/">${esc(g.h1)}</a></li>`).join("")}</ul>
<h2>Popular comparisons</h2><ul>${pairs.slice(0, 16).map((x) => `<li><a href="${B}${x.path}">${esc(`${name(x.a)} vs ${name(x.b)}`)}</a></li>`).join("")}</ul>
<h2>Printers by brand</h2><ul>${brandList.filter((b) => b.totalModels > 1).map((b) => `<li><a href="${B}brand/${slugify(b.brand)}/">${esc(b.brand)} (${b.totalModels})</a></li>`).join("")}<li><a href="${B}printers/">All ${printers.length} printers</a></li></ul>
<h2>Good first printers</h2><ul>${picks.map((p) => `<li><a href="${link(p)}">${esc(name(p))}</a></li>`).join("")}<li><a href="${B}glossary/">3D printing glossary</a></li><li><a href="${B}methodology/">How scores work</a></li><li><a href="${B}about/">About, data and photo credits</a></li><li><a href="${REPO}">Source code on GitHub</a></li></ul>
<p>PRINTRIX is a free project by <a href="https://github.com/alimul-avro" rel="author">Alimul Avro</a>. It is not connected to any printer maker. Product names and photos belong to their owners. ${priceNote}</p>
</div></section>`;
const homeCss = `<style>.pxl{background:var(--surface,#fff);border-top:1px solid var(--line,#dcdcd6);color:var(--ink-soft,#3f4450);font-size:14px;line-height:1.6;padding:28px 20px 120px}.pxl>div{max-width:1120px;margin:0 auto}.pxl h2{font-size:15px;font-weight:800;color:var(--ink,#111317);margin:22px 0 6px}.pxl ul{list-style:none;margin:0;padding:0;columns:4 210px;column-gap:26px}.pxl li{break-inside:avoid;padding:2px 0}.pxl a{color:inherit;text-decoration:underline;text-decoration-color:var(--line,#dcdcd6);text-underline-offset:3px}.pxl a:hover{color:var(--orange,#c24400)}.pxl p{margin:24px 0 0;max-width:80ch}</style>`;
let home = fs.readFileSync(path.join(OUT, "index.html"), "utf-8");
const swap = (re: RegExp, to: string) => {
  if (!re.test(home)) throw new Error(`Home page template changed: ${re}`);
  home = home.replace(re, () => to);
};
swap(/<title>[\s\S]*?<\/title>/, `<title>${homeTitle}</title>`);
swap(/<!-- seo:start -->[\s\S]*?<!-- seo:end -->/, `<meta name="description" content="${esc(homeDesc)}">
<link rel="canonical" href="${cfg.origin}${B}">
<meta name="robots" content="max-image-preview:large">
${cfg.verification ? `<meta name="google-site-verification" content="${esc(cfg.verification)}">` : ""}
${cfg.bingVerification ? `<meta name="msvalidate.01" content="${esc(cfg.bingVerification)}">` : ""}
<meta property="og:site_name" content="PRINTRIX"><meta property="og:type" content="website">
<meta property="og:title" content="${homeTitle}"><meta property="og:description" content="${esc(homeDesc)}">
<meta property="og:url" content="${cfg.origin}${B}"><meta property="og:image" content="${cfg.origin}${B}assets/brand/printrix-social.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="PRINTRIX, a 3D printer comparison tool">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="${B}data/catalog.json" as="fetch" crossorigin>
${jsonLd({ "@context": "https://schema.org", "@type": "WebSite", name: "PRINTRIX", url: cfg.origin + B, description: homeDesc })}
${jsonLd({ "@context": "https://schema.org", "@type": "WebApplication", name: "PRINTRIX", url: cfg.origin + B, applicationCategory: "UtilitiesApplication", operatingSystem: "Any", description: homeDesc, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, author: { "@type": "Person", name: "Alimul Avro", url: "https://github.com/alimul-avro" } })}
${homeCss}`);
swap(/<div id="root"><\/div>/, `<div id="root">${homeIntro}</div>\n${homeLinks}`);
fs.writeFileSync(path.join(OUT, "index.html"), home);
pages.unshift({ path: "", priority: "1.0" });

// ---------- files
fs.writeFileSync(path.join(OUT, "site.css"), CSS.trim().replace(/\n/g, ""));
fs.mkdirSync(path.join(OUT, "data"), { recursive: true });
const count = (t: string) => printers.filter((p) => p.technology === t).length;
fs.writeFileSync(
  path.join(OUT, "data/catalog.json"),
  JSON.stringify({
    printers,
    countries: countries as CountryConfig[],
    glossary: [],
    brands,
    alerts: [], polls: [], trending: [], garage: [], spools: [], wishlist: [], shortlist: [], savedComparisons: [], savedPresets: [],
    tunnel: { running: false, url: null, qrSvg: null, localUrl: "", startedAt: null, error: null },
    sync: { enabled: false, intervalHours: 24, lastSyncIso: null, isRunning: false, runs: [], changelog: [] },
    meta: { isLocalClient: false, hasAdminPin: false, catalogUpdated: updated, totalPrinters: printers.length, fdmCount: count("FDM"), resinCount: count("Resin") },
  })
);
fs.mkdirSync(path.join(OUT, "assets/img"), { recursive: true });
fs.mkdirSync(path.join(OUT, "assets/brand"), { recursive: true });
for (const p of credits) fs.copyFileSync(path.join(ROOT, p.imageUrl!.slice(1)), path.join(OUT, p.imageUrl!.slice(1)));
for (const f of ["favicon.png", "printrix-mark-96.png", "printrix-mark-512.png", "printrix-social.png"]) {
  await sharp(path.join(ROOT, "assets/brand", f)).png({ compressionLevel: 9, palette: true }).toFile(path.join(OUT, "assets/brand", f));
}
fs.writeFileSync(
  path.join(OUT, "manifest.json"),
  JSON.stringify({
    name: "PRINTRIX: compare 3D printers", short_name: "PRINTRIX", description: homeDesc, start_url: B, scope: B, display: "standalone", background_color: "#F7F7F5", theme_color: "#111317",
    icons: [{ src: `${B}assets/brand/printrix-mark-512.png`, sizes: "512x512", type: "image/png" }, { src: `${B}assets/brand/printrix-mark-96.png`, sizes: "96x96", type: "image/png" }],
  })
);
fs.writeFileSync(
  path.join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${pages
    .map((p) => `<url><loc>${cfg.origin}${B}${p.path}</loc><lastmod>${updated}</lastmod><priority>${p.priority}</priority>${p.image && p.path.startsWith("printer/") ? `<image:image><image:loc>${cfg.origin}${B}${p.image}</image:loc></image:image>` : ""}</url>`)
    .join("\n")}\n</urlset>\n`
);
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${cfg.origin}${B}sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY);
fs.writeFileSync(
  path.join(OUT, "indexnow.json"),
  JSON.stringify({ host: new URL(cfg.origin).host, key: INDEXNOW_KEY, keyLocation: `${cfg.origin}${B}${INDEXNOW_KEY}.txt`, urlList: pages.map((p) => cfg.origin + B + p.path) })
);
fs.writeFileSync(path.join(OUT, ".nojekyll"), "");
console.log(`Built ${pages.length} pages for ${cfg.origin}${B}`);

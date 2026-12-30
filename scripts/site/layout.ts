export interface SiteConfig {
  origin: string;
  base: string;
  verification?: string;
  bingVerification?: string;
}

export const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Safe to place inside a <script> tag. */
export const jsonLd = (o: unknown) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;

export const CSS = `
@font-face{font-family:Inter;src:url(fonts/inter.woff2) format("woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:"JetBrains Mono";src:url(fonts/jetbrains-mono.woff2) format("woff2");font-weight:100 800;font-display:swap}
:root{--bg:#f7f7f5;--card:#fff;--soft:#f0f0ec;--ink:#111317;--ink2:#3f4450;--mut:#5c6270;--line:#dcdcd6;--acc:#c24400;--btn:#111317;--btnink:#fff;--good:#0a7a48;--bad:#bd1f1f}
@media(prefers-color-scheme:dark){:root{--bg:#111317;--card:#181b21;--soft:#20242d;--ink:#f3f5f8;--ink2:#cbd2de;--mut:#9aa3b4;--line:#2a303c;--acc:#ff8a4a;--btn:#ff6a1a;--btnink:#111317;--good:#3ddc84;--bad:#ff8b8b}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--acc);text-underline-offset:2px}
a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid var(--acc);outline-offset:2px;border-radius:4px}
.skip{position:absolute;left:-9999px}.skip:focus{left:12px;top:12px;background:var(--card);padding:8px 12px;z-index:9}
.top{background:var(--card);border-bottom:1px solid var(--line)}
.top>div{max-width:1120px;margin:0 auto;padding:10px 20px;display:flex;flex-wrap:wrap;gap:6px 20px;align-items:center}
.brand{display:flex;gap:9px;align-items:center;font-weight:900;font-size:19px;letter-spacing:-.02em;color:var(--ink);text-decoration:none;margin-right:auto}
.top nav{display:flex;flex-wrap:wrap;gap:2px 18px}@media(max-width:560px){.top nav{flex-wrap:nowrap;overflow-x:auto;width:100%;white-space:nowrap}}.top nav a{color:var(--ink2);text-decoration:none;font-weight:600;font-size:14.5px;padding:6px 0}.top nav a:hover{color:var(--acc)}
main{max-width:1120px;margin:0 auto;padding:18px 20px 64px}
.crumbs{font-size:14px;color:var(--mut)}.crumbs a{color:var(--mut)}
h1{font-size:clamp(26px,4.2vw,40px);line-height:1.15;letter-spacing:-.025em;margin:10px 0 12px;font-weight:850;text-wrap:balance}
h2{font-size:22px;line-height:1.25;letter-spacing:-.015em;margin:42px 0 12px;font-weight:800}
h3{font-size:17px;margin:0 0 4px;font-weight:750}
p{max-width:70ch;margin:0 0 14px}.lead{font-size:18px;color:var(--ink2)}.small{font-size:14px;color:var(--mut)}
.hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,400px);gap:32px;align-items:start}
.shot{background:#fff;border:1px solid var(--line);border-radius:12px;overflow:hidden}.shot img{display:block;width:100%;height:auto}
.price{font-size:32px;font-weight:850;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.btns{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}
.btn{display:inline-block;padding:11px 18px;border-radius:8px;font-weight:700;text-decoration:none;background:var(--btn);color:var(--btnink);border:1px solid var(--btn)}.btn.alt{background:transparent;color:var(--ink);border-color:var(--line)}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:12px;overflow:hidden;margin:22px 0}
.facts div{background:var(--card);padding:12px 14px}.facts dt{font-size:13px;color:var(--mut)}.facts dd{margin:0;font-weight:700}
dl{margin:0}
.scroll{overflow-x:auto;border:1px solid var(--line);border-radius:12px;background:var(--card)}
table{border-collapse:collapse;width:100%;font-size:15px}th,td{text-align:left;padding:10px 14px;border-bottom:1px solid var(--line);vertical-align:top}tr:last-child>*{border-bottom:0}
thead th{font-size:13px;color:var(--mut);font-weight:650;white-space:nowrap;background:var(--soft)}tbody th{font-weight:600;color:var(--ink2)}
.num{font-variant-numeric:tabular-nums;white-space:nowrap}.win{font-weight:750;color:var(--good)}
.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:26px}
ul.plain{list-style:none;padding:0;margin:0}ul.plain li{padding:7px 0 7px 26px;position:relative;border-bottom:1px solid var(--line)}ul.plain li:last-child{border:0}
.pro li:before{content:"+";color:var(--good);font-weight:900;position:absolute;left:6px}.con li:before{content:"\\2212";color:var(--bad);font-weight:900;position:absolute;left:6px}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;padding:0;list-style:none;margin:0}
.cards a{display:block;height:100%;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px;color:var(--ink);text-decoration:none}.cards a:hover{border-color:var(--acc)}
.cards img{display:block;width:100%;height:auto;background:#fff;border-radius:6px;margin-bottom:10px}.cards b{display:block;line-height:1.3}.cards span{color:var(--mut);font-size:14px}
.rank{list-style:none;padding:0;margin:0;counter-reset:r}.rank>li{counter-increment:r;display:grid;grid-template-columns:150px minmax(0,1fr);gap:20px;padding:22px 0;border-top:1px solid var(--line)}
.rank h3:before{content:counter(r) ". "}.rank .shot{align-self:start}
.nophoto{aspect-ratio:4/3;display:grid;place-items:center;text-align:center;padding:10px;font-size:13px;color:#5c6270;background:#f0f0ec;border-radius:6px}
.bar{height:8px;border-radius:4px;background:var(--soft);overflow:hidden;min-width:90px}.bar i{display:block;height:100%;background:var(--acc)}
.links{columns:4 210px;column-gap:26px;padding:0;margin:0;list-style:none}.links li{break-inside:avoid;padding:3px 0}
details{border-bottom:1px solid var(--line);padding:12px 0}summary{cursor:pointer;font-weight:700}details p{margin:8px 0 0}
.note{background:var(--soft);border-radius:12px;padding:14px 18px;font-size:15px;margin-top:34px}.note p{margin:0 0 6px}
footer{border-top:1px solid var(--line);background:var(--card);font-size:14.5px;color:var(--mut)}footer>div{max-width:1120px;margin:0 auto;padding:30px 20px 44px}footer a{color:var(--ink2)}
.fcols{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:22px;margin-bottom:22px}.fcols h2{font-size:14px;margin:0 0 6px;color:var(--ink);letter-spacing:0}.fcols ul{list-style:none;margin:0;padding:0}.fcols li{padding:2px 0}
@media(max-width:760px){.hero{grid-template-columns:minmax(0,1fr)}.rank>li{grid-template-columns:96px minmax(0,1fr);gap:14px}main{padding-top:12px}}
`;

export interface PageInput {
  path: string;
  title: string;
  description: string;
  h1: string;
  body: string;
  crumbs?: Array<[string, string]>;
  image?: string;
  imageAlt?: string;
  ld?: unknown[];
  ogType?: string;
  noindex?: boolean;
}

export function footerHtml(base: string, guides: Array<{ slug: string; h1: string }>): string {
  return `<footer><div><div class="fcols">
<div><h2>Compare</h2><ul><li><a href="${base}">Comparison tool</a></li><li><a href="${base}printers/">All printers</a></li><li><a href="${base}brands/">Brands</a></li><li><a href="${base}compare/">Popular comparisons</a></li></ul></div>
<div><h2>Buying guides</h2><ul>${guides.slice(0, 6).map((g) => `<li><a href="${base}best/${g.slug}/">${esc(g.h1)}</a></li>`).join("")}</ul></div>
<div><h2>More guides</h2><ul>${guides.slice(6).map((g) => `<li><a href="${base}best/${g.slug}/">${esc(g.h1)}</a></li>`).join("")}</ul></div>
<div><h2>About</h2><ul><li><a href="${base}methodology/">How scores work</a></li><li><a href="${base}glossary/">Glossary</a></li><li><a href="${base}about/">About and photo credits</a></li><li><a href="https://github.com/alimul-avro/printrix">Source code on GitHub</a></li></ul></div>
</div><p>PRINTRIX is a free project by <a href="https://github.com/alimul-avro" rel="author">Alimul Avro</a>. It is not connected to any printer maker. Product names and photos belong to their owners. Prices change, so check the store before you buy.</p></div></footer>`;
}

export function renderPage(cfg: SiteConfig, p: PageInput, footer: string): string {
  const url = cfg.origin + cfg.base + p.path;
  const image = cfg.origin + cfg.base + (p.image ?? "assets/brand/printrix-social.png").replace(/^\//, "");
  const crumbs: Array<[string, string]> = [["Home", ""], ...(p.crumbs ?? [])];
  const ld = [
    ...(p.ld ?? []),
    ...(p.crumbs
      ? [
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [...crumbs, [p.h1, p.path] as [string, string]].map(([name, path], i) => ({
              "@type": "ListItem",
              position: i + 1,
              name,
              item: cfg.origin + cfg.base + path,
            })),
          },
        ]
      : []),
  ];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<meta name="google-site-verification" content="N7VmVLHfwZoTqvNGZ6bnftA8G7-6awojKQahcxHjrnQ">
${p.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">\n<meta name="robots" content="max-image-preview:large">`}
<meta property="og:site_name" content="PRINTRIX">
<meta property="og:type" content="${p.ogType ?? "website"}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:alt" content="${esc(p.imageAlt ?? "PRINTRIX, a 3D printer comparison tool")}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#111317">
<link rel="icon" type="image/png" href="${cfg.base}assets/brand/favicon.png">
<link rel="preload" href="${cfg.base}fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${cfg.base}site.css">
${ld.map(jsonLd).join("\n")}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div><a class="brand" href="${cfg.base}"><img src="${cfg.base}assets/brand/printrix-mark-96.png" alt="" width="30" height="30">PRINTRIX</a>
<nav aria-label="Main"><a href="${cfg.base}">Compare tool</a><a href="${cfg.base}printers/">All printers</a><a href="${cfg.base}best/">Guides</a><a href="${cfg.base}brands/">Brands</a><a href="${cfg.base}glossary/">Glossary</a></nav></div></header>
<main id="main">
${p.crumbs ? `<nav class="crumbs" aria-label="Breadcrumb">${crumbs.map(([n, h]) => `<a href="${cfg.base}${h}">${esc(n)}</a>`).join(" / ")}</nav>` : ""}
<h1>${esc(p.h1)}</h1>
${p.body}
</main>
${footer}
</body>
</html>
`;
}

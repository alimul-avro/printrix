/**
 * The site used to live at https://alimul-avro.github.io/printrix/ and moved to https://printrix.github.io/.
 * This writes one small forwarding page for every page of the built site, so old links still work.
 * Run it after `npm run build:site`. The result goes to redirect-dist/.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SITE = path.join(ROOT, "site-dist");
const OUT = path.join(ROOT, "redirect-dist");
const NEW = (process.env.SITE_ORIGIN ?? "https://printrix.github.io").replace(/\/$/, "");
const OLD_BASE = "/printrix/";

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const page = (target: string, script: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>PRINTRIX has moved</title>
<link rel="canonical" href="${target}">
<script>${script}</script>
<meta http-equiv="refresh" content="0; url=${target}">
<meta name="viewport" content="width=device-width,initial-scale=1">
</head>
<body style="font:16px/1.6 system-ui,sans-serif;padding:24px"><p>PRINTRIX has moved to <a href="${target}">${target}</a>.</p></body>
</html>
`;

const sitemap = fs.readFileSync(path.join(SITE, "sitemap.xml"), "utf-8");
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const url of urls) {
  const rel = url.slice(NEW.length + 1);
  if (!url.startsWith(`${NEW}/`)) throw new Error(`Build the site for ${NEW} first. Found ${url}`);
  const file = path.join(OUT, rel, "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // The script keeps things like ?printer=... in the address. Without JavaScript the meta tag still forwards.
  fs.writeFileSync(file, page(url, `location.replace(${JSON.stringify(url)}+location.search+location.hash)`));
}
fs.writeFileSync(
  path.join(OUT, "404.html"),
  page(`${NEW}/`, `location.replace(${JSON.stringify(NEW)}+"/"+location.pathname.replace(${JSON.stringify(OLD_BASE)},"").replace(/^\\//,"")+location.search+location.hash)`)
);
// Removes the offline copy that the old address may have saved in a visitor's browser.
fs.writeFileSync(
  path.join(OUT, "sw.js"),
  `self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",(e)=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith("printrix-"))await caches.delete(k);await self.registration.unregister();for(const c of await self.clients.matchAll({type:"window"}))c.navigate(c.url);})()));
`
);
fs.writeFileSync(path.join(OUT, ".nojekyll"), "");
console.log(`Wrote ${urls.length} forwarding pages to ${NEW}/`);

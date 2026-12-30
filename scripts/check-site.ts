/** Checks the built site: every internal link and file exists, and every page has its own title, description and H1. */
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve(import.meta.dirname, "../site-dist");
const BASE = process.env.SITE_BASE ?? "/printrix/";
const files: string[] = [];
(function walk(dir: string) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f);
    else if (e.name.endsWith(".html")) files.push(f);
  }
})(OUT);

const problems: string[] = [];
const titles = new Map<string, string>();
const descriptions = new Map<string, string>();
let links = 0;
for (const f of files) {
  const rel = path.relative(OUT, f);
  const html = fs.readFileSync(f, "utf-8");
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
  const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
  if (!title || title.length > 75) problems.push(`${rel}: title has ${title.length} characters`);
  if (desc.length < 50 || desc.length > 200) problems.push(`${rel}: description has ${desc.length} characters`);
  if (titles.has(title)) problems.push(`${rel}: same title as ${titles.get(title)}`);
  if (descriptions.has(desc)) problems.push(`${rel}: same description as ${descriptions.get(desc)}`);
  titles.set(title, rel);
  descriptions.set(desc, rel);
  if ((html.match(/<h1/g) ?? []).length !== 1) problems.push(`${rel}: needs exactly one H1`);
  if (/\b(undefined|NaN|null)\b/.test(html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " "))) problems.push(`${rel}: shows undefined, NaN or null`);
  if (/aggregateRating|"review"/.test(html)) problems.push(`${rel}: has review markup, but PRINTRIX has no reviews`);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = m[1].replace(/&amp;/g, "&").split(/[?#]/)[0];
    if (!url.startsWith("/")) continue;
    links++;
    const target = path.join(OUT, decodeURIComponent(url.slice(BASE.length)));
    const ok = url.startsWith(BASE) && fs.existsSync(url.endsWith("/") ? path.join(target, "index.html") : target);
    if (!ok) problems.push(`${rel}: broken link ${url}`);
  }
}
if (problems.length) {
  console.error(problems.slice(0, 40).join("\n"), `\n${problems.length} problems`);
  process.exit(1);
}
console.log(`Checked ${files.length} pages and ${links} internal links. No problems.`);

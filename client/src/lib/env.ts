/** True when the app is built as a plain website (GitHub Pages) with no server behind it. */
export const IS_STATIC = import.meta.env.VITE_STATIC === "1";
/** Folder the app is served from, always ending in a slash: "/" on the local server, "/printrix/" on GitHub Pages. */
export const BASE = import.meta.env.BASE_URL;

export const REPO_URL = "https://github.com/alimul-avro/printrix";

/** Turns a site path such as "/assets/img/x.jpg" into one that works from any base folder. */
export function withBase<T extends string | null | undefined>(path: T): T {
  return (path && path.startsWith("/") ? BASE + path.slice(1) : path) as T;
}

/** Public address of a printer's own page. */
export function printerPageUrl(slug: string): string {
  const s = encodeURIComponent(slug);
  return IS_STATIC ? `${window.location.origin}${BASE}printer/${s}/` : `${window.location.origin}/printer/${s}`;
}

/** Opens a pre-filled GitHub issue for a wrong spec, price or link. */
export function correctionIssueUrl(printerName: string): string {
  const q = new URLSearchParams({
    template: "data-correction.yml",
    title: `Correction: ${printerName}`,
    printer: printerName,
  });
  return `${REPO_URL}/issues/new?${q.toString()}`;
}

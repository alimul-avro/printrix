import type {
  BrandSummary,
  ChangelogEntry,
  CommunityPoll,
  CountryConfig,
  DealSummary,
  GaragePrinter,
  GlossaryTerm,
  HealthAuditReport,
  PriceAlert,
  PriceHistoryPoint,
  Printer,
  PrinterQuestion,
  PrinterReview,
  RegionCode,
  RegionalListing,
  SavedComparison,
  SavedPreset,
  ScoreMap,
  ShortlistItem,
  SpecCorrection,
  SpoolItem,
  SyncRunRecord,
  TrendingPrinter,
  TunnelStatus,
  WishlistItem,
} from "@shared/types";
import { resolveRegionalPrice } from "@shared/regions";
import { computeRealLife } from "@shared/realLife";
import { IS_STATIC } from "./env";
import { staticApi } from "./staticApi";

export interface PrinterCommunityPayload {
  history: PriceHistoryPoint[];
  deal: DealSummary;
  reviews: PrinterReview[];
  questions: PrinterQuestion[];
}

export interface SyncDashboardState {
  enabled: boolean;
  intervalHours: number;
  lastSyncIso: string | null;
  isRunning: boolean;
  runs: SyncRunRecord[];
  changelog: ChangelogEntry[];
}

export interface BootstrapPayload {
  printers: Printer[];
  countries: CountryConfig[];
  glossary: GlossaryTerm[];
  brands: BrandSummary[];
  alerts: PriceAlert[];
  polls: CommunityPoll[];
  trending: TrendingPrinter[];
  garage: GaragePrinter[];
  spools: SpoolItem[];
  wishlist: WishlistItem[];
  shortlist: ShortlistItem[];
  savedComparisons: SavedComparison[];
  savedPresets: SavedPreset[];
  tunnel: TunnelStatus;
  sync: SyncDashboardState;
  meta: {
    isLocalClient: boolean;
    hasAdminPin: boolean;
    catalogUpdated: string;
    totalPrinters: number;
    fdmCount: number;
    resinCount: number;
  };
}

async function req<T>(url: string, opts: RequestInit = {}, adminPin?: string): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(opts.headers as Record<string, string>),
  };
  if (adminPin) headers["x-admin-pin"] = adminPin;

  const res = await fetch(url, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

const serverApi = {
  bootstrap: () => req<BootstrapPayload>("/api/bootstrap"),
  searchPrinters: (q: string) => req<{ count: number; printers: Printer[] }>(`/api/printers?q=${encodeURIComponent(q)}`),
  upsertShortlist: (slug: string, note: string) =>
    req<{ item: ShortlistItem; shortlist: ShortlistItem[] }>(`/api/shortlist/${encodeURIComponent(slug)}`, {
      method: "PUT",
      body: JSON.stringify({ note }),
    }),
  removeShortlist: (slug: string) =>
    req<{ shortlist: ShortlistItem[] }>(`/api/shortlist/${encodeURIComponent(slug)}`, { method: "DELETE" }),
  saveComparison: (name: string, slugs: string[], regionCode: RegionCode) =>
    req<{ comparison: SavedComparison; savedComparisons: SavedComparison[] }>("/api/comparisons", {
      method: "POST",
      body: JSON.stringify({ name, slugs, regionCode }),
    }),
  deleteComparison: (id: number) =>
    req<{ savedComparisons: SavedComparison[] }>(`/api/comparisons/${id}`, { method: "DELETE" }),
  savePreset: (name: string, weights: ScoreMap) =>
    req<{ preset: SavedPreset; savedPresets: SavedPreset[] }>("/api/presets", {
      method: "POST",
      body: JSON.stringify({ name, weights }),
    }),
  deletePreset: (id: number) => req<{ savedPresets: SavedPreset[] }>(`/api/presets/${id}`, { method: "DELETE" }),
  getTunnel: () => req<{ tunnel: TunnelStatus; isLocalClient: boolean }>("/api/tunnel"),
  startTunnel: (pin?: string) => req<{ tunnel: TunnelStatus }>("/api/tunnel/start", { method: "POST" }, pin),
  stopTunnel: (pin?: string) => req<{ tunnel: TunnelStatus }>("/api/tunnel/stop", { method: "POST" }, pin),
  setAdminPin: (pin: string, currentPin?: string) =>
    req<{ ok: boolean; hasAdminPin: boolean }>("/api/admin/pin", { method: "POST", body: JSON.stringify({ pin }) }, currentPin),
  updateCountry: (
    code: RegionCode,
    patch: Partial<Pick<CountryConfig, "fxRate" | "taxMultiplier" | "importMultiplier" | "electricityRate" | "filamentKgCost" | "resinLiterCost">>,
    pin?: string
  ) => req<{ country: CountryConfig; countries: CountryConfig[] }>(`/api/admin/countries/${code}`, { method: "PATCH", body: JSON.stringify(patch) }, pin),
  savePrinter: (payload: Record<string, unknown>, pin?: string) =>
    req<{ printer: Printer }>("/api/admin/printers", { method: "POST", body: JSON.stringify(payload) }, pin),
  deletePrinter: (slug: string, pin?: string) =>
    req<{ ok: boolean }>(`/api/admin/printers/${encodeURIComponent(slug)}`, { method: "DELETE" }, pin),
  addListing: (payload: Omit<RegionalListing, "id">, pin?: string) =>
    req<{ listing: RegionalListing; printer: Printer }>("/api/admin/listings", { method: "POST", body: JSON.stringify(payload) }, pin),
  deleteListing: (id: number, pin?: string) =>
    req<{ ok: boolean }>(`/api/admin/listings/${id}`, { method: "DELETE" }, pin),
  getSyncStatus: () => req<SyncDashboardState>("/api/sync/status"),
  runSync: (pin?: string) => req<{ run: SyncRunRecord; sync: SyncDashboardState }>("/api/sync/run", { method: "POST" }, pin),
  updateSyncConfig: (patch: { enabled?: boolean; intervalHours?: number }, pin?: string) =>
    req<SyncDashboardState>("/api/sync/config", { method: "PATCH", body: JSON.stringify(patch) }, pin),
  getBrands: () => req<{ brands: BrandSummary[] }>("/api/brands"),
  getPrinterCommunity: (slug: string) => req<PrinterCommunityPayload>(`/api/printers/${encodeURIComponent(slug)}/community`),
  postReview: (
    slug: string,
    payload: {
      author: string;
      regionCode: RegionCode;
      skillLevel: "Beginner" | "Intermediate" | "Pro";
      rating: number;
      title: string;
      pros: string;
      cons: string;
      monthsOwned: number;
    }
  ) =>
    req<{ review: PrinterReview; reviews: PrinterReview[]; printer: Printer }>(`/api/printers/${encodeURIComponent(slug)}/reviews`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  upvoteReview: (id: number) => req<{ review: PrinterReview }>(`/api/reviews/${id}/helpful`, { method: "POST" }),
  postQuestion: (slug: string, payload: { author: string; question: string }) =>
    req<{ question: PrinterQuestion; questions: PrinterQuestion[] }>(`/api/printers/${encodeURIComponent(slug)}/questions`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  answerQuestion: (id: number, payload: { answer: string; answeredBy: string }) =>
    req<{ question: PrinterQuestion; questions: PrinterQuestion[] }>(`/api/questions/${id}/answer`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  createAlert: (payload: { printerSlug: string; targetUsd: number; regionCode: RegionCode; note: string }) =>
    req<{ alert: PriceAlert; alerts: PriceAlert[] }>("/api/alerts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteAlert: (id: number) => req<{ alerts: PriceAlert[] }>(`/api/alerts/${id}`, { method: "DELETE" }),
  votePoll: (pollId: string, optionSlug: string) =>
    req<{ poll: CommunityPoll; polls: CommunityPoll[] }>(`/api/polls/${encodeURIComponent(pollId)}/vote`, {
      method: "POST",
      body: JSON.stringify({ optionSlug }),
    }),
  submitCorrection: (payload: {
    printerSlug: string;
    field: string;
    suggestedValue: string;
    sourceUrl: string;
    submittedBy: string;
  }) => req<{ correction: SpecCorrection }>("/api/corrections", { method: "POST", body: JSON.stringify(payload) }),
  recordTelemetry: (slug: string, kind: "view" | "compare") =>
    req<{ ok: boolean; trending: TrendingPrinter[] }>("/api/telemetry", {
      method: "POST",
      body: JSON.stringify({ slug, kind }),
    }),
  addGarage: (payload: { printerSlug: string; nickname: string; purchasedAt: string; nozzleMm: number; printHours: number; notes: string }) =>
    req<{ item: GaragePrinter; garage: GaragePrinter[] }>("/api/garage", { method: "POST", body: JSON.stringify(payload) }),
  updateGarage: (id: number, patch: Partial<{ printHours: number; lastMaintainedHours: number; nozzleMm: number; notes: string; nickname: string }>) =>
    req<{ item: GaragePrinter; garage: GaragePrinter[] }>(`/api/garage/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
  deleteGarage: (id: number) => req<{ garage: GaragePrinter[] }>(`/api/garage/${id}`, { method: "DELETE" }),
  addSpool: (payload: { brand: string; material: string; colorName: string; colorHex: string; remainingG: number; totalG: number; costLocal: number; driedAt: string }) =>
    req<{ item: SpoolItem; spools: SpoolItem[] }>("/api/spools", { method: "POST", body: JSON.stringify(payload) }),
  updateSpool: (id: number, patch: Partial<{ remainingG: number; driedAt: string }>) =>
    req<{ item: SpoolItem; spools: SpoolItem[] }>(`/api/spools/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
  deleteSpool: (id: number) => req<{ spools: SpoolItem[] }>(`/api/spools/${id}`, { method: "DELETE" }),
  addWishlist: (payload: { title: string; category: "Printer" | "Feature" | "Material"; description: string }) =>
    req<{ item: WishlistItem; wishlist: WishlistItem[] }>("/api/wishlist", { method: "POST", body: JSON.stringify(payload) }),
  voteWishlist: (id: number) => req<{ item: WishlistItem; wishlist: WishlistItem[] }>(`/api/wishlist/${id}/vote`, { method: "POST" }),
  getHealthAudit: () => req<HealthAuditReport>("/api/health-audit"),
  getWeeklyDigest: () => req<{ markdown: string }>("/api/digest"),
  getCorrections: () => req<{ corrections: SpecCorrection[] }>("/api/corrections"),
  resolveCorrection: (id: number, pin?: string) =>
    req<{ ok: boolean; corrections: SpecCorrection[] }>(`/api/admin/corrections/${id}/resolve`, { method: "POST" }, pin),
};

export type ServerApi = typeof serverApi;

/** Same calls either way: a local server when you run PRINTRIX yourself, the browser on the public website. */
export const api: typeof serverApi = IS_STATIC ? staticApi : serverApi;

export function exportPrintersCsv(
  rows: Array<{ printer: Printer; matchScore: number }>,
  country: CountryConfig,
  filename: string
): void {
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const headers = [
    "Brand",
    "Model",
    "Technology",
    "Status",
    "Spec Score (/100)",
    "Budget Champion (/100)",
    "Match Score (/100)",
    `Price (${country.currency})`,
    "USD MSRP",
    "Availability",
    "Build Volume (mm)",
    "Enclosure",
    "Multi-Color",
    "Good For",
    "Can Make",
    "First Day",
    "Slicer",
    "Phone App",
    "Primary Buy Link",
  ];

  const lines = [headers.map(esc).join(",")];
  for (const { printer: p, matchScore } of rows) {
    const price = resolveRegionalPrice(p, country);
    const rl = computeRealLife(p, country.defaultUnits);
    const vol = p.buildX && p.buildY && p.buildZ ? `${p.buildX}x${p.buildY}x${p.buildZ}` : "TBA";
    lines.push(
      [
        p.brand,
        p.model,
        p.technology,
        p.status,
        p.rawBenchmarkScore,
        p.budgetScore,
        matchScore,
        price.formatted,
        price.usdFormatted,
        price.badgeText,
        vol,
        p.enclosure,
        p.multiMaterial,
        rl.jobsText,
        rl.canMake,
        rl.firstDay,
        p.software.slicer,
        p.software.phoneApp,
        price.primaryUrl,
      ]
        .map(esc)
        .join(",")
    );
  }

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

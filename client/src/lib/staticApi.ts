import type {
  GaragePrinter,
  PriceAlert,
  RegionCode,
  SavedComparison,
  SavedPreset,
  ScoreMap,
  ShortlistItem,
  SpoolItem,
} from "@shared/types";
import type { ServerApi, BootstrapPayload } from "./api";
import { BASE, withBase } from "./env";

/**
 * The public website has no server. Catalog data comes from one JSON file built from the same database,
 * and everything a visitor saves (shortlist, notes, garage, spools, targets) stays in their own browser.
 */
type Store = {
  shortlist: ShortlistItem[];
  savedComparisons: SavedComparison[];
  savedPresets: SavedPreset[];
  alerts: PriceAlert[];
  garage: GaragePrinter[];
  spools: SpoolItem[];
};

const KEY = "printrix_saved_v1";
const EMPTY: Store = { shortlist: [], savedComparisons: [], savedPresets: [], alerts: [], garage: [], spools: [] };
let memory: Store | null = null;
let priceBySlug = new Map<string, number | null>();

function load(): Store {
  if (memory) return memory;
  try {
    memory = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    memory = { ...EMPTY };
  }
  return memory!;
}

function save<K extends keyof Store>(key: K, value: Store[K]): Store[K] {
  memory = { ...load(), [key]: value };
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // Private windows can refuse storage. The list still works until the tab is closed.
  }
  return value;
}

const nextId = (rows: Array<{ id?: number }>) => rows.reduce((m, r) => Math.max(m, r.id ?? 0), 0) + 1;
const now = () => new Date().toISOString();
const notHere = async (): Promise<never> => {
  throw new Error("This works only in the version you run on your own computer.");
};

function withTriggered(alerts: PriceAlert[]): PriceAlert[] {
  return alerts.map((a) => {
    const price = priceBySlug.get(a.printerSlug);
    return { ...a, triggered: price != null && price <= a.targetUsd };
  });
}

export const staticApi: ServerApi = {
  bootstrap: async () => {
    const res = await fetch(`${BASE}data/catalog.json`);
    if (!res.ok) throw new Error(`The printer data did not load (${res.status}). Check your connection and try again.`);
    const data = (await res.json()) as BootstrapPayload;
    priceBySlug = new Map(data.printers.map((p) => [p.slug, p.priceUsd]));
    const s = load();
    return {
      ...data,
      printers: data.printers.map((p) => ({ ...p, imageUrl: withBase(p.imageUrl) })),
      brands: data.brands.map((b) => ({ ...b, flagshipImage: withBase(b.flagshipImage) })),
      ...s,
      alerts: withTriggered(s.alerts),
    };
  },
  searchPrinters: notHere,
  upsertShortlist: async (slug, note) => {
    const list = load().shortlist;
    const old = list.find((i) => i.printerSlug === slug);
    const item = { ...old, printerSlug: slug, note, createdAt: old?.createdAt ?? now(), updatedAt: now() } as ShortlistItem;
    return { item, shortlist: save("shortlist", [item, ...list.filter((i) => i.printerSlug !== slug)]) };
  },
  removeShortlist: async (slug) => ({
    shortlist: save("shortlist", load().shortlist.filter((i) => i.printerSlug !== slug)),
  }),
  saveComparison: async (name: string, slugs: string[], regionCode: RegionCode) => {
    const list = load().savedComparisons;
    const comparison = { id: nextId(list), name, slugs, regionCode, createdAt: now() } as SavedComparison;
    return { comparison, savedComparisons: save("savedComparisons", [comparison, ...list]) };
  },
  deleteComparison: async (id) => ({
    savedComparisons: save("savedComparisons", load().savedComparisons.filter((c) => c.id !== id)),
  }),
  savePreset: async (name: string, weights: ScoreMap) => {
    const list = load().savedPresets;
    const preset = { id: nextId(list), name, weights, createdAt: now() } as SavedPreset;
    return { preset, savedPresets: save("savedPresets", [preset, ...list]) };
  },
  deletePreset: async (id) => ({ savedPresets: save("savedPresets", load().savedPresets.filter((c) => c.id !== id)) }),
  createAlert: async (payload) => {
    const list = load().alerts;
    const alert = { id: nextId(list), ...payload, createdAt: now(), triggered: false } as PriceAlert;
    return { alert, alerts: withTriggered(save("alerts", [alert, ...list])) };
  },
  deleteAlert: async (id) => ({ alerts: withTriggered(save("alerts", load().alerts.filter((a) => a.id !== id))) }),
  addGarage: async (payload) => {
    const list = load().garage;
    const item = { id: nextId(list), lastMaintainedHours: 0, createdAt: now(), ...payload } as GaragePrinter;
    return { item, garage: save("garage", [item, ...list]) };
  },
  updateGarage: async (id, patch) => {
    const garage = save("garage", load().garage.map((g) => (g.id === id ? { ...g, ...patch } : g)));
    return { item: garage.find((g) => g.id === id)!, garage };
  },
  deleteGarage: async (id) => ({ garage: save("garage", load().garage.filter((g) => g.id !== id)) }),
  addSpool: async (payload) => {
    const list = load().spools;
    const item = { id: nextId(list), createdAt: now(), ...payload } as SpoolItem;
    return { item, spools: save("spools", [item, ...list]) };
  },
  updateSpool: async (id, patch) => {
    const spools = save("spools", load().spools.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    return { item: spools.find((s) => s.id === id)!, spools };
  },
  deleteSpool: async (id) => ({ spools: save("spools", load().spools.filter((s) => s.id !== id)) }),
  recordTelemetry: async () => ({ ok: true, trending: [] }),
  getPrinterCommunity: notHere,
  getTunnel: notHere,
  startTunnel: notHere,
  stopTunnel: notHere,
  setAdminPin: notHere,
  updateCountry: notHere,
  savePrinter: notHere,
  deletePrinter: notHere,
  addListing: notHere,
  deleteListing: notHere,
  getSyncStatus: notHere,
  runSync: notHere,
  updateSyncConfig: notHere,
  getBrands: notHere,
  postReview: notHere,
  upvoteReview: notHere,
  postQuestion: notHere,
  answerQuestion: notHere,
  votePoll: notHere,
  submitCorrection: notHere,
  addWishlist: notHere,
  voteWishlist: notHere,
  getHealthAudit: notHere,
  getWeeklyDigest: notHere,
  getCorrections: notHere,
  resolveCorrection: notHere,
};

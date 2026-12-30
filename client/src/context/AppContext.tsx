import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type {
  BrandSummary,
  CardDensity,
  CommunityPoll,
  CountryConfig,
  FilterState,
  GaragePrinter,
  GlossaryTerm,
  PriceAlert,
  Printer,
  RegionCode,
  SavedComparison,
  SavedPreset,
  ScoreMap,
  ShortlistItem,
  SpoolItem,
  ThemeMode,
  TrendingPrinter,
  TunnelStatus,
  UiLanguage,
  UnitSystem,
  ViewMode,
  WishlistItem,
} from "@shared/types";
import { DEFAULT_COUNTRIES, DEFAULT_REGION, getCountryByCode, resolveRegionalPrice } from "@shared/regions";
import { computeMatchScore, DEFAULT_GOAL_ID, getBuildCube, getGoalPresetWeights } from "@shared/scoring";
import { PROJECT_IDEAS, type ProjectIdea } from "@shared/projects";
import { GLOSSARY_TERMS } from "@shared/glossary";
import { api, type SyncDashboardState } from "../lib/api";
import { BASE, IS_STATIC } from "../lib/env";

export type AppTab = "discover" | "catalog" | "compare" | "deals" | "brands" | "garage" | "calculators" | "learn" | "software";

export interface ScoredPrinter {
  printer: Printer;
  matchScore: number;
  priceLocal: number | null;
  isLocalStock: boolean;
}

export const DEFAULT_FILTERS: FilterState = {
  search: "",
  goal: DEFAULT_GOAL_ID,
  technology: "all",
  roomPlace: "any",
  handsOn: "any",
  enclosure: "any",
  multiColor: "any",
  localOnly: false,
  includeUpcoming: false,
  brand: "all",
  material: "all",
  minBuildMm: 0,
  maxPriceLocal: null,
  minHotendC: null,
  heatedChamberOnly: false,
  hardenedNozzleOnly: false,
  cameraOnly: false,
  lanOnly: false,
  openSourceMin: 0,
  maxNoiseDb: null,
  hotDealsOnly: false,
  sortBy: "match",
};

interface ActivePopover {
  term: GlossaryTerm;
  rect: DOMRect;
}

interface AppContextValue {
  loading: boolean;
  error: string | null;
  printers: Printer[];
  scoredPrinters: ScoredPrinter[];
  brands: BrandSummary[];
  alerts: PriceAlert[];
  createPriceAlert: (printerSlug: string, targetUsd: number, note?: string) => Promise<void>;
  deletePriceAlert: (id: number) => Promise<void>;
  polls: CommunityPoll[];
  votePoll: (pollId: string, optionSlug: string) => Promise<void>;
  trending: TrendingPrinter[];
  garage: GaragePrinter[];
  setGarage: React.Dispatch<React.SetStateAction<GaragePrinter[]>>;
  spools: SpoolItem[];
  setSpools: React.Dispatch<React.SetStateAction<SpoolItem[]>>;
  wishlist: WishlistItem[];
  setWishlist: React.Dispatch<React.SetStateAction<WishlistItem[]>>;
  allBrands: string[];
  allMaterials: string[];
  activeProjectId: string | null;
  applyProjectIdea: (project: ProjectIdea) => void;
  clearProjectIdea: () => void;
  updatePrinterInState: (updated: Printer) => void;
  paletteOpen: boolean;
  setPaletteOpen: (v: boolean) => void;
  lang: UiLanguage;
  setLang: (l: UiLanguage) => void;
  colorBlind: boolean;
  toggleColorBlind: () => void;
  density: CardDensity;
  setDensity: (d: CardDensity) => void;
  countries: CountryConfig[];
  country: CountryConfig;
  region: RegionCode;
  setRegion: (code: RegionCode) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  units: UnitSystem;
  setUnits: (u: UnitSystem) => void;
  activeTab: AppTab;
  setActiveTab: (t: AppTab) => void;
  filters: FilterState;
  patchFilters: (patch: Partial<FilterState>) => void;
  resetFilters: () => void;
  selectGoal: (goalId: string) => void;
  weights: ScoreMap;
  setWeights: (w: ScoreMap) => void;
  compareSlugs: string[];
  toggleCompare: (slug: string) => void;
  setCompareSlugs: (slugs: string[]) => void;
  inspectedSlug: string | null;
  setInspectedSlug: (slug: string | null) => void;
  glossary: GlossaryTerm[];
  glossaryById: Map<string, GlossaryTerm>;
  activePopover: ActivePopover | null;
  openGlossaryPopover: (termId: string, el: HTMLElement) => void;
  closeGlossaryPopover: () => void;
  shortlist: ShortlistItem[];
  shortlistMap: Map<string, ShortlistItem>;
  toggleShortlist: (slug: string) => Promise<void>;
  saveShortlistNote: (slug: string, note: string) => Promise<void>;
  savedComparisons: SavedComparison[];
  saveCurrentComparison: (name: string) => Promise<void>;
  deleteSavedComparison: (id: number) => Promise<void>;
  savedPresets: SavedPreset[];
  saveCurrentPreset: (name: string) => Promise<void>;
  deleteSavedPreset: (id: number) => Promise<void>;
  tunnel: TunnelStatus;
  refreshTunnel: () => Promise<void>;
  startTunnel: (pin?: string) => Promise<void>;
  stopTunnel: (pin?: string) => Promise<void>;
  reloadBootstrap: () => Promise<void>;
  meta: {
    isLocalClient: boolean;
    hasAdminPin: boolean;
    catalogUpdated: string;
    totalPrinters: number;
    fdmCount: number;
    resinCount: number;
  };
  railCollapsed: boolean;
  setRailCollapsed: (v: boolean) => void;
  mobileRailOpen: boolean;
  setMobileRailOpen: (v: boolean) => void;
  quizOpen: boolean;
  setQuizOpen: (v: boolean) => void;
  shortlistOpen: boolean;
  setShortlistOpen: (v: boolean) => void;
  adminOpen: boolean;
  setAdminOpen: (v: boolean) => void;
  tunnelOpen: boolean;
  setTunnelOpen: (v: boolean) => void;
  syncOpen: boolean;
  setSyncOpen: (v: boolean) => void;
  methodologyOpen: boolean;
  setMethodologyOpen: (v: boolean) => void;
  syncState: SyncDashboardState;
  rawKingSlug: string | null;
  budgetKingSlug: string | null;
  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function readInitialUrlParam(key: string): string | null {
  try {
    return new URLSearchParams(window.location.search).get(key);
  } catch {
    return null;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [printers, setPrinters] = useState<Printer[]>([]);
  const [brands, setBrands] = useState<BrandSummary[]>([]);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [polls, setPolls] = useState<CommunityPoll[]>([]);
  const [trending, setTrending] = useState<TrendingPrinter[]>([]);
  const [garage, setGarage] = useState<GaragePrinter[]>([]);
  const [spools, setSpools] = useState<SpoolItem[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [lang, setLangState] = useState<UiLanguage>(() => {
    const saved = localStorage.getItem("printrix_lang") as UiLanguage | null;
    return saved && ["en", "es", "de", "fr", "bn", "pt", "ja"].includes(saved) ? saved : "en";
  });
  const [colorBlind, setColorBlind] = useState<boolean>(() => localStorage.getItem("printrix_cb") === "1");
  const [density, setDensityState] = useState<CardDensity>(() =>
    localStorage.getItem("printrix_density") === "compact" ? "compact" : "comfortable"
  );
  const [countries, setCountries] = useState<CountryConfig[]>(DEFAULT_COUNTRIES);
  const [glossary, setGlossary] = useState<GlossaryTerm[]>(GLOSSARY_TERMS);
  const [shortlist, setShortlist] = useState<ShortlistItem[]>([]);
  const [savedComparisons, setSavedComparisons] = useState<SavedComparison[]>([]);
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>([]);
  const [tunnel, setTunnel] = useState<TunnelStatus>({
    running: false,
    url: null,
    qrSvg: null,
    localUrl: "http://127.0.0.1:4000",
    startedAt: null,
    error: null,
  });
  const [syncState, setSyncState] = useState<SyncDashboardState>({
    enabled: true,
    intervalHours: 24,
    lastSyncIso: null,
    isRunning: false,
    runs: [],
    changelog: [],
  });
  const [meta, setMeta] = useState({
    isLocalClient: true,
    hasAdminPin: false,
    catalogUpdated: "2026-12-28",
    totalPrinters: 0,
    fdmCount: 0,
    resinCount: 0,
  });

  // Region defaults to US (or URL/localStorage override)
  const [region, setRegionState] = useState<RegionCode>(() => {
    const fromUrl = readInitialUrlParam("region")?.toUpperCase() as RegionCode | null;
    if (fromUrl && DEFAULT_COUNTRIES.some((c) => c.code === fromUrl)) return fromUrl;
    const saved = localStorage.getItem("printrix_region") as RegionCode | null;
    if (saved && DEFAULT_COUNTRIES.some((c) => c.code === saved)) return saved;
    return DEFAULT_REGION;
  });

  // View Mode defaults to Beginner
  const [viewMode, setViewModeState] = useState<ViewMode>(() => {
    const fromUrl = readInitialUrlParam("mode");
    if (fromUrl === "pro" || fromUrl === "beginner") return fromUrl;
    const saved = localStorage.getItem("printrix_mode");
    return saved === "pro" ? "pro" : "beginner";
  });

  // Theme defaults to light (Alabaster) or saved preference
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem("printrix_theme");
    if (saved === "dark" || saved === "light") return saved;
    return "light";
  });

  const [units, setUnitsState] = useState<UnitSystem>(() => {
    const saved = localStorage.getItem("printrix_units");
    if (saved === "imperial" || saved === "metric") return saved;
    return region === "US" ? "imperial" : "metric";
  });

  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    const fromUrl = readInitialUrlParam("tab") as AppTab | null;
    if (fromUrl && ["discover", "catalog", "compare", "deals", "brands", "garage", "calculators", "learn", "software"].includes(fromUrl)) {
      return fromUrl;
    }
    return "discover";
  });

  const [filters, setFilters] = useState<FilterState>(() => {
    const g = readInitialUrlParam("goal") || DEFAULT_GOAL_ID;
    const tech = readInitialUrlParam("tech");
    return {
      ...DEFAULT_FILTERS,
      goal: g,
      technology: tech === "FDM" || tech === "Resin" ? tech : "all",
    };
  });

  const [weights, setWeights] = useState<ScoreMap>(() => getGoalPresetWeights(filters.goal));

  const [compareSlugs, setCompareSlugs] = useState<string[]>(() => {
    const fromUrl = readInitialUrlParam("compare");
    if (fromUrl) return fromUrl.split(",").filter(Boolean).slice(0, 4);
    return ["bambu-p1s", "anycubic-kobra-x", "elegoo-saturn-4-ultra-16k"];
  });

  const [inspectedSlug, setInspectedSlug] = useState<string | null>(() => {
    try {
      const m = window.location.pathname.match(/^\/printer\/([^/]+)/);
      if (m?.[1]) return decodeURIComponent(m[1]);
      return readInitialUrlParam("printer");
    } catch {
      return null;
    }
  });
  const [activePopover, setActivePopover] = useState<ActivePopover | null>(null);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [shortlistOpen, setShortlistOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [tunnelOpen, setTunnelOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  }, []);

  const reloadBootstrap = useCallback(async () => {
    try {
      setError(null);
      const data = await api.bootstrap();
      setPrinters(data.printers);
      setCountries(data.countries);
      if (data.glossary.length > 0) setGlossary(data.glossary);
      if (data.brands) setBrands(data.brands);
      if (data.alerts) setAlerts(data.alerts);
      if (data.polls) setPolls(data.polls);
      if (data.trending) setTrending(data.trending);
      if (data.garage) setGarage(data.garage);
      if (data.spools) setSpools(data.spools);
      if (data.wishlist) setWishlist(data.wishlist);
      setShortlist(data.shortlist);
      setSavedComparisons(data.savedComparisons);
      setSavedPresets(data.savedPresets);
      setTunnel(data.tunnel);
      if (data.sync) setSyncState(data.sync);
      setMeta(data.meta);
    } catch (e: any) {
      setError(e?.message || "The printer data did not load.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadBootstrap();
  }, [reloadBootstrap]);

  // Apply light/dark + colorblind root classes
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("printrix_theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle("colorblind", colorBlind);
    localStorage.setItem("printrix_cb", colorBlind ? "1" : "0");
  }, [colorBlind]);

  // Privacy-first local SQLite view telemetry when inspecting a printer
  useEffect(() => {
    if (!inspectedSlug) return;
    api
      .recordTelemetry(inspectedSlug, "view")
      .then((r) => setTrending(r.trending))
      .catch(() => {});
  }, [inspectedSlug]);

  const country = useMemo(() => getCountryByCode(countries, region), [countries, region]);

  // Sync shareable URL state & SEO document.title cleanly
  useEffect(() => {
    const params = new URLSearchParams();
    if (region !== DEFAULT_REGION) params.set("region", region);
    if (viewMode !== "beginner") params.set("mode", viewMode);
    if (activeTab !== "discover") params.set("tab", activeTab);
    if (filters.goal !== DEFAULT_GOAL_ID) params.set("goal", filters.goal);
    if (filters.technology !== "all") params.set("tech", filters.technology);
    if (activeTab === "compare" && compareSlugs.length > 0) params.set("compare", compareSlugs.join(","));
    if (IS_STATIC && inspectedSlug) params.set("printer", inspectedSlug);
    const basePath = !IS_STATIC && inspectedSlug ? `/printer/${encodeURIComponent(inspectedSlug)}` : BASE;
    const query = params.toString();
    const nextUrl = query ? `${basePath}?${query}` : basePath;
    window.history.replaceState(null, "", nextUrl);

    if (inspectedSlug) {
      const p = printers.find((x) => x.slug === inspectedSlug);
      if (p) {
        document.title = `${p.brand} ${p.model} — Spec Score, Pros & Cons & ${country.currency} Price | PRINTRIX`;
        return;
      }
    }
    const tabTitle: Record<AppTab, string> = {
      discover: "Compare 3D Printers by Specs, Price and Size | PRINTRIX",
      catalog: "All 3D Printers Ranked by Spec Score and Value | PRINTRIX",
      compare: "Side-by-Side Pros & Cons 3D Printer Compare | PRINTRIX",
      deals: "3D Printer Discounts, Filaments and Upgrades | PRINTRIX",
      brands: "3D Printer Brands Leaderboard & Best Of 2026 | PRINTRIX",
      garage: "My 3D Printer Garage, Spool Inventory & Service Quotes | PRINTRIX",
      calculators: "360° STL Fit Analyzer, Desk Planner & Print Farm ROI | PRINTRIX",
      learn: "3D Printing 101 — Plain-English Beginner Glossary & Doctor | PRINTRIX",
      software: "3D Printer Slicers, Apps & Regional Stores | PRINTRIX",
    };
    document.title = tabTitle[activeTab];
  }, [region, viewMode, activeTab, filters.goal, filters.technology, compareSlugs, inspectedSlug, printers, country.currency]);

  // Global keyboard shortcuts (Ctrl/Cmd+K Command Palette, Esc closes overlays, / focuses search, B/P toggles mode)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      const target = e.target as HTMLElement | null;
      const inInput = target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if (e.key === "Escape") {
        setPaletteOpen(false);
        setActivePopover(null);
        setInspectedSlug(null);
        setMobileRailOpen(false);
        setQuizOpen(false);
        setShortlistOpen(false);
        setAdminOpen(false);
        setTunnelOpen(false);
        setSyncOpen(false);
        setMethodologyOpen(false);
        return;
      }
      if (inInput) return;
      if (e.key === "/") {
        e.preventDefault();
        document.getElementById("printrix-search-input")?.focus();
      } else if (e.key.toLowerCase() === "b" && !e.ctrlKey && !e.metaKey) {
        setViewModeState("beginner");
        localStorage.setItem("printrix_mode", "beginner");
      } else if (e.key.toLowerCase() === "p" && !e.ctrlKey && !e.metaKey) {
        setViewModeState("pro");
        localStorage.setItem("printrix_mode", "pro");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const setRegion = useCallback(
    (code: RegionCode) => {
      setRegionState(code);
      localStorage.setItem("printrix_region", code);
      const nextCountry = getCountryByCode(countries, code);
      setUnitsState(nextCountry.defaultUnits);
      localStorage.setItem("printrix_units", nextCountry.defaultUnits);
      setFilters((f) => ({ ...f, maxPriceLocal: null }));
      showToast(`Switched store region to ${nextCountry.flag} ${nextCountry.name} (${nextCountry.currency})`);
    },
    [countries, showToast]
  );

  const setViewMode = useCallback((mode: ViewMode) => {
    setViewModeState(mode);
    localStorage.setItem("printrix_mode", mode);
  }, []);

  const setUnits = useCallback((u: UnitSystem) => {
    setUnitsState(u);
    localStorage.setItem("printrix_units", u);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === "light" ? "dark" : "light"));
  }, []);

  const patchFilters = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const selectGoal = useCallback((goalId: string) => {
    setFilters((prev) => ({ ...prev, goal: goalId }));
    setWeights(getGoalPresetWeights(goalId));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setWeights(getGoalPresetWeights(DEFAULT_GOAL_ID));
    setActiveProjectId(null);
    showToast("All filters and weights reset");
  }, [showToast]);

  const applyProjectIdea = useCallback(
    (project: ProjectIdea) => {
      setActiveProjectId(project.id);
      setFilters({
        ...DEFAULT_FILTERS,
        goal: project.goalId,
        ...project.filterPatch,
      });
      setWeights(getGoalPresetWeights(project.goalId));
      showToast(`${project.emoji} Filtered for ${project.title}`);
    },
    [showToast]
  );

  const clearProjectIdea = useCallback(() => {
    setActiveProjectId(null);
    setFilters(DEFAULT_FILTERS);
    setWeights(getGoalPresetWeights(DEFAULT_GOAL_ID));
  }, []);

  const setLang = useCallback((l: UiLanguage) => {
    setLangState(l);
    localStorage.setItem("printrix_lang", l);
  }, []);

  const toggleColorBlind = useCallback(() => {
    setColorBlind((v) => !v);
  }, []);

  const setDensity = useCallback((d: CardDensity) => {
    setDensityState(d);
    localStorage.setItem("printrix_density", d);
  }, []);

  const createPriceAlert = useCallback(
    async (printerSlug: string, targetUsd: number, note = "") => {
      const res = await api.createAlert({ printerSlug, targetUsd, regionCode: region, note });
      setAlerts(res.alerts);
      showToast("Price-drop target saved!");
    },
    [region, showToast]
  );

  const deletePriceAlert = useCallback(async (id: number) => {
    const res = await api.deleteAlert(id);
    setAlerts(res.alerts);
  }, []);

  const votePoll = useCallback(
    async (pollId: string, optionSlug: string) => {
      const res = await api.votePoll(pollId, optionSlug);
      setPolls(res.polls);
      showToast("Vote counted!");
    },
    [showToast]
  );

  const updatePrinterInState = useCallback((updated: Printer) => {
    setPrinters((prev) => prev.map((p) => (p.slug === updated.slug ? updated : p)));
  }, []);

  const toggleCompare = useCallback(
    (slug: string) => {
      setCompareSlugs((prev) => {
        if (prev.includes(slug)) return prev.filter((s) => s !== slug);
        if (prev.length >= 4) {
          showToast("Compare Dock holds up to 4 printers — remove one first.");
          return prev;
        }
        return [...prev, slug];
      });
    },
    [showToast]
  );

  const glossaryById = useMemo(() => {
    const m = new Map<string, GlossaryTerm>();
    for (const g of glossary) m.set(g.id, g);
    return m;
  }, [glossary]);

  const openGlossaryPopover = useCallback(
    (termId: string, el: HTMLElement) => {
      const term = glossaryById.get(termId);
      if (!term) return;
      setActivePopover({ term, rect: el.getBoundingClientRect() });
    },
    [glossaryById]
  );

  const closeGlossaryPopover = useCallback(() => setActivePopover(null), []);

  const shortlistMap = useMemo(() => {
    const m = new Map<string, ShortlistItem>();
    for (const item of shortlist) m.set(item.printerSlug, item);
    return m;
  }, [shortlist]);

  const toggleShortlist = useCallback(
    async (slug: string) => {
      try {
        if (shortlistMap.has(slug)) {
          const res = await api.removeShortlist(slug);
          setShortlist(res.shortlist);
          showToast("Removed from your shortlist");
        } else {
          const res = await api.upsertShortlist(slug, "");
          setShortlist(res.shortlist);
          showToast("Saved to your shortlist ★");
        }
      } catch (e: any) {
        showToast(e?.message || "Failed to update shortlist");
      }
    },
    [shortlistMap, showToast]
  );

  const saveShortlistNote = useCallback(
    async (slug: string, note: string) => {
      const res = await api.upsertShortlist(slug, note);
      setShortlist(res.shortlist);
      showToast("Personal note saved");
    },
    [showToast]
  );

  const saveCurrentComparison = useCallback(
    async (name: string) => {
      if (compareSlugs.length < 2) {
        showToast("Pin at least 2 printers to save a comparison.");
        return;
      }
      const res = await api.saveComparison(name, compareSlugs, region);
      setSavedComparisons(res.savedComparisons);
      showToast(`Saved comparison "${name}"`);
    },
    [compareSlugs, region, showToast]
  );

  const deleteSavedComparison = useCallback(async (id: number) => {
    const res = await api.deleteComparison(id);
    setSavedComparisons(res.savedComparisons);
  }, []);

  const saveCurrentPreset = useCallback(
    async (name: string) => {
      const res = await api.savePreset(name, weights);
      setSavedPresets(res.savedPresets);
      showToast(`Saved weight profile "${name}"`);
    },
    [weights, showToast]
  );

  const deleteSavedPreset = useCallback(async (id: number) => {
    const res = await api.deletePreset(id);
    setSavedPresets(res.savedPresets);
  }, []);

  const refreshTunnel = useCallback(async () => {
    try {
      const res = await api.getTunnel();
      setTunnel(res.tunnel);
    } catch {
      // ignore
    }
  }, []);

  const startTunnel = useCallback(
    async (pin?: string) => {
      const res = await api.startTunnel(pin);
      setTunnel(res.tunnel);
      if (res.tunnel.url) showToast("Cloudflared private tunnel is LIVE!");
    },
    [showToast]
  );

  const stopTunnel = useCallback(
    async (pin?: string) => {
      const res = await api.stopTunnel(pin);
      setTunnel(res.tunnel);
      showToast("Cloudflared tunnel stopped");
    },
    [showToast]
  );

  const allBrands = useMemo(() => {
    return Array.from(new Set(printers.map((p) => p.brand))).sort();
  }, [printers]);

  const allMaterials = useMemo(() => {
    const s = new Set<string>();
    for (const p of printers) for (const m of p.materials) s.add(m);
    return Array.from(s).sort();
  }, [printers]);

  // Core reactive filtering + dynamic weighted scoring
  const scoredPrinters = useMemo<ScoredPrinter[]>(() => {
    const q = filters.search.trim().toLowerCase();
    const qTokens = q ? q.split(/\s+/).filter(Boolean) : [];

    const list: ScoredPrinter[] = [];
    for (const p of printers) {
      if (!filters.includeUpcoming && p.isUpcoming) continue;
      if (filters.technology !== "all" && p.technology !== filters.technology) continue;
      if (filters.enclosure !== "any" && p.enclosure !== filters.enclosure) continue;
      if (filters.brand !== "all" && p.brand !== filters.brand) continue;
      if (filters.material !== "all" && !p.materials.includes(filters.material)) continue;

      if (filters.multiColor === "yes" && !p.multiMaterialBool) continue;
      if (filters.multiColor === "toolchanger" && !["toolchanger", "idex", "dual_extruder"].includes(p.multiMaterialSystem)) continue;

      if (filters.roomPlace === "bedroom") {
        if (p.technology === "Resin") continue;
        if (p.noiseDb != null && p.noiseDb > 51) continue;
      } else if (filters.roomPlace === "living") {
        if (p.technology === "Resin") continue;
      }

      if (filters.handsOn === "plugplay" && p.scores.ease < 8.4) continue;
      if (filters.handsOn === "tinker" && p.scores.open < 7.5) continue;

      const cube = getBuildCube(p);
      if (filters.minBuildMm > 0 && (cube == null || cube < filters.minBuildMm)) continue;
      if (filters.minHotendC != null && (p.hotendMax == null || p.hotendMax < filters.minHotendC)) continue;
      if (filters.heatedChamberOnly && !p.heatedChamber) continue;
      if (filters.hardenedNozzleOnly && !p.hardenedNozzle) continue;
      if (filters.cameraOnly && !p.camera) continue;
      if (filters.lanOnly && !p.software.lanOnly) continue;
      if (filters.openSourceMin > 0 && p.scores.open < filters.openSourceMin) continue;
      if (filters.maxNoiseDb != null && p.noiseDb != null && p.noiseDb > filters.maxNoiseDb) continue;

      const priceInfo = resolveRegionalPrice(p, country);
      if (filters.localOnly && !priceInfo.isVerifiedLocal) continue;
      if (filters.maxPriceLocal != null && priceInfo.amount != null && priceInfo.amount > filters.maxPriceLocal) continue;
      if (filters.hotDealsOnly && p.deal?.tier !== "all_time_low" && p.deal?.tier !== "below_avg") continue;

      if (qTokens.length > 0) {
        const hay = `${p.brand} ${p.model} ${p.technology} ${p.motion} ${p.enclosure} ${p.materialsText} ${p.firmware} ${p.multiMaterial} ${p.note} ${p.watch}`.toLowerCase();
        if (!qTokens.every((t) => hay.includes(t))) continue;
      }

      const matchScore = computeMatchScore(p, weights, region, filters.goal);
      list.push({
        printer: p,
        matchScore,
        priceLocal: priceInfo.amount,
        isLocalStock: priceInfo.isVerifiedLocal,
      });
    }

    list.sort((a, b) => {
      switch (filters.sortBy) {
        case "raw_benchmark":
          return b.printer.rawBenchmarkScore - a.printer.rawBenchmarkScore || b.matchScore - a.matchScore;
        case "budget_champ":
          return b.printer.budgetScore - a.printer.budgetScore || b.matchScore - a.matchScore;
        case "best_deal":
          return (b.printer.deal?.savingsPct ?? -99) - (a.printer.deal?.savingsPct ?? -99) || b.printer.budgetScore - a.printer.budgetScore;
        case "price_per_litre": {
          const al = a.priceLocal && a.printer.buildLitres ? a.priceLocal / a.printer.buildLitres : 1e9;
          const bl = b.priceLocal && b.printer.buildLitres ? b.priceLocal / b.printer.buildLitres : 1e9;
          return al - bl;
        }
        case "price_per_point": {
          const ap = a.priceLocal && a.printer.rawBenchmarkScore > 0 ? a.priceLocal / a.printer.rawBenchmarkScore : 1e9;
          const bp = b.priceLocal && b.printer.rawBenchmarkScore > 0 ? b.priceLocal / b.printer.rawBenchmarkScore : 1e9;
          return ap - bp;
        }
        case "price_asc":
          return (a.priceLocal ?? 1e9) - (b.priceLocal ?? 1e9);
        case "price_desc":
          return (b.priceLocal ?? -1) - (a.priceLocal ?? -1);
        case "build_desc":
          return (b.printer.buildLitres ?? 0) - (a.printer.buildLitres ?? 0);
        case "speed_desc":
          return b.printer.scores.speed - a.printer.scores.speed;
        case "ease_desc":
          return b.printer.scores.ease - a.printer.scores.ease;
        case "newest":
          return (b.printer.released ?? 0) - (a.printer.released ?? 0);
        case "match":
        default:
          return b.matchScore - a.matchScore || (a.priceLocal ?? 1e9) - (b.priceLocal ?? 1e9);
      }
    });

    return list;
  }, [printers, filters, weights, region, country]);

  const rawKingSlug = useMemo(() => {
    const activePool = printers.filter(
      (p) => !p.isUpcoming && (filters.technology === "all" || p.technology === filters.technology) && (p.priceUsd ?? 0) <= 3800
    );
    const best = [...activePool].sort((a, b) => b.rawBenchmarkScore - a.rawBenchmarkScore)[0];
    return best?.slug ?? null;
  }, [printers, filters.technology]);

  const budgetKingSlug = useMemo(() => {
    const activePool = printers.filter(
      (p) => !p.isUpcoming && (filters.technology === "all" || p.technology === filters.technology)
    );
    const best = [...activePool].sort((a, b) => b.budgetScore - a.budgetScore)[0];
    return best?.slug ?? null;
  }, [printers, filters.technology]);

  const value: AppContextValue = {
    loading,
    error,
    printers,
    scoredPrinters,
    brands,
    alerts,
    createPriceAlert,
    deletePriceAlert,
    polls,
    votePoll,
    trending,
    garage,
    setGarage,
    spools,
    setSpools,
    wishlist,
    setWishlist,
    allBrands,
    allMaterials,
    activeProjectId,
    applyProjectIdea,
    clearProjectIdea,
    updatePrinterInState,
    paletteOpen,
    setPaletteOpen,
    lang,
    setLang,
    colorBlind,
    toggleColorBlind,
    density,
    setDensity,
    countries,
    country,
    region,
    setRegion,
    viewMode,
    setViewMode,
    theme,
    toggleTheme,
    units,
    setUnits,
    activeTab,
    setActiveTab,
    filters,
    patchFilters,
    resetFilters,
    selectGoal,
    weights,
    setWeights,
    compareSlugs,
    toggleCompare,
    setCompareSlugs,
    inspectedSlug,
    setInspectedSlug,
    glossary,
    glossaryById,
    activePopover,
    openGlossaryPopover,
    closeGlossaryPopover,
    shortlist,
    shortlistMap,
    toggleShortlist,
    saveShortlistNote,
    savedComparisons,
    saveCurrentComparison,
    deleteSavedComparison,
    savedPresets,
    saveCurrentPreset,
    deleteSavedPreset,
    tunnel,
    refreshTunnel,
    startTunnel,
    stopTunnel,
    reloadBootstrap,
    meta,
    railCollapsed,
    setRailCollapsed,
    mobileRailOpen,
    setMobileRailOpen,
    quizOpen,
    setQuizOpen,
    shortlistOpen,
    setShortlistOpen,
    adminOpen,
    setAdminOpen,
    tunnelOpen,
    setTunnelOpen,
    syncOpen,
    setSyncOpen,
    methodologyOpen,
    setMethodologyOpen,
    syncState,
    rawKingSlug,
    budgetKingSlug,
    toast,
    showToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

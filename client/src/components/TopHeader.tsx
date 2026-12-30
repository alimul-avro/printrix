import { IS_STATIC, withBase } from "../lib/env";
import React, { useState, useRef, useEffect } from "react";
import {
  ChevronDown,
  Database,
  Eye,
  Globe,
  Languages,
  Menu,
  Moon,
  Radio,
  RefreshCw,
  Ruler,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Wrench,
} from "lucide-react";
import { useApp, type AppTab } from "../context/AppContext";
import { UI_STRINGS } from "@shared/v5Tools";
import type { RegionCode, UiLanguage } from "@shared/types";

const NAV_IDS: Array<{ id: AppTab; proLabel: string }> = [
  { id: "discover", proLabel: "01 // DISCOVER" },
  { id: "catalog", proLabel: "02 // CATALOG" },
  { id: "compare", proLabel: "03 // DIFF MATRIX" },
  { id: "deals", proLabel: "04 // DEALS & GEAR" },
  { id: "brands", proLabel: "05 // BRANDS" },
  { id: "garage", proLabel: "06 // MY GARAGE" },
  { id: "calculators", proLabel: "07 // 3D & TOOLS" },
  { id: "learn", proLabel: "08 // 101 ACADEMY" },
  { id: "software", proLabel: "09 // APPS & LINKS" },
];

export const TopHeader: React.FC = () => {
  const {
    viewMode,
    setViewMode,
    countries,
    country,
    setRegion,
    units,
    setUnits,
    theme,
    toggleTheme,
    lang,
    setLang,
    colorBlind,
    toggleColorBlind,
    activeTab,
    setActiveTab,
    shortlist,
    setShortlistOpen,
    setAdminOpen,
    setTunnelOpen,
    setSyncOpen,
    setMobileRailOpen,
    setPaletteOpen,
    tunnel,
    syncState,
    compareSlugs,
    scoredPrinters,
    alerts,
    meta,
  } = useApp();

  const [regionOpen, setRegionOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const regionRef = useRef<HTMLDivElement | null>(null);
  const langRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (regionRef.current && !regionRef.current.contains(e.target as Node)) setRegionOpen(false);
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, []);

  const priorityCountries = countries.filter((c) => c.priority);
  const otherCountries = countries.filter((c) => !c.priority);
  const t = UI_STRINGS[lang] ?? UI_STRINGS.en;
  const triggeredAlerts = alerts.filter((a) => a.triggered).length;

  return (
    <header className="sticky top-0 z-30 bg-[var(--surface)]/95 backdrop-blur border-b border-[var(--line)] no-print">
      {/* Row 1: Brand + Controls */}
      <div className="max-w-[2400px] mx-auto px-2.5 sm:px-5 h-14 flex items-center justify-between gap-1.5 sm:gap-2">
        {/* Left: Brand & Mobile filter trigger */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink">
          <button
            type="button"
            onClick={() => setMobileRailOpen(true)}
            aria-label="Open filters"
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded border border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink)] shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("discover")}
            className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 text-left group"
          >
            <img
              src={withBase("/assets/brand/printrix-mark-96.png")}
              width={32}
              height={32}
              alt="PRINTRIX"
              className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1 leading-none">
                <span className="font-black tracking-tight text-[13px] min-[420px]:text-base sm:text-lg">
                  PRINT<span className="text-[var(--blue)]">RIX</span>
                </span>
                <span className="hidden sm:inline font-mono-tech text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--orange-soft)] text-[var(--orange)] tracking-wider">
                  V6 LAB
                </span>
              </div>
              <div className="hidden md:block text-[10px] font-mono-tech tracking-[0.14em] text-[var(--muted)] mt-0.5">
                COMPARE. CREATE. PRINT.
              </div>
            </div>
          </button>
        </div>

        {/* Center: Beginner / Pro Dual-View Toggle */}
        <div
          className="inline-flex items-center rounded-md p-0.5 border border-[var(--line)] bg-[var(--surface-2)] shrink-0"
          role="group"
          aria-label="Experience view mode"
        >
          <button
            type="button"
            onClick={() => setViewMode("beginner")}
            title="Plain-English real-life view (Shortcut: B)"
            className={`inline-flex items-center gap-1 px-1.5 min-[410px]:px-2.5 sm:px-3 py-1 sm:py-1.5 rounded text-[11px] sm:text-xs font-bold transition-all ${
              viewMode === "beginner"
                ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm border border-[var(--line)]"
                : "text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[var(--cyan)] hidden sm:inline" />
            <span>{t.beginnerMode}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("pro")}
            title="CAD technical specs & 12-weight lab (Shortcut: P)"
            className={`inline-flex items-center gap-1 px-1.5 min-[410px]:px-2.5 sm:px-3 py-1 sm:py-1.5 rounded text-[11px] sm:text-xs font-bold font-mono-tech transition-all ${
              viewMode === "pro"
                ? "bg-[var(--orange)] text-white shadow-sm"
                : "text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
            <SlidersHorizontal className="w-3 h-3 sm:w-3.5 sm:h-3.5 hidden sm:inline" />
            <span className="sm:hidden">PRO</span>
            <span className="hidden sm:inline">{t.proMode}</span>
          </button>
        </div>

        {/* Right: Country Switcher + Language + Utility Actions */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Quick Ctrl+K Command Palette Trigger */}
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            title="Quick Jump Command Palette (Ctrl+K or ⌘K)"
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--orange)] text-xs text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
            <kbd className="font-mono-tech text-[10px] font-bold px-1 rounded bg-[var(--surface)] border border-[var(--line)]">
              Ctrl K
            </kbd>
          </button>

          {/* Global 12-Country & Currency Dropdown (Clean ISO badge — zero Windows "us US" bug!) */}
          <div className="relative" ref={regionRef}>
            <button
              type="button"
              onClick={() => setRegionOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--cyan)] text-xs font-bold transition-colors"
              title="Switch country, currency & regional stores (12 regions)"
            >
              <span className="font-mono-tech text-[10px] font-black px-1 py-0.2 rounded bg-[var(--ink)] text-[var(--bg)]">
                {country.code === "GLOBAL" ? "GLB" : country.code}
              </span>
              <span className="font-mono-tech text-[var(--orange)]">{country.symbol}</span>
              <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[var(--muted)]" />
            </button>

            {regionOpen && (
              <div className="absolute right-0 mt-1.5 w-64 max-h-[75vh] overflow-y-auto rounded-lg lab-panel shadow-xl p-1.5 z-50 text-xs">
                <div className="px-2 py-1 font-mono-tech text-[10px] uppercase tracking-wider text-[var(--muted)] flex items-center gap-1.5">
                  <Globe className="w-3 h-3" /> Primary Regions
                </div>
                {priorityCountries.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      setRegion(c.code as RegionCode);
                      setRegionOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded text-left transition-colors ${
                      c.code === country.code
                        ? "bg-[var(--orange-soft)] text-[var(--orange)] font-bold"
                        : "hover:bg-[var(--surface-2)]"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-mono-tech text-[10px] font-black px-1 rounded bg-[var(--surface-2)] border border-[var(--line)]">
                        {c.code}
                      </span>
                      <span>{c.name}</span>
                    </span>
                    <span className="font-mono-tech text-[11px]">
                      {c.symbol} {c.currency}
                    </span>
                  </button>
                ))}
                <div className="my-1 border-t border-[var(--line-subtle)]" />
                <div className="px-2 py-1 font-mono-tech text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  Global Regions ({otherCountries.length})
                </div>
                {otherCountries.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      setRegion(c.code as RegionCode);
                      setRegionOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-left transition-colors ${
                      c.code === country.code
                        ? "bg-[var(--orange-soft)] text-[var(--orange)] font-bold"
                        : "hover:bg-[var(--surface-2)]"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-mono-tech text-[10px] font-black px-1 rounded bg-[var(--surface-2)] border border-[var(--line)]">
                        {c.code === "GLOBAL" ? "GLB" : c.code}
                      </span>
                      <span>{c.name}</span>
                    </span>
                    <span className="font-mono-tech text-[11px]">
                      {c.symbol} {c.currency}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 5-Language Switcher */}
          <div className="relative hidden sm:block" ref={langRef}>
            <button
              type="button"
              onClick={() => setLangOpen((o) => !o)}
              title="Switch UI language (EN / ES / DE / FR / বাংলা)"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--cyan)] font-mono-tech text-[11px] font-bold"
            >
              <Languages className="w-3.5 h-3.5 text-[var(--cyan)]" />
              <span>{t.langLabel}</span>
            </button>
            {langOpen && (
              <div className="absolute right-0 mt-1.5 w-36 rounded-lg lab-panel shadow-xl p-1 z-50 text-xs">
                {(
                  [
                    ["en", "English (EN)"],
                    ["es", "Español (ES)"],
                    ["de", "Deutsch (DE)"],
                    ["fr", "Français (FR)"],
                    ["pt", "Português (PT)"],
                    ["ja", "日本語 (JA)"],
                    ["bn", "বাংলা (BN)"],
                  ] as Array<[UiLanguage, string]>
                ).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      setLang(code);
                      setLangOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded font-semibold ${
                      lang === code ? "bg-[var(--orange-soft)] text-[var(--orange)] font-bold" : "hover:bg-[var(--surface-2)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Units Toggle (in / mm) */}
          <button
            type="button"
            onClick={() => setUnits(units === "imperial" ? "metric" : "imperial")}
            title="Switch between inches (°F/lb) and millimetres (°C/kg)"
            className="hidden 2xl:inline-flex items-center gap-1 px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--cyan)] font-mono-tech text-[11px] font-bold"
          >
            <Ruler className="w-3.5 h-3.5 text-[var(--muted)]" />
            {units === "imperial" ? "IN" : "MM"}
          </button>

          {/* Shortlist */}
          <button
            type="button"
            onClick={() => setShortlistOpen(true)}
            title="Saved Shortlist & Notes"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--amber)] text-xs font-bold"
          >
            <Star className="w-3.5 h-3.5 text-[var(--amber)] fill-[var(--amber)]" />
            <span className="font-mono-tech">{shortlist.length}</span>
          </button>

          {!IS_STATIC && (
            <>
          {/* Live Auto-Sync Changelog Trigger */}
          <button
            type="button"
            onClick={() => setSyncOpen(true)}
            title="Live Database Auto-Updater (FX rates, prices & latest releases)"
            className="hidden xl:inline-flex items-center gap-1 px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--cyan)] font-mono-tech text-[11px] font-bold"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[var(--cyan)] ${syncState.isRunning ? "animate-spin" : ""}`} />
            <span>SYNC</span>
          </button>

          {/* Private Tunnel Status Pill */}
          <button
            type="button"
            onClick={() => setTunnelOpen(true)}
            title="Private Cloudflared Tunnel & Mobile QR Code"
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border font-mono-tech text-[11px] font-bold transition-colors ${
              tunnel.url
                ? "border-[var(--green)]/40 bg-[var(--green-soft)] text-[var(--green)]"
                : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${tunnel.url ? "animate-pulse" : ""}`} />
            <span>{tunnel.url ? "TUNNEL LIVE" : "TUNNEL"}</span>
          </button>

          {/* SQLite Catalog Editor */}
          <button
            type="button"
            onClick={() => setAdminOpen(true)}
            title="Add/Edit Printers, Regional Prices & FX Rates in SQLite"
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--orange)] font-mono-tech text-[11px] font-bold"
          >
            <Database className="w-3.5 h-3.5 text-[var(--orange)]" />
            <span>DB ({meta.totalPrinters})</span>
          </button>
            </>
          )}

          {/* Color-Blind Safe Palette Toggle */}
          <button
            type="button"
            onClick={toggleColorBlind}
            title={colorBlind ? "Color-Blind Safe Palette ON (click to restore default)" : "Enable Okabe-Ito Color-Blind Safe Palette"}
            aria-label="Toggle color-blind safe palette"
            className={`hidden xl:inline-flex items-center justify-center w-8 h-8 rounded border transition-colors ${
              colorBlind
                ? "border-[var(--cyan)] bg-[var(--cyan-soft)] text-[var(--cyan)]"
                : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
            <Eye className="w-4 h-4" />
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle light or dark theme"
            className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--orange)] text-[var(--ink)] shrink-0"
          >
            {theme === "dark" ? <Sun className="w-4 h-4 text-[var(--amber)]" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Row 2: Desktop Precision Nav Bar (zero horizontal scrollbar!) */}
      <div className="hidden md:block border-t border-[var(--line-subtle)] bg-[var(--bg)]/80">
        <div className="max-w-[2400px] mx-auto px-5 py-1.5 flex items-center justify-between gap-3">
          <nav className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Primary sections">
            {NAV_IDS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative px-2.5 py-1.5 rounded text-xs font-bold whitespace-nowrap transition-colors ${
                    viewMode === "pro" ? "font-mono-tech tracking-wide text-[11px]" : ""
                  } ${
                    active
                      ? "bg-[var(--ink)] text-[var(--bg)]"
                      : "text-[var(--ink-soft)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                  }`}
                >
                  {viewMode === "pro" ? item.proLabel : t.tabs[item.id]}
                  {item.id === "compare" && compareSlugs.length > 0 && (
                    <span className="ml-1.5 px-1.5 py-0.2 rounded-sm bg-[var(--orange)] text-white font-mono-tech text-[10px]">
                      {compareSlugs.length}
                    </span>
                  )}
                  {item.id === "deals" && triggeredAlerts > 0 && (
                    <span className="ml-1.5 px-1.5 py-0.2 rounded-sm bg-[var(--green)] text-white font-mono-tech text-[10px]">
                      {triggeredAlerts}
                    </span>
                  )}
                  {item.id === "catalog" && (
                    <span className="ml-1 font-mono-tech text-[10px] opacity-75">{scoredPrinters.length}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="hidden 2xl:flex items-center gap-3 font-mono-tech text-[11px] text-[var(--muted)] whitespace-nowrap shrink-0">
            <span>{country.name} · {country.taxNote}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Wrench className="w-3 h-3" /> {country.voltage}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};

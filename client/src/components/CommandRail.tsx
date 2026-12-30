import { IS_STATIC } from "../lib/env";
import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { GOALS, PRESETS, SCORE_KEYS, SCORE_LABELS } from "@shared/scoring";
import { TermInfoIcon } from "./TermText";
import type { ScoreKey } from "@shared/types";

export const CommandRail: React.FC = () => {
  const {
    viewMode,
    filters,
    patchFilters,
    selectGoal,
    resetFilters,
    weights,
    setWeights,
    allBrands,
    allMaterials,
    country,
    scoredPrinters,
    meta,
    savedPresets,
    saveCurrentPreset,
    deleteSavedPreset,
    railCollapsed,
    setRailCollapsed,
    mobileRailOpen,
    setMobileRailOpen,
    setQuizOpen,
    setActiveTab,
    setAdminOpen,
    setTunnelOpen,
    setShortlistOpen,
    setPaletteOpen,
    shortlist,
  } = useApp();

  const [presetName, setPresetName] = useState("");
  const [showEqualizer, setShowEqualizer] = useState(false);

  const handleSavePreset = async () => {
    const clean = presetName.trim();
    if (!clean) return;
    await saveCurrentPreset(clean);
    setPresetName("");
  };

  const budgetPresetsUsd = [300, 500, 800, 1500, 3000];
  const budgetOptions = budgetPresetsUsd.map((usd) => {
    const local = Math.round((usd * country.fxRate * country.taxMultiplier) / 10) * 10;
    return { local, label: `Under ${country.symbol}${local.toLocaleString()}` };
  });

  const railContent = (
    <div className="space-y-4 text-xs pb-6">
      {/* 01 / SEARCH */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="printrix-search-input" className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
            01 // SEARCH ({meta.totalPrinters} MODELS)
          </label>
          <button
            type="button"
            onClick={() => {
              setMobileRailOpen(false);
              setPaletteOpen(true);
            }}
            className="font-mono-tech text-[10px] font-bold text-[var(--orange)] hover:underline"
          >
            Ctrl+K
          </button>
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="printrix-search-input"
            type="search"
            value={filters.search}
            onChange={(e) => patchFilters({ search: e.target.value })}
            placeholder="bambu, 16k resin, quiet, helmet..."
            className="w-full pl-8 pr-7 py-2 rounded border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] text-xs focus:outline-none focus:border-[var(--orange)]"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => patchFilters({ search: "" })}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--ink)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 02 / TECHNOLOGY (FILAMENT vs RESIN) */}
      <div className="space-y-2 pt-3 border-t border-[var(--line-subtle)]">
        <div className="flex items-center justify-between">
          <span className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
            02 // PRINTER TYPE
            <TermInfoIcon termId="fdm" label="Filament vs Resin" />
          </span>
          <button
            type="button"
            onClick={() => {
              setMobileRailOpen(false);
              setActiveTab("learn");
            }}
            className="text-[11px] font-semibold text-[var(--cyan)] hover:underline"
          >
            FDM vs Resin?
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              ["all", `All (${meta.totalPrinters})`],
              ["FDM", `Filament (${meta.fdmCount})`],
              ["Resin", `Resin (${meta.resinCount})`],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => patchFilters({ technology: val })}
              className={`py-1.5 px-1.5 rounded border text-[11px] font-bold transition-colors ${
                filters.technology === val
                  ? "bg-[var(--orange)] text-white border-[var(--orange)]"
                  : "bg-[var(--bg)] border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--ink)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 03 / GUIDED BEGINNER QUESTIONS (shown in both modes, expanded in Beginner) */}
      <div className="space-y-3 pt-3 border-t border-[var(--line-subtle)]">
        <div className="flex items-center justify-between">
          <span className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
            03 // YOUR GOAL
          </span>
          <button
            type="button"
            onClick={() => {
              setMobileRailOpen(false);
              setQuizOpen(true);
            }}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--orange)] hover:underline"
          >
            <Sparkles className="w-3 h-3" /> 60s Quiz
          </button>
        </div>

        <div>
          <label className="block font-bold mb-1 text-[var(--ink)]">What will you print most?</label>
          <select
            value={filters.goal}
            onChange={(e) => selectGoal(e.target.value)}
            className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] text-xs font-medium"
          >
            {GOALS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </div>

        {/* Room placement */}
        <div>
          <label className="block font-bold mb-1 text-[var(--ink)]">
            Where will it sit? <TermInfoIcon termId="noise-db" label="Room noise & safety" />
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                ["any", "Anywhere"],
                ["bedroom", "Bedroom / Quiet"],
                ["living", "Office / Living"],
                ["garage", "Garage / Vent"],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => patchFilters({ roomPlace: val })}
                className={`px-2 py-1.5 rounded border text-[11px] font-semibold text-left transition-colors ${
                  filters.roomPlace === val
                    ? "border-[var(--cyan)] bg-[var(--cyan-soft)] text-[var(--ink)] font-bold"
                    : "border-[var(--line)] bg-[var(--bg)] text-[var(--ink-soft)] hover:border-[var(--muted)]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* Hands-on comfort */}
        <div>
          <label className="block font-bold mb-1 text-[var(--ink)]">Setup comfort level</label>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ["any", "Any"],
                ["plugplay", "Plug & Play"],
                ["tinker", "DIY / Open"],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => patchFilters({ handsOn: val })}
                className={`px-1.5 py-1.5 rounded border text-[11px] font-semibold transition-colors ${
                  filters.handsOn === val
                    ? "border-[var(--cyan)] bg-[var(--cyan-soft)] text-[var(--ink)] font-bold"
                    : "border-[var(--line)] bg-[var(--bg)] text-[var(--ink-soft)]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* Enclosure + Multi-color */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block font-bold mb-1 text-[var(--ink)]">
              Box / Frame <TermInfoIcon termId="enclosure" label="Enclosure" />
            </label>
            <select
              value={filters.enclosure}
              onChange={(e) => patchFilters({ enclosure: e.target.value as any })}
              className="w-full px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] text-xs"
            >
              <option value="any">Any frame</option>
              <option value="Enclosed">Closed box (FDM)</option>
              <option value="Open">Open frame (FDM)</option>
              <option value="Optional">Add-on cover</option>
              <option value="Hood (UV)">UV Hood (Resin)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold mb-1 text-[var(--ink)]">
              Multi-Color <TermInfoIcon termId="multi-color" label="Multi-Color" />
            </label>
            <select
              value={filters.multiColor}
              onChange={(e) => patchFilters({ multiColor: e.target.value as any })}
              className="w-full px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] text-xs"
            >
              <option value="any">Any</option>
              <option value="yes">Yes (Multi-color)</option>
              <option value="toolchanger">Zero-waste Dual/TC</option>
            </select>
          </div>
        </div>

        {/* Budget guide + Local country availability */}
        <div>
          <label className="block font-bold mb-1 text-[var(--ink)]">
            Budget guide ({country.symbol} {country.currency})
          </label>
          <select
            value={filters.maxPriceLocal ?? ""}
            onChange={(e) => patchFilters({ maxPriceLocal: e.target.value ? Number(e.target.value) : null })}
            className="w-full px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] text-xs font-mono-tech"
          >
            <option value="">No budget limit</option>
            {budgetOptions.map((b) => (
              <option key={b.local} value={b.local}>
                {b.label}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 py-1 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={filters.localOnly}
            onChange={(e) => patchFilters({ localOnly: e.target.checked })}
            className="accent-[var(--orange)] w-4 h-4"
          />
          <span className="font-semibold text-[var(--ink)]">
            Available locally in {country.name}
          </span>
        </label>

        <label className="flex items-center gap-2 py-1 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={filters.hotDealsOnly}
            onChange={(e) => patchFilters({ hotDealsOnly: e.target.checked })}
            className="accent-[var(--orange)] w-4 h-4"
          />
          <span className="font-semibold text-[var(--ink)]">
            🔥 Below List Price Only
          </span>
        </label>

        <label className="flex items-center gap-2 py-0.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={filters.includeUpcoming}
            onChange={(e) => patchFilters({ includeUpcoming: e.target.checked })}
            className="accent-[var(--orange)] w-4 h-4"
          />
          <span className="text-[var(--ink-soft)]">Include pre-order &amp; announced models</span>
        </label>
      </div>

      {/* 04 / PRO HARDWARE FILTERS */}
      <div className="space-y-2.5 pt-3 border-t border-[var(--line-subtle)]">
        <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
          04 // HARDWARE CONSTRAINTS
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] text-[var(--muted)] mb-1">Brand</label>
            <select
              value={filters.brand}
              onChange={(e) => patchFilters({ brand: e.target.value })}
              className="w-full px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] text-xs"
            >
              <option value="all">All {allBrands.length} brands</option>
              {allBrands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[var(--muted)] mb-1">Material</label>
            <select
              value={filters.material}
              onChange={(e) => patchFilters({ material: e.target.value })}
              className="w-full px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] text-xs"
            >
              <option value="all">Any material</option>
              {allMaterials.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {(viewMode === "pro" || filters.minBuildMm > 0 || filters.heatedChamberOnly || filters.hardenedNozzleOnly) && (
          <div className="space-y-2 pt-1">
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-[var(--muted)]">Min Build Cube</span>
                <span className="font-mono-tech font-bold text-[var(--orange)]">
                  {filters.minBuildMm === 0 ? "Any" : `${filters.minBuildMm} mm+`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={350}
                step={25}
                value={filters.minBuildMm}
                onChange={(e) => patchFilters({ minBuildMm: Number(e.target.value) })}
                className="w-full accent-[var(--orange)]"
              />
            </div>

            <div className="flex flex-wrap gap-1.5 font-mono-tech text-[10px]">
              {(
                [
                  ["heatedChamberOnly", "HEATED CHAMBER"],
                  ["hardenedNozzleOnly", "HARDENED NOZZLE"],
                  ["cameraOnly", "CAMERA"],
                  ["lanOnly", "LAN-ONLY"],
                ] as const
              ).map(([key, tag]) => {
                const active = filters[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => patchFilters({ [key]: !active })}
                    className={`px-2 py-1 rounded border font-bold transition-colors ${
                      active
                        ? "bg-[var(--orange)] text-white border-[var(--orange)]"
                        : "bg-[var(--bg)] border-[var(--line)] text-[var(--ink-soft)]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => patchFilters({ minHotendC: filters.minHotendC === 300 ? null : 300 })}
                className={`px-2 py-1 rounded border font-bold transition-colors ${
                  filters.minHotendC === 300
                    ? "bg-[var(--orange)] text-white border-[var(--orange)]"
                    : "bg-[var(--bg)] border-[var(--line)] text-[var(--ink-soft)]"
                }`}
              >
                ≥300°C HOTEND
              </button>
              <button
                type="button"
                onClick={() => patchFilters({ maxNoiseDb: filters.maxNoiseDb === 48 ? null : 48 })}
                className={`px-2 py-1 rounded border font-bold transition-colors ${
                  filters.maxNoiseDb === 48
                    ? "bg-[var(--orange)] text-white border-[var(--orange)]"
                    : "bg-[var(--bg)] border-[var(--line)] text-[var(--ink-soft)]"
                }`}
              >
                ≤48 dB QUIET
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 05 / 12-WEIGHT EQUALIZER (Always open in Pro, toggleable in Beginner) */}
      <div className="pt-3 border-t border-[var(--line-subtle)] space-y-2.5">
        <button
          type="button"
          onClick={() => setShowEqualizer((v) => !v)}
          className="w-full flex items-center justify-between font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] hover:text-[var(--ink)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="w-3 h-3 text-[var(--orange)]" />
            05 // 12-WEIGHT EQUALIZER
          </span>
          <span>{viewMode === "pro" || showEqualizer ? "−" : "+"}</span>
        </button>

        {(viewMode === "pro" || showEqualizer) && (
          <div className="space-y-2.5">
            <select
              onChange={(e) => {
                const p = PRESETS[e.target.value];
                if (p) setWeights({ ...p });
              }}
              defaultValue=""
              className="w-full px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] text-[11px]"
            >
              <option value="" disabled>
                Load built-in weight preset...
              </option>
              {Object.keys(PRESETS).map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>

            <div className="space-y-1.5">
              {SCORE_KEYS.map((k: ScoreKey) => (
                <div key={k} className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[var(--ink-soft)]">
                      {viewMode === "pro" ? SCORE_LABELS[k].pro : SCORE_LABELS[k].beginner}
                    </span>
                    <span className="font-mono-tech font-bold text-[var(--orange)]">{weights[k]}/10</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={1}
                    value={weights[k]}
                    onChange={(e) => setWeights({ ...weights, [k]: Number(e.target.value) })}
                    className="w-full h-1.5 accent-[var(--orange)]"
                  />
                </div>
              ))}
            </div>

            {/* Save custom preset to SQLite */}
            <div className="flex gap-1.5 pt-1">
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Save this profile..."
                className="flex-1 min-w-0 px-2 py-1 rounded border border-[var(--line)] bg-[var(--bg)] text-[11px]"
              />
              <button
                type="button"
                onClick={handleSavePreset}
                className="px-2.5 py-1 rounded bg-[var(--ink)] text-[var(--bg)] font-mono-tech text-[10px] font-bold inline-flex items-center gap-1"
              >
                <Save className="w-3 h-3" /> SAVE
              </button>
            </div>

            {savedPresets.length > 0 && (
              <div className="space-y-1 pt-1">
                <div className="font-mono-tech text-[10px] text-[var(--muted)]">SAVED:</div>
                {savedPresets.map((sp) => (
                  <div
                    key={sp.id}
                    className="flex items-center justify-between px-2 py-1 rounded bg-[var(--surface-2)] border border-[var(--line-subtle)]"
                  >
                    <button
                      type="button"
                      onClick={() => setWeights({ ...sp.weights })}
                      className="text-[11px] font-semibold hover:text-[var(--orange)] truncate text-left"
                    >
                      {sp.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSavedPreset(sp.id)}
                      aria-label={`Delete preset ${sp.name}`}
                      className="text-[var(--muted)] hover:text-[var(--red)] p-0.5"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Reset Action */}
      <div className="pt-3 border-t border-[var(--line-subtle)] space-y-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={resetFilters}
            className="flex-1 py-2 px-3 rounded border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--ink)] font-bold inline-flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset All
          </button>
          <button
            type="button"
            onClick={() => setMobileRailOpen(false)}
            className="lg:hidden flex-1 py-2 px-3 rounded bg-[var(--orange)] text-white font-bold"
          >
            Show {scoredPrinters.length} Results
          </button>
        </div>
        <div className={`grid gap-1.5 lg:hidden ${IS_STATIC ? "grid-cols-1" : "grid-cols-3"}`}>
          <button
            type="button"
            onClick={() => {
              setMobileRailOpen(false);
              setShortlistOpen(true);
            }}
            className="py-1.5 px-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] font-mono-tech text-[10px] font-bold"
          >
            ★ Saved ({shortlist.length})
          </button>
          {!IS_STATIC && (
            <>
          <button
            type="button"
            onClick={() => {
              setMobileRailOpen(false);
              setTunnelOpen(true);
            }}
            className="py-1.5 px-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] font-mono-tech text-[10px] font-bold"
          >
            Tunnel / QR
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileRailOpen(false);
              setAdminOpen(true);
            }}
            className="py-1.5 px-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] font-mono-tech text-[10px] font-bold"
          >
            Database
          </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Left Command Rail */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-[var(--line)] bg-[var(--surface)] transition-all duration-200 no-print ${
          railCollapsed ? "w-12" : "w-[310px] xl:w-[328px]"
        }`}
        aria-label="Search and filter command rail"
      >
        <div className="sticky top-[96px] max-h-[calc(100vh-96px)] flex flex-col">
          <div className="px-3 py-2.5 border-b border-[var(--line-subtle)] flex items-center justify-between">
            {!railCollapsed && (
              <span className="font-mono-tech text-[11px] font-extrabold tracking-wider text-[var(--ink)]">
                COMMAND RAIL
              </span>
            )}
            <button
              type="button"
              onClick={() => setRailCollapsed(!railCollapsed)}
              title={railCollapsed ? "Expand command rail" : "Collapse command rail"}
              className="p-1 rounded hover:bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--ink)] ml-auto"
            >
              {railCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
          {!railCollapsed && <div className="p-3.5 overflow-y-auto flex-1">{railContent}</div>}
        </div>
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileRailOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-black/55 backdrop-blur-xs" onClick={() => setMobileRailOpen(false)} />
          <div className="relative z-10 w-[min(360px,92vw)] h-full bg-[var(--surface)] border-r border-[var(--line)] flex flex-col shadow-2xl">
            <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between">
              <span className="font-mono-tech text-xs font-extrabold tracking-wider">
                SEARCH &amp; FILTERS · {scoredPrinters.length} MATCH
              </span>
              <button
                type="button"
                onClick={() => setMobileRailOpen(false)}
                aria-label="Close filters"
                className="p-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1">{railContent}</div>
          </div>
        </div>
      )}
    </>
  );
};

import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Download, LayoutGrid, List, RotateCcw, Rows3 } from "lucide-react";
import { useApp } from "../context/AppContext";
import { exportPrintersCsv } from "../lib/api";
import { formatMoney, resolveRegionalPrice } from "@shared/regions";
import { computeRealLife, formatVolumeDims } from "@shared/realLife";
import { PrinterCard } from "./PrinterCard";

export const CatalogView: React.FC = () => {
  const {
    printers,
    scoredPrinters,
    allBrands,
    filters,
    patchFilters,
    resetFilters,
    country,
    units,
    density,
    setDensity,
    setInspectedSlug,
    toggleCompare,
    compareSlugs,
  } = useApp();

  const [layout, setLayout] = useState<"grid" | "table">("grid");
  const [visibleCount, setVisibleCount] = useState(24);
  const [showAllBrands, setShowAllBrands] = useState(false);

  // Reset pagination whenever filters/sort change so user always starts at the top cleanly
  useEffect(() => {
    setVisibleCount(24);
  }, [
    filters.brand,
    filters.technology,
    filters.search,
    filters.hotDealsOnly,
    filters.sortBy,
    filters.enclosure,
    filters.multiColor,
    filters.maxPriceLocal,
  ]);

  // Count models per brand across full catalog (respecting upcoming toggle) so every brand is transparently selectable
  const brandStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of printers) {
      if (!filters.includeUpcoming && p.isUpcoming) continue;
      counts.set(p.brand, (counts.get(p.brand) ?? 0) + 1);
    }
    return allBrands
      .map((brand) => ({ brand, count: counts.get(brand) ?? 0 }))
      .filter((b) => b.count > 0 || b.brand === filters.brand)
      .sort((a, b) => b.count - a.count || a.brand.localeCompare(b.brand));
  }, [printers, allBrands, filters.includeUpcoming, filters.brand]);

  const visibleBrandPills = useMemo(() => {
    if (showAllBrands) return brandStats;
    const top = brandStats.slice(0, 10);
    if (filters.brand !== "all" && !top.some((b) => b.brand === filters.brand)) {
      const selected = brandStats.find((b) => b.brand === filters.brand);
      if (selected) return [...top, selected];
    }
    return top;
  }, [brandStats, showAllBrands, filters.brand]);

  const shown = scoredPrinters.slice(0, visibleCount);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="lab-panel rounded-lg p-3.5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-black tracking-tight">
              Global 3D Printer Catalog ({scoredPrinters.length}
              {filters.brand !== "all" ? ` · ${filters.brand}` : ""})
            </h1>
            <p className="text-[11px] text-[var(--muted)]">
              Prices for {country.name} ({country.currency}) · Sort by Spec Score, Budget Value, Deals, or Cost Efficiency
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Direct Brand Dropdown Selector — ALL brands instantly selectable! */}
            <select
              value={filters.brand}
              onChange={(e) => patchFilters({ brand: e.target.value })}
              aria-label="Filter by brand"
              className="px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] font-bold text-xs max-w-[200px]"
            >
              <option value="all">All {brandStats.length} Brands ({printers.filter((p) => filters.includeUpcoming || !p.isUpcoming).length})</option>
              {[...brandStats]
                .sort((a, b) => a.brand.localeCompare(b.brand))
                .map((b) => (
                  <option key={b.brand} value={b.brand}>
                    {b.brand} ({b.count})
                  </option>
                ))}
            </select>

            <button
              type="button"
              onClick={() => patchFilters({ hotDealsOnly: !filters.hotDealsOnly })}
              className={`px-2.5 py-1.5 rounded border text-xs font-bold transition-colors ${
                filters.hotDealsOnly
                  ? "bg-[var(--orange)] text-white border-[var(--orange)]"
                  : "bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--orange)]"
              }`}
            >
              🔥 Below List Price
            </button>

            <select
              value={filters.sortBy}
              onChange={(e) => patchFilters({ sortBy: e.target.value as any })}
              className="px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] font-bold text-xs"
              aria-label="Sort printers"
            >
              <option value="match">Sort: Personalized FIT Match</option>
              <option value="raw_benchmark">Sort: 👑 Spec Score (Pure Hardware)</option>
              <option value="budget_champ">Sort: 💎 Best Budget Champion</option>
              <option value="best_deal">Sort: 🔥 Biggest Discount vs List Price</option>
              <option value="price_per_point">Sort: ⚡ Lowest Cost / Raw Point</option>
              <option value="price_per_litre">Sort: 📦 Lowest Cost / Build Litre</option>
              <option value="price_asc">Sort: Lowest Price First</option>
              <option value="price_desc">Sort: Highest Price First</option>
              <option value="ease_desc">Sort: Easiest for Beginners</option>
              <option value="build_desc">Sort: Largest Build Volume</option>
              <option value="speed_desc">Sort: Fastest Print Speed</option>
              <option value="newest">Sort: Newest Releases</option>
            </select>

            {/* Density Toggle */}
            {layout === "grid" && (
              <button
                type="button"
                onClick={() => setDensity(density === "compact" ? "comfortable" : "compact")}
                title="Switch between Comfortable and Compact 4K/Desktop card density"
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded border font-mono-tech text-[10.5px] font-bold ${
                  density === "compact"
                    ? "bg-[var(--cyan-soft)] border-[var(--cyan)] text-[var(--cyan)]"
                    : "bg-[var(--bg)] border-[var(--line)] text-[var(--muted)]"
                }`}
              >
                <Rows3 className="w-3.5 h-3.5" />
                {density === "compact" ? "COMPACT" : "NORMAL"}
              </button>
            )}

            <div className="inline-flex rounded border border-[var(--line)] bg-[var(--bg)] p-0.5">
              <button
                type="button"
                onClick={() => setLayout("grid")}
                className={`p-1.5 rounded ${layout === "grid" ? "bg-[var(--ink)] text-[var(--bg)]" : "text-[var(--muted)]"}`}
                title="Card Grid"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setLayout("table")}
                className={`p-1.5 rounded ${layout === "table" ? "bg-[var(--ink)] text-[var(--bg)]" : "text-[var(--muted)]"}`}
                title="Compact Engineering Table"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                exportPrintersCsv(scoredPrinters, country, `printrix-${country.code.toLowerCase()}-catalog.csv`)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--orange)] font-mono-tech text-[11px] font-bold"
            >
              <Download className="w-3.5 h-3.5 text-[var(--orange)]" /> CSV
            </button>
          </div>
        </div>

        {/* Wrapping Brand Pill Selector (Zero hidden overflow — every single brand reachable!) */}
        <div className="pt-2.5 border-t border-[var(--line-subtle)] space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => patchFilters({ brand: "all" })}
              className={`px-2.5 py-1 rounded border text-[11px] font-bold whitespace-nowrap transition-colors ${
                filters.brand === "all"
                  ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]"
                  : "bg-[var(--bg)] border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--ink)]"
              }`}
            >
              All {brandStats.length} Brands
            </button>
            {visibleBrandPills.map(({ brand, count }) => (
              <button
                key={brand}
                type="button"
                onClick={() => patchFilters({ brand: filters.brand === brand ? "all" : brand })}
                className={`px-2.5 py-1 rounded border text-[11px] font-bold whitespace-nowrap transition-colors ${
                  filters.brand === brand
                    ? "bg-[var(--orange)] text-white border-[var(--orange)]"
                    : "bg-[var(--bg)] border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--orange)]"
                }`}
              >
                {brand} <span className="font-mono-tech opacity-75">({count})</span>
              </button>
            ))}
            {brandStats.length > 10 && (
              <button
                type="button"
                onClick={() => setShowAllBrands((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--cyan)]/50 bg-[var(--cyan-soft)] text-[var(--cyan)] text-[11px] font-bold hover:opacity-90"
              >
                {showAllBrands ? (
                  <>
                    Show Fewer <ChevronUp className="w-3 h-3" />
                  </>
                ) : (
                  <>
                    Show All {brandStats.length} Brands (+{brandStats.length - 10}) <ChevronDown className="w-3 h-3" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty-State Recovery */}
      {scoredPrinters.length === 0 ? (
        <div className="lab-panel rounded-lg p-8 text-center space-y-3">
          <h2 className="text-base font-black">No printers match your active filter combination</h2>
          <p className="text-xs text-[var(--muted)] max-w-md mx-auto">
            For example, a Resin-only brand won't appear if "Filament (FDM)" is selected, or your budget cap may be lower than this brand's starting price.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {filters.brand !== "all" && (
              <button
                type="button"
                onClick={() => patchFilters({ brand: "all" })}
                className="px-3.5 py-2 rounded border border-[var(--line)] bg-[var(--surface-2)] font-bold text-xs"
              >
                Clear Brand ({filters.brand})
              </button>
            )}
            {filters.technology !== "all" && (
              <button
                type="button"
                onClick={() => patchFilters({ technology: "all" })}
                className="px-3.5 py-2 rounded border border-[var(--line)] bg-[var(--surface-2)] font-bold text-xs"
              >
                Allow Both FDM &amp; Resin
              </button>
            )}
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[var(--orange)] text-white font-bold text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset All Filters
            </button>
          </div>
        </div>
      ) : layout === "grid" ? (
        /* Grid View (Fluid up to 4-5 columns on Ultrawide!) */
        <>
          <div
            className={`grid gap-4 ${
              density === "compact"
                ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
                : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
            }`}
          >
            {shown.map((item, idx) => (
              <PrinterCard
                key={item.printer.slug}
                printer={item.printer}
                matchScore={item.matchScore}
                rank={idx + 1}
              />
            ))}
          </div>

          {visibleCount < scoredPrinters.length && (
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 36)}
                className="px-5 py-2.5 rounded border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--orange)] font-bold text-xs"
              >
                Load More Printers ({scoredPrinters.length - visibleCount} remaining)
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(scoredPrinters.length)}
                className="px-4 py-2.5 rounded bg-[var(--ink)] text-[var(--bg)] font-bold text-xs"
              >
                Show All {scoredPrinters.length}
              </button>
            </div>
          )}
        </>
      ) : (
        /* Dense Panoramic Table View (includes $/Litre & $/Raw Point Pro Lab metrics!) */
        <div className="lab-panel rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--surface-2)] font-mono-tech text-[10px] uppercase text-[var(--muted)]">
                  <th className="py-2.5 px-3 sticky left-0 bg-[var(--surface-2)] z-10">Printer</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">SPEC</th>
                  <th className="py-2.5 px-3">Fit</th>
                  <th className="py-2.5 px-3">Price ({country.currency})</th>
                  <th className="py-2.5 px-3">Cost/Raw Pt</th>
                  <th className="py-2.5 px-3">Cost/Litre</th>
                  <th className="py-2.5 px-3">Build Volume</th>
                  <th className="py-2.5 px-3">Good For</th>
                  <th className="py-2.5 px-3">Compare</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-subtle)]">
                {scoredPrinters.map(({ printer: p, matchScore }) => {
                  const pr = resolveRegionalPrice(p, country);
                  const rl = computeRealLife(p, units);
                  const pinned = compareSlugs.includes(p.slug);
                  const costPerPt =
                    pr.amount != null && p.rawBenchmarkScore > 0 ? formatMoney(pr.amount / p.rawBenchmarkScore, country) : "—";
                  const costPerLitre =
                    pr.amount != null && p.buildLitres && p.buildLitres > 0 ? formatMoney(pr.amount / p.buildLitres, country) : "—";
                  return (
                    <tr key={p.slug} className="hover:bg-[var(--surface-2)]/60 transition-colors">
                      <td className="py-2.5 px-3 sticky left-0 bg-[var(--surface)] z-10 font-bold whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setInspectedSlug(p.slug)}
                          className="hover:text-[var(--orange)] text-left"
                        >
                          {p.brand} {p.model}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 font-mono-tech text-[10.5px]">{p.technology}</td>
                      <td className="py-2.5 px-3 font-mono-tech font-extrabold text-[var(--ink)]">
                        {p.rawBenchmarkScore.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tech font-extrabold text-[var(--orange)]">
                        {matchScore.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tech font-bold whitespace-nowrap">{pr.formatted}</td>
                      <td className="py-2.5 px-3 font-mono-tech text-[11px] text-[var(--cyan)] whitespace-nowrap">{costPerPt}</td>
                      <td className="py-2.5 px-3 font-mono-tech text-[11px] text-[var(--muted)] whitespace-nowrap">{costPerLitre}</td>
                      <td className="py-2.5 px-3 font-mono-tech text-[11px] whitespace-nowrap">
                        {formatVolumeDims(p, units).split("(")[0]}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--ink-soft)] max-w-[240px] truncate">{rl.jobsText}</td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => toggleCompare(p.slug)}
                          className={`px-2 py-1 rounded border font-mono-tech text-[10px] font-bold ${
                            pinned ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]" : "border-[var(--line)]"
                          }`}
                        >
                          {pinned ? "PINNED" : "+ PIN"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

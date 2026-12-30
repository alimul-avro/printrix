import React, { useMemo, useState } from "react";
import { ArrowRight, Award, Cpu, Globe, Scale, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import { useApp } from "../context/AppContext";
import { formatMoney } from "@shared/regions";
import { PrinterVisual } from "./PrinterVisual";

type BrandSort = "models" | "raw" | "ease" | "open" | "value";

export const BrandsView: React.FC = () => {
  const { brands, printers, country, patchFilters, setActiveTab, setInspectedSlug, setCompareSlugs, showToast } = useApp();
  const [sortBy, setSortBy] = useState<BrandSort>("models");
  const [brandA, setBrandA] = useState("Bambu Lab");
  const [brandB, setBrandB] = useState("Prusa");

  const sortedBrands = useMemo(() => {
    const arr = [...brands];
    arr.sort((a, b) => {
      switch (sortBy) {
        case "raw":
          return b.topRawBenchmark - a.topRawBenchmark || b.avgRawBenchmark - a.avgRawBenchmark;
        case "ease":
          return b.avgEase - a.avgEase || b.totalModels - a.totalModels;
        case "open":
          return b.avgOpenSource - a.avgOpenSource || b.totalModels - a.totalModels;
        case "value":
          return b.avgValue - a.avgValue || b.totalModels - a.totalModels;
        case "models":
        default:
          return b.totalModels - a.totalModels || b.topRawBenchmark - a.topRawBenchmark;
      }
    });
    return arr;
  }, [brands, sortBy]);

  const launchBrandShowdown = () => {
    const bA = brands.find((b) => b.brand === brandA);
    const bB = brands.find((b) => b.brand === brandB);
    if (!bA || !bB || bA.flagshipSlug === bB.flagshipSlug) {
      showToast("Pick two different brands to battle their flagships!");
      return;
    }
    setCompareSlugs([bA.flagshipSlug, bB.flagshipSlug]);
    setActiveTab("compare");
    showToast(`Comparing ${bA.brand} ${bA.flagshipModel} vs ${bB.brand} ${bB.flagshipModel}`);
  };

  const fmtLocalFromUsd = (usd: number | null) => {
    if (usd == null) return "TBA";
    return formatMoney(Math.round(usd * country.fxRate * country.taxMultiplier), country);
  };

  return (
    <div className="space-y-6">
      {/* Header + Head-to-Head Brand Flagship Battle */}
      <section className="rounded-xl lab-panel p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[var(--orange)] flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" /> GLOBAL ECOSYSTEM LEADERBOARD · {brands.length} BRANDS · {printers.length} MODELS
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
              3D Printer Brand Showdown
            </h1>
            <p className="text-sm text-[var(--ink-soft)] mt-1">
              Not sure whether to trust Bambu Lab, Prusa, Elegoo, Creality, Anycubic, QIDI, or Sovol? Compare every major
              manufacturer by <strong>Highest Spec Score</strong>, <strong>Beginner Friendliness</strong>,{" "}
              <strong>Open-Source Freedom</strong>, and <strong>{country.flag} {country.shortName} Regional Warehouses</strong>.
            </p>
          </div>

          {/* Compare Any 2 Brands' Flagships */}
          <div className="p-3.5 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] space-y-2 w-full md:w-auto min-w-[290px]">
            <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--cyan)] flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5" /> FLAGSHIP VS FLAGSHIP BATTLE
            </div>
            <div className="flex items-center gap-2">
              <select
                value={brandA}
                onChange={(e) => setBrandA(e.target.value)}
                className="flex-1 px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs font-bold"
              >
                {brands.map((b) => (
                  <option key={b.brand} value={b.brand}>
                    {b.brand}
                  </option>
                ))}
              </select>
              <span className="font-mono-tech text-xs font-black text-[var(--orange)]">VS</span>
              <select
                value={brandB}
                onChange={(e) => setBrandB(e.target.value)}
                className="flex-1 px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs font-bold"
              >
                {brands.map((b) => (
                  <option key={b.brand} value={b.brand}>
                    {b.brand}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={launchBrandShowdown}
              className="w-full py-2 px-3 rounded bg-[var(--orange)] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:opacity-95"
            >
              Compare Flagships Side-by-Side <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Sort Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--line-subtle)]">
          <span className="font-mono-tech text-[10px] font-bold text-[var(--muted)] mr-1">RANK BRANDS BY:</span>
          {(
            [
              ["models", "Catalog Size"],
              ["raw", "⚡ Peak Spec Score"],
              ["ease", "✨ Beginner Friendliness"],
              ["open", "🛠️ Open-Source Freedom"],
              ["value", "💎 Best Budget Value"],
            ] as Array<[BrandSort, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSortBy(id)}
              className={`px-3 py-1.5 rounded border text-xs font-bold transition-colors ${
                sortBy === id
                  ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]"
                  : "bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--cyan)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Brand Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {sortedBrands.map((b, idx) => {
          const flagshipPrinter = printers.find((p) => p.slug === b.flagshipSlug);
          const stocksInUserRegion = b.warehouses.includes(country.code);

          return (
            <article
              key={b.brand}
              className="rounded-xl lab-panel p-4 flex flex-col justify-between gap-3 hover:border-[var(--cyan)] transition-colors"
            >
              <div className="space-y-3">
                {/* Brand Title Row */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tech text-[11px] font-black px-1.5 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--line)] text-[var(--muted)]">
                        #{idx + 1}
                      </span>
                      <h2 className="text-lg font-black tracking-tight">{b.brand}</h2>
                    </div>
                    <div className="font-mono-tech text-[11px] text-[var(--muted)] mt-0.5">
                      {b.totalModels} models ({b.fdmCount} FDM · {b.resinCount} Resin) ·{" "}
                      {b.minPriceUsd ? `${fmtLocalFromUsd(b.minPriceUsd)}–${fmtLocalFromUsd(b.maxPriceUsd)}` : "Enterprise / TBA"}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-tech text-[9.5px] text-[var(--muted)] uppercase">TOP SPEC</div>
                    <div className="font-mono-tech text-xl font-black text-[var(--orange)] leading-none">{b.topRawBenchmark}</div>
                  </div>
                </div>

                {/* 4 Metric Mini-Bars */}
                <div className="grid grid-cols-4 gap-1.5 text-center font-mono-tech">
                  <div className="p-1.5 rounded bg-[var(--surface-2)] border border-[var(--line-subtle)]">
                    <div className="text-[9px] text-[var(--muted)] flex items-center justify-center gap-0.5">
                      <Cpu className="w-2.5 h-2.5" /> AVG SPEC
                    </div>
                    <div className="text-xs font-black">{b.avgRawBenchmark}</div>
                  </div>
                  <div className="p-1.5 rounded bg-[var(--surface-2)] border border-[var(--line-subtle)]">
                    <div className="text-[9px] text-[var(--muted)] flex items-center justify-center gap-0.5">
                      <Sparkles className="w-2.5 h-2.5" /> EASE
                    </div>
                    <div className="text-xs font-black text-[var(--green)]">{b.avgEase}/10</div>
                  </div>
                  <div className="p-1.5 rounded bg-[var(--surface-2)] border border-[var(--line-subtle)]">
                    <div className="text-[9px] text-[var(--muted)] flex items-center justify-center gap-0.5">
                      <Wrench className="w-2.5 h-2.5" /> OPEN OS
                    </div>
                    <div className="text-xs font-black text-[var(--cyan)]">{b.avgOpenSource}/10</div>
                  </div>
                  <div className="p-1.5 rounded bg-[var(--surface-2)] border border-[var(--line-subtle)]">
                    <div className="text-[9px] text-[var(--muted)] flex items-center justify-center gap-0.5">
                      <ShieldCheck className="w-2.5 h-2.5" /> VALUE
                    </div>
                    <div className="text-xs font-black">{b.avgValue}/10</div>
                  </div>
                </div>

                {/* Editorial Brand Summary + Watch Out */}
                <div className="space-y-1.5 text-xs">
                  <p className="text-[var(--ink-soft)] leading-relaxed">{b.summary}</p>
                  <p className="text-[11px] text-[var(--amber)] bg-[var(--amber-soft)] px-2.5 py-1.5 rounded border border-[var(--amber)]/20">
                    <strong>Watch-out:</strong> {b.watchOut}
                  </p>
                </div>

                {/* Regional Warehouses */}
                <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono-tech">
                  <Globe className="w-3 h-3 text-[var(--muted)]" />
                  <span className="text-[var(--muted)]">WAREHOUSES:</span>
                  {b.warehouses.length > 0 ? (
                    b.warehouses.map((w) => (
                      <span
                        key={w}
                        className={`px-1.5 py-0.5 rounded font-bold ${
                          w === country.code
                            ? "bg-[var(--green-soft)] text-[var(--green)] border border-[var(--green)]/30"
                            : "bg-[var(--surface-2)] text-[var(--ink-soft)]"
                        }`}
                      >
                        {w}
                      </span>
                    ))
                  ) : (
                    <span className="text-[var(--muted)]">Global Direct Import</span>
                  )}
                  {stocksInUserRegion && (
                    <span className="text-[var(--green)] font-bold ml-auto">✓ Local in {country.shortName}</span>
                  )}
                </div>
              </div>

              {/* Flagship Spotlight + Actions */}
              <div className="pt-2.5 border-t border-[var(--line-subtle)] space-y-2">
                {flagshipPrinter && (
                  <button
                    type="button"
                    onClick={() => setInspectedSlug(flagshipPrinter.slug)}
                    className="w-full flex items-center gap-2.5 p-2 rounded-md border border-[var(--line-subtle)] bg-[var(--surface-2)]/60 hover:border-[var(--orange)] text-left transition-colors"
                  >
                    <div className="w-12 h-10 rounded bg-white border border-[var(--line-subtle)] overflow-hidden shrink-0">
                      <PrinterVisual printer={flagshipPrinter} compact hideBadge className="w-full h-full border-0" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono-tech text-[9.5px] font-bold text-[var(--orange)]">FLAGSHIP MODEL</div>
                      <div className="font-bold text-xs truncate">{flagshipPrinter.model}</div>
                    </div>
                    <span className="font-mono-tech text-[11px] font-bold text-[var(--cyan)]">Inspect →</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    patchFilters({ brand: b.brand });
                    setActiveTab("catalog");
                  }}
                  className="w-full py-2 px-3 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:bg-[var(--ink)] hover:text-[var(--bg)] text-xs font-bold transition-colors"
                >
                  Browse All {b.totalModels} {b.brand} Printers →
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
};

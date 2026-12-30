import React, { useMemo, useState } from "react";
import { Award, Crown, ExternalLink, GitCompare, Sparkles, TrendingDown, Zap } from "lucide-react";
import { useApp } from "../context/AppContext";
import { formatMoney, resolveRegionalPrice } from "@shared/regions";
import { computeProsCons } from "@shared/prosCons";
import { computeRawBenchmark } from "@shared/scoring";
import { PrinterVisual } from "./PrinterVisual";
import { TermInfoIcon } from "./TermText";

export const BestVsBudgetHero: React.FC = () => {
  const {
    printers,
    filters,
    country,
    setCompareSlugs,
    setActiveTab,
    setInspectedSlug,
    patchFilters,
    setMethodologyOpen,
  } = useApp();

  const [includeIndustrial, setIncludeIndustrial] = useState(false);

  const pool = useMemo(() => {
    return printers.filter((p) => {
      if (p.isUpcoming) return false;
      if (filters.technology !== "all" && p.technology !== filters.technology) return false;
      return true;
    });
  }, [printers, filters.technology]);

  const rawKing = useMemo(() => {
    const candidates = pool.filter((p) => includeIndustrial || (p.priceUsd ?? 0) <= 3800);
    const list = candidates.length > 0 ? candidates : pool;
    return [...list].sort(
      (a, b) =>
        (b.rawBenchmarkScore || computeRawBenchmark(b).score) -
        (a.rawBenchmarkScore || computeRawBenchmark(a).score)
    )[0];
  }, [pool, includeIndustrial]);

  const budgetKing = useMemo(() => {
    return [...pool]
      .filter((p) => p.slug !== rawKing?.slug)
      .sort((a, b) => b.budgetScore - a.budgetScore)[0];
  }, [pool, rawKing]);

  if (!rawKing || !budgetKing) return null;

  const rawPrice = resolveRegionalPrice(rawKing, country);
  const budPrice = resolveRegionalPrice(budgetKing, country);
  const rawPC = computeProsCons(rawKing, country);
  const budPC = computeProsCons(budgetKing, country);

  const rawScore = rawKing.rawBenchmarkScore || computeRawBenchmark(rawKing).score;
  const budRawScore = budgetKing.rawBenchmarkScore || computeRawBenchmark(budgetKing).score;
  const retainedPct = rawScore > 0 ? Math.round((budRawScore / rawScore) * 100) : 0;
  const savingsLocal =
    rawPrice.amount != null && budPrice.amount != null && rawPrice.amount > budPrice.amount
      ? rawPrice.amount - budPrice.amount
      : null;

  const compareCrowns = () => {
    setCompareSlugs([rawKing.slug, budgetKing.slug]);
    setActiveTab("compare");
  };

  return (
    <section className="space-y-3">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 font-mono-tech text-[10px] font-extrabold uppercase tracking-wider text-[var(--orange)]">
            <Crown className="w-3.5 h-3.5" />
            TOP SCORES · {filters.technology === "all" ? "ALL PRINTERS" : `${filters.technology.toUpperCase()} ONLY`}
          </div>
          <h2 className="text-base sm:text-lg font-black tracking-tight">
            Want the Absolute Best Out There — Or the Best Budget Champion?
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setIncludeIndustrial((v) => !v)}
            className={`px-2.5 py-1.5 rounded border font-mono-tech text-[10.5px] font-bold transition-colors ${
              includeIndustrial
                ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]"
                : "bg-[var(--surface)] border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--orange)]"
            }`}
            title="Switch between top consumer flagship and unlimited industrial titans"
          >
            {includeIndustrial ? "MODE: ALL (INCL. INDUSTRIAL)" : "MODE: CONSUMER FLAGSHIP"}
          </button>
          <button
            type="button"
            onClick={compareCrowns}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[var(--orange)] hover:opacity-90 text-white font-bold text-xs shadow-sm"
          >
            <GitCompare className="w-3.5 h-3.5" />
            Compare Best vs. Budget
          </button>
        </div>
      </div>

      {/* Dual Crown Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* CROWN #1: SPEC SCORE KING */}
        <article className="lab-panel rounded-lg p-4 border-2 border-[var(--orange)]/70 relative overflow-hidden flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--orange)] text-white font-mono-tech text-[10.5px] font-extrabold tracking-wide">
              <Crown className="w-3.5 h-3.5" /> #1 SPEC SCORE KING
            </span>
            <button
              type="button"
              onClick={() => setMethodologyOpen(true)}
              className="font-mono-tech text-[10.5px] font-bold text-[var(--muted)] hover:text-[var(--orange)] underline decoration-dotted"
            >
              Ignores price &amp; availability · How?
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center">
            <div onClick={() => setInspectedSlug(rawKing.slug)} className="sm:col-span-5 cursor-pointer">
              <PrinterVisual printer={rawKing} />
            </div>
            <div className="sm:col-span-7 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono-tech text-[10px] text-[var(--muted)] uppercase">
                    {rawKing.brand} · {rawKing.motion}
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedSlug(rawKing.slug)}
                    className="text-left text-base sm:text-lg font-black leading-tight hover:text-[var(--orange)]"
                  >
                    {rawKing.model}
                  </button>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono-tech text-lg font-black text-[var(--orange)] leading-none">
                    {rawScore.toFixed(1)}
                    <span className="text-[11px] text-[var(--muted)]">/100</span>
                  </div>
                  <div className="font-mono-tech text-[9.5px] font-bold text-[var(--muted)] mt-0.5">
                    SPEC SCORE
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px]">
                <span className="font-extrabold text-sm text-[var(--ink)]">{rawPrice.formatted}</span>
                <span className="px-1.5 py-0.5 rounded bg-[var(--surface-2)] text-[var(--muted)]">
                  {country.code === "GLOBAL" ? "GLB" : country.code} · {rawPrice.badgeText}
                </span>
              </div>

              <div className="space-y-1 text-[11.5px]">
                {rawPC.pros.slice(0, 2).map((pro, i) => (
                  <div key={i} className="flex gap-1.5">
                    <span className="text-[var(--green)] font-bold shrink-0">✓</span>
                    <span className="text-[var(--ink-soft)] line-clamp-2">{pro}</span>
                  </div>
                ))}
                {rawPC.cons[0] && (
                  <div className="flex gap-1.5">
                    <span className="text-[var(--red)] font-bold shrink-0">✕</span>
                    <span className="text-[var(--muted)] line-clamp-1">{rawPC.cons[0]}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-2.5 border-t border-[var(--line-subtle)] flex items-center justify-between gap-2 text-xs">
            <span className="font-mono-tech text-[10.5px] text-[var(--muted)] inline-flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-[var(--orange)]" />
              Pure hardware performance (speed, flow, thermal, precision)
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setInspectedSlug(rawKing.slug)}
                className="px-3 py-1.5 rounded bg-[var(--ink)] text-[var(--bg)] font-bold text-xs"
              >
                Inspect →
              </button>
              <a
                href={rawPrice.primaryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded border border-[var(--line)] hover:border-[var(--orange)]"
                title={`Check ${rawKing.model} store price`}
              >
                <ExternalLink className="w-3.5 h-3.5 text-[var(--orange)]" />
              </a>
            </div>
          </div>
        </article>

        {/* CROWN #2: BEST BUDGET CHAMPION */}
        <article className="lab-panel rounded-lg p-4 border-2 border-[var(--green)]/70 relative overflow-hidden flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--green)] text-white font-mono-tech text-[10.5px] font-extrabold tracking-wide">
              <Award className="w-3.5 h-3.5" /> #1 BEST BUDGET CHAMPION
            </span>
            {savingsLocal != null && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--green-soft)] text-[var(--green)] font-mono-tech text-[10.5px] font-bold">
                <TrendingDown className="w-3 h-3" /> Save {formatMoney(savingsLocal, country)} · {retainedPct}% of the spec score
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center">
            <div onClick={() => setInspectedSlug(budgetKing.slug)} className="sm:col-span-5 cursor-pointer">
              <PrinterVisual printer={budgetKing} />
            </div>
            <div className="sm:col-span-7 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono-tech text-[10px] text-[var(--muted)] uppercase">
                    {budgetKing.brand} · {budgetKing.motion}
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedSlug(budgetKing.slug)}
                    className="text-left text-base sm:text-lg font-black leading-tight hover:text-[var(--green)]"
                  >
                    {budgetKing.model}
                  </button>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono-tech text-lg font-black text-[var(--green)] leading-none">
                    {budgetKing.budgetScore.toFixed(1)}
                    <span className="text-[11px] text-[var(--muted)]">/100</span>
                  </div>
                  <div className="font-mono-tech text-[9.5px] font-bold text-[var(--muted)] mt-0.5">
                    SPEC {budRawScore.toFixed(1)} · VALUE
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px]">
                <span className="font-extrabold text-sm text-[var(--ink)]">{budPrice.formatted}</span>
                <span className="px-1.5 py-0.5 rounded bg-[var(--green-soft)] text-[var(--green)] font-bold">
                  {country.code === "GLOBAL" ? "GLB" : country.code} · {budPrice.badgeText}
                </span>
              </div>

              <div className="space-y-1 text-[11.5px]">
                {budPC.pros.slice(0, 2).map((pro, i) => (
                  <div key={i} className="flex gap-1.5">
                    <span className="text-[var(--green)] font-bold shrink-0">✓</span>
                    <span className="text-[var(--ink-soft)] line-clamp-2">{pro}</span>
                  </div>
                ))}
                {budPC.cons[0] && (
                  <div className="flex gap-1.5">
                    <span className="text-[var(--red)] font-bold shrink-0">✕</span>
                    <span className="text-[var(--muted)] line-clamp-1">{budPC.cons[0]}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-2.5 border-t border-[var(--line-subtle)] flex items-center justify-between gap-2 text-xs">
            <span className="font-mono-tech text-[10.5px] text-[var(--muted)] inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[var(--green)]" />
              Maximum quality, reliability &amp; speed per {country.currency}
              <TermInfoIcon termId="match-score" label="How champions are scored" />
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setInspectedSlug(budgetKing.slug)}
                className="px-3 py-1.5 rounded bg-[var(--ink)] text-[var(--bg)] font-bold text-xs"
              >
                Inspect →
              </button>
              <a
                href={budPrice.primaryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded border border-[var(--line)] hover:border-[var(--green)]"
                title={`Check ${budgetKing.model} store price`}
              >
                <ExternalLink className="w-3.5 h-3.5 text-[var(--green)]" />
              </a>
            </div>
          </div>
        </article>
      </div>

      {/* Buyer Quick-Jump Bar */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
        <span className="font-mono-tech text-[10px] uppercase text-[var(--muted)] mr-1">QUICK JUMP:</span>
        <button
          type="button"
          onClick={() => {
            patchFilters({ sortBy: "raw_benchmark" });
            setActiveTab("catalog");
          }}
          className="px-2.5 py-1 rounded border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--orange)]"
        >
          👑 Full Spec Score Leaderboard →
        </button>
        <button
          type="button"
          onClick={() => {
            patchFilters({ sortBy: "budget_champ" });
            setActiveTab("catalog");
          }}
          className="px-2.5 py-1 rounded border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--green)]"
        >
          💎 Top Budget Champions →
        </button>
        <button
          type="button"
          onClick={() => {
            patchFilters({ technology: "Resin", sortBy: "raw_benchmark" });
          }}
          className="px-2.5 py-1 rounded border border-[var(--line)] bg-[var(--surface)] hover:border-violet-500"
        >
          🧪 Best Resin Printers
        </button>
        <button
          type="button"
          onClick={() => {
            patchFilters({ technology: "FDM", multiColor: "yes", sortBy: "raw_benchmark" });
          }}
          className="px-2.5 py-1 rounded border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--cyan)]"
        >
          🎨 Best Multi-Color
        </button>
      </div>
    </section>
  );
};

import { IS_STATIC } from "../lib/env";
import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flame,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Vote,
  X,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { GOALS, explainWhyWinner } from "@shared/scoring";
import { formatMoney, resolveRegionalPrice } from "@shared/regions";
import { detectBeginnerGuardrails } from "@shared/realLife";
import { parseNaturalLanguageQuery, UI_STRINGS } from "@shared/v5Tools";
import { BestVsBudgetHero } from "./BestVsBudgetHero";
import { ProjectGalleryStrip } from "./ProjectGalleryStrip";
import { PrinterCard } from "./PrinterCard";
import { TermText } from "./TermText";

export const DiscoverView: React.FC = () => {
  const {
    printers,
    scoredPrinters,
    country,
    region,
    lang,
    viewMode,
    filters,
    patchFilters,
    selectGoal,
    resetFilters,
    setActiveTab,
    setInspectedSlug,
    setQuizOpen,
    setMobileRailOpen,
    setSyncOpen,
    setMethodologyOpen,
    syncState,
    polls,
    votePoll,
    trending,
    meta,
    showToast,
  } = useApp();

  const [showOnboarding, setShowOnboarding] = useState(
    () => localStorage.getItem("printrix_onboarding_dismissed") !== "1"
  );
  const [hoveredDot, setHoveredDot] = useState<string | null>(null);
  const [nlInput, setNlInput] = useState("");
  const [nlChips, setNlChips] = useState<string[]>([]);
  const [votedPolls, setVotedPolls] = useState<Record<string, string>>({});
  const [scatterYMetric, setScatterYMetric] = useState<"match" | "raw" | "budget">("match");

  const t = UI_STRINGS[lang] ?? UI_STRINGS.en;

  const handleNlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseNaturalLanguageQuery(nlInput, country);
    if (parsed.chips.length === 0 && nlInput.trim()) {
      patchFilters({ search: nlInput.trim() });
      setNlChips([`Keyword: "${nlInput.trim()}"`]);
      showToast(`Searched catalog for "${nlInput.trim()}"`);
      return;
    }
    if (parsed.goalId) selectGoal(parsed.goalId);
    patchFilters({ search: "", ...parsed.patch });
    setNlChips(parsed.chips);
    showToast(`Applied ${parsed.chips.length} smart filter${parsed.chips.length > 1 ? "s" : ""} from your request!`);
  };

  const dismissOnboarding = () => {
    setShowOnboarding(false);
    localStorage.setItem("printrix_onboarding_dismissed", "1");
  };

  const guardrails = useMemo(() => detectBeginnerGuardrails(filters, region), [filters, region]);
  const top3 = scoredPrinters.slice(0, 3);
  const winnerWhy =
    top3.length > 0
      ? explainWhyWinner(
          top3[0].printer,
          top3[1]?.printer,
          top3[0].matchScore,
          top3[1]?.matchScore,
          country
        )
      : "";

  const formatCompactPrice = (n: number) => {
    if (n >= 100000) return `${country.symbol}${(n / 1000).toFixed(0)}k`;
    if (n >= 10000) return `${country.symbol}${(n / 1000).toFixed(1)}k`;
    return formatMoney(n, country);
  };

  // Best Enclosed FDM, Best Open FDM, Best Resin
  const categoryChampions = useMemo(() => {
    const enclosedFdm = scoredPrinters.find((s) => s.printer.technology === "FDM" && s.printer.enclosure === "Enclosed");
    const openFdm = scoredPrinters.find((s) => s.printer.technology === "FDM" && s.printer.enclosure === "Open");
    const resinBest = scoredPrinters.find((s) => s.printer.technology === "Resin");
    return [
      {
        title: "Best Enclosed Filament",
        subtitle: "Strong plastics (ABS/ASA), quieter & kid/pet safe",
        item: enclosedFdm,
      },
      {
        title: "Best Open-Frame Filament",
        subtitle: "Lowest cost for everyday PLA, PETG & toys",
        item: openFdm,
      },
      {
        title: "Best Resin (MSLA/SLA)",
        subtitle: "Razor-sharp miniatures, jewelry & smooth statues",
        item: resinBest,
      },
    ];
  }, [scoredPrinters]);

  // KPI metrics
  const localCount = scoredPrinters.filter((s) => s.isLocalStock).length;
  const priced = scoredPrinters.filter((s) => s.priceLocal != null);
  const minPrice = priced.length ? Math.min(...priced.map((s) => s.priceLocal!)) : null;
  const maxPrice = priced.length ? Math.max(...priced.map((s) => s.priceLocal!)) : null;

  // Active filter chips
  const activeChips: Array<{ label: string; clear: () => void }> = [];
  if (filters.search) activeChips.push({ label: `Search: "${filters.search}"`, clear: () => patchFilters({ search: "" }) });
  if (filters.technology !== "all") activeChips.push({ label: `Type: ${filters.technology}`, clear: () => patchFilters({ technology: "all" }) });
  if (filters.roomPlace !== "any") activeChips.push({ label: `Room: ${filters.roomPlace}`, clear: () => patchFilters({ roomPlace: "any" }) });
  if (filters.handsOn !== "any") activeChips.push({ label: `Setup: ${filters.handsOn}`, clear: () => patchFilters({ handsOn: "any" }) });
  if (filters.enclosure !== "any") activeChips.push({ label: `Frame: ${filters.enclosure}`, clear: () => patchFilters({ enclosure: "any" }) });
  if (filters.multiColor !== "any") activeChips.push({ label: `Multi-Color: ${filters.multiColor}`, clear: () => patchFilters({ multiColor: "any" }) });
  if (filters.localOnly) activeChips.push({ label: `${country.flag} Local Stock Only`, clear: () => patchFilters({ localOnly: false }) });
  if (filters.brand !== "all") activeChips.push({ label: `Brand: ${filters.brand}`, clear: () => patchFilters({ brand: "all" }) });
  if (filters.material !== "all") activeChips.push({ label: `Material: ${filters.material}`, clear: () => patchFilters({ material: "all" }) });
  if (filters.maxPriceLocal != null)
    activeChips.push({
      label: `Max ${formatMoney(filters.maxPriceLocal, country)}`,
      clear: () => patchFilters({ maxPriceLocal: null }),
    });
  if (filters.minBuildMm > 0) activeChips.push({ label: `Build ≥${filters.minBuildMm}mm`, clear: () => patchFilters({ minBuildMm: 0 }) });
  if (filters.heatedChamberOnly) activeChips.push({ label: "Heated Chamber", clear: () => patchFilters({ heatedChamberOnly: false }) });
  if (filters.hardenedNozzleOnly) activeChips.push({ label: "Hardened Nozzle", clear: () => patchFilters({ hardenedNozzleOnly: false }) });
  if (filters.cameraOnly) activeChips.push({ label: "Built-in Camera", clear: () => patchFilters({ cameraOnly: false }) });
  if (filters.lanOnly) activeChips.push({ label: "LAN-Only", clear: () => patchFilters({ lanOnly: false }) });
  if (filters.hotDealsOnly) activeChips.push({ label: "🔥 Below List Price", clear: () => patchFilters({ hotDealsOnly: false }) });

  // Scatter plot points (V6 customizable Y metric: Match / Spec Score / Budget Champion)
  const scatterData = useMemo(() => {
    const capUsd = 4500 * country.fxRate * country.taxMultiplier;
    const pts = priced.filter((p) => p.priceLocal! <= capUsd).slice(0, 60);
    const getY = (item: (typeof pts)[number]) =>
      scatterYMetric === "raw"
        ? item.printer.rawBenchmarkScore
        : scatterYMetric === "budget"
        ? item.printer.budgetScore
        : item.matchScore;
    const maxP = Math.max(100, ...pts.map((p) => p.priceLocal!));
    const ys = pts.map(getY);
    const minScore = Math.max(30, Math.min(...ys, 65) - 3);
    const maxScore = Math.min(100, Math.max(...ys, 96) + 2);
    return { pts, maxP, minScore, maxScore, getY };
  }, [priced, country, scatterYMetric]);

  return (
    <div className="space-y-5">
      {/* Precision Lab Hero Banner */}
      <section className="lab-panel rounded-lg blueprint-grid p-4 sm:p-6 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10.5px] font-bold">
              <span className="px-2 py-0.5 rounded bg-[var(--orange)] text-white">
                GLOBAL EDITION · {country.flag} {country.name.toUpperCase()}
              </span>
              <span className="px-2 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-soft)]">
                {meta.fdmCount} FILAMENT + {meta.resinCount} RESIN MODELS
              </span>
              <span className="text-[var(--muted)]">Hover or tap any dotted word for a real-life example</span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight leading-tight">
              {viewMode === "beginner"
                ? t.heroTitle
                : "PRINTRIX // Precision Global 3D Printer Specification Lab"}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--ink-soft)] leading-relaxed">
              {viewMode === "beginner" ? (
                <TermText
                  text={`Compare ${meta.totalPrinters} buyable Filament (FDM) and Resin (MSLA) printers worldwide with hardware scores worked out from published specs, prices in your currency, and pros and cons for each one.`}
                />
              ) : (
                `Weighted 12-dimension engineering index + Spec Score for ${meta.totalPrinters} models, worked out from published specs.`
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setQuizOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded bg-[var(--orange)] hover:opacity-90 text-white font-bold text-xs shadow-sm"
            >
              <Sparkles className="w-4 h-4" />
              Start 60-Second Matchmaker
            </button>
            <button
              type="button"
              onClick={() => setMobileRailOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded border border-[var(--line)] bg-[var(--surface)] font-bold text-xs"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
            </button>
          </div>
        </div>

        {/* V5 Natural-Language "Tell Me What You Want" Smart Search */}
        <form onSubmit={handleNlSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--orange)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={nlInput}
              onChange={(e) => setNlInput(e.target.value)}
              placeholder={t.nlPlaceholder}
              className="w-full pl-9 pr-3 py-2.5 rounded-md border border-[var(--line)] bg-[var(--surface)] text-xs sm:text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--orange)]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-md bg-[var(--ink)] text-[var(--bg)] font-bold text-xs whitespace-nowrap hover:opacity-90"
          >
            ✨ Smart Match
          </button>
        </form>
        {nlChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-mono-tech text-[10px] font-bold text-[var(--cyan)]">UNDERSTOOD:</span>
            {nlChips.map((ch) => (
              <span key={ch} className="px-2 py-0.5 rounded bg-[var(--cyan-soft)] text-[var(--ink)] font-semibold">
                {ch}
              </span>
            ))}
            <button
              type="button"
              onClick={() => {
                setNlInput("");
                setNlChips([]);
                resetFilters();
              }}
              className="text-[var(--orange)] font-bold hover:underline ml-1"
            >
              Clear
            </button>
          </div>
        )}

        {/* Quick 1-Tap Goal Strip (Full flex-wrap — ZERO clipped off-screen goals!) */}
        <div className="flex flex-wrap items-center gap-1.5">
          {GOALS.map((g) => {
            const active = filters.goal === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => selectGoal(g.id)}
                className={`px-3 py-1.5 rounded border text-xs font-bold whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]"
                    : "bg-[var(--surface)] border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--orange)]"
                }`}
              >
                {g.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Public Trust & Auto-Sync Freshness Strip */}
        <div className="pt-2.5 border-t border-[var(--line-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--green)]">
              <ShieldCheck className="w-3.5 h-3.5" /> No paid rankings · No affiliate links
            </span>
            <span>✓ {meta.totalPrinters} printers, 16 regions</span>
            <span>✓ Prices recorded December 2026. Check the store before you buy</span>
          </div>
          <div className="flex items-center gap-3 font-mono-tech text-[10.5px]">
            <button
              type="button"
              onClick={() => setMethodologyOpen(true)}
              className="hover:text-[var(--orange)] underline decoration-dotted font-bold"
            >
              How scores work
            </button>
            {IS_STATIC ? (
              <span>Data recorded {meta.catalogUpdated}</span>
            ) : (
            <button
              type="button"
              onClick={() => setSyncOpen(true)}
              className="inline-flex items-center gap-1 text-[var(--cyan)] hover:underline font-bold"
            >
              <RefreshCw className="w-3 h-3" />
              {syncState.lastSyncIso ? `Synced ${syncState.lastSyncIso.slice(0, 10)}` : `Catalog ${meta.catalogUpdated}`}
            </button>
            )}
          </div>
        </div>
      </section>

      {/* THE TWO CROWNS: Spec Score King vs Best Budget Champion */}
      <BestVsBudgetHero />

      {/* V4 VISUAL PROJECT FINDER (12 Projects) + 8 CURATED BEST-OF AWARD COLLECTIONS */}
      <ProjectGalleryStrip />

      {/* Zero-Jargon 3-Step Beginner Onboarding Strip */}
      {showOnboarding && viewMode === "beginner" && (
        <section className="rounded-lg border border-[var(--cyan)]/40 bg-[var(--cyan-soft)]/50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 min-w-0">
            <span className="font-mono-tech text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-[var(--cyan)] text-white shrink-0">
              NEW TO 3D PRINTING?
            </span>
            <span>
              <b>1.</b> Pick country ({country.flag}) &amp; goal
            </span>
            <span>
              <b>2.</b> Tap dotted words for real-life examples
            </span>
            <span>
              <b>3.</b> Pin up to 4 for Pros &amp; Cons battle
            </span>
          </div>
          <button
            type="button"
            onClick={dismissOnboarding}
            aria-label="Dismiss welcome guide"
            className="text-[var(--muted)] hover:text-[var(--ink)] p-1 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* KPI Telemetry Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="lab-panel rounded-lg p-3.5">
          <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--muted)]">MATCHING MODELS</div>
          <div className="font-mono-tech text-xl font-black mt-0.5">
            {scoredPrinters.length}{" "}
            <span className="text-xs font-normal text-[var(--muted)]">/ {meta.totalPrinters}</span>
          </div>
          <div className="text-[11px] text-[var(--muted)] mt-0.5">Ranked by fit, not ad spend</div>
        </div>
        <div className="lab-panel rounded-lg p-3.5">
          <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--muted)]">TOP MATCH SCORE</div>
          <div className="font-mono-tech text-xl font-black text-[var(--orange)] mt-0.5">
            {top3[0] ? `${top3[0].matchScore.toFixed(1)} / 100` : "—"}
          </div>
          <div className="text-[11px] text-[var(--muted)] mt-0.5 truncate">
            {top3[0] ? `${top3[0].printer.brand} ${top3[0].printer.model}` : "Adjust filters"}
          </div>
        </div>
        <div className="lab-panel rounded-lg p-3.5">
          <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--muted)]">
            {country.flag} {country.shortName} LOCAL STOCK
          </div>
          <div className="font-mono-tech text-xl font-black text-[var(--green)] mt-0.5">{localCount}</div>
          <div className="text-[11px] text-[var(--muted)] mt-0.5 truncate">{country.topRetailers.slice(0, 2).join(", ")}</div>
        </div>
        <div className="lab-panel rounded-lg p-3.5">
          <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--muted)]">
            PRICE RANGE ({country.currency})
          </div>
          <div className="font-mono-tech text-base sm:text-xl font-black mt-0.5">
            {minPrice != null && maxPrice != null
              ? `${formatCompactPrice(minPrice)} – ${formatCompactPrice(maxPrice)}`
              : "—"}
          </div>
          <div className="text-[11px] text-[var(--muted)] mt-0.5 truncate">{country.taxNote}</div>
        </div>
      </section>

      {/* Active Filter Chips Ribbon */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-mono-tech text-[10px] font-bold uppercase text-[var(--muted)] mr-1">ACTIVE:</span>
          {activeChips.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={c.clear}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--orange)] font-mono-tech text-[11px]"
            >
              <span>{c.label}</span>
              <X className="w-3 h-3 text-[var(--muted)]" />
            </button>
          ))}
          <button
            type="button"
            onClick={resetFilters}
            className="text-[11px] font-bold text-[var(--orange)] hover:underline ml-1"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Beginner Mistake Guardrails */}
      {guardrails.length > 0 && (
        <div className="space-y-2">
          {guardrails.map((g) => (
            <div
              key={g.id}
              className="rounded-lg border border-[var(--amber)]/50 bg-[var(--amber-soft)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-[var(--amber)] shrink-0 mt-0.5" />
                <div>
                  <div className="font-extrabold text-[var(--ink)]">{g.title}</div>
                  <p className="text-[var(--ink-soft)] mt-0.5 leading-relaxed">{g.message}</p>
                </div>
              </div>
              {g.fixLabel && g.fixAction && (
                <button
                  type="button"
                  onClick={() => patchFilters(g.fixAction!)}
                  className="px-3 py-1.5 rounded bg-[var(--ink)] text-[var(--bg)] font-bold whitespace-nowrap shrink-0"
                >
                  {g.fixLabel}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Empty State Smart Recovery */}
      {scoredPrinters.length === 0 ? (
        <div className="lab-panel rounded-lg p-8 text-center space-y-3">
          <h2 className="text-lg font-extrabold">No printers match that exact combination</h2>
          <p className="text-xs text-[var(--muted)] max-w-md mx-auto">
            Try relaxing one of your active constraints below — for example widening the budget, allowing both Filament &amp; Resin, or turning off local-stock-only.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {activeChips.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={c.clear}
                className="px-3 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--orange)] text-xs font-bold"
              >
                Remove {c.label}
              </button>
            ))}
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-1.5 rounded bg-[var(--orange)] text-white text-xs font-bold"
            >
              Reset All Filters
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Top 3 Personalized Matches + Plain-English Verdict */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-black tracking-tight">
                  {viewMode === "pro" ? "TOP 3 PERSONALIZED MATCHES" : "Your Top 3 Personalized Matches"}
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Ranked specifically for your selected goal &amp; room filters. Click any card for full specs &amp; Spec Score breakdown.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("catalog")}
                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--orange)] hover:underline"
              >
                Browse all {scoredPrinters.length} matching printers <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {winnerWhy && (
              <div className="rounded-lg border border-[var(--green)]/35 bg-[var(--green-soft)] px-4 py-2.5 flex items-start gap-2 text-xs">
                <CheckCircle2 className="w-4 h-4 text-[var(--green)] shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold text-[var(--green)]">Why #1 Wins: </span>
                  <TermText text={winnerWhy} className="text-[var(--ink)] font-medium" />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {top3.map((entry, idx) => (
                <PrinterCard
                  key={entry.printer.slug}
                  printer={entry.printer}
                  matchScore={entry.matchScore}
                  rank={idx + 1}
                />
              ))}
            </div>
          </section>

          {/* Enclosed FDM vs Open FDM vs Resin Smart Recommender */}
          <section className="space-y-3 pt-2">
            <div>
              <h2 className="text-base font-extrabold">
                {viewMode === "pro" ? "CATEGORY CHAMPIONS // ENCLOSED vs OPEN vs RESIN" : "Not Sure Which Style? Best Pick of Each Kind"}
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Compare the #1 closed-box filament printer, #1 open-frame budget filament printer, and #1 ultra-detail resin printer.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {categoryChampions.map((cat) => {
                const p = cat.item?.printer;
                const pr = p ? resolveRegionalPrice(p, country) : null;
                return (
                  <div key={cat.title} className="lab-panel rounded-lg p-4 flex flex-col justify-between gap-2.5">
                    <div>
                      <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)]">
                        {cat.title}
                      </div>
                      <p className="text-[11px] text-[var(--muted)] mt-0.5">{cat.subtitle}</p>
                      {p ? (
                        <div className="mt-3 flex items-baseline justify-between gap-2">
                          <div className="font-extrabold text-sm">
                            {p.brand} {p.model}
                          </div>
                          <div className="font-mono-tech text-sm font-black text-[var(--cyan)]">{pr?.formatted}</div>
                        </div>
                      ) : (
                        <div className="mt-3 text-xs text-[var(--muted)]">Hidden by current filters</div>
                      )}
                    </div>
                    {p && (
                      <div className="flex items-center justify-between pt-2 border-t border-[var(--line-subtle)] text-[11px]">
                        <span className="font-mono-tech font-bold">
                          SPEC {p.rawBenchmarkScore.toFixed(1)} · FIT {cat.item!.matchScore.toFixed(1)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setInspectedSlug(p.slug)}
                          className="font-bold text-[var(--orange)] hover:underline"
                        >
                          Inspect →
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {(trending.length > 0 || polls.length > 0) && (
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Trending Now (Privacy-first local SQLite counters) */}
            {trending.length > 0 && (
              <div className="xl:col-span-5 lab-panel rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)] flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5" /> TRENDING THIS WEEK ON PRINTRIX
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("deals")}
                    className="text-[11px] font-bold text-[var(--cyan)] hover:underline"
                  >
                    Deals &amp; Upgrades →
                  </button>
                </div>
                <div className="space-y-1.5">
                  {trending.slice(0, 6).map((tr, i) => {
                    const p = printers.find((x) => x.slug === tr.printerSlug);
                    if (!p) return null;
                    const pr = resolveRegionalPrice(p, country);
                    return (
                      <button
                        key={p.slug}
                        type="button"
                        onClick={() => setInspectedSlug(p.slug)}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded border border-[var(--line-subtle)] bg-[var(--bg)] hover:border-[var(--orange)] text-left transition-colors text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono-tech text-[10px] font-black text-[var(--orange)] w-4">#{i + 1}</span>
                          <span className="font-bold truncate">
                            {p.brand} {p.model}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 font-mono-tech text-[11px]">
                          <span className="text-[var(--muted)]">{tr.views} views</span>
                          <span className="font-extrabold">{pr.formatted}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Live SQLite Community Showdown Polls */}
            {polls.length > 0 && (
              <div className="xl:col-span-7 lab-panel rounded-lg p-4 space-y-3">
                <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--cyan)] flex items-center gap-1.5">
                  <Vote className="w-3.5 h-3.5" /> LIVE COMMUNITY HEAD-TO-HEAD POLLS
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {polls.slice(0, 2).map((poll) => {
                    const voted = votedPolls[poll.id];
                    return (
                      <div key={poll.id} className="p-3 rounded-lg bg-[var(--surface-2)]/70 border border-[var(--line-subtle)] space-y-2.5 text-xs">
                        <div>
                          <div className="font-black text-xs leading-snug">{poll.title}</div>
                          <div className="text-[11px] text-[var(--muted)] mt-0.5">
                            {poll.totalVotes} community votes
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          {poll.options.map((opt) => {
                            const pct = poll.totalVotes > 0 ? Math.round((opt.votes / poll.totalVotes) * 100) : 0;
                            const isMine = voted === opt.slug;
                            return (
                              <button
                                key={opt.slug}
                                type="button"
                                onClick={() => {
                                  if (!voted) {
                                    setVotedPolls((prev) => ({ ...prev, [poll.id]: opt.slug }));
                                    votePoll(poll.id, opt.slug);
                                  } else {
                                    setInspectedSlug(opt.slug);
                                  }
                                }}
                                className={`w-full text-left p-2 rounded border relative overflow-hidden transition-colors ${
                                  isMine
                                    ? "border-[var(--orange)] bg-[var(--surface)]"
                                    : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--cyan)]"
                                }`}
                              >
                                <div
                                  className="absolute inset-y-0 left-0 bg-[var(--orange-soft)] transition-all duration-300"
                                  style={{ width: `${pct}%` }}
                                />
                                <div className="relative flex items-center justify-between gap-2">
                                  <span className="font-bold text-[11px] truncate">
                                    {isMine ? "✓ " : ""}
                                    {opt.label}
                                  </span>
                                  <span className="font-mono-tech text-[10.5px] font-black shrink-0">{pct}%</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
          )}

          {/* Interactive Match vs Price SVG Value Scatter Plot */}
          {scatterData.pts.length >= 4 && (
            <section className="lab-panel rounded-lg p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold">
                    Value Sweet-Spot Map ({scatterYMetric === "raw" ? "Spec Score" : scatterYMetric === "budget" ? "Budget Index" : "Match Score"} vs. {country.currency} Price)
                  </h2>
                  <p className="text-xs text-[var(--muted)]">
                    Top-left dots = highest score for the lowest price. Switch Y-axis or click any dot to inspect.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px]">
                  <div className="inline-flex rounded border border-[var(--line)] bg-[var(--bg)] p-0.5 text-[10px]">
                    {(
                      [
                        ["match", "FIT Match"],
                        ["raw", "Spec Score"],
                        ["budget", "Budget Val"],
                      ] as const
                    ).map(([id, lbl]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setScatterYMetric(id)}
                        className={`px-2 py-0.5 rounded font-bold ${
                          scatterYMetric === id ? "bg-[var(--ink)] text-[var(--bg)]" : "text-[var(--muted)]"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FF5A00]" /> FDM
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6]" /> Resin
                  </span>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <svg viewBox="0 0 760 270" className="w-full min-w-[540px] h-auto select-none">
                  <rect x="56" y="16" width="210" height="82" rx="6" fill="var(--green-soft)" />
                  <text x="66" y="32" fontSize="10" fontWeight="700" fill="var(--green)" fontFamily="JetBrains Mono, monospace">
                    ★ VALUE SWEET SPOT
                  </text>

                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = 225 - t * 200;
                    const sc = Math.round(scatterData.minScore + t * (scatterData.maxScore - scatterData.minScore));
                    return (
                      <g key={t}>
                        <line x1="54" y1={y} x2="735" y2={y} stroke="var(--line-subtle)" strokeWidth="1" />
                        <text x="48" y={y + 4} textAnchor="end" fontSize="10" fill="var(--muted)" fontFamily="JetBrains Mono, monospace">
                          {sc}
                        </text>
                      </g>
                    );
                  })}

                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const x = 56 + t * 675;
                    const priceTick = Math.round(t * scatterData.maxP);
                    return (
                      <g key={t}>
                        <line x1={x} y1="16" x2={x} y2="225" stroke="var(--line-subtle)" strokeWidth="1" />
                        <text x={x} y="244" textAnchor="middle" fontSize="10" fill="var(--muted)" fontFamily="JetBrains Mono, monospace">
                          {formatMoney(priceTick, country)}
                        </text>
                      </g>
                    );
                  })}

                  {scatterData.pts.map((item) => {
                    const cx = 56 + ((item.priceLocal ?? 0) / scatterData.maxP) * 675;
                    const yVal = scatterData.getY(item);
                    const normY =
                      (yVal - scatterData.minScore) /
                      Math.max(1, scatterData.maxScore - scatterData.minScore);
                    const cy = 225 - Math.max(0, Math.min(1, normY)) * 200;
                    const isHov = hoveredDot === item.printer.slug;
                    const color = item.printer.technology === "Resin" ? "#8B5CF6" : "#FF5A00";
                    return (
                      <g
                        key={item.printer.slug}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredDot(item.printer.slug)}
                        onMouseLeave={() => setHoveredDot(null)}
                        onClick={() => setInspectedSlug(item.printer.slug)}
                      >
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isHov ? 8 : 5.5}
                          fill={color}
                          fillOpacity={isHov ? 1 : 0.78}
                          stroke="var(--surface)"
                          strokeWidth="1.5"
                        />
                        {isHov && (
                          <g>
                            <rect
                              x={Math.min(545, Math.max(58, cx - 80))}
                              y={Math.max(6, cy - 36)}
                              width="195"
                              height="26"
                              rx="4"
                              fill="var(--ink)"
                            />
                            <text
                              x={Math.min(545, Math.max(58, cx - 80)) + 8}
                              y={Math.max(6, cy - 36) + 16}
                              fontSize="10.5"
                              fontWeight="700"
                              fill="var(--bg)"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {item.printer.model.slice(0, 16)} · SPEC {item.printer.rawBenchmarkScore} · {formatMoney(item.priceLocal, country)}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}

                  <text x="395" y="264" textAnchor="middle" fontSize="10" fill="var(--muted)" fontFamily="JetBrains Mono, monospace">
                    PRICE IN {country.currency} ({country.name.toUpperCase()}) →
                  </text>
                </svg>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

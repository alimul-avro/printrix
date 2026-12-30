import React from "react";
import { ArrowRight, Award, Sparkles, X } from "lucide-react";
import { useApp } from "../context/AppContext";
import { AWARD_COLLECTIONS, PROJECT_IDEAS } from "@shared/projects";
import { resolveRegionalPrice } from "@shared/regions";
import { PrinterVisual } from "./PrinterVisual";

export const ProjectGalleryStrip: React.FC = () => {
  const {
    printers,
    brands,
    country,
    activeProjectId,
    applyProjectIdea,
    clearProjectIdea,
    patchFilters,
    selectGoal,
    setActiveTab,
    setInspectedSlug,
  } = useApp();

  const activeProject = PROJECT_IDEAS.find((p) => p.id === activeProjectId) ?? null;

  const estCost = (grams: number, tech: "FDM" | "Resin") => {
    const unitCost = tech === "Resin" ? country.resinLiterCost : country.filamentKgCost;
    const raw = (grams / 1000) * unitCost;
    if (country.currency === "BDT") return `${country.symbol}${Math.round(raw)}`;
    return `${country.symbol}${raw.toFixed(2)}`;
  };

  return (
    <div className="space-y-6">
      {/* 1. 12-Project Buyer Gallery */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--cyan)] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> VISUAL PROJECT FINDER
            </div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight mt-0.5">
              What do you actually want to print?
            </h2>
          </div>
          {activeProject && (
            <button
              type="button"
              onClick={clearProjectIdea}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--orange)] text-white text-xs font-bold shadow-sm hover:opacity-90"
            >
              <span>
                Showing picks for {activeProject.emoji} {activeProject.title}
              </span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
          {PROJECT_IDEAS.map((proj) => {
            const isSelected = activeProjectId === proj.id;
            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => (isSelected ? clearProjectIdea() : applyProjectIdea(proj))}
                className={`p-3 rounded-lg border text-left transition-all flex flex-col justify-between gap-1.5 ${
                  isSelected
                    ? "border-[var(--orange)] bg-[var(--orange-soft)] ring-2 ring-[var(--orange)]/25"
                    : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--cyan)] hover:-translate-y-0.5"
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="text-2xl leading-none" aria-hidden="true">
                    {proj.emoji}
                  </span>
                  <span
                    className={`font-mono-tech text-[9px] font-bold px-1.5 py-0.5 rounded ${
                      proj.tech === "Resin"
                        ? "bg-purple-500/15 text-purple-600 dark:text-purple-300"
                        : "bg-[var(--cyan-soft)] text-[var(--cyan)]"
                    }`}
                  >
                    {proj.tech}
                  </span>
                </div>
                <div>
                  <div className="font-bold text-xs text-[var(--ink)] leading-snug">{proj.title}</div>
                  <div className="text-[10.5px] text-[var(--muted)] leading-snug mt-0.5 line-clamp-2">{proj.subtitle}</div>
                </div>
                <div className="pt-1 border-t border-[var(--line-subtle)] flex items-center justify-between font-mono-tech text-[10px]">
                  <span className="text-[var(--ink-soft)] truncate">{proj.recommendedMaterial}</span>
                  <span className="font-bold text-[var(--green)] shrink-0">~{estCost(proj.estMaterialGrams, proj.tech)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. 8 Curated "Best Of 2026" Award Collections */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--orange)] flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" /> CURATED AWARD COLLECTIONS
            </div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight mt-0.5">
              Best 3D Printers of 2026 — By Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("brands")}
            className="text-xs font-bold text-[var(--cyan)] hover:underline inline-flex items-center gap-1"
          >
            See all {brands.length} Brand Rankings <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {AWARD_COLLECTIONS.map((col) => {
            const winners = printers.filter(col.matchFn).sort((a, b) => col.rankFn(b) - col.rankFn(a));
            const top = winners[0];
            if (!top) return null;
            const topPrice = resolveRegionalPrice(top, country);

            return (
              <div
                key={col.id}
                className="rounded-lg lab-panel p-3.5 flex flex-col justify-between gap-2.5 hover:border-[var(--orange)] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono-tech text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-[var(--orange-soft)] text-[var(--orange)]">
                      {col.badge} · {winners.length} MODELS
                    </span>
                    <h3 className="font-black text-sm mt-1">{col.title}</h3>
                    <p className="text-[11px] text-[var(--muted)] leading-snug mt-0.5">{col.tagline}</p>
                  </div>
                </div>

                {/* #1 Crowned Preview */}
                <button
                  type="button"
                  onClick={() => setInspectedSlug(top.slug)}
                  className="flex items-center gap-2.5 p-2 rounded-md border border-[var(--line-subtle)] bg-[var(--surface-2)]/70 hover:border-[var(--cyan)] text-left transition-colors"
                >
                  <div className="w-14 h-12 rounded bg-white border border-[var(--line-subtle)] overflow-hidden shrink-0">
                    <PrinterVisual printer={top} compact hideBadge className="w-full h-full border-0" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-mono-tech text-[9.5px] font-bold text-[var(--orange)]">#1 CROWNED</div>
                    <div className="font-bold text-xs truncate">
                      {top.brand} {top.model}
                    </div>
                    <div className="font-mono-tech text-[11px] font-bold text-[var(--ink-soft)]">
                      {topPrice.formatted} · Spec {top.rawBenchmarkScore}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const cfg = col.applyFilters(country);
                    selectGoal(cfg.goal);
                    patchFilters(cfg.patch);
                    setActiveTab("catalog");
                  }}
                  className="w-full py-1.5 px-2 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:bg-[var(--ink)] hover:text-[var(--bg)] text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors"
                >
                  View {col.title} <ArrowRight className="w-3 h-3 shrink-0" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

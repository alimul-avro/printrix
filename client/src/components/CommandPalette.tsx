import { IS_STATIC } from "../lib/env";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  Flame,
  Globe,
  Layers,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { PROJECT_IDEAS } from "@shared/projects";
import { resolveRegionalPrice } from "@shared/regions";
import type { RegionCode } from "@shared/types";

interface PaletteItem {
  id: string;
  group: "Printers" | "Projects" | "Glossary Terms" | "Regions & Actions";
  title: string;
  subtitle: string;
  badge?: string;
  onSelect: () => void;
}

export const CommandPalette: React.FC = () => {
  const {
    paletteOpen,
    setPaletteOpen,
    printers,
    glossary,
    countries,
    country,
    setRegion,
    setInspectedSlug,
    setActiveTab,
    applyProjectIdea,
    patchFilters,
    viewMode,
    setViewMode,
    theme,
    toggleTheme,
    setQuizOpen,
    setSyncOpen,
  } = useApp();

  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (paletteOpen) {
      setQuery("");
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [paletteOpen]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const out: PaletteItem[] = [];

    // 1. Printers (top matches)
    const matchedPrinters = printers
      .filter((p) => {
        if (!q) return true;
        return `${p.brand} ${p.model} ${p.technology} ${p.motion} ${p.materialsText} ${p.enclosure}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (!q) return b.rawBenchmarkScore - a.rawBenchmarkScore;
        const aExact = `${a.brand} ${a.model}`.toLowerCase().startsWith(q) ? 1 : 0;
        const bExact = `${b.brand} ${b.model}`.toLowerCase().startsWith(q) ? 1 : 0;
        return bExact - aExact || b.rawBenchmarkScore - a.rawBenchmarkScore;
      })
      .slice(0, q ? 8 : 5);

    for (const p of matchedPrinters) {
      const price = resolveRegionalPrice(p, country);
      out.push({
        id: `p:${p.slug}`,
        group: "Printers",
        title: `${p.brand} ${p.model}`,
        subtitle: `${p.technology} · ${price.formatted} · Spec ${p.rawBenchmarkScore}/100 · Value ${p.budgetScore}/100`,
        badge: p.deal?.tier === "all_time_low" ? "🔥 DEAL" : p.technology,
        onSelect: () => {
          setInspectedSlug(p.slug);
          setPaletteOpen(false);
        },
      });
    }

    // 2. Visual Projects
    const matchedProjects = PROJECT_IDEAS.filter(
      (pr) => !q || `${pr.title} ${pr.subtitle} ${pr.recommendedMaterial}`.toLowerCase().includes(q)
    ).slice(0, q ? 4 : 3);
    for (const pr of matchedProjects) {
      out.push({
        id: `proj:${pr.id}`,
        group: "Projects",
        title: `${pr.emoji} Print: ${pr.title}`,
        subtitle: `${pr.subtitle} · ${pr.recommendedMaterial}`,
        badge: pr.tech,
        onSelect: () => {
          applyProjectIdea(pr);
          setActiveTab("discover");
          setPaletteOpen(false);
        },
      });
    }

    // 3. Glossary terms
    if (q) {
      const matchedTerms = glossary
        .filter((g) => `${g.term} ${g.aliases.join(" ")} ${g.meaning}`.toLowerCase().includes(q))
        .slice(0, 4);
      for (const g of matchedTerms) {
        out.push({
          id: `term:${g.id}`,
          group: "Glossary Terms",
          title: g.term,
          subtitle: g.meaning,
          badge: g.verdict,
          onSelect: () => {
            setActiveTab("learn");
            setPaletteOpen(false);
          },
        });
      }
    }

    // 4. Quick actions & Regions
    const quickActions: PaletteItem[] = [
      {
        id: "act:deals",
        group: "Regions & Actions",
        title: "🔥 Open Today's Deals, Price Alerts & Filament Matrix",
        subtitle: "Biggest price drops, target price alerts, filament compatibility & Upgrade Advisor",
        badge: "DEALS",
        onSelect: () => {
          setActiveTab("deals");
          setPaletteOpen(false);
        },
      },
      {
        id: "act:garage",
        group: "Regions & Actions",
        title: "🛠️ Open My Garage, Spool Inventory & Service Quote Builder",
        subtitle: "Track your owned printers, maintenance countdowns, filament spools & customer quotes",
        badge: "GARAGE",
        onSelect: () => {
          setActiveTab("garage");
          setPaletteOpen(false);
        },
      },
      {
        id: "act:brands",
        group: "Regions & Actions",
        title: "Open Brand Showdown Leaderboard",
        subtitle: "Compare 30+ brands by Spec Score, Beginner Ease & Open-Source OS",
        badge: "TAB",
        onSelect: () => {
          setActiveTab("brands");
          setPaletteOpen(false);
        },
      },
      {
        id: "act:compare",
        group: "Regions & Actions",
        title: "Open Side-by-Side Compare & Speed Race",
        subtitle: "Pros & Cons Battle Cards + Live Print-Time Race + 5-Year TCO",
        badge: "TAB",
        onSelect: () => {
          setActiveTab("compare");
          setPaletteOpen(false);
        },
      },
      {
        id: "act:calc",
        group: "Regions & Actions",
        title: "Open Calculators & Print Farm ROI Planner",
        subtitle: "Filament cost, 3D Build Box fit test & wall-outlet circuit safety",
        badge: "TAB",
        onSelect: () => {
          setActiveTab("calculators");
          setPaletteOpen(false);
        },
      },
      {
        id: "act:quiz",
        group: "Regions & Actions",
        title: "Take the 60-Second Beginner Printer Quiz",
        subtitle: "Answer 5 plain-English questions for an instant personalized match",
        badge: "QUIZ",
        onSelect: () => {
          setQuizOpen(true);
          setPaletteOpen(false);
        },
      },
      {
        id: "act:mode",
        group: "Regions & Actions",
        title: `Switch to ${viewMode === "beginner" ? "PRO LAB Technical View" : "Beginner Plain-English View"}`,
        subtitle: "Toggle between real-life explanations and dense CAD hardware telemetry",
        badge: "VIEW",
        onSelect: () => {
          setViewMode(viewMode === "beginner" ? "pro" : "beginner");
          setPaletteOpen(false);
        },
      },
      {
        id: "act:theme",
        group: "Regions & Actions",
        title: `Switch to ${theme === "dark" ? "Alabaster Light Theme" : "Carbon Dark Theme"}`,
        subtitle: "Toggle Precision Lab light/dark appearance",
        badge: "THEME",
        onSelect: () => {
          toggleTheme();
          setPaletteOpen(false);
        },
      },
      ...(IS_STATIC
        ? []
        : [
      {
        id: "act:sync",
        group: "Regions & Actions" as const,
        title: "Open Live Database Auto-Updater",
        subtitle: "Check live FX rates, store prices, and new 3D printer releases",
        badge: "SYNC",
        onSelect: () => {
          setSyncOpen(true);
          setPaletteOpen(false);
        },
      },
          ]),
      ...countries.map((c) => ({
        id: `reg:${c.code}`,
        group: "Regions & Actions" as const,
        title: `Switch Store Country → ${c.flag} ${c.name} (${c.symbol} ${c.currency})`,
        subtitle: `${c.taxNote} · ${c.voltage}`,
        badge: c.currency,
        onSelect: () => {
          setRegion(c.code as RegionCode);
          setPaletteOpen(false);
        },
      })),
    ];

    const filteredActions = quickActions
      .filter((a) => !q || `${a.title} ${a.subtitle} ${a.badge ?? ""}`.toLowerCase().includes(q))
      .slice(0, q ? 6 : 5);

    out.push(...filteredActions);
    return out;
  }, [
    query,
    printers,
    glossary,
    countries,
    country,
    viewMode,
    theme,
    setInspectedSlug,
    setPaletteOpen,
    applyProjectIdea,
    setActiveTab,
    patchFilters,
    setQuizOpen,
    setViewMode,
    toggleTheme,
    setSyncOpen,
    setRegion,
  ]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!paletteOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && items[activeIdx]) {
      e.preventDefault();
      items[activeIdx].onSelect();
    }
  };

  let lastGroup = "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-black/60 backdrop-blur-xs no-print"
      onClick={() => setPaletteOpen(false)}
    >
      <div
        className="w-full max-w-2xl rounded-xl lab-panel shadow-2xl overflow-hidden border border-[var(--line)]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        role="dialog"
        aria-label="PRINTRIX Command Palette"
      >
        {/* Search Input */}
        <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-[var(--line)] bg-[var(--surface)]">
          <Search className="w-4 h-4 text-[var(--orange)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Jump to any of ${printers.length} printers, 110 glossary terms, projects, or 12 countries...`}
            className="flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          <kbd className="hidden sm:inline font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--line)] text-[var(--muted)]">
            ESC
          </kbd>
          <button
            type="button"
            onClick={() => setPaletteOpen(false)}
            aria-label="Close command palette"
            className="p-1 rounded hover:bg-[var(--surface-2)] text-[var(--muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-0.5 bg-[var(--surface)]">
          {items.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--muted)]">
              No printers, glossary terms, or actions matched "{query}".
            </div>
          ) : (
            items.map((item, idx) => {
              const showHeader = item.group !== lastGroup;
              lastGroup = item.group;
              const selected = idx === activeIdx;
              const GroupIcon =
                item.group === "Printers"
                  ? Layers
                  : item.group === "Projects"
                  ? Sparkles
                  : item.group === "Glossary Terms"
                  ? BookOpen
                  : Globe;

              return (
                <React.Fragment key={item.id}>
                  {showHeader && (
                    <div className="px-2.5 pt-2.5 pb-1 font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] flex items-center gap-1.5">
                      <GroupIcon className="w-3 h-3 text-[var(--cyan)]" />
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={item.onSelect}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                      selected ? "bg-[var(--orange-soft)] text-[var(--ink)]" : "hover:bg-[var(--surface-2)] text-[var(--ink)]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold truncate">{item.title}</div>
                      <div className="text-[11px] text-[var(--muted)] truncate">{item.subtitle}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.badge && (
                        <span className="font-mono-tech text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-soft)]">
                          {item.badge}
                        </span>
                      )}
                      {selected && <ArrowRight className="w-3.5 h-3.5 text-[var(--orange)]" />}
                    </div>
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        {/* Footer Hint */}
        <div className="px-4 py-2 border-t border-[var(--line-subtle)] bg-[var(--surface-2)] flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px] text-[var(--muted)]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>ESC Close</span>
          </div>
          <div className="flex items-center gap-2">
            <Flame className="w-3 h-3 text-[var(--orange)]" />
            <span>PRINTRIX Global Spotlight · {printers.length} models</span>
          </div>
        </div>
      </div>
    </div>
  );
};

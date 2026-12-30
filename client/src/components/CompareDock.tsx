import React from "react";
import {
  Award,
  BookOpen,
  Calculator,
  Compass,
  GitCompare,
  Grid,
  Trash2,
  X,
} from "lucide-react";
import { useApp, type AppTab } from "../context/AppContext";

export const CompareDock: React.FC = () => {
  const { compareSlugs, printers, toggleCompare, setCompareSlugs, activeTab, setActiveTab } = useApp();

  if (compareSlugs.length === 0 || activeTab === "compare") return null;

  const pinned = compareSlugs
    .map((s) => printers.find((p) => p.slug === s))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="compare-dock fixed bottom-16 md:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[min(920px,calc(100vw-20px))] rounded-lg bg-[var(--dock-bg)] text-[var(--dock-ink)] border border-[var(--orange)]/60 shadow-2xl px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 no-print">
      <div className="flex items-center gap-2 flex-wrap min-w-0">
        <span className="font-mono-tech text-[11px] font-extrabold text-[var(--orange)] tracking-wider shrink-0">
          COMPARE DOCK [{pinned.length}/4]
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          {pinned.map((p) => (
            <span
              key={p.slug}
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-white/10 border border-white/10 text-[11px] font-semibold"
            >
              <span className="truncate max-w-[115px] sm:max-w-[150px]">
                {p.brand} {p.model}
              </span>
              <button
                type="button"
                onClick={() => toggleCompare(p.slug)}
                aria-label={`Remove ${p.model} from compare`}
                className="text-white/60 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 ml-auto">
        <button
          type="button"
          onClick={() => setCompareSlugs([])}
          title="Clear compare dock"
          className="p-1.5 rounded bg-white/10 hover:bg-white/20 text-white/75"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("compare")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[var(--orange)] hover:opacity-90 text-white font-mono-tech text-[11px] font-extrabold"
        >
          <GitCompare className="w-3.5 h-3.5" />
          OPEN DIFF MATRIX →
        </button>
      </div>
    </div>
  );
};

const MOBILE_ITEMS: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "discover", label: "Picks", icon: Compass },
  { id: "catalog", label: "All", icon: Grid },
  { id: "compare", label: "Compare", icon: GitCompare },
  { id: "brands", label: "Brands", icon: Award },
  { id: "calculators", label: "Tools", icon: Calculator },
  { id: "learn", label: "101", icon: BookOpen },
];

export const MobileBottomNav: React.FC = () => {
  const { activeTab, setActiveTab, compareSlugs } = useApp();

  return (
    <nav
      className="mobile-bottom-nav md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--surface)]/95 backdrop-blur border-t border-[var(--line)] grid grid-cols-6 no-print"
      aria-label="Mobile navigation"
    >
      {MOBILE_ITEMS.map(({ id, label, icon: Icon }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`relative flex flex-col items-center justify-center py-2 text-[10px] font-bold transition-colors ${
              active ? "text-[var(--orange)]" : "text-[var(--muted)]"
            }`}
          >
            <Icon className="w-4 h-4 mb-0.5" />
            <span>{label}</span>
            {id === "compare" && compareSlugs.length > 0 && (
              <span className="absolute top-1 right-2.5 px-1 rounded-full bg-[var(--orange)] text-white font-mono-tech text-[9px] leading-tight">
                {compareSlugs.length}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};

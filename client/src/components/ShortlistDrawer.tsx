import React from "react";
import { GitCompare, Star, Trash2, X } from "lucide-react";
import { useApp } from "../context/AppContext";
import { resolveRegionalPrice } from "@shared/regions";

export const ShortlistDrawer: React.FC = () => {
  const {
    shortlistOpen,
    setShortlistOpen,
    shortlist,
    printers,
    country,
    toggleShortlist,
    setInspectedSlug,
    setCompareSlugs,
    setActiveTab,
    savedComparisons,
    deleteSavedComparison,
  } = useApp();

  if (!shortlistOpen) return null;

  const items = shortlist
    .map((s) => ({
      item: s,
      printer: printers.find((p) => p.slug === s.printerSlug),
    }))
    .filter((x): x is { item: typeof shortlist[0]; printer: NonNullable<typeof x.printer> } => Boolean(x.printer));

  const compareShortlist = () => {
    const slugs = items.slice(0, 4).map((x) => x.printer.slug);
    if (slugs.length > 0) {
      setCompareSlugs(slugs);
      setShortlistOpen(false);
      setActiveTab("compare");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print" role="dialog" aria-label="Saved shortlist">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setShortlistOpen(false)} />
      <div className="relative z-10 w-full max-w-md h-full bg-[var(--surface)] border-l border-[var(--line)] shadow-2xl flex flex-col text-xs">
        <div className="px-4 py-3.5 border-b border-[var(--line)] flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono-tech text-xs font-extrabold">
            <Star className="w-4 h-4 text-[var(--amber)] fill-[var(--amber)]" />
            YOUR SHORTLIST ({items.length})
          </div>
          <button type="button" onClick={() => setShortlistOpen(false)} className="p-1.5 rounded border border-[var(--line)]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {items.length === 0 ? (
            <div className="p-6 text-center rounded-lg border border-dashed border-[var(--line)] text-[var(--muted)]">
              Tap the ★ star icon on any printer card to save it here with your personal notes.
            </div>
          ) : (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={compareShortlist}
                className="w-full py-2 px-3 rounded bg-[var(--orange)] text-white font-mono-tech font-bold inline-flex items-center justify-center gap-1.5"
              >
                <GitCompare className="w-3.5 h-3.5" />
                COMPARE MY SHORTLIST ({Math.min(4, items.length)}/4) →
              </button>

              {items.map(({ item, printer }) => {
                const pr = resolveRegionalPrice(printer, country);
                return (
                  <div key={printer.slug} className="p-3 rounded-lg border border-[var(--line)] bg-[var(--bg)] space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShortlistOpen(false);
                          setInspectedSlug(printer.slug);
                        }}
                        className="text-left font-extrabold text-sm hover:text-[var(--orange)]"
                      >
                        {printer.brand} {printer.model}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleShortlist(printer.slug)}
                        className="text-[var(--muted)] hover:text-[var(--red)] p-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="font-mono-tech text-[11px] text-[var(--muted)]">
                      {pr.formatted} · {printer.technology} · {pr.badgeText}
                    </div>
                    {item.note && (
                      <div className="p-2 rounded bg-[var(--surface-2)] text-[11px] text-[var(--ink-soft)] italic">
                        "{item.note}"
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Saved Comparisons section */}
          <div className="space-y-2 pt-3 border-t border-[var(--line-subtle)]">
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--muted)]">
              SAVED COMPARISON SETS ({savedComparisons.length})
            </div>
            {savedComparisons.length === 0 ? (
              <p className="text-[11px] text-[var(--muted)]">Save named comparisons from the Compare tab to reopen anytime.</p>
            ) : (
              savedComparisons.map((sc) => (
                <div
                  key={sc.id}
                  className="p-2.5 rounded border border-[var(--line)] bg-[var(--bg)] flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setCompareSlugs(sc.slugs);
                      setShortlistOpen(false);
                      setActiveTab("compare");
                    }}
                    className="text-left font-bold hover:text-[var(--orange)]"
                  >
                    {sc.name}
                    <span className="block font-mono-tech text-[10px] text-[var(--muted)]">
                      {sc.slugs.length} printers · {sc.regionCode}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSavedComparison(sc.id)}
                    className="text-[var(--muted)] hover:text-[var(--red)] p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

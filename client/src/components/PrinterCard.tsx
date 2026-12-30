import React from "react";
import {
  Award,
  Check,
  Crown,
  ExternalLink,
  GitCompare,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Volume2,
} from "lucide-react";
import type { Printer } from "@shared/types";
import { useApp } from "../context/AppContext";
import { resolveRegionalPrice } from "@shared/regions";
import { computeRealLife, formatTemp, formatVolumeDims } from "@shared/realLife";
import { computeProsCons } from "@shared/prosCons";
import { PrinterVisual } from "./PrinterVisual";
import { TermText } from "./TermText";

interface Props {
  printer: Printer;
  matchScore: number;
  rank?: number;
}

export const PrinterCard: React.FC<Props> = ({ printer, matchScore, rank }) => {
  const {
    viewMode,
    country,
    units,
    density,
    compareSlugs,
    toggleCompare,
    shortlistMap,
    toggleShortlist,
    setInspectedSlug,
    inspectedSlug,
    rawKingSlug,
    budgetKingSlug,
  } = useApp();

  const price = resolveRegionalPrice(printer, country);
  const rl = computeRealLife(printer, units);
  const { pros, cons } = computeProsCons(printer, country);
  const isCompared = compareSlugs.includes(printer.slug);
  const isStarred = shortlistMap.has(printer.slug);
  const isSelected = inspectedSlug === printer.slug;
  const isRawKing = rawKingSlug === printer.slug;
  const isBudgetKing = budgetKingSlug === printer.slug;

  return (
    <article
      className={`lab-panel rounded-lg p-3.5 flex flex-col justify-between gap-3 transition-all hover:border-[var(--ink)]/50 hover:shadow-md ${
        isSelected ? "ring-2 ring-[var(--orange)] border-[var(--orange)]" : ""
      }`}
    >
      <div className="space-y-3">
        {/* Top Meta Row */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 flex-wrap min-w-0">
            {rank != null && (
              <span className="font-mono-tech text-[10.5px] font-extrabold px-1.5 py-0.5 rounded bg-[var(--orange)] text-white">
                #{rank}
              </span>
            )}
            <span
              className="font-mono-tech text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--line)]"
              title="Personalized fit for your chosen goal"
            >
              FIT <span className="text-[var(--orange)]">{matchScore.toFixed(1)}</span>
            </span>
            <span
              className="font-mono-tech text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-[var(--ink)] text-[var(--bg)]"
              title="Hardware Spec Score (0–100) — ignores price & regional availability"
            >
              SPEC {printer.rawBenchmarkScore.toFixed(1)}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => toggleShortlist(printer.slug)}
              aria-label={isStarred ? "Remove from shortlist" : "Save to shortlist"}
              className={`p-1.5 rounded border transition-colors ${
                isStarred
                  ? "border-[var(--amber)] bg-[var(--amber-soft)] text-[var(--amber)]"
                  : "border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${isStarred ? "fill-current" : ""}`} />
            </button>
            <button
              type="button"
              onClick={() => toggleCompare(printer.slug)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded border font-mono-tech text-[10px] font-bold transition-colors ${
                isCompared
                  ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]"
                  : "bg-[var(--bg)] border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--orange)]"
              }`}
            >
              {isCompared ? <Check className="w-3 h-3" /> : <GitCompare className="w-3 h-3" />}
              {isCompared ? "PINNED" : "COMPARE"}
            </button>
          </div>
        </div>

        {/* Crown Medal & Hot Deal Ribbon */}
        {(isRawKing || isBudgetKing || printer.deal?.tier === "all_time_low" || printer.deal?.tier === "below_avg") && (
          <div className="flex flex-wrap gap-1.5">
            {isRawKing && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--orange-soft)] text-[var(--orange)] font-mono-tech text-[10px] font-extrabold">
                <Crown className="w-3 h-3" /> #1 SPEC SCORE
              </span>
            )}
            {isBudgetKing && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--green-soft)] text-[var(--green)] font-mono-tech text-[10px] font-extrabold">
                <Award className="w-3 h-3" /> #1 BEST BUDGET CHAMPION
              </span>
            )}
            {printer.deal?.tier === "all_time_low" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--red-soft)] text-[var(--red)] font-mono-tech text-[10px] font-extrabold">
                {printer.deal.label}
              </span>
            )}
            {printer.deal?.tier === "below_avg" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--cyan-soft)] text-[var(--cyan)] font-mono-tech text-[10px] font-extrabold">
                {printer.deal.label}
              </span>
            )}
          </div>
        )}

        {/* Visual */}
        <div onClick={() => setInspectedSlug(printer.slug)} className="cursor-pointer">
          <PrinterVisual printer={printer} />
        </div>

        {/* Name + Regional Price */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--muted)]">
              {printer.brand} · {printer.released ?? "New"}
              {printer.isUpcoming ? ` · ${printer.status}` : ""}
            </div>
            <button
              type="button"
              onClick={() => setInspectedSlug(printer.slug)}
              className="text-left font-extrabold text-base leading-tight hover:text-[var(--orange)] transition-colors truncate block max-w-full"
            >
              {printer.model}
            </button>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono-tech text-base font-extrabold text-[var(--ink)] leading-tight">
              {price.formatted}
            </div>
            <div className="font-mono-tech text-[10px] text-[var(--muted)]">
              {country.code !== "US" && printer.priceUsd != null ? `${price.usdFormatted} USD` : price.badgeText}
            </div>
          </div>
        </div>

        {/* Regional Stock Pill + First-Day Starter Cost */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono-tech">
          <span
            className={`px-1.5 py-0.5 rounded font-bold ${
              price.isVerifiedLocal
                ? "bg-[var(--green-soft)] text-[var(--green)]"
                : "bg-[var(--amber-soft)] text-[var(--amber)]"
            }`}
          >
            {country.code === "GLOBAL" ? "GLB" : country.code} · {price.badgeText}
          </span>
          <span className="px-1.5 py-0.5 rounded bg-[var(--surface-2)] text-[var(--muted)]" title={price.starterItemsSummary}>
            Day-1 est: {price.starterTotalFormatted}
          </span>
          {printer.reviewCount != null && printer.reviewCount > 0 && printer.ratingAvg != null && (
            <span className="px-1.5 py-0.5 rounded bg-[var(--amber-soft)] text-[var(--amber)] font-bold">
              ★ {printer.ratingAvg.toFixed(1)} ({printer.reviewCount})
            </span>
          )}
        </div>

        {/* MODE-SPECIFIC BODY */}
        {density === "compact" ? (
          <div className="space-y-1.5 text-[11px] text-[var(--ink-soft)] pt-1 border-t border-[var(--line-subtle)]">
            <div className="font-mono-tech text-[10.5px] text-[var(--muted)] truncate">
              {formatVolumeDims(printer, units).split("(")[0]} · {printer.enclosure} · {printer.multiMaterialBool ? "Multi-Color" : "Single"}
            </div>
            <div className="line-clamp-2">{pros[0] || printer.note}</div>
          </div>
        ) : viewMode === "beginner" ? (
          <div className="space-y-2.5 text-xs">
            {/* Everyday Jobs pills */}
            <div className="flex flex-wrap gap-1">
              {rl.jobs.map((job) => (
                <span
                  key={job}
                  className="px-2 py-0.5 rounded bg-[var(--cyan-soft)] text-[var(--ink)] font-semibold text-[11px]"
                >
                  {job}
                </span>
              ))}
            </div>

            {/* Plain-English Real-Life Facts */}
            <div className="rounded bg-[var(--surface-2)] border border-[var(--line-subtle)] p-2.5 space-y-1.5 text-[11.5px]">
              <div>
                <span className="font-bold text-[var(--muted)]">Can make: </span>
                <span className="text-[var(--ink)]">{rl.canMake}</span>
              </div>
              <div>
                <span className="font-bold text-[var(--muted)]">First day: </span>
                <TermText text={rl.firstDay} className="text-[var(--ink)]" />
              </div>
              <div>
                <span className="font-bold text-[var(--muted)]">Materials: </span>
                <TermText text={rl.strongPlastic} className="text-[var(--ink)]" />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {rl.roomSafety.bedroomSafe ? (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--green-soft)] text-[var(--green)] text-[10px] font-bold">
                    <Volume2 className="w-3 h-3" /> Quiet / Room OK
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--amber-soft)] text-[var(--amber)] text-[10px] font-bold">
                    <ShieldAlert className="w-3 h-3" /> {printer.technology === "Resin" ? "Needs Vent / Garage" : "Noticeable Noise"}
                  </span>
                )}
                {rl.roomSafety.kidPetSafe && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--green-soft)] text-[var(--green)] text-[10px] font-bold">
                    <ShieldCheck className="w-3 h-3" /> Kid/Pet Enclosed
                  </span>
                )}
                {printer.multiMaterialBool && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--orange-soft)] text-[var(--orange)] text-[10px] font-bold">
                    <Sparkles className="w-3 h-3" /> Multi-Color
                  </span>
                )}
              </div>
            </div>

            {/* Concise Pros & Cons */}
            <div className="space-y-1 text-[11.5px]">
              {pros.slice(0, 2).map((pro, i) => (
                <div key={i} className="flex gap-1.5 text-[var(--green)]">
                  <span className="font-bold shrink-0">✓</span>
                  <TermText text={pro} className="text-[var(--ink-soft)]" />
                </div>
              ))}
              {cons.slice(0, 2).map((con, i) => (
                <div key={i} className="flex gap-1.5 text-[var(--red)]">
                  <span className="font-bold shrink-0">✕</span>
                  <TermText text={con} className="text-[var(--ink-soft)]" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* PRO LAB CAD TELEMETRY BODY */
          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-2 gap-1.5 font-mono-tech text-[10.5px] py-2 border-y border-[var(--line-subtle)]">
              <div>
                <div className="text-[var(--muted)]">BUILD VOL</div>
                <div className="font-bold text-[var(--ink)] truncate">{formatVolumeDims(printer, units).split("(")[0]}</div>
              </div>
              <div>
                <div className="text-[var(--muted)]">{printer.technology === "Resin" ? "XY RES / SPEED" : "SPEED / ACCEL"}</div>
                <div className="font-bold text-[var(--ink)]">
                  {printer.technology === "Resin"
                    ? `${printer.xyResolutionUm ?? "?"}µm · ${printer.maxSpeed ?? "?"}mm/h`
                    : `${printer.maxSpeed ?? "?"}mm/s · ${printer.maxAccel ? `${Math.round(printer.maxAccel / 1000)}k` : "?"}`}
                </div>
              </div>
              <div>
                <div className="text-[var(--muted)]">{printer.technology === "Resin" ? "VAT HEATER" : "HOTEND / BED"}</div>
                <div className="font-bold text-[var(--ink)]">
                  {printer.technology === "Resin"
                    ? printer.heatedChamber
                      ? `Active ${formatTemp(printer.chamberTempC, units).split("(")[0]}`
                      : "Ambient"
                    : `${formatTemp(printer.hotendMax, units).split("(")[0]} / ${formatTemp(printer.bedMax, units).split("(")[0]}`}
                </div>
              </div>
              <div>
                <div className="text-[var(--muted)]">MOTION / OS</div>
                <div className="font-bold text-[var(--ink)] truncate">
                  {printer.motion.split(" ")[0]} · {printer.firmware.split(" ")[0] || "OS"}
                </div>
              </div>
            </div>

            {/* Materials & Hardware Chips */}
            <div className="flex flex-wrap gap-1 font-mono-tech text-[10px]">
              {printer.materials.slice(0, 6).map((m) => (
                <span key={m} className="px-1.5 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink-soft)]">
                  {m}
                </span>
              ))}
              {printer.heatedChamber && (
                <span className="px-1.5 py-0.5 rounded bg-[var(--orange-soft)] text-[var(--orange)] font-bold">
                  CHAMBER {printer.chamberTempC ?? 60}°C
                </span>
              )}
              {printer.hardenedNozzle && (
                <span className="px-1.5 py-0.5 rounded bg-[var(--cyan-soft)] text-[var(--cyan)] font-bold">
                  HARDENED
                </span>
              )}
            </div>

            <p className="text-[11px] text-[var(--ink-soft)] line-clamp-2">
              <TermText text={pros[0] || printer.note} />
            </p>
          </div>
        )}
      </div>

      {/* Card Footer CTAs */}
      <div className="pt-2 border-t border-[var(--line-subtle)] flex items-center gap-2">
        <button
          type="button"
          onClick={() => setInspectedSlug(printer.slug)}
          className="flex-1 py-2 px-2.5 rounded bg-[var(--ink)] text-[var(--bg)] hover:opacity-90 font-bold text-xs transition-opacity"
        >
          {viewMode === "pro" ? "INSPECT SPECS →" : "Full Details →"}
        </button>
        <a
          href={price.primaryUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--orange)] text-xs font-bold text-[var(--ink)]"
          title={`Check price at ${price.primaryRetailer || "store"}`}
        >
          <span>Shop</span>
          <ExternalLink className="w-3 h-3 text-[var(--orange)]" />
        </a>
      </div>
    </article>
  );
};

import React from "react";
import { Award, Crown, ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import { useApp } from "../context/AppContext";

export const MethodologyModal: React.FC = () => {
  const { methodologyOpen, setMethodologyOpen } = useApp();
  if (!methodologyOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print" role="dialog" aria-label="PRINTRIX How scores work">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setMethodologyOpen(false)} />

      <div className="relative z-10 w-full max-w-2xl max-h-[88vh] rounded-xl lab-panel shadow-2xl flex flex-col overflow-hidden text-xs">
        <div className="px-5 py-3.5 border-b border-[var(--line)] bg-[var(--surface-2)] flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono-tech font-extrabold text-xs">
            <ShieldCheck className="w-4 h-4 text-[var(--green)]" />
            HOW PRINTRIX SCORES &amp; WORK
          </div>
          <button
            type="button"
            onClick={() => setMethodologyOpen(false)}
            aria-label="Close methodology modal"
            className="p-1 text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 leading-relaxed">
          <p className="text-[var(--ink-soft)]">
            PRINTRIX separates <b>three completely distinct questions</b> so a $200 beginner printer never gets unfairly buried by a $10,000 factory titan — and a flagship machine never loses its hardware crown just because it costs more.
          </p>

          <div className="p-4 rounded-lg border border-[var(--orange)]/40 bg-[var(--orange-soft)]/40 space-y-2">
            <div className="font-extrabold text-sm flex items-center gap-1.5 text-[var(--orange)]">
              <Crown className="w-4 h-4" /> 1. Hardware Spec Score (0–100) — Ignores Price &amp; Availability
            </div>
            <p className="text-[var(--ink)]">
              Worked out from the published specs, not from lab tests, with <b>0% weight on price, 0% on regional stock, and 0% on desk size</b>:
            </p>
            <ul className="space-y-1 font-mono-tech text-[11px] text-[var(--ink-soft)]">
              <li>• <b>26% Precision &amp; Optical Quality</b> — print quality, XY µm resolution (Resin), load-cell/AI sensing</li>
              <li>• <b>24% Speed, Accel &amp; Volumetric Flow</b> — mm/s, mm/s², mm³/s melt rate (or mm/hr + tilting vat)</li>
              <li>• <b>22% Thermal &amp; Material Envelope</b> — hotend °C, active heated chamber, hardened nozzle, ABS/PA/PC/CF</li>
              <li>• <b>16% Mechanics &amp; Reliability</b> — Toolchanger/IDEX/CoreXY/LFD kinematics, reliability, auto-leveling</li>
              <li>• <b>12% Build Volume &amp; Multi-Material</b> — build litres + zero-waste toolchanger/IDEX/multi-color capability</li>
            </ul>
          </div>

          <div className="p-4 rounded-lg border border-[var(--green)]/40 bg-[var(--green-soft)]/40 space-y-2">
            <div className="font-extrabold text-sm flex items-center gap-1.5 text-[var(--green)]">
              <Award className="w-4 h-4" /> 2. Best Budget Champion (0–100)
            </div>
            <p className="text-[var(--ink)]">
              Combines <b>34% Spec Score + 28% Value-for-Money + 20% Reliability + 18% Beginner Ease</b>, scaled cleanly toward accessible sub-$500 mainstream machines so buyers on a real-world budget immediately find the highest performance per dollar.
            </p>
          </div>

          <div className="p-4 rounded-lg border border-[var(--cyan)]/40 bg-[var(--cyan-soft)]/40 space-y-2">
            <div className="font-extrabold text-sm flex items-center gap-1.5 text-[var(--cyan)]">
              <SlidersHorizontal className="w-4 h-4" /> 3. Personalized FIT Score (0–100)
            </div>
            <p className="text-[var(--ink)]">
              Adapts live to YOUR goal (e.g. <i>First Printer</i>, <i>Miniatures</i>, <i>Big Cosplay Helmets</i>, <i>Quiet Bedroom</i>, <i>Open-Source DIY</i>), your selected country's support network, and all 12 custom equalizer sliders in Pro Lab mode.
            </p>
          </div>

          <div className="p-3.5 rounded-lg lab-subpanel text-[11px] text-[var(--muted)]">
            <b>No paid rankings:</b> No manufacturer can pay to boost a Spec Score, Budget Champion, or Fit Score. Quality, reliability and ease ratings are editorial estimates. Prices were recorded in December 2026, so check the final price, tax and shipping on the store page.
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Sparkles, X } from "lucide-react";
import { useApp } from "../context/AppContext";
import { GOALS } from "@shared/scoring";

export const QuizModal: React.FC = () => {
  const { quizOpen, setQuizOpen, selectGoal, patchFilters, setActiveTab, country, showToast } = useApp();
  const [step, setStep] = useState(0);
  const [goalId, setGoalId] = useState("all_round");
  const [room, setRoom] = useState<"any" | "bedroom" | "living" | "garage">("any");
  const [handsOn, setHandsOn] = useState<"any" | "plugplay" | "tinker">("plugplay");
  const [multi, setMulti] = useState<"any" | "yes">("any");

  if (!quizOpen) return null;

  const finish = () => {
    const goalObj = GOALS.find((g) => g.id === goalId);
    const resinBlockedByBedroom = goalId === "miniatures" && room === "bedroom";
    selectGoal(goalId);
    patchFilters({
      brand: "all",
      material: "all",
      maxPriceLocal: null,
      hotDealsOnly: false,
      search: "",
      roomPlace: room,
      handsOn,
      multiColor: resinBlockedByBedroom ? multi : goalId === "miniatures" && room !== "bedroom" ? "any" : multi,
      technology:
        goalId === "miniatures" && room !== "bedroom"
          ? "Resin"
          : resinBlockedByBedroom || goalObj?.recommendedTech === "FDM"
          ? "FDM"
          : "all",
    });
    setQuizOpen(false);
    setActiveTab("discover");
    setStep(0);
    showToast(
      resinBlockedByBedroom
        ? "Bedroom safe: switched miniatures match to quiet Filament FDM (pair with a 0.2mm nozzle!)"
        : "Personalized PRINTRIX matches ready!"
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print" role="dialog" aria-label="60-second beginner matchmaker">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setQuizOpen(false)} />

      <div className="relative z-10 w-full max-w-xl rounded-xl lab-panel shadow-2xl overflow-hidden text-xs">
        <div className="px-5 py-3.5 border-b border-[var(--line)] flex items-center justify-between bg-[var(--surface-2)]">
          <div className="flex items-center gap-2 font-mono-tech text-[11px] font-extrabold text-[var(--orange)]">
            <Sparkles className="w-4 h-4" />
            60-SECOND MATCHMAKER · STEP {step + 1} / 4
          </div>
          <button type="button" onClick={() => setQuizOpen(false)} className="p-1 text-[var(--muted)] hover:text-[var(--ink)]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="h-1 bg-[var(--surface-2)]">
          <div className="h-full bg-[var(--orange)] transition-all duration-200" style={{ width: `${((step + 1) / 4) * 100}%` }} />
        </div>

        <div className="p-5 space-y-4">
          {step === 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-black">1. What are you most excited to make?</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {GOALS.slice(0, 8).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGoalId(g.id)}
                    className={`text-left p-3 rounded-lg border transition-all ${
                      goalId === g.id
                        ? "border-[var(--orange)] bg-[var(--orange-soft)]"
                        : "border-[var(--line)] bg-[var(--bg)] hover:border-[var(--ink)]"
                    }`}
                  >
                    <div className="font-extrabold text-xs">{g.shortLabel}</div>
                    <div className="text-[11px] text-[var(--muted)] mt-0.5">{g.description}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <h2 className="text-lg font-black">2. Where will the printer live?</h2>
              <p className="text-[var(--muted)]">This protects you from putting a loud machine or smelly resin vat in a bedroom!</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    ["bedroom", "Bedroom / Study Desk", "Needs quiet (≤50 dB) & clean low-odor PLA/PETG."],
                    ["living", "Living Room / Home Office", "Enclosed or tidy Filament printers — no toxic liquid resin."],
                    ["garage", "Garage / Workshop / Vent", "Open to anything: Resin MSLA, ABS/ASA, loud fast beasts!"],
                    ["any", "Not sure yet — show all", "Keep all options visible and show safety warnings clearly."],
                  ] as const
                ).map(([val, title, desc]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setRoom(val)}
                    className={`text-left p-3.5 rounded-lg border ${
                      room === val
                        ? "border-[var(--orange)] bg-[var(--orange-soft)]"
                        : "border-[var(--line)] bg-[var(--bg)]"
                    }`}
                  >
                    <div className="font-extrabold">{title}</div>
                    <div className="text-[11px] text-[var(--muted)] mt-0.5">{desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <h2 className="text-lg font-black">3. How hands-on do you want day one to feel?</h2>
              <div className="space-y-2">
                {(
                  [
                    ["plugplay", "Plug & Play (Recommended for Beginners)", "Unbox, auto-calibrate, and print cleanly the very first hour."],
                    ["any", "A Little Setup Is Fine", "Open to all great printers even if they take 30–60 min of setup."],
                    ["tinker", "Open-Source & DIY Repairable", "Prioritize Klipper, off-the-shelf spare parts, and zero cloud lock-in."],
                  ] as const
                ).map(([val, title, desc]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setHandsOn(val)}
                    className={`w-full text-left p-3.5 rounded-lg border ${
                      handsOn === val
                        ? "border-[var(--orange)] bg-[var(--orange-soft)]"
                        : "border-[var(--line)] bg-[var(--bg)]"
                    }`}
                  >
                    <div className="font-extrabold">{title}</div>
                    <div className="text-[11px] text-[var(--muted)] mt-0.5">{desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <h2 className="text-lg font-black">4. Do you want automatic multi-color prints?</h2>
              <p className="text-[var(--muted)]">
                Prices will display in {country.flag} {country.name} ({country.currency}). You can switch countries anytime!
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setMulti("any")}
                  className={`text-left p-4 rounded-lg border ${
                    multi === "any" ? "border-[var(--orange)] bg-[var(--orange-soft)]" : "border-[var(--line)] bg-[var(--bg)]"
                  }`}
                >
                  <div className="font-extrabold">Single color is fine (Lower cost)</div>
                  <div className="text-[11px] text-[var(--muted)] mt-1">Simpler, faster, zero purge waste — you can still swap spools manually.</div>
                </button>
                <button
                  type="button"
                  onClick={() => setMulti("yes")}
                  className={`text-left p-4 rounded-lg border ${
                    multi === "yes" ? "border-[var(--orange)] bg-[var(--orange-soft)]" : "border-[var(--line)] bg-[var(--bg)]"
                  }`}
                >
                  <div className="font-extrabold">Yes! Multi-color prints 🎨</div>
                  <div className="text-[11px] text-[var(--muted)] mt-1">Show AMS / CFS / ACE / Toolchanger models ready for colorful toys &amp; signs.</div>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[var(--line)] flex items-center justify-between bg-[var(--surface-2)]">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] disabled:opacity-40 font-bold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-1 px-4 py-1.5 rounded bg-[var(--orange)] text-white font-bold"
            >
              Next <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={finish}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-[var(--green)] text-white font-bold"
            >
              <Check className="w-3.5 h-3.5" /> Show My Top Matches
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

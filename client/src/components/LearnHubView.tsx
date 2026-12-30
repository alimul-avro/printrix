import React, { useMemo, useRef, useState } from "react";
import { AlertTriangle, BookOpen, CheckCircle2, ExternalLink, GraduationCap, Lightbulb, Search, ShieldAlert, Sparkles, Stethoscope, Volume2, VolumeX, Wrench } from "lucide-react";
import { useApp } from "../context/AppContext";
import { MATERIAL_GUIDE } from "@shared/glossary";
import { FREE_MODEL_SITES, PRINT_DOCTOR_ITEMS } from "@shared/projects";
import { ACADEMY_WEEKS, FILAMENT_DRYING_TABLE, READINESS_QUIZ } from "@shared/v6Tools";
import { formatMoney } from "@shared/regions";

export const LearnHubView: React.FC = () => {
  const { glossary, country, patchFilters, setActiveTab } = useApp();
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [verdictFilter, setVerdictFilter] = useState("all");
  const [matTech, setMatTech] = useState<"all" | "FDM" | "Resin">("all");
  const [doctorId, setDoctorId] = useState(PRINT_DOCTOR_ITEMS[0].id);
  const [nozzleIdx, setNozzleIdx] = useState(1); // 0=0.2mm, 1=0.4mm, 2=0.6mm, 3=0.8mm, 4=Resin 22um
  const [squishVal, setSquishVal] = useState(50); // 0=too high, 50=perfect, 100=too close
  const [playingDb, setPlayingDb] = useState<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [academyDone, setAcademyDone] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem("printrix_academy_v6") || "{}");
    } catch {
      return {};
    }
  });

  const toggleAcademyTask = (key: string) => {
    setAcademyDone((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem("printrix_academy_v6", JSON.stringify(next));
      return next;
    });
  };

  const stopNoiseDemo = () => {
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setPlayingDb(null);
  };

  const playNoiseDemo = (db: number) => {
    stopNoiseDemo();
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx: AudioContext = new Ctx();
      audioCtxRef.current = ctx;
      // Synthesize filtered pink-like cooling fan hum + subtle stepper tone scaled by relative dB
      const bufSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.02) * 0.35;
      }
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = db <= 44 ? 320 : db <= 52 ? 580 : 980;
      filter.Q.value = 0.8;

      const gain = ctx.createGain();
      gain.gain.value = db <= 44 ? 0.08 : db <= 52 ? 0.24 : 0.62;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      setPlayingDb(db);
      setTimeout(() => {
        if (audioCtxRef.current === ctx) stopNoiseDemo();
      }, 3500);
    } catch {
      setPlayingDb(null);
    }
  };

  const activeSymptom = PRINT_DOCTOR_ITEMS.find((d) => d.id === doctorId) ?? PRINT_DOCTOR_ITEMS[0];

  const NOZZLE_MODES = [
    { label: "0.2 mm FDM Fine", layerMm: 0.08, speedX: 0.35, smoothness: 88, use: "Miniatures, tiny text, jewelry prototypes (slower!)" },
    { label: "0.4 mm FDM Standard", layerMm: 0.2, speedX: 1.0, smoothness: 66, use: "Best everyday default — toys, organizers, helmets & brackets" },
    { label: "0.6 mm FDM Fast/CF", layerMm: 0.3, speedX: 1.9, smoothness: 46, use: "2× faster strong cosplay helmets & clog-free Carbon Fiber!" },
    { label: "0.8 mm FDM Draft", layerMm: 0.42, speedX: 3.1, smoothness: 30, use: "Ultra-fast giant planters, vases & workshop bins" },
    { label: "22 µm MSLA Resin", layerMm: 0.03, speedX: 1.2, smoothness: 99, use: "Movie-smooth D&D minis & statues with invisible layer lines" },
  ];
  const activeNozzle = NOZZLE_MODES[nozzleIdx] ?? NOZZLE_MODES[1];

  const groups = useMemo(() => Array.from(new Set(glossary.map((g) => g.group))).sort(), [glossary]);

  const filteredTerms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return glossary.filter((t) => {
      if (groupFilter !== "all" && t.group !== groupFilter) return false;
      if (verdictFilter !== "all" && t.verdict !== verdictFilter) return false;
      if (!q) return true;
      return `${t.term} ${t.meaning} ${t.realLifeExample} ${t.whyItMatters} ${t.aliases.join(" ")}`
        .toLowerCase()
        .includes(q);
    });
  }, [glossary, query, groupFilter, verdictFilter]);

  const materials = MATERIAL_GUIDE.filter((m) => matTech === "all" || m.technology === matTech);

  return (
    <div className="space-y-6 text-xs">
      {/* Hero */}
      <section className="lab-panel rounded-lg blueprint-grid p-5 space-y-2">
        <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)]">
          BEGINNER KNOWLEDGE HUB · {glossary.length} REAL-LIFE TERMS EXPLAINED
        </div>
        <h1 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-[var(--cyan)]" />
          3D Printing 101 — Every Word Explained Like You're Talking to a Friend
        </h1>
        <p className="text-[var(--ink-soft)] max-w-3xl leading-relaxed">
          No engineering degree needed. Every single term on PRINTRIX has a plain-English meaning, an everyday real-life analogy, and clear advice on whether a beginner actually needs it.
        </p>
        <div className="flex flex-wrap gap-1.5 pt-2 font-mono-tech text-[10.5px]">
          {[
            ["#fdm-vs-resin", "1. FDM vs Resin"],
            ["#print-doctor", "2. 🩺 Print Failure Doctor"],
            ["#visual-sim", "3. 🔬 Layer & Sound Lab"],
            ["#academy-30", "4. 🎓 30-Day Academy & Quiz"],
            ["#free-models", "5. 🎁 Free Models & CAD"],
            ["#materials-guide", "6. Plastics & Drying Temps"],
            ["#glossary-dir", `7. ${glossary.length}-Term Dictionary`],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="px-2.5 py-1 rounded border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--orange)] font-bold"
            >
              {label}
            </a>
          ))}
        </div>
      </section>

      {/* Section 1: Filament (FDM) vs Resin (MSLA) Beginner Showdown */}
      <section id="fdm-vs-resin" className="lab-panel rounded-lg p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-black">First Big Choice: Filament (FDM) vs. Resin (MSLA)</h2>
            <p className="text-[var(--muted)]">90% of beginners should start with Filament — choose Resin specifically for tiny smooth miniatures or jewelry.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg border border-[var(--cyan)]/40 bg-[var(--cyan-soft)]/30 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm">🧵 Filament Printer (FDM)</h3>
              <span className="font-mono-tech text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--green-soft)] text-[var(--green)]">
                BEST FOR MOST BEGINNERS
              </span>
            </div>
            <p className="text-[var(--ink-soft)]">
              <b>Real-life analogy:</b> Like a robotic hot glue gun melting colorful plastic wire into solid objects.
            </p>
            <ul className="space-y-1 text-[var(--ink-soft)]">
              <li>✓ <b>Best for:</b> Toys, organizers, cosplay helmets, phone cases, car &amp; home repair parts, multi-color signs.</li>
              <li>✓ <b>Safety:</b> Very low odor with PLA/PETG — safe on a desk or office with zero chemical mess!</li>
              <li>✓ <b>Starter extras:</b> Just 1–2 spools of PLA (~{formatMoney(country.filamentKgCost * 2, country)}).</li>
              <li>✕ <b>Trade-off:</b> Faint layer lines up close on tiny 28 mm tabletop miniatures.</li>
            </ul>
            <button
              type="button"
              onClick={() => {
                patchFilters({ technology: "FDM" });
                setActiveTab("discover");
              }}
              className="mt-1 px-3 py-1.5 rounded bg-[var(--ink)] text-[var(--bg)] font-bold"
            >
              Show Best Filament Printers →
            </button>
          </div>

          <div className="p-4 rounded-lg border border-violet-500/40 bg-violet-500/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm">🧪 Resin Printer (MSLA / SLA)</h3>
              <span className="font-mono-tech text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--amber-soft)] text-[var(--amber)]">
                VENTILATED ROOM REQUIRED
              </span>
            </div>
            <p className="text-[var(--ink-soft)]">
              <b>Real-life analogy:</b> Like curing gel nail polish under UV light — creates movie-smooth sculptures.
            </p>
            <ul className="space-y-1 text-[var(--ink-soft)]">
              <li>✓ <b>Best for:</b> D&amp;D / Warhammer miniatures, jewelry casting, dental models, smooth collector statues.</li>
              <li>✓ <b>Batch superpower:</b> Printing 15 miniatures takes the exact same time as printing 1!</li>
              <li>✕ <b>Safety &amp; mess:</b> Strong fumes &amp; skin irritant — requires nitrile gloves, 99% IPA wash, UV curing &amp; ventilation.</li>
              <li>✕ <b>Hidden cost:</b> Add ~{formatMoney(160 * country.fxRate, country)} for Wash &amp; Cure station + safety gear.</li>
            </ul>
            <button
              type="button"
              onClick={() => {
                patchFilters({ technology: "Resin" });
                setActiveTab("discover");
              }}
              className="mt-1 px-3 py-1.5 rounded bg-violet-600 text-white font-bold"
            >
              Show Best Resin Printers →
            </button>
          </div>
        </div>
      </section>

      {/* Section 1B: First-Week Print Failure Doctor */}
      <section id="print-doctor" className="lab-panel rounded-lg p-4 sm:p-5 space-y-4">
        <div>
          <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)] flex items-center gap-1.5">
            <Stethoscope className="w-3.5 h-3.5" /> INTERACTIVE TROUBLESHOOTER
          </div>
          <h2 className="text-base font-black mt-0.5">First-Week Print Failure Doctor (Instant 30-Second Fixes)</h2>
          <p className="text-[var(--muted)]">
            Every beginner hits 1 or 2 of these in week one — tap any symptom to see the plain-English cause, 3-step fix, and which printer hardware prevents it automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
            {PRINT_DOCTOR_ITEMS.map((item) => {
              const active = item.id === activeSymptom.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDoctorId(item.id)}
                  className={`p-2.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors ${
                    active
                      ? "bg-[var(--orange-soft)] border-[var(--orange)] font-bold text-[var(--ink)]"
                      : "bg-[var(--bg)] border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--cyan)]"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="text-base shrink-0">{item.emoji}</span>
                    <span className="truncate">{item.symptom}</span>
                  </span>
                  <span className="font-mono-tech text-[9.5px] px-1.5 py-0.5 rounded bg-[var(--surface-2)] shrink-0">
                    {item.tech}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 p-4 rounded-lg lab-subpanel flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">{activeSymptom.emoji}</span>
                <div>
                  <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)]">
                    {activeSymptom.tech} DIAGNOSIS
                  </div>
                  <h3 className="text-base font-black">{activeSymptom.symptom}</h3>
                </div>
              </div>

              <div className="p-3 rounded bg-[var(--surface)] border border-[var(--line)]">
                <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--cyan)]">WHY THIS HAPPENS</div>
                <p className="text-xs text-[var(--ink)] mt-1 leading-relaxed">{activeSymptom.plainCause}</p>
              </div>

              <div className="space-y-1.5">
                <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--green)] flex items-center gap-1">
                  <Wrench className="w-3 h-3" /> 30-SECOND FIX STEPS
                </div>
                <ol className="space-y-1.5 text-xs text-[var(--ink-soft)]">
                  {activeSymptom.quickFix.map((step, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-mono-tech font-black text-[var(--orange)]">{i + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px]">
                <span className="text-[var(--muted)]">Hardware that prevents this: </span>
                <strong className="text-[var(--ink)]">{activeSymptom.preventFeature}</strong>
              </div>
              <button
                type="button"
                onClick={() => {
                  patchFilters(activeSymptom.filterPatch);
                  setActiveTab("catalog");
                }}
                className="px-3 py-1.5 rounded bg-[var(--ink)] text-[var(--bg)] font-bold text-[11px]"
              >
                Show Printers With This Feature →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1B-2: Interactive Nozzle / Layer-Height Simulator + First-Layer Squish Tuner */}
      <section id="visual-sim" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="lab-panel rounded-lg p-4 sm:p-5 space-y-3">
          <div>
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--cyan)]">INTERACTIVE VISUAL SIMULATOR</div>
            <h2 className="text-base font-black mt-0.5">Nozzle Size &amp; Layer Smoothness Explorer</h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {NOZZLE_MODES.map((m, idx) => (
              <button
                key={m.label}
                type="button"
                onClick={() => setNozzleIdx(idx)}
                className={`px-2.5 py-1.5 rounded border text-[11px] font-bold ${
                  nozzleIdx === idx
                    ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]"
                    : "bg-[var(--bg)] border-[var(--line)] text-[var(--ink-soft)]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div className="p-3 rounded-lg bg-[var(--bg)] border border-[var(--line)] space-y-2.5">
            <svg viewBox="0 0 360 72" className="w-full h-16">
              {Array.from({ length: Math.max(4, Math.min(28, Math.round(5.4 / activeNozzle.layerMm))) }).map((_, i, arr) => {
                const h = 58 / arr.length;
                const y = 64 - (i + 1) * h;
                const inset = Math.pow(i / arr.length, 1.35) * 48;
                return (
                  <rect
                    key={i}
                    x={20 + inset}
                    y={y}
                    width={320 - inset * 2}
                    height={Math.max(1.2, h - 0.6)}
                    rx={Math.min(4, h / 2)}
                    fill={nozzleIdx === 4 ? "#8B5CF6" : "var(--orange)"}
                    fillOpacity={0.78 + (i % 2) * 0.16}
                  />
                );
              })}
            </svg>
            <div className="grid grid-cols-3 gap-2 font-mono-tech text-[10.5px]">
              <div>
                <div className="text-[var(--muted)]">LAYER HEIGHT</div>
                <div className="font-black">{activeNozzle.layerMm} mm</div>
              </div>
              <div>
                <div className="text-[var(--muted)]">RELATIVE SPEED</div>
                <div className="font-black text-[var(--cyan)]">{activeNozzle.speedX}×</div>
              </div>
              <div>
                <div className="text-[var(--muted)]">SMOOTHNESS</div>
                <div className="font-black text-[var(--green)]">{activeNozzle.smoothness}%</div>
              </div>
            </div>
            <p className="text-[11.5px] text-[var(--ink-soft)]">
              <strong>Real-world pick:</strong> {activeNozzle.use}
            </p>
          </div>
        </div>

        {/* Interactive First-Layer Squish Visual Tuner */}
        <div className="lab-panel rounded-lg p-4 sm:p-5 space-y-3">
          <div>
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)]">BEGINNER Z-OFFSET VISUALIZER</div>
            <h2 className="text-base font-black mt-0.5">What Should a Good "First Layer Squish" Look Like?</h2>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between font-mono-tech text-[10px] text-[var(--muted)]">
              <span>TOO HIGH (Gaps)</span>
              <span className="font-bold text-[var(--green)]">PERFECT SQUISH</span>
              <span>TOO CLOSE (Ripples)</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={squishVal}
              onChange={(e) => setSquishVal(Number(e.target.value))}
              className="w-full accent-[var(--orange)]"
            />
          </div>
          <div className="p-3 rounded-lg bg-[var(--bg)] border border-[var(--line)] space-y-2">
            <svg viewBox="0 0 360 66" className="w-full h-16">
              <rect x="10" y="52" width="340" height="8" rx="2" fill="var(--line)" />
              {Array.from({ length: 8 }).map((_, i) => {
                const gap = squishVal < 35 ? 10 : squishVal > 68 ? -4 : 0;
                const h = squishVal < 35 ? 18 : squishVal > 68 ? 6 : 12;
                const w = 36 - gap;
                const x = 22 + i * 40 + gap / 2;
                return (
                  <rect
                    key={i}
                    x={x}
                    y={52 - h}
                    width={Math.max(16, w)}
                    height={h}
                    rx={squishVal < 35 ? 9 : squishVal > 68 ? 1 : 4}
                    fill={squishVal >= 35 && squishVal <= 68 ? "var(--green)" : "var(--red)"}
                    fillOpacity="0.85"
                  />
                );
              })}
            </svg>
            <div className="text-xs font-bold">
              {squishVal < 35 ? (
                <span className="text-[var(--red)]">✕ Nozzle Too High — round noodles with visible gaps between lines; part will pop off mid-print!</span>
              ) : squishVal > 68 ? (
                <span className="text-[var(--red)]">✕ Nozzle Too Close — razor-thin wavy ridges and extruder clicking because plastic can't escape!</span>
              ) : (
                <span className="text-[var(--green)]">✓ Perfect First Layer — flat fused sheet with zero gaps and smooth finger feel!</span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 1B-3: V6 Acoustic Decibel Sound Lab + 30-Day Zero-to-Hero Academy + 6-Question Readiness Quiz */}
      <section className="lab-panel rounded-lg p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--cyan)] flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5" /> WEB AUDIO ACOUSTIC SOUND LAB
            </div>
            <h2 className="text-base font-black mt-0.5">Hear What 42 dB vs. 50 dB vs. 58 dB Actually Sounds Like</h2>
            <p className="text-[var(--muted)]">Every +10 dB sounds roughly twice as loud to human ears — preview calibrated relative cooling-fan loudness (3.5s clips).</p>
          </div>
          {playingDb != null && (
            <button
              type="button"
              onClick={stopNoiseDemo}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[var(--red)] text-white font-bold"
            >
              <VolumeX className="w-3.5 h-3.5" /> Stop Sound
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            { db: 42, title: "42 dB — Whisper Bedroom", desc: "Bambu A1 Mini / Prusa MK4S Silent · Quiet fridge hum" },
            { db: 50, title: "50 dB — Normal Home Office", desc: "Bambu P1S / Prusa CORE One · Gentle desk fan breeze" },
            { db: 58, title: "58 dB — High-Speed Turbo", desc: "Fast CoreXY aux fan at 100% · Noticeable AC blower" },
          ].map((item) => (
            <button
              key={item.db}
              type="button"
              onClick={() => (playingDb === item.db ? stopNoiseDemo() : playNoiseDemo(item.db))}
              className={`p-3 rounded-lg border text-left transition-colors ${
                playingDb === item.db
                  ? "border-[var(--orange)] bg-[var(--orange-soft)] ring-2 ring-[var(--orange)]/30"
                  : "border-[var(--line)] bg-[var(--bg)] hover:border-[var(--cyan)]"
              }`}
            >
              <div className="font-black text-xs flex items-center justify-between">
                <span>{item.title}</span>
                <span className="font-mono-tech text-[10px] text-[var(--orange)]">
                  {playingDb === item.db ? "● PLAYING" : "▶ PLAY"}
                </span>
              </div>
              <div className="text-[11px] text-[var(--muted)] mt-1">{item.desc}</div>
            </button>
          ))}
        </div>
      </section>

      <section id="academy-30" className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* 30-Day Zero-to-Hero Interactive Beginner Academy */}
        <div className="xl:col-span-7 lab-panel rounded-lg p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)] flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5" /> 30-DAY ZERO-TO-HERO BEGINNER ACADEMY
              </div>
              <h2 className="text-base font-black mt-0.5">Your Interactive First-Month Checklist</h2>
            </div>
            <span className="font-mono-tech text-xs font-black text-[var(--green)]">
              {Object.values(academyDone).filter(Boolean).length} / 12 Done
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ACADEMY_WEEKS.map((w) => (
              <div key={w.week} className="p-3 rounded-lg bg-[var(--bg)] border border-[var(--line)] space-y-2">
                <div className="font-mono-tech text-[10px] font-extrabold text-[var(--cyan)]">
                  {w.week.toUpperCase()} · {w.title}
                </div>
                <div className="space-y-1.5">
                  {w.tasks.map((task, idx) => {
                    const key = `${w.week}-${idx}`;
                    const checked = Boolean(academyDone[key]);
                    return (
                      <label key={key} className="flex items-start gap-2 cursor-pointer text-[11px]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAcademyTask(key)}
                          className="mt-0.5 accent-[var(--green)]"
                        />
                        <span className={checked ? "line-through text-[var(--muted)]" : "text-[var(--ink-soft)]"}>{task}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 6-Question Beginner Readiness Quiz */}
        <div className="xl:col-span-5 lab-panel rounded-lg p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--green)]">ROOKIE-MISTAKE SHIELD</div>
              <h2 className="text-base font-black mt-0.5">6-Question Beginner Readiness Quiz</h2>
            </div>
            <span className="font-mono-tech text-xs font-black text-[var(--orange)]">
              Score: {READINESS_QUIZ.filter((item, idx) => quizAnswers[idx] === item.correct).length}/{READINESS_QUIZ.length}
            </span>
          </div>
          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {READINESS_QUIZ.map((item, idx) => {
              const picked = quizAnswers[idx];
              return (
                <div key={idx} className="p-3 rounded-lg bg-[var(--bg)] border border-[var(--line)] space-y-1.5">
                  <div className="font-bold text-[11.5px]">
                    {idx + 1}. {item.q}
                  </div>
                  <div className="space-y-1">
                    {item.options.map((opt, oi) => {
                      const isPicked = picked === oi;
                      const isRight = oi === item.correct;
                      const cls =
                        picked == null
                          ? "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--cyan)]"
                          : isRight
                          ? "border-[var(--green)] bg-[var(--green-soft)] font-bold"
                          : isPicked
                          ? "border-[var(--red)] bg-[var(--red-soft)]"
                          : "border-[var(--line-subtle)] opacity-60";
                      return (
                        <button
                          key={oi}
                          type="button"
                          onClick={() => setQuizAnswers((p) => ({ ...p, [idx]: oi }))}
                          className={`w-full text-left px-2.5 py-1.5 rounded border text-[11px] transition-colors ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {picked != null && (
                    <div className="text-[10.5px] text-[var(--ink-soft)] pt-0.5">
                      💡 {item.explain}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 1C: Free 3D Model Websites + Beginner CAD Software Guide */}
      <section id="free-models" className="lab-panel rounded-lg p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--cyan)]">
              NO 3D MODELING SKILLS REQUIRED
            </div>
            <h2 className="text-base font-black mt-0.5">Where to Download Millions of Free 3D Models</h2>
            <p className="text-[var(--muted)]">
              95% of 3D printer owners start by downloading free ready-to-print files from these trusted sites.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {FREE_MODEL_SITES.map((s) => (
            <a
              key={s.name}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--orange)] transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-sm">{s.name}</span>
                  <span className="font-mono-tech text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[var(--surface-2)] text-[var(--cyan)]">
                    {s.tech}
                  </span>
                </div>
                <p className="text-[11.5px] text-[var(--ink-soft)] mt-1 leading-relaxed">{s.bestFor}</p>
              </div>
              <div className="font-mono-tech text-[10.5px] font-bold text-[var(--orange)] inline-flex items-center gap-1">
                Visit {s.name} <ExternalLink className="w-3 h-3" />
              </div>
            </a>
          ))}
        </div>
        <div className="p-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line-subtle)] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px]">
          <span className="font-mono-tech text-[10px] font-extrabold text-[var(--green)]">FIRST 5 FUN PRINTS TO TRY:</span>
          <span>1. 3DBenchy Tugboat (20m)</span>
          <span>2. Cable Clips &amp; Bag Clips</span>
          <span>3. Articulated Flexi Dragon</span>
          <span>4. Gridfinity Desk Tray</span>
          <span>5. Phone / Headphone Stand</span>
        </div>

        {/* Beginner Free CAD Apps Mini-Guide */}
        <div className="pt-2 border-t border-[var(--line-subtle)] space-y-2">
          <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)]">
            WANT TO DESIGN YOUR OWN PARTS? BEST FREE BEGINNER CAD APPS
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {[
              ["Tinkercad (Browser)", "Day-1 easiest — snap shapes together like digital LEGOs in 10 minutes.", "https://www.tinkercad.com/"],
              ["Onshape / Fusion (Free Hobby)", "Best for precise brackets, enclosures, threads & mechanical parts.", "https://www.onshape.com/en/products/free"],
              ["Blender (100% Free)", "Best for organic tabletop miniatures, cosplay armor & sculpting.", "https://www.blender.org/"],
              ["FreeCAD (Open-Source)", "100% offline parametric engineering CAD with zero cloud account.", "https://www.freecad.org/"],
            ].map(([name, desc, url]) => (
              <a
                key={name}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 rounded border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--cyan)] text-xs"
              >
                <div className="font-black text-[var(--ink)]">{name} ↗</div>
                <div className="text-[11px] text-[var(--muted)] mt-0.5">{desc}</div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: Interactive Plastics & Resins Cheat-Sheet */}
      <section id="materials-guide" className="lab-panel rounded-lg p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-black">Plastics &amp; Resins Cheat-Sheet (With Everyday Objects)</h2>
            <p className="text-[var(--muted)]">Match what you want to make to the exact filament or resin you need.</p>
          </div>
          <div className="inline-flex rounded border border-[var(--line)] bg-[var(--bg)] p-0.5">
            {(["all", "FDM", "Resin"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setMatTech(t)}
                className={`px-2.5 py-1 rounded font-bold ${matTech === t ? "bg-[var(--orange)] text-white" : "text-[var(--muted)]"}`}
              >
                {t === "all" ? "All Materials" : t}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {materials.map((m) => (
            <div key={m.code} className="p-3.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-sm">{m.name}</span>
                <span
                  className={`font-mono-tech text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    m.difficulty === "Beginner"
                      ? "bg-[var(--green-soft)] text-[var(--green)]"
                      : m.difficulty === "Intermediate"
                      ? "bg-[var(--amber-soft)] text-[var(--amber)]"
                      : "bg-[var(--red-soft)] text-[var(--red)]"
                  }`}
                >
                  {m.difficulty}
                </span>
              </div>
              <div className="text-[11px]">
                <b>Real-life items:</b> {m.realWorldItems}
              </div>
              <div className="grid grid-cols-3 gap-2 font-mono-tech text-[10px] pt-1">
                <div>
                  <span className="text-[var(--muted)]">STRENGTH</span>
                  <div className="font-bold text-[var(--orange)]">{"●".repeat(m.strength)}{"○".repeat(5 - m.strength)}</div>
                </div>
                <div>
                  <span className="text-[var(--muted)]">HEAT</span>
                  <div className="font-bold text-[var(--cyan)]">{"●".repeat(m.heatResistance)}{"○".repeat(5 - m.heatResistance)}</div>
                </div>
                <div>
                  <span className="text-[var(--muted)]">FLEX</span>
                  <div className="font-bold text-[var(--green)]">{"●".repeat(m.flexibility)}{"○".repeat(5 - m.flexibility)}</div>
                </div>
              </div>
              <div className="text-[11px] text-[var(--ink-soft)] pt-1 border-t border-[var(--line-subtle)] space-y-1">
                <div><b>Needs:</b> {m.requirements}</div>
                <div><b>Air / Safety:</b> {m.odorSafety}</div>
                <div className="text-[var(--red)]"><b>Avoid if:</b> {m.avoidIf}</div>
              </div>
            </div>
          ))}
        </div>
        {/* V6 Filament Drying Temperature Cheat-Sheet */}
        <div className="pt-3 border-t border-[var(--line-subtle)] space-y-2">
          <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--cyan)]">
            QUICK FILAMENT DRYING TEMPERATURE &amp; HUMIDITY CHEAT-SHEET
          </div>
          <div className="overflow-x-auto rounded border border-[var(--line)]">
            <table className="w-full text-left font-mono-tech text-[11px]">
              <thead className="bg-[var(--surface-2)] text-[10px] uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-3 py-2">Material</th>
                  <th className="px-3 py-2">Dryer Temp</th>
                  <th className="px-3 py-2">Dry Time</th>
                  <th className="px-3 py-2">Humidity Danger</th>
                  <th className="px-3 py-2">Wet-Spool Symptom</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-subtle)] bg-[var(--bg)]">
                {FILAMENT_DRYING_TABLE.map((row) => (
                  <tr key={row.material}>
                    <td className="px-3 py-1.5 font-bold">{row.material}</td>
                    <td className="px-3 py-1.5 text-[var(--orange)] font-bold">{row.tempC}</td>
                    <td className="px-3 py-1.5">{row.hours}</td>
                    <td className="px-3 py-1.5 text-[var(--amber)]">{row.humidityWarn}</td>
                    <td className="px-3 py-1.5 font-sans text-[var(--ink-soft)]">{row.symptom}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 3: Starter Accessories & Pre-Checkout Red Flags */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="lab-panel rounded-lg p-4 space-y-2.5">
          <h2 className="text-sm font-black flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[var(--green)]" />
            Beginner "What Else Do I Need on Day One?" Checklist
          </h2>
          <ul className="space-y-1.5 text-[var(--ink-soft)] leading-relaxed">
            <li>• <b>Filament (FDM) Day-1 Kit:</b> 2 spools of 1.75 mm PLA (~{formatMoney(country.filamentKgCost * 2, country)}), flush side-cutters (often in the box), dish soap for cleaning your PEI plate, and optionally a {formatMoney(45 * country.fxRate, country)} filament dryer if you live somewhere humid.</li>
            <li>• <b>Resin (MSLA) Day-1 Kit:</b> 1–2 bottles of ABS-Like resin (~{formatMoney(country.resinLiterCost * 1.5, country)}), a Wash &amp; Cure station (~{formatMoney(140 * country.fxRate, country)}), 99% Isopropyl Alcohol (IPA), box of thick nitrile gloves, safety glasses, silicone mat, and paper towels.</li>
            <li>• <b>Desk Space Rule:</b> Measure your table and leave an extra 10 cm (4 in) behind and beside the printer for cables, spools, and airflow.</li>
          </ul>
        </div>

        <div className="lab-panel rounded-lg p-4 space-y-2.5">
          <h2 className="text-sm font-black flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-[var(--amber)]" />
            Pre-Checkout Red Flags Checklist ({country.flag} {country.name})
          </h2>
          <ul className="space-y-1.5 text-[var(--ink-soft)] leading-relaxed">
            <li>• <b>Check Combo vs. Printer-Only:</b> Multi-color bundles save {formatMoney(60 * country.fxRate, country)}–{formatMoney(100 * country.fxRate, country)} compared to buying the AMS/CFS/ACE box later.</li>
            <li>• <b>Verify Voltage &amp; Plug:</b> Confirm the seller ships the {country.voltage} ({country.plugType}) regional model!</li>
            <li>• <b>Check Spare Nozzles &amp; Returns:</b> Verify you can buy spare nozzles/hotends locally in {country.name} and ask who pays return shipping on heavy 15–30 kg boxes.</li>
            <li>• <b>Skip Unshipped Pre-Orders for Your First Machine:</b> Start with a proven in-stock printer with thousands of owner profiles.</li>
          </ul>
        </div>
      </section>

      {/* Section 4: Searchable 110-Term Plain-English Dictionary */}
      <section id="glossary-dir" className="lab-panel rounded-lg p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black">Complete Real-Life Glossary ({filteredTerms.length} Terms)</h2>
            <p className="text-[var(--muted)]">Every single term across PRINTRIX explained with everyday analogies.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any word (CoreXY, ABS, FEP...)"
                className="pl-8 pr-3 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] w-56"
              />
            </div>
            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]"
            >
              <option value="all">All Chapters</option>
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <select
              value={verdictFilter}
              onChange={(e) => setVerdictFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]"
            >
              <option value="all">All Importance Levels</option>
              <option value="Must-Have">Must-Have</option>
              <option value="Safety Critical">Safety Critical</option>
              <option value="Nice to Have">Nice to Have</option>
              <option value="Pro Only">Pro Only</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredTerms.map((t) => (
            <article key={t.id} className="p-3.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] flex flex-col justify-between gap-2.5">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-extrabold text-sm text-[var(--ink)]">{t.term}</h3>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono-tech text-[9.5px] font-bold uppercase ${
                      t.verdict === "Safety Critical"
                        ? "bg-[var(--red-soft)] text-[var(--red)]"
                        : t.verdict === "Must-Have"
                        ? "bg-[var(--green-soft)] text-[var(--green)]"
                        : t.verdict === "Pro Only"
                        ? "bg-[var(--orange-soft)] text-[var(--orange)]"
                        : "bg-[var(--cyan-soft)] text-[var(--cyan)]"
                    }`}
                  >
                    {t.verdict === "Safety Critical" ? <ShieldAlert className="w-2.5 h-2.5" /> : <Sparkles className="w-2.5 h-2.5" />}
                    {t.verdict}
                  </span>
                </div>
                <p className="text-[var(--ink-soft)] leading-relaxed">{t.meaning}</p>
                <div className="p-2 rounded bg-[var(--surface-2)] border border-[var(--line-subtle)] space-y-0.5">
                  <div className="font-mono-tech text-[9.5px] font-bold uppercase text-[var(--orange)] inline-flex items-center gap-1">
                    <Lightbulb className="w-3 h-3" /> Real-Life Example
                  </div>
                  <p className="text-[var(--ink)] leading-relaxed">{t.realLifeExample}</p>
                </div>
              </div>
              <div className="pt-2 border-t border-[var(--line-subtle)] text-[11px] text-[var(--muted)]">
                <b className="text-[var(--ink)]">For you:</b> {t.whyItMatters}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};

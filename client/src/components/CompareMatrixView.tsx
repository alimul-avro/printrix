import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Crown,
  Download,
  ExternalLink,
  Flag,
  Play,
  Plus,
  Printer as PrintIcon,
  Save,
  Share2,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { computeMatchScore, computeRawBenchmark, getEffectiveScores } from "@shared/scoring";
import { formatMoney, resolveRegionalPrice } from "@shared/regions";
import { computeRealLife, formatTemp, formatVolumeDims, formatWeight } from "@shared/realLife";
import { analyzeComparisonProsCons } from "@shared/prosCons";
import { estimateFiveYearTco, estimateRaceResult, SPEED_RACE_PRESETS } from "@shared/projects";
import { exportPrintersCsv } from "../lib/api";
import { PrinterVisual } from "./PrinterVisual";
import { TermInfoIcon, TermText } from "./TermText";
import type { Printer, ScoreKey } from "@shared/types";

const RADAR_AXES: Array<{ key: ScoreKey; label: string }> = [
  { key: "quality", label: "Quality" },
  { key: "speed", label: "Speed" },
  { key: "ease", label: "Ease" },
  { key: "reliability", label: "Reliability" },
  { key: "eng", label: "Materials" },
  { key: "value", label: "Value" },
];

const SERIES_COLORS = ["#FF5A00", "#00A8E8", "#10B981", "#8B5CF6"];

export const CompareMatrixView: React.FC = () => {
  const {
    printers,
    scoredPrinters,
    compareSlugs,
    setCompareSlugs,
    toggleCompare,
    country,
    region,
    units,
    weights,
    filters,
    savedComparisons,
    saveCurrentComparison,
    deleteSavedComparison,
    setInspectedSlug,
    rawKingSlug,
    budgetKingSlug,
    showToast,
  } = useApp();

  const [diffOnly, setDiffOnly] = useState(false);
  const [sectionView, setSectionView] = useState<"pros_cons" | "speed_tco" | "real_life" | "technical" | "all">("pros_cons");
  const [saveName, setSaveName] = useState("");
  const [addSlug, setAddSlug] = useState("");
  const [raceId, setRaceId] = useState(SPEED_RACE_PRESETS[0].id);
  const [raceProgress, setRaceProgress] = useState(1);
  const [raceRunning, setRaceRunning] = useState(false);

  const activeRace = SPEED_RACE_PRESETS.find((r) => r.id === raceId) ?? SPEED_RACE_PRESETS[0];

  useEffect(() => {
    if (!raceRunning) return;
    setRaceProgress(0);
    const start = performance.now();
    const dur = 1900;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      setRaceProgress(t);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setRaceRunning(false);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [raceRunning, raceId]);

  const swapContender = (oldSlug: string, newSlug: string) => {
    if (!newSlug || newSlug === oldSlug || compareSlugs.includes(newSlug)) return;
    setCompareSlugs(compareSlugs.map((s) => (s === oldSlug ? newSlug : s)));
  };

  const selected = useMemo(
    () =>
      compareSlugs
        .map((s) => printers.find((p) => p.slug === s))
        .filter((p): p is Printer => Boolean(p)),
    [compareSlugs, printers]
  );

  const prosConsInsights = useMemo(
    () => analyzeComparisonProsCons(selected, country),
    [selected, country]
  );

  const scored = useMemo(
    () =>
      selected.map((p, idx) => ({
        printer: p,
        matchScore: computeMatchScore(p, weights, region, filters.goal),
        rawScore: p.rawBenchmarkScore || computeRawBenchmark(p).score,
        price: resolveRegionalPrice(p, country),
        rl: computeRealLife(p, units),
        insight: prosConsInsights[idx],
        effScores: getEffectiveScores(p, region),
        tco: estimateFiveYearTco(p, country),
        race: estimateRaceResult(p, activeRace),
      })),
    [selected, weights, region, filters.goal, country, units, prosConsInsights, activeRace]
  );

  const trophyShelf = useMemo(() => {
    if (scored.length < 2) return [];
    const byRaw = [...scored].sort((a, b) => b.rawScore - a.rawScore)[0];
    const bySpeed = [...scored].sort((a, b) => a.race.minutes - b.race.minutes)[0];
    const byBuild = [...scored].sort((a, b) => (b.printer.buildLitres ?? 0) - (a.printer.buildLitres ?? 0))[0];
    const byQuiet = [...scored].sort((a, b) => (a.printer.noiseDb ?? 99) - (b.printer.noiseDb ?? 99))[0];
    const byEase = [...scored].sort((a, b) => b.printer.scores.ease - a.printer.scores.ease)[0];
    const byTco = [...scored].sort((a, b) => a.tco.total5Yr - b.tco.total5Yr)[0];
    return [
      { badge: "👑 SPEC SCORE", winner: byRaw.printer.model, stat: `${byRaw.rawScore.toFixed(1)}/100` },
      { badge: "⚡ FASTEST PRINT", winner: bySpeed.printer.model, stat: bySpeed.race.label },
      { badge: "📦 BIGGEST VOLUME", winner: byBuild.printer.model, stat: `${byBuild.printer.buildLitres ?? "?"} L` },
      { badge: "🤫 QUIETEST", winner: byQuiet.printer.model, stat: byQuiet.printer.noiseDb ? `${byQuiet.printer.noiseDb} dB` : "Quiet" },
      { badge: "✨ EASIEST DAY 1", winner: byEase.printer.model, stat: `${byEase.printer.scores.ease}/10` },
      { badge: "💰 LOWEST 5-YR COST", winner: byTco.printer.model, stat: formatMoney(byTco.tco.total5Yr, country) },
    ];
  }, [scored, country]);

  const bestRawScore = scored.length ? Math.max(...scored.map((s) => s.rawScore)) : 0;
  const bestMatchScore = scored.length ? Math.max(...scored.map((s) => s.matchScore)) : 0;
  const lowestPrice = scored.filter((s) => s.price.amount != null).length
    ? Math.min(...scored.filter((s) => s.price.amount != null).map((s) => s.price.amount!))
    : null;

  const handleAdd = () => {
    if (!addSlug) return;
    if (!compareSlugs.includes(addSlug) && compareSlugs.length < 4) {
      setCompareSlugs([...compareSlugs, addSlug]);
    }
    setAddSlug("");
  };

  const handleSaveComparison = async () => {
    const clean = saveName.trim();
    if (!clean) return;
    await saveCurrentComparison(clean);
    setSaveName("");
  };

  const shareCompareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Shareable comparison link copied!");
    } catch {
      showToast("Copy the URL from your browser bar to share.");
    }
  };

  const copyRedditMarkdown = async () => {
    if (scored.length === 0) return;
    const header = `| Metric | ${scored.map((s) => `**${s.printer.brand} ${s.printer.model}**`).join(" | ")} |`;
    const sep = `| --- | ${scored.map(() => "---").join(" | ")} |`;
    const rows = [
      `| **Price (${country.currency})** | ${scored.map((s) => s.price.formatted).join(" | ")} |`,
      `| **Spec Score** | ${scored.map((s) => `**${s.rawScore.toFixed(1)}/100**`).join(" | ")} |`,
      `| **Budget Value Index** | ${scored.map((s) => `${s.printer.budgetScore.toFixed(1)}/100`).join(" | ")} |`,
      `| **5-Year Total Cost** | ${scored.map((s) => formatMoney(s.tco.total5Yr, country)).join(" | ")} |`,
      `| **Build Volume** | ${scored.map((s) => formatVolumeDims(s.printer, units).split("(")[0]).join(" | ")} |`,
      `| **Top Pro** | ${scored.map((s) => (s.insight.pros[0] || "—").replace(/\|/g, "/")).join(" | ")} |`,
      `| **Watch Out** | ${scored.map((s) => (s.insight.cons[0] || "—").replace(/\|/g, "/")).join(" | ")} |`,
    ];
    const md = `${header}\n${sep}\n${rows.join("\n")}\n\n_Generated via PRINTRIX Precision Lab_`;
    try {
      await navigator.clipboard.writeText(md);
      showToast("Copied Reddit / Discord Markdown comparison table!");
    } catch {
      showToast("Clipboard unavailable — please allow clipboard access.");
    }
  };

  const downloadBattleCardPng = () => {
    if (scored.length === 0) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 620;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#0f1218";
    ctx.fillRect(0, 0, 1200, 620);
    ctx.fillStyle = "#FF5A00";
    ctx.font = "bold 22px monospace";
    ctx.fillText("PRINTRIX // SIDE-BY-SIDE PROS & CONS BATTLE CARD", 40, 52);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "14px sans-serif";
    ctx.fillText(`COMPARE. CREATE. PRINT. · Region: ${country.name} (${country.currency})`, 40, 80);

    const colW = Math.floor(1120 / scored.length);
    scored.forEach((s, i) => {
      const x = 40 + i * colW;
      ctx.fillStyle = "#181c26";
      ctx.fillRect(x, 108, colW - 18, 470);
      ctx.strokeStyle = SERIES_COLORS[i];
      ctx.lineWidth = 3;
      ctx.strokeRect(x, 108, colW - 18, 470);
      ctx.fillStyle = SERIES_COLORS[i];
      ctx.font = "bold 13px monospace";
      ctx.fillText(`${s.printer.brand.toUpperCase()} · ${s.printer.technology}`, x + 16, 140);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 21px sans-serif";
      ctx.fillText(s.printer.model.slice(0, 22), x + 16, 170);
      ctx.font = "bold 26px monospace";
      ctx.fillText(s.price.formatted, x + 16, 212);
      ctx.fillStyle = "#ff7b33";
      ctx.font = "bold 14px monospace";
      ctx.fillText(`SPEC SCORE: ${s.rawScore.toFixed(1)}/100`, x + 16, 250);
      ctx.fillStyle = "#22c55e";
      ctx.fillText(`BUDGET VALUE: ${s.printer.budgetScore.toFixed(1)}/100`, x + 16, 276);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "13px monospace";
      ctx.fillText(`5-YR TCO: ${formatMoney(s.tco.total5Yr, country)}`, x + 16, 310);
      ctx.fillText(`SPEED: ${s.race.label}`, x + 16, 336);
      ctx.fillStyle = "#22c55e";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText("✓ TOP PRO:", x + 16, 384);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "12px sans-serif";
      ctx.fillText((s.insight.pros[0] || "").slice(0, 42), x + 16, 406);
      ctx.fillStyle = "#f87171";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText("✕ WATCH OUT:", x + 16, 452);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "12px sans-serif";
      ctx.fillText((s.insight.cons[0] || "").slice(0, 42), x + 16, 474);
    });
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `printrix-battle-card-${country.code.toLowerCase()}.png`;
    a.click();
    showToast("Downloaded High-Res PNG Battle Card!");
  };

  const downloadBattleCardSvg = () => {
    if (scored.length === 0) return;
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const colW = Math.floor(1120 / scored.length);
    const cards = scored
      .map((s, i) => {
        const x = 40 + i * colW;
        const pro = esc((s.insight.pros[0] || "").slice(0, 44));
        const con = esc((s.insight.cons[0] || "").slice(0, 44));
        return `<g transform="translate(${x}, 110)">
          <rect width="${colW - 18}" height="460" rx="12" fill="#181c26" stroke="${SERIES_COLORS[i]}" stroke-width="3"/>
          <text x="18" y="34" font-family="monospace" font-size="13" font-weight="700" fill="${SERIES_COLORS[i]}">${esc(s.printer.brand.toUpperCase())} · ${esc(s.printer.technology)}</text>
          <text x="18" y="64" font-family="sans-serif" font-size="22" font-weight="900" fill="#ffffff">${esc(s.printer.model.slice(0, 22))}</text>
          <text x="18" y="106" font-family="monospace" font-size="26" font-weight="900" fill="#ffffff">${esc(s.price.formatted)}</text>
          <text x="18" y="142" font-family="monospace" font-size="14" font-weight="700" fill="#ff7b33">SPEC SCORE: ${s.rawScore.toFixed(1)} / 100</text>
          <text x="18" y="168" font-family="monospace" font-size="14" font-weight="700" fill="#22c55e">BUDGET VALUE: ${s.printer.budgetScore.toFixed(1)} / 100</text>
          <text x="18" y="200" font-family="monospace" font-size="13" fill="#94a3b8">5-YR TCO: ${esc(formatMoney(s.tco.total5Yr, country))}</text>
          <text x="18" y="232" font-family="monospace" font-size="13" fill="#94a3b8">SPEED (${esc(activeRace.name.slice(0, 14))}): ${esc(s.race.label)}</text>
          <text x="18" y="280" font-family="sans-serif" font-size="13" font-weight="700" fill="#22c55e">✓ TOP PRO:</text>
          <text x="18" y="302" font-family="sans-serif" font-size="12" fill="#e2e8f0">${pro}</text>
          <text x="18" y="348" font-family="sans-serif" font-size="13" font-weight="700" fill="#f87171">✕ WATCH OUT:</text>
          <text x="18" y="370" font-family="sans-serif" font-size="12" fill="#cbd5e1">${con}</text>
          <text x="18" y="432" font-family="monospace" font-size="11" fill="#64748b">PRINTRIX PRECISION LAB · ${esc(country.currency)}</text>
        </g>`;
      })
      .join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="620" viewBox="0 0 1200 620">
      <rect width="1200" height="620" fill="#0f1218"/>
      <text x="40" y="54" font-family="monospace" font-size="20" font-weight="800" fill="#FF5A00">PRINTRIX // SIDE-BY-SIDE PROS &amp; CONS BATTLE CARD</text>
      <text x="40" y="82" font-family="sans-serif" font-size="14" fill="#94a3b8">COMPARE. CREATE. PRINT. · Region: ${esc(country.name)} (${esc(country.currency)})</text>
      ${cards}
    </svg>`;
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `printrix-battle-card-${country.code.toLowerCase()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded shareable Battle Card SVG!");
  };

  const loadBestVsBudget = () => {
    const slugs = [rawKingSlug, budgetKingSlug].filter((s): s is string => Boolean(s));
    if (slugs.length >= 2) {
      setCompareSlugs(slugs);
      showToast("Loaded #1 Spec Score vs #1 Best Budget!");
    }
  };

  const loadTop3 = () => {
    const slugs = scoredPrinters.slice(0, 3).map((x) => x.printer.slug);
    if (slugs.length >= 2) {
      setCompareSlugs(slugs);
      showToast("Loaded your Top 3 Matches into Compare!");
    }
  };

  // Real-Life & Technical rows
  const realLifeRows: Array<{ label: string; termId?: string; values: string[]; winnerIdx?: number }> = [
    {
      label: "Spec Score",
      termId: "match-score",
      values: scored.map((s) => `${s.rawScore.toFixed(1)} / 100 (ignores price & stock)`),
      winnerIdx: scored.findIndex((s) => s.rawScore === bestRawScore),
    },
    {
      label: "Personalized FIT Score",
      termId: "match-score",
      values: scored.map((s) => `${s.matchScore.toFixed(1)} / 100`),
      winnerIdx: scored.findIndex((s) => s.matchScore === bestMatchScore),
    },
    {
      label: `Price (${country.flag} ${country.currency})`,
      termId: "vat-sales-tax",
      values: scored.map((s) => `${s.price.formatted} (${s.price.badgeText})`),
      winnerIdx: lowestPrice != null ? scored.findIndex((s) => s.price.amount === lowestPrice) : undefined,
    },
    {
      label: "Day-1 Starter Budget",
      termId: "starter-cost",
      values: scored.map((s) => `${s.price.starterTotalFormatted}`),
    },
    { label: "Printer Type", termId: "fdm", values: scored.map((s) => s.printer.technology) },
    { label: "Good For These Jobs", values: scored.map((s) => s.rl.jobsText) },
    { label: "Biggest Thing It Can Make", termId: "build-volume", values: scored.map((s) => s.rl.canMake) },
    { label: "First Day Experience", values: scored.map((s) => s.rl.firstDay) },
    { label: "Strong Plastics / Materials", termId: "abs", values: scored.map((s) => s.rl.strongPlastic) },
    { label: "Multi-Color Prints", termId: "multi-color", values: scored.map((s) => s.rl.multiColor) },
    { label: "Noise & Room Safety", termId: "noise-db", values: scored.map((s) => `${s.rl.quietAtHome} · ${s.rl.roomSafety.summary}`) },
    { label: "PC Slicer & Phone App", termId: "slicer", values: scored.map((s) => `${s.printer.software.slicer} · ${s.printer.software.phoneApp}`) },
    { label: "Desk Space Needed", termId: "bed-slinger-space", values: scored.map((s) => s.rl.deskSpace) },
  ];

  const techRows: Array<{ label: string; termId?: string; values: string[]; winnerIdx?: number }> = [
    {
      label: "Spec Score (/100)",
      values: scored.map((s) => `${s.rawScore.toFixed(1)} / 100`),
      winnerIdx: scored.findIndex((s) => s.rawScore === bestRawScore),
    },
    {
      label: "Budget Value Index (/100)",
      values: scored.map((s) => `${s.printer.budgetScore.toFixed(1)} / 100`),
    },
    {
      label: `Local Price (${country.currency})`,
      values: scored.map((s) => s.price.formatted),
      winnerIdx: lowestPrice != null ? scored.findIndex((s) => s.price.amount === lowestPrice) : undefined,
    },
    { label: "Technology", termId: "fdm", values: scored.map((s) => s.printer.technology) },
    { label: "Motion / Kinematics", termId: "corexy", values: scored.map((s) => s.printer.motion) },
    { label: "Enclosure & Chamber", termId: "enclosure", values: scored.map((s) => `${s.printer.enclosure} (${s.printer.chamberHeating})`) },
    { label: "Build Volume", termId: "build-volume", values: scored.map((s) => formatVolumeDims(s.printer, units)) },
    { label: "Build Litres", values: scored.map((s) => (s.printer.buildLitres ? `${s.printer.buildLitres} L` : "—")) },
    {
      label: "Max Speed",
      termId: "max-speed",
      values: scored.map((s) =>
        s.printer.maxSpeed ? `${s.printer.maxSpeed} ${s.printer.technology === "Resin" ? "mm/hr" : "mm/s"}` : "—"
      ),
    },
    {
      label: "Acceleration",
      termId: "acceleration",
      values: scored.map((s) => (s.printer.maxAccel ? `${s.printer.maxAccel.toLocaleString()} mm/s²` : "—")),
    },
    {
      label: "Volumetric Flow",
      termId: "max-flow",
      values: scored.map((s) => (s.printer.maxFlow ? `${s.printer.maxFlow} mm³/s` : "—")),
    },
    {
      label: "Hotend Max Temp",
      termId: "hotend-temp",
      values: scored.map((s) => (s.printer.technology === "Resin" ? "UV LCD" : formatTemp(s.printer.hotendMax, units))),
    },
    {
      label: "Bed Max Temp",
      termId: "heated-bed",
      values: scored.map((s) => (s.printer.technology === "Resin" ? "—" : formatTemp(s.printer.bedMax, units))),
    },
    { label: "Nozzle / XY Optics", termId: "hardened-nozzle", values: scored.map((s) => s.printer.nozzle) },
    { label: "Extruder / Vat", termId: "direct-drive", values: scored.map((s) => s.printer.extruderType) },
    { label: "Quick-Swap Nozzle", termId: "quick-swap-nozzle", values: scored.map((s) => (s.printer.quickSwapNozzle ? "Yes" : "No")) },
    { label: "Layer Resolution", termId: "layer-height", values: scored.map((s) => s.printer.layerResMicrons) },
    { label: "Supported Materials", termId: "pla", values: scored.map((s) => s.printer.materialsText) },
    { label: "Multi-Color System", termId: "multi-color", values: scored.map((s) => s.printer.multiMaterial) },
    { label: "Auto Bed Leveling", termId: "auto-leveling", values: scored.map((s) => (s.printer.autoLeveling ? "Yes" : "Manual")) },
    { label: "Camera & AI Detection", termId: "ai-detection", values: scored.map((s) => `${s.printer.camera ? "Yes" : "No"}${s.printer.aiDetection ? " + AI" : ""}`) },
    { label: "Air Filter", termId: "air-filter", values: scored.map((s) => s.printer.airFilter) },
    { label: "Firmware", termId: "firmware", values: scored.map((s) => s.printer.firmware || "—") },
    { label: "LAN-Only Offline Mode", termId: "lan-only", values: scored.map((s) => (s.printer.software.lanOnly ? "Yes" : "Cloud Required")) },
    { label: "Noise (dB)", termId: "noise-db", values: scored.map((s) => (s.printer.noiseDb ? `${s.printer.noiseDb} dB` : "—")) },
    { label: "Machine Weight", values: scored.map((s) => formatWeight(s.printer.weightKg, units)) },
    { label: "Power Draw", termId: "power-draw", values: scored.map((s) => (s.printer.powerWatts ? `~${s.printer.powerWatts} W` : "—")) },
    { label: "Warranty", termId: "warranty-local", values: scored.map((s) => s.printer.warranty) },
  ];

  const filterRows = (rows: typeof realLifeRows) =>
    rows.filter((row) => (!diffOnly || row.values.length <= 1 ? true : new Set(row.values).size > 1));

  const radarPolygon = (scores: Record<ScoreKey, number>) => {
    return RADAR_AXES.map((axis, i) => {
      const angle = (Math.PI * 2 * i) / RADAR_AXES.length - Math.PI / 2;
      const r = ((scores[axis.key] ?? 5) / 10) * 86;
      return `${(110 + r * Math.cos(angle)).toFixed(1)},${(110 + r * Math.sin(angle)).toFixed(1)}`;
    }).join(" ");
  };

  return (
    <div className="space-y-5">
      {/* Header & Preset Controls */}
      <div className="lab-panel rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)]">
              PROS &amp; CONS–FIRST DECISION ENGINE · {selected.length}/4 PINNED
            </div>
            <h1 className="text-lg sm:text-xl font-black tracking-tight">
              Side-by-Side Pros, Cons &amp; Trade-Off Showdown
            </h1>
            <p className="text-xs text-[var(--muted)]">
              See unique strengths, real deal-breakers, and who should buy which — prices in {country.flag} {country.name} ({country.currency}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={loadBestVsBudget}
              className="px-2.5 py-1.5 rounded border border-[var(--orange)]/50 bg-[var(--orange-soft)] text-[var(--orange)] font-bold text-[11px]"
            >
              👑 Best vs. Budget
            </button>
            <button
              type="button"
              onClick={loadTop3}
              className="px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] font-bold text-[11px]"
            >
              Load Top 3
            </button>
            <button
              type="button"
              onClick={shareCompareLink}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] font-bold text-[11px]"
            >
              <Share2 className="w-3.5 h-3.5 text-[var(--cyan)]" /> Share
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] font-bold text-[11px]"
            >
              <PrintIcon className="w-3.5 h-3.5" /> PDF
            </button>
            <button
              type="button"
              onClick={copyRedditMarkdown}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] font-mono-tech text-[11px] font-bold"
              title="Copy formatted Markdown table for Reddit / Discord"
            >
              📋 Reddit MD
            </button>
            <button
              type="button"
              onClick={downloadBattleCardPng}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] font-mono-tech text-[11px] font-bold"
              title="Download high-res PNG Battle Card"
            >
              <Download className="w-3.5 h-3.5 text-[var(--green)]" /> PNG
            </button>
            <button
              type="button"
              onClick={downloadBattleCardSvg}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] font-mono-tech text-[11px] font-bold"
              title="Download publication-ready Battle Card SVG for Reddit / Discord"
            >
              <Download className="w-3.5 h-3.5 text-[var(--cyan)]" /> SVG
            </button>
            <button
              type="button"
              onClick={() =>
                exportPrintersCsv(
                  scored.map((s) => ({ printer: s.printer, matchScore: s.matchScore })),
                  country,
                  `printrix-compare-${country.code.toLowerCase()}.csv`
                )
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface-2)] font-mono-tech text-[11px] font-bold"
            >
              <Download className="w-3.5 h-3.5 text-[var(--orange)]" /> CSV
            </button>
          </div>
        </div>

        {/* View Focus Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line-subtle)] text-xs">
          <div className="inline-flex flex-wrap rounded border border-[var(--line)] bg-[var(--bg)] p-0.5 gap-0.5">
            {(
              [
                ["pros_cons", "Pros & Cons Focus"],
                ["speed_tco", "🏁 Speed Race & 5-Yr Cost"],
                ["real_life", "Beginner Table"],
                ["technical", "PRO 28-Row Diff"],
                ["all", "Full Sheet"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSectionView(id)}
                className={`px-2.5 py-1.5 rounded font-bold text-[11px] ${
                  sectionView === id ? "bg-[var(--ink)] text-[var(--bg)]" : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {(sectionView === "real_life" || sectionView === "technical" || sectionView === "all") && (
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[var(--line)] bg-[var(--bg)] cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={diffOnly}
                onChange={(e) => setDiffOnly(e.target.checked)}
                className="accent-[var(--orange)]"
              />
              Differences only
            </label>
          )}
        </div>

        {/* Add Printer + Save Set */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-2 border-t border-[var(--line-subtle)] text-xs">
          <div className="flex gap-2">
            <select
              value={addSlug}
              onChange={(e) => setAddSlug(e.target.value)}
              disabled={compareSlugs.length >= 4}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]"
            >
              <option value="">
                {compareSlugs.length >= 4 ? "4/4 slots full — remove one to swap" : `Add any of ${printers.length} printers to compare...`}
              </option>
              {printers
                .filter((p) => !compareSlugs.includes(p.slug))
                .map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.brand} {p.model} ({p.technology} · SPEC {p.rawBenchmarkScore})
                  </option>
                ))}
            </select>
            <button
              type="button"
              onClick={handleAdd}
              disabled={!addSlug || compareSlugs.length >= 4}
              className="px-3 py-1.5 rounded bg-[var(--orange)] disabled:opacity-40 text-white font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="Name and save this comparison..."
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]"
            />
            <button
              type="button"
              onClick={handleSaveComparison}
              disabled={!saveName.trim() || compareSlugs.length < 2}
              className="px-3 py-1.5 rounded bg-[var(--ink)] disabled:opacity-40 text-[var(--bg)] font-mono-tech text-[11px] font-bold inline-flex items-center gap-1"
            >
              <Save className="w-3.5 h-3.5" /> SAVE
            </button>
          </div>
        </div>

        {savedComparisons.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
            <span className="font-mono-tech text-[10px] text-[var(--muted)]">SAVED SETS:</span>
            {savedComparisons.map((sc) => (
              <span
                key={sc.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--surface-2)] border border-[var(--line)]"
              >
                <button
                  type="button"
                  onClick={() => setCompareSlugs(sc.slugs)}
                  className="font-semibold hover:text-[var(--orange)]"
                >
                  {sc.name} ({sc.slugs.length})
                </button>
                <button
                  type="button"
                  onClick={() => deleteSavedComparison(sc.id)}
                  aria-label={`Delete saved comparison ${sc.name}`}
                  className="text-[var(--muted)] hover:text-[var(--red)]"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {scored.length === 0 ? (
        <div className="lab-panel rounded-lg p-10 text-center space-y-3 text-sm text-[var(--muted)]">
          <p>Pin 2 to 4 printers using the selector above or try a one-click showdown:</p>
          <div className="flex justify-center gap-2">
            <button type="button" onClick={loadBestVsBudget} className="px-4 py-2 rounded bg-[var(--orange)] text-white font-bold text-xs">
              Compare #1 Best vs. #1 Budget
            </button>
            <button type="button" onClick={loadTop3} className="px-4 py-2 rounded border border-[var(--line)] font-bold text-xs text-[var(--ink)]">
              Compare My Top 3 Matches
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* ==================== CATEGORY TROPHY SHELF ==================== */}
          {trophyShelf.length > 0 && (
            <section className="lab-panel rounded-lg p-3.5 space-y-2">
              <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--orange)] flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5" /> INSTANT CATEGORY WINNERS IN THIS SHOWDOWN
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
                {trophyShelf.map((t) => (
                  <div key={t.badge} className="p-2.5 rounded-md bg-[var(--surface-2)] border border-[var(--line-subtle)]">
                    <div className="font-mono-tech text-[9.5px] font-bold text-[var(--muted)]">{t.badge}</div>
                    <div className="font-black text-xs text-[var(--ink)] truncate mt-0.5">{t.winner}</div>
                    <div className="font-mono-tech text-[11px] font-bold text-[var(--cyan)]">{t.stat}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ==================== SPEED RACE SIMULATOR & 5-YEAR TCO ==================== */}
          {(sectionView === "speed_tco" || sectionView === "all") && (
            <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              {/* Animated Real-World Print Speed Race */}
              <div className="xl:col-span-7 lab-panel rounded-lg p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--orange)] flex items-center gap-1.5">
                      <Flag className="w-3.5 h-3.5" /> ESTIMATED PRINT SPEED RACE
                    </div>
                    <h2 className="text-base font-black mt-0.5">How fast does each printer finish real prints?</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRaceRunning(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[var(--orange)] text-white font-mono-tech text-[11px] font-bold hover:opacity-90"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> REPLAY RACE
                  </button>
                </div>

                {/* Race Model Presets */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {SPEED_RACE_PRESETS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setRaceId(r.id);
                        setRaceRunning(true);
                      }}
                      className={`p-2 rounded border text-left transition-colors ${
                        raceId === r.id
                          ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]"
                          : "bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--cyan)]"
                      }`}
                    >
                      <div className="font-bold text-[11px] leading-tight">{r.name}</div>
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[var(--muted)]">{activeRace.desc}</p>

                {/* Animated Race Lanes */}
                {(() => {
                  const fastestMin = Math.min(...scored.map((s) => s.race.minutes));
                  const slowestMin = Math.max(...scored.map((s) => s.race.minutes));
                  return (
                    <div className="space-y-3">
                      {scored.map((s, idx) => {
                        const relFinish = fastestMin / Math.max(1, s.race.minutes);
                        // At raceProgress=1, fastest reaches 100% and slower printers show how far they got when #1 finished
                        const pct = Math.min(100, Math.round(relFinish * 100 * raceProgress));
                        const isWinner = s.race.minutes === fastestMin;
                        const deltaMin = s.race.minutes - fastestMin;

                        return (
                          <div key={s.printer.slug} className="space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-bold flex items-center gap-1.5">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: SERIES_COLORS[idx] }}
                                />
                                {s.printer.brand} {s.printer.model}
                                {isWinner && (
                                  <span className="font-mono-tech text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-[var(--green-soft)] text-[var(--green)]">
                                    🏁 #1 FINISH
                                  </span>
                                )}
                              </span>
                              <span className="font-mono-tech font-black text-xs">
                                {s.race.label}
                                {deltaMin > 0 && (
                                  <span className="text-[var(--muted)] font-normal ml-1.5">
                                    (+{deltaMin >= 60 ? `${(deltaMin / 60).toFixed(1)}h` : `${deltaMin}m`} slower)
                                  </span>
                                )}
                              </span>
                            </div>
                            <div className="h-5 rounded-md bg-[var(--surface-2)] border border-[var(--line-subtle)] overflow-hidden relative">
                              <div
                                className="h-full rounded-md transition-none flex items-center justify-end pr-2 font-mono-tech text-[10px] font-bold text-white"
                                style={{
                                  width: `${Math.max(8, pct)}%`,
                                  backgroundColor: SERIES_COLORS[idx],
                                }}
                              >
                                {pct >= 28 ? `${pct}%` : ""}
                              </div>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
                              <span>{s.race.note}</span>
                              {s.race.wasteGrams > 0 && (
                                <span className="font-mono-tech font-bold text-[var(--amber)]">
                                  Color purge waste: ~{s.race.wasteGrams}g
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {slowestMin > fastestMin * 1.4 && (
                        <div className="p-2.5 rounded bg-[var(--cyan-soft)]/60 border border-[var(--cyan)]/30 text-[11.5px] text-[var(--ink-soft)]">
                          <strong>Real-life takeaway:</strong> On <em>{activeRace.name}</em>, the fastest machine finishes{" "}
                          <strong>{(slowestMin / fastestMin).toFixed(1)}× faster</strong> than the slowest contender!
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* 5-Year Total Cost of Ownership (TCO) */}
              <div className="xl:col-span-5 lab-panel rounded-lg p-4 sm:p-5 space-y-3.5">
                <div>
                  <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--green)]">
                    5-YEAR TOTAL COST OF OWNERSHIP ({country.currency})
                  </div>
                  <h2 className="text-base font-black mt-0.5">True Cost Beyond the Sticker Price</h2>
                  <p className="text-[11.5px] text-[var(--muted)]">
                    Includes printer purchase + 5 years of typical hobby plastic/resin + {country.shortName} electricity + wear parts (nozzles/FEP/IPA).
                  </p>
                </div>

                {(() => {
                  const lowest5Yr = Math.min(...scored.map((s) => s.tco.total5Yr));
                  const highest5Yr = Math.max(...scored.map((s) => s.tco.total5Yr));
                  return (
                    <div className="space-y-3">
                      {scored.map((s, idx) => {
                        const isBest = s.tco.total5Yr === lowest5Yr;
                        const barW = Math.round((s.tco.total5Yr / Math.max(1, highest5Yr)) * 100);
                        return (
                          <div
                            key={s.printer.slug}
                            className={`p-3 rounded-lg border space-y-2 ${
                              isBest
                                ? "border-[var(--green)]/50 bg-[var(--green-soft)]/40"
                                : "border-[var(--line)] bg-[var(--surface-2)]/50"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-xs flex items-center gap-1.5 truncate">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: SERIES_COLORS[idx] }}
                                />
                                {s.printer.brand} {s.printer.model}
                              </span>
                              <span className="font-mono-tech font-black text-sm shrink-0">
                                {formatMoney(s.tco.total5Yr, country)}
                              </span>
                            </div>

                            <div className="h-2 rounded-full bg-[var(--surface)] overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${barW}%`, backgroundColor: SERIES_COLORS[idx] }}
                              />
                            </div>

                            <div className="grid grid-cols-4 gap-1 font-mono-tech text-[10px] text-[var(--muted)]">
                              <div>
                                <div>Printer</div>
                                <div className="font-bold text-[var(--ink)]">{formatMoney(s.tco.purchase, country)}</div>
                              </div>
                              <div>
                                <div>5-Yr {s.printer.technology === "Resin" ? "Resin" : "Spools"}</div>
                                <div className="font-bold text-[var(--ink)]">{formatMoney(s.tco.materials5Yr, country)}</div>
                              </div>
                              <div>
                                <div>Power</div>
                                <div className="font-bold text-[var(--ink)]">{formatMoney(s.tco.electricity5Yr, country)}</div>
                              </div>
                              <div>
                                <div>Wear Parts</div>
                                <div className="font-bold text-[var(--ink)]">{formatMoney(s.tco.consumables5Yr, country)}</div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </section>
          )}

          {/* ==================== CENTERPIECE: PROS & CONS BATTLE CARDS ==================== */}
          <section className="space-y-4">
            <div
              className={`grid grid-cols-1 ${
                scored.length === 2
                  ? "md:grid-cols-2"
                  : scored.length === 3
                  ? "md:grid-cols-2 xl:grid-cols-3"
                  : "md:grid-cols-2 2xl:grid-cols-4"
              } gap-4`}
            >
              {scored.map((s, idx) => {
                const isRawWin = s.rawScore === bestRawScore && scored.length > 1;
                const isPriceWin = lowestPrice != null && s.price.amount === lowestPrice && scored.length > 1;
                return (
                  <article
                    key={s.printer.slug}
                    className="lab-panel rounded-lg p-4 flex flex-col justify-between gap-3.5 border-t-4"
                    style={{ borderTopColor: SERIES_COLORS[idx] }}
                  >
                    <div className="space-y-3 text-xs">
                      {/* Header + Winner Badges + Inline Contender Swap */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap gap-1">
                          {isRawWin && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--orange)] text-white font-mono-tech text-[10px] font-extrabold">
                              <Crown className="w-3 h-3" /> SPEC SCORE WINNER
                            </span>
                          )}
                          {isPriceWin && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--green)] text-white font-mono-tech text-[10px] font-extrabold">
                              <Award className="w-3 h-3" /> LOWEST PRICE
                            </span>
                          )}
                          {!isRawWin && !isPriceWin && (
                            <span className="px-2 py-0.5 rounded bg-[var(--surface-2)] font-mono-tech text-[10px] font-bold text-[var(--muted)]">
                              CONTENDER #{idx + 1}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCompare(s.printer.slug)}
                          aria-label={`Remove ${s.printer.model}`}
                          className="p-1 text-[var(--muted)] hover:text-[var(--red)]"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {/* 1-Click Contender Swapper */}
                      <select
                        value={s.printer.slug}
                        onChange={(e) => swapContender(s.printer.slug, e.target.value)}
                        aria-label={`Swap contender ${idx + 1}`}
                        className="w-full px-2 py-1 rounded border border-[var(--line)] bg-[var(--surface-2)] text-[11px] font-semibold text-[var(--ink-soft)]"
                      >
                        <option value={s.printer.slug}>
                          Swap contender: {s.printer.brand} {s.printer.model}
                        </option>
                        {printers
                          .filter((p) => !compareSlugs.includes(p.slug))
                          .map((p) => (
                            <option key={p.slug} value={p.slug}>
                              ↳ {p.brand} {p.model} (SPEC {p.rawBenchmarkScore})
                            </option>
                          ))}
                      </select>

                      {/* Photo */}
                      <div onClick={() => setInspectedSlug(s.printer.slug)} className="cursor-pointer">
                        <PrinterVisual printer={s.printer} />
                      </div>

                      {/* Title + Dual Scores + Local Price */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-mono-tech text-[10px] uppercase text-[var(--muted)]">
                            {s.printer.brand} · {s.printer.technology}
                          </div>
                          <button
                            type="button"
                            onClick={() => setInspectedSlug(s.printer.slug)}
                            className="text-left font-black text-base leading-tight hover:text-[var(--orange)]"
                          >
                            {s.printer.model}
                          </button>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono-tech text-base font-black">{s.price.formatted}</div>
                          <div className="font-mono-tech text-[10px] text-[var(--muted)]">
                            SPEC <b>{s.rawScore.toFixed(1)}</b> · FIT <b>{s.matchScore.toFixed(1)}</b>
                          </div>
                        </div>
                      </div>

                      {/* Spec Score Bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between font-mono-tech text-[10px]">
                          <span className="text-[var(--muted)]">SPEC SCORE</span>
                          <span className="font-extrabold" style={{ color: SERIES_COLORS[idx] }}>
                            {s.rawScore.toFixed(1)} / 100
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${s.rawScore}%`, backgroundColor: SERIES_COLORS[idx] }}
                          />
                        </div>
                      </div>

                      {/* Unique Wins (ONLY This Printer!) */}
                      {s.insight.uniqueWins.length > 0 && (
                        <div className="p-2.5 rounded-md bg-[var(--cyan-soft)]/70 border border-[var(--cyan)]/35 space-y-1">
                          <div className="font-mono-tech text-[10px] font-extrabold uppercase text-[var(--cyan)] flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> UNIQUE WINS IN THIS SHOWDOWN
                          </div>
                          {s.insight.uniqueWins.map((w, i) => (
                            <div key={i} className="font-bold text-[11.5px] text-[var(--ink)]">
                              ★ {w}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* PROS Box */}
                      <div className="p-3 rounded-md bg-[var(--green-soft)]/60 border border-[var(--green)]/30 space-y-1.5">
                        <div className="font-mono-tech text-[10px] font-extrabold uppercase text-[var(--green)] flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> PROS (WHY BUY IT)
                        </div>
                        {s.insight.pros.map((pro, i) => (
                          <div key={i} className="flex gap-1.5 text-[11.5px] leading-snug">
                            <span className="text-[var(--green)] font-bold shrink-0">✓</span>
                            <TermText text={pro} className="text-[var(--ink)]" />
                          </div>
                        ))}
                      </div>

                      {/* CONS / DEAL-BREAKERS Box */}
                      <div className="p-3 rounded-md bg-[var(--red-soft)]/60 border border-[var(--red)]/30 space-y-1.5">
                        <div className="font-mono-tech text-[10px] font-extrabold uppercase text-[var(--red)] flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> CONS &amp; DEAL-BREAKERS
                        </div>
                        {s.insight.cons.map((con, i) => (
                          <div key={i} className="flex gap-1.5 text-[11.5px] leading-snug">
                            <span className="text-[var(--red)] font-bold shrink-0">✕</span>
                            <TermText text={con} className="text-[var(--ink)]" />
                          </div>
                        ))}
                      </div>

                      {/* Plain-English "Buy This If..." Verdict */}
                      <div className="p-2.5 rounded-md lab-subpanel text-[11.5px] leading-relaxed">
                        <span className="font-extrabold text-[var(--orange)]">Verdict: </span>
                        <span className="text-[var(--ink)] font-medium">{s.insight.buyIf}</span>
                      </div>
                    </div>

                    {/* Footer Buttons */}
                    <div className="pt-2 border-t border-[var(--line-subtle)] flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectedSlug(s.printer.slug)}
                        className="flex-1 py-2 px-2.5 rounded bg-[var(--ink)] text-[var(--bg)] font-bold text-xs"
                      >
                        Full Sheet →
                      </button>
                      <a
                        href={s.price.primaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 py-2 px-3 rounded bg-[var(--orange)] text-white font-bold text-xs"
                      >
                        Shop <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 6-Axis Radar Chart (Shown on Pros & Cons Focus and Full Sheet) */}
          {(sectionView === "pros_cons" || sectionView === "all") && (
            <section className="lab-panel rounded-lg p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-5 flex justify-center">
                <svg viewBox="-38 -14 296 248" className="w-64 h-56 select-none overflow-visible">
                  {[0.25, 0.5, 0.75, 1].map((scale) => {
                    const pts = RADAR_AXES.map((_, i) => {
                      const a = (Math.PI * 2 * i) / RADAR_AXES.length - Math.PI / 2;
                      return `${(110 + 86 * scale * Math.cos(a)).toFixed(1)},${(110 + 86 * scale * Math.sin(a)).toFixed(1)}`;
                    }).join(" ");
                    return <polygon key={scale} points={pts} fill="none" stroke="var(--line)" strokeWidth="1" />;
                  })}
                  {RADAR_AXES.map((axis, i) => {
                    const a = (Math.PI * 2 * i) / RADAR_AXES.length - Math.PI / 2;
                    const x2 = 110 + 86 * Math.cos(a);
                    const y2 = 110 + 86 * Math.sin(a);
                    const lx = 110 + 102 * Math.cos(a);
                    const ly = 110 + 102 * Math.sin(a);
                    return (
                      <g key={axis.key}>
                        <line x1="110" y1="110" x2={x2} y2={y2} stroke="var(--line-subtle)" strokeWidth="1" />
                        <text
                          x={lx}
                          y={ly + 3}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight="700"
                          fill="var(--muted)"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {axis.label}
                        </text>
                      </g>
                    );
                  })}
                  {scored.map((s, idx) => (
                    <polygon
                      key={s.printer.slug}
                      points={radarPolygon(s.effScores)}
                      fill={`${SERIES_COLORS[idx]}24`}
                      stroke={SERIES_COLORS[idx]}
                      strokeWidth="2.2"
                    />
                  ))}
                </svg>
              </div>

              <div className="lg:col-span-7 space-y-3 text-xs">
                <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--orange)]">
                  WHO SHOULD BUY WHICH? · VISUAL PERFORMANCE OVERLAY
                </div>
                <div className="space-y-2">
                  {scored.map((s, idx) => (
                    <div
                      key={s.printer.slug}
                      className="p-3 rounded border border-[var(--line)] bg-[var(--bg)] flex items-start gap-2.5"
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0 mt-1"
                        style={{ backgroundColor: SERIES_COLORS[idx] }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold">
                            {s.printer.brand} {s.printer.model}
                          </span>
                          <span className="font-mono-tech text-[11px] font-bold" style={{ color: SERIES_COLORS[idx] }}>
                            SPEC {s.rawScore.toFixed(1)} · {s.price.formatted}
                          </span>
                        </div>
                        <p className="text-[11.5px] text-[var(--ink-soft)] mt-0.5">{s.insight.buyIf}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Sticky Comparison Matrix Tables */}
          {(sectionView === "real_life" || sectionView === "technical" || sectionView === "all") && (
            <section className="lab-panel rounded-lg overflow-hidden">
              <div className="overflow-auto max-h-[74vh]">
                <table className="w-full text-left border-collapse text-xs min-w-[640px]">
                  <thead className="sticky top-0 z-20 shadow-xs">
                    <tr className="border-b border-[var(--line)] bg-[var(--surface-2)]">
                      <th className="p-3 w-48 sticky left-0 top-0 bg-[var(--surface-2)] z-30 font-mono-tech text-[10px] uppercase text-[var(--muted)]">
                        {sectionView === "technical" ? "ENGINEERING SPEC" : "EVERYDAY ROW"}
                      </th>
                      {scored.map((s, idx) => (
                        <th key={s.printer.slug} className="p-3 align-top min-w-[185px] bg-[var(--surface-2)]">
                          <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: SERIES_COLORS[idx] }} />
                            <div className="font-extrabold text-sm truncate">
                              {s.printer.brand} {s.printer.model}
                            </div>
                          </div>
                          <div className="font-mono-tech text-[10.5px] text-[var(--muted)] mt-0.5">
                            {s.price.formatted} · SPEC {s.rawScore.toFixed(1)}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line-subtle)]">
                    {filterRows(sectionView === "technical" ? techRows : realLifeRows).map((row) => (
                      <tr key={row.label} className="hover:bg-[var(--surface-2)]/40">
                        <th className="p-3 sticky left-0 bg-[var(--surface)] z-10 font-bold text-[var(--ink-soft)] align-top border-r border-[var(--line-subtle)]">
                          <span>{row.label}</span>
                          {row.termId && <TermInfoIcon termId={row.termId} label={row.label} />}
                        </th>
                        {row.values.map((val, idx) => (
                          <td
                            key={idx}
                            className={`p-3 align-top ${
                              row.winnerIdx === idx ? "bg-[var(--green-soft)]/70 font-bold text-[var(--ink)]" : "text-[var(--ink-soft)]"
                            }`}
                          >
                            <TermText text={val} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

import { IS_STATIC, correctionIssueUrl, printerPageUrl } from "../lib/env";
import React, { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Check,
  Crown,
  ExternalLink,
  Flag,
  GitCompare,
  HelpCircle,
  MessageSquare,
  Plug,
  Printer as PrinterIcon,
  Save,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Star,
  ThumbsUp,
  TrendingDown,
  Volume2,
  X,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { formatMoney, resolveRegionalPrice } from "@shared/regions";
import { buildStarterCart } from "@shared/filaments";
import { computeAwardSeals, computeFreedomScore, computeSpeedReality, findPriceLadder, getFamilyTimeline } from "@shared/v6Tools";
import { computeRealLife, formatTemp, formatVolumeDims, formatWeight } from "@shared/realLife";
import { computeProsCons } from "@shared/prosCons";
import { computeMatchScore, computeRawBenchmark, SCORE_KEYS, SCORE_LABELS } from "@shared/scoring";
import { api, type PrinterCommunityPayload } from "../lib/api";
import { PrinterVisual } from "./PrinterVisual";
import { IsometricBuildBox } from "./IsometricBuildBox";
import { TermInfoIcon, TermText } from "./TermText";

type InspectorTab = "overview" | "history" | "community";

export const PrinterInspector: React.FC = () => {
  const {
    printers,
    inspectedSlug,
    setInspectedSlug,
    country,
    region,
    units,
    weights,
    filters,
    compareSlugs,
    toggleCompare,
    setCompareSlugs,
    setActiveTab,
    shortlistMap,
    toggleShortlist,
    saveShortlistNote,
    createPriceAlert,
    updatePrinterInState,
    showToast,
  } = useApp();

  const printer = useMemo(
    () => printers.find((p) => p.slug === inspectedSlug) ?? null,
    [printers, inspectedSlug]
  );

  const existingNote = printer ? shortlistMap.get(printer.slug)?.note ?? "" : "";
  const [noteDraft, setNoteDraft] = useState(existingNote);
  const [savingNote, setSavingNote] = useState(false);
  const [tab, setTab] = useState<InspectorTab>("overview");
  const [community, setCommunity] = useState<PrinterCommunityPayload | null>(null);
  const [commLoading, setCommLoading] = useState(false);

  // Review form state
  const [revAuthor, setRevAuthor] = useState("");
  const [revSkill, setRevSkill] = useState<"Beginner" | "Intermediate" | "Pro">("Beginner");
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revPros, setRevPros] = useState("");
  const [revCons, setRevCons] = useState("");
  const [revMonths, setRevMonths] = useState(3);
  const [submittingRev, setSubmittingRev] = useState(false);

  // Question & Answer form state
  const [qAuthor, setQAuthor] = useState("");
  const [qText, setQText] = useState("");
  const [submittingQ, setSubmittingQ] = useState(false);
  const [answeringId, setAnsweringId] = useState<number | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [answerAuthor, setAnswerAuthor] = useState("");
  const [targetAlertLocal, setTargetAlertLocal] = useState("");
  const [corrOpen, setCorrOpen] = useState(false);
  const [corrField, setCorrField] = useState("Price / Build Volume");
  const [corrVal, setCorrVal] = useState("");
  const [corrBy, setCorrBy] = useState("");

  useEffect(() => {
    setNoteDraft(existingNote);
    setTab("overview");
    setCommunity(null);
    setCorrOpen(false);
    setTargetAlertLocal("");
  }, [existingNote, inspectedSlug]);

  useEffect(() => {
    if (!inspectedSlug || IS_STATIC) {
      setCommunity(null);
      return;
    }
    let alive = true;
    setCommLoading(true);
    api
      .getPrinterCommunity(inspectedSlug)
      .then((data) => {
        if (alive) setCommunity(data);
      })
      .catch(() => {
        if (alive) setCommunity(null);
      })
      .finally(() => {
        if (alive) setCommLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [inspectedSlug]);

  // Compute 3 smart alternatives: Cheaper Rival, Bigger Upgrade, More Open-Source Rival
  const alternatives = useMemo(() => {
    if (!printer) return [];
    const pool = printers.filter((p) => p.slug !== printer.slug && !p.isUpcoming && p.technology === printer.technology);
    const curPrice = printer.priceUsd ?? 500;
    const curCube = Math.min(printer.buildX ?? 200, printer.buildY ?? 200, printer.buildZ ?? 200);

    const cheaper = pool
      .filter((p) => p.priceUsd != null && p.priceUsd < curPrice * 0.85)
      .sort((a, b) => computeMatchScore(b, weights, region, filters.goal) - computeMatchScore(a, weights, region, filters.goal))[0];

    const bigger = pool
      .filter((p) => Math.min(p.buildX ?? 0, p.buildY ?? 0, p.buildZ ?? 0) > curCube + 30)
      .sort((a, b) => computeMatchScore(b, weights, region, filters.goal) - computeMatchScore(a, weights, region, filters.goal))[0];

    const openRival = pool
      .filter((p) => p.scores.open > printer.scores.open + 1 && p.slug !== cheaper?.slug && p.slug !== bigger?.slug)
      .sort((a, b) => b.scores.open - a.scores.open)[0];

    const res: Array<{ label: string; item: typeof printer }> = [];
    if (cheaper) res.push({ label: "Cheaper Alternative", item: cheaper });
    if (bigger) res.push({ label: "Bigger Build Upgrade", item: bigger });
    if (openRival) res.push({ label: "More Open-Source Rival", item: openRival });
    return res;
  }, [printer, printers, weights, region, filters.goal]);

  if (!printer) return null;

  const matchScore = computeMatchScore(printer, weights, region, filters.goal);
  const rawBench = computeRawBenchmark(printer);
  const price = resolveRegionalPrice(printer, country);
  const starterCart = buildStarterCart(printer, price.amount, country);
  const awardSeals = computeAwardSeals(printer);
  const freedom = computeFreedomScore(printer);
  const speedReality = computeSpeedReality(printer);
  const priceLadder = findPriceLadder(printer, printers);
  const familyLine = getFamilyTimeline(printer.slug, printers);
  const rl = computeRealLife(printer, units);
  const { pros, cons } = computeProsCons(printer, country);
  const isCompared = compareSlugs.includes(printer.slug);
  const isStarred = shortlistMap.has(printer.slug);

  const sharePrinterUrl = async () => {
    const shareUrl = printerPageUrl(printer.slug);
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(`Direct link copied for ${printer.brand} ${printer.model}!`);
    } catch {
      showToast(shareUrl);
    }
  };

  const handleSaveNote = async () => {
    setSavingNote(true);
    try {
      await saveShortlistNote(printer.slug, noteDraft);
    } finally {
      setSavingNote(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revAuthor.trim() || !revTitle.trim()) return;
    setSubmittingRev(true);
    try {
      const res = await api.postReview(printer.slug, {
        author: revAuthor.trim(),
        regionCode: region,
        skillLevel: revSkill,
        rating: revRating,
        title: revTitle.trim(),
        pros: revPros.trim(),
        cons: revCons.trim(),
        monthsOwned: revMonths,
      });
      setCommunity((prev) => (prev ? { ...prev, reviews: res.reviews } : prev));
      if (res.printer) updatePrinterInState(res.printer);
      setRevAuthor("");
      setRevTitle("");
      setRevPros("");
      setRevCons("");
      showToast("Review saved!");
    } catch (err: any) {
      showToast(err?.message || "Could not post review");
    } finally {
      setSubmittingRev(false);
    }
  };

  const handleUpvoteReview = async (id: number) => {
    try {
      const res = await api.upvoteReview(id);
      setCommunity((prev) =>
        prev
          ? { ...prev, reviews: prev.reviews.map((r) => (r.id === id ? res.review : r)) }
          : prev
      );
    } catch {
      // ignore
    }
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qAuthor.trim() || !qText.trim()) return;
    setSubmittingQ(true);
    try {
      const res = await api.postQuestion(printer.slug, { author: qAuthor.trim(), question: qText.trim() });
      setCommunity((prev) => (prev ? { ...prev, questions: res.questions } : prev));
      setQAuthor("");
      setQText("");
      showToast("Question saved!");
    } catch (err: any) {
      showToast(err?.message || "Could not post question");
    } finally {
      setSubmittingQ(false);
    }
  };

  const handleAnswerQuestion = async (id: number) => {
    if (!answerText.trim()) return;
    try {
      const res = await api.answerQuestion(id, {
        answer: answerText.trim(),
        answeredBy: answerAuthor.trim() || "Community Owner",
      });
      setCommunity((prev) => (prev ? { ...prev, questions: res.questions } : prev));
      setAnsweringId(null);
      setAnswerText("");
      setAnswerAuthor("");
      showToast("Answer saved!");
    } catch (err: any) {
      showToast(err?.message || "Could not save answer");
    }
  };

  const dbVal = printer.noiseDb;
  const dbPct = dbVal != null ? Math.max(10, Math.min(100, ((dbVal - 35) / 30) * 100)) : 0;

  // Convert USD price history points to local region currency cleanly
  const localMult = country.fxRate * country.taxMultiplier;
  const historyPoints = community?.history ?? [];
  const deal = community?.deal ?? printer.deal;
  const reviews = community?.reviews ?? [];
  const questions = community?.questions ?? [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print" role="dialog" aria-label={`${printer.brand} ${printer.model} inspector`}>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setInspectedSlug(null)} />

      <div className="relative z-10 w-full max-w-2xl h-full bg-[var(--surface)] border-l border-[var(--line)] shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky Inspector Header */}
        <div className="px-4 sm:px-5 pt-3.5 pb-2.5 border-b border-[var(--line)] bg-[var(--surface)] space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--orange)]">
                {printer.brand} // {printer.technology} // SPEC {rawBench.score.toFixed(1)} // FIT {matchScore.toFixed(1)}
              </div>
              <h2 className="text-lg font-extrabold truncate">{printer.model}</h2>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={sharePrinterUrl}
                title="Copy direct shareable printer link"
                aria-label="Share printer link"
                className="p-2 rounded border border-[var(--line)] bg-[var(--surface-2)] text-[var(--cyan)] hover:border-[var(--cyan)]"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                title="Print or save PDF spec sheet"
                className="p-2 rounded border border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink-soft)] hover:text-[var(--ink)]"
              >
                <PrinterIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => toggleShortlist(printer.slug)}
                className={`p-2 rounded border ${
                  isStarred
                    ? "border-[var(--amber)] bg-[var(--amber-soft)] text-[var(--amber)]"
                    : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)]"
                }`}
                title="Save to Shortlist"
              >
                <Star className={`w-4 h-4 ${isStarred ? "fill-current" : ""}`} />
              </button>
              <button
                type="button"
                onClick={() => toggleCompare(printer.slug)}
                className={`inline-flex items-center gap-1 px-2.5 py-2 rounded border font-mono-tech text-[11px] font-bold ${
                  isCompared
                    ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]"
                    : "bg-[var(--orange)] text-white border-[var(--orange)]"
                }`}
              >
                {isCompared ? <Check className="w-3.5 h-3.5" /> : <GitCompare className="w-3.5 h-3.5" />}
                {isCompared ? "PINNED" : "+ COMPARE"}
              </button>
              <button
                type="button"
                onClick={() => setInspectedSlug(null)}
                aria-label="Close inspector"
                className="p-2 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--ink)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* V4 Inspector Drawer Tabs */}
          {!IS_STATIC && (
          <div className="flex items-center gap-1.5 font-mono-tech text-[11px]">
            {(
              [
                ["overview", "Overview & 3D Box"],
                ["history", "📈 Price History"],
                ["community", `💬 Reviews & Q&A (${reviews.length + questions.length})`],
              ] as Array<[InspectorTab, string]>
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded font-bold transition-colors ${
                  tab === id
                    ? "bg-[var(--ink)] text-[var(--bg)]"
                    : "bg-[var(--surface-2)] text-[var(--ink-soft)] hover:text-[var(--ink)]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 text-xs">
          {/* ==================== TAB 1: OVERVIEW & SPECS ==================== */}
          {tab === "overview" && (
            <>
              {/* Hero Grid: Photo + Regional Pricing & Starter Cost */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                <div className="sm:col-span-5">
                  <PrinterVisual printer={printer} />
                </div>
                <div className="sm:col-span-7 space-y-3">
                  <div className="p-3.5 rounded-lg lab-subpanel space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <div className="font-mono-tech text-[10px] uppercase text-[var(--muted)]">
                          {country.flag} {country.name} Price
                        </div>
                        <div className="font-mono-tech text-2xl font-black">{price.formatted}</div>
                      </div>
                      <div className="text-right space-y-1">
                        <span
                          className={`inline-block font-mono-tech text-[10px] font-bold px-2 py-0.5 rounded ${
                            price.isVerifiedLocal
                              ? "bg-[var(--green-soft)] text-[var(--green)]"
                              : "bg-[var(--amber-soft)] text-[var(--amber)]"
                          }`}
                        >
                          {price.badgeText}
                        </span>
                        {deal && (deal.tier === "all_time_low" || deal.tier === "below_avg") && (
                          <div>
                            <span
                              title={deal.verdict}
                              className="inline-block font-mono-tech text-[10px] font-extrabold px-2 py-0.5 rounded bg-[var(--green-soft)] text-[var(--green)]"
                            >
                              {deal.label}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-[var(--muted)]">{price.taxCaption}</p>

                    {/* True Day-1 Starter Budget */}
                    <div className="pt-2 border-t border-[var(--line)] flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-[var(--ink)]">
                          True First-Day Budget <TermInfoIcon termId="starter-cost" label="First-day cost" />
                        </div>
                        <div className="text-[11px] text-[var(--muted)]">{price.starterItemsSummary}</div>
                      </div>
                      <div className="font-mono-tech font-extrabold text-sm text-[var(--orange)] shrink-0">
                        {price.starterTotalFormatted}
                      </div>
                    </div>
                  </div>

                  {/* Voltage & Regional Power Safety + 1-Click Benchmark vs P1S + OG Card */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] text-[11px]">
                    <span className="inline-flex items-center gap-1.5">
                      <Plug className="w-3.5 h-3.5 text-[var(--cyan)] shrink-0" />
                      <b>{country.shortName} Power:</b> {country.voltage} · ~{printer.powerWatts ?? 300}W
                      <TermInfoIcon termId="voltage-psu" label="Voltage safety" />
                    </span>
                    <div className="flex items-center gap-2">
                      {printer.slug !== "bambu-p1s" && (
                        <button
                          type="button"
                          onClick={() => {
                            setCompareSlugs([printer.slug, "bambu-p1s"]);
                            setInspectedSlug(null);
                            setActiveTab("compare");
                          }}
                          className="font-mono-tech text-[10px] font-bold text-[var(--orange)] hover:underline"
                        >
                          Compare vs P1S →
                        </button>
                      )}
                      {IS_STATIC ? (
                        <a href={printerPageUrl(printer.slug)} className="font-mono-tech text-[10px] font-bold text-[var(--cyan)] hover:underline">
                          Full page →
                        </a>
                      ) : (
                        <>
                      <a
                        href={`/og/${encodeURIComponent(printer.slug)}.svg`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono-tech text-[10px] font-bold text-[var(--cyan)] hover:underline"
                      >
                        Share Card ↗
                      </a>
                      <button
                        type="button"
                        onClick={async () => {
                          const code = `<iframe src="${window.location.origin}/embed/printer/${encodeURIComponent(printer.slug)}" width="100%" height="145" style="border:0;border-radius:10px" loading="lazy"></iframe>`;
                          try {
                            await navigator.clipboard.writeText(code);
                            showToast("Copied Embed Widget <iframe> HTML!");
                          } catch {
                            showToast(code);
                          }
                        }}
                        className="font-mono-tech text-[10px] font-bold text-[var(--muted)] hover:text-[var(--ink)]"
                      >
                        &lt;/&gt; Embed
                      </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* V6 Algorithmic PRINTRIX Verified Seals */}
              {awardSeals.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {awardSeals.map((seal) => (
                    <span
                      key={seal.id}
                      title={seal.tip}
                      className={`font-mono-tech text-[10px] font-extrabold px-2 py-1 rounded border ${
                        seal.tone === "green"
                          ? "bg-[var(--green-soft)] border-[var(--green)]/35 text-[var(--green)]"
                          : seal.tone === "cyan"
                          ? "bg-[var(--cyan-soft)] border-[var(--cyan)]/35 text-[var(--cyan)]"
                          : seal.tone === "purple"
                          ? "bg-purple-500/15 border-purple-400/35 text-purple-600 dark:text-purple-300"
                          : "bg-[var(--orange-soft)] border-[var(--orange)]/35 text-[var(--orange)]"
                      }`}
                    >
                      {seal.label}
                    </span>
                  ))}
                </div>
              )}

              {/* V6 Marketing vs Real-World Speed + Right-to-Repair Privacy Scorecard */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg border border-[var(--line)] bg-[var(--bg)] space-y-1.5">
                  <div className="font-mono-tech text-[9.5px] font-bold uppercase text-[var(--orange)]">
                    MAKER'S CLAIM VS. ESTIMATED SPEED
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-1.5 font-mono-tech">
                    <span className="text-[11px] text-[var(--muted)] line-through">{speedReality.claimed}</span>
                    <span className="text-xs font-black text-[var(--green)]">→ {speedReality.realWorld}</span>
                  </div>
                  <p className="text-[11px] text-[var(--ink-soft)] leading-snug">{speedReality.explanation}</p>
                </div>

                <div className="p-3 rounded-lg border border-[var(--line)] bg-[var(--bg)] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[9.5px] font-bold uppercase text-[var(--cyan)]">
                      PRIVACY &amp; RIGHT-TO-REPAIR SCORE
                    </span>
                    <span className="font-mono-tech text-xs font-black text-[var(--ink)]">
                      {freedom.grade} ({freedom.score}/100)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1 font-mono-tech text-[9.5px]">
                    <span className={`px-1.5 py-0.5 rounded ${freedom.offlineLan ? "bg-[var(--green-soft)] text-[var(--green)]" : "bg-[var(--red-soft)] text-[var(--red)]"}`}>
                      {freedom.offlineLan ? "✓ Offline LAN" : "✕ Cloud Req"}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded ${freedom.openFirmware ? "bg-[var(--green-soft)] text-[var(--green)]" : "bg-[var(--amber-soft)] text-[var(--amber)]"}`}>
                      {freedom.openFirmware ? "✓ Open OS" : "Closed FW"}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded ${freedom.thirdPartySlicer ? "bg-[var(--green-soft)] text-[var(--green)]" : "bg-[var(--red-soft)] text-[var(--red)]"}`}>
                      {freedom.thirdPartySlicer ? "✓ Open Slicers" : "Locked Slicer"}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--ink-soft)] leading-snug">{freedom.summary}</p>
                </div>
              </div>

              {/* V6 "Why Spend More?" Price-Step Comparison Ladder */}
              {priceLadder.length > 0 && (
                <div className="p-3.5 rounded-lg border border-[var(--line)] bg-[var(--surface-2)]/60 space-y-2">
                  <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--ink)]">
                    "WHY SPEND MORE OR LESS?" PRICE-STEP LADDER
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {priceLadder.map((rung) => (
                      <button
                        key={rung.printer.slug}
                        type="button"
                        onClick={() => setInspectedSlug(rung.printer.slug)}
                        className="text-left p-2.5 rounded border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--orange)] space-y-1 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-1 font-mono-tech text-[10px] font-extrabold">
                          <span className={rung.direction === "step_down" ? "text-[var(--green)]" : "text-[var(--orange)]"}>
                            {rung.direction === "step_down" ? "↓ STEP DOWN (SAVE)" : "↑ STEP UP (UPGRADE)"}
                          </span>
                          <span>{resolveRegionalPrice(rung.printer, country).formatted}</span>
                        </div>
                        <div className="font-black text-xs">{rung.printer.brand} {rung.printer.model}</div>
                        {rung.highlights.map((h, i) => (
                          <div key={i} className="text-[10.5px] text-[var(--ink-soft)]">• {h}</div>
                        ))}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* V6 Printer Generation Family Timeline */}
              {familyLine && (
                <div className="p-3 rounded-lg border border-[var(--line)] bg-[var(--bg)] space-y-2">
                  <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--muted)]">
                    GENERATION LINEUP · {familyLine.name}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {familyLine.members.map((m) => (
                      <button
                        key={m.slug}
                        type="button"
                        onClick={() => setInspectedSlug(m.slug)}
                        className={`px-2 py-1 rounded border text-[11px] font-bold ${
                          m.slug === printer.slug
                            ? "bg-[var(--orange)] text-white border-[var(--orange)]"
                            : "bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--cyan)]"
                        }`}
                      >
                        {m.model.replace(/\s*\([^)]*\)/g, "").trim()} ({m.released ?? "New"}) · SPEC {m.rawBenchmarkScore}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Hardware Spec Score 5-Pillar Breakdown */}
              <div className="p-4 rounded-lg border border-[var(--orange)]/40 bg-[var(--orange-soft)]/30 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-mono-tech text-[10px] font-extrabold uppercase text-[var(--orange)] flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5" /> HARDWARE SPEC SCORE (IGNORES PRICE &amp; STOCK)
                  </div>
                  <div className="font-mono-tech text-base font-black text-[var(--orange)]">
                    {rawBench.score.toFixed(1)} / 100
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono-tech text-[10px]">
                  {(
                    [
                      ["Precision", rawBench.breakdown.precision],
                      ["Speed/Flow", rawBench.breakdown.speedFlow],
                      ["Thermal/Mat", rawBench.breakdown.thermalMaterials],
                      ["Mechanics", rawBench.breakdown.mechanics],
                      ["Capability", rawBench.breakdown.capability],
                    ] as const
                  ).map(([lbl, val]) => (
                    <div key={lbl} className="p-2 rounded bg-[var(--surface)] border border-[var(--line)] space-y-1">
                      <div className="flex justify-between">
                        <span className="text-[var(--muted)]">{lbl}</span>
                        <span className="font-extrabold">{val.toFixed(0)}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
                        <div className="h-full bg-[var(--orange)]" style={{ width: `${val}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Regional Buy Links */}
              <div className="space-y-2">
                <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  WHERE TO BUY IN {country.flag} {country.name.toUpperCase()}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {price.allListings.map((l, idx) => (
                    <a
                      key={`${l.retailer}-${idx}`}
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 px-3 py-2.5 rounded border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--orange)] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--ink)] truncate">{l.retailer}</div>
                        <div className="text-[10.5px] text-[var(--muted)] truncate">
                          {l.dealType}{" "}
                          {l.priceLocal ? `· ${country.symbol}${Math.round(l.priceLocal).toLocaleString()}` : "· Check live price"}
                        </div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-[var(--orange)] shrink-0" />
                    </a>
                  ))}
                </div>
              </div>

              {/* V4 Interactive Isometric 3D Build Volume Visualizer */}
              <IsometricBuildBox
                buildX={printer.buildX}
                buildY={printer.buildY}
                buildZ={printer.buildZ}
                units={units}
                compact
                defaultObjId={printer.technology === "Resin" ? "mini" : "helmet"}
              />

              {/* V5 "Build My Starter Cart" (Day-1 + First 90-Day Hidden Cost Breakdown) */}
              <div className="p-3.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-tech text-[10px] font-bold uppercase text-[var(--cyan)] inline-flex items-center gap-1.5">
                    <ShoppingBag className="w-3.5 h-3.5" /> STARTER CART &amp; 90-DAY TRUE BUDGET ({country.currency})
                  </span>
                  <span className="font-mono-tech text-[11px] font-bold">
                    Day-1: <b className="text-[var(--orange)]">{starterCart.dayOneTotal}</b> · 90-Day: <b>{starterCart.ninetyDayTotal}</b>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {starterCart.items.map((it) => (
                    <div key={it.name} className="p-2 rounded bg-[var(--surface-2)] border border-[var(--line-subtle)] flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-[11px] truncate">
                          {it.essential ? "✓ " : "+ "}
                          {it.name}
                        </div>
                        <div className="text-[10px] text-[var(--muted)]">{it.why}</div>
                      </div>
                      <span className="font-mono-tech text-[11px] font-bold shrink-0">{it.formatted}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Plain-English Real-Life Breakdown + Noise Gauge */}
              <div className="p-4 rounded-lg lab-subpanel space-y-3">
                <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--orange)]">
                  EVERYDAY REAL-LIFE VIEW (ZERO JARGON)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="font-bold text-[var(--muted)]">Best For</div>
                    <div className="font-semibold text-[var(--ink)] mt-0.5">{rl.jobsText}</div>
                  </div>
                  <div>
                    <div className="font-bold text-[var(--muted)]">What It Can Make</div>
                    <div className="text-[var(--ink)] mt-0.5">{rl.canMake}</div>
                  </div>
                  <div>
                    <div className="font-bold text-[var(--muted)]">First Day Experience</div>
                    <TermText text={rl.firstDay} className="text-[var(--ink)] mt-0.5 block" />
                  </div>
                  <div>
                    <div className="font-bold text-[var(--muted)]">Speed Reality Check</div>
                    <TermText text={rl.benchyEstimate} className="text-[var(--ink)] mt-0.5 block" />
                  </div>
                  <div>
                    <div className="font-bold text-[var(--muted)]">Strong Plastics &amp; Materials</div>
                    <TermText text={rl.strongPlastic} className="text-[var(--ink)] mt-0.5 block" />
                  </div>
                  <div>
                    <div className="font-bold text-[var(--muted)]">Multi-Color Capability</div>
                    <TermText text={rl.multiColor} className="text-[var(--ink)] mt-0.5 block" />
                  </div>
                  <div>
                    <div className="font-bold text-[var(--muted)]">PC Slicer &amp; Phone App</div>
                    <div className="text-[var(--ink)] mt-0.5">
                      <TermText text={printer.software.slicer} /> · {printer.software.phoneSummary}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-[var(--muted)]">Desk Space Required</div>
                    <div className="text-[var(--ink)] mt-0.5">{rl.deskSpace}</div>
                  </div>
                </div>

                {/* Room Safety + Noise Gauge */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <div
                    className={`p-2.5 rounded border text-[11.5px] flex items-start gap-2 ${
                      rl.roomSafety.bedroomSafe
                        ? "bg-[var(--green-soft)] border-[var(--green)]/30 text-[var(--ink)]"
                        : "bg-[var(--amber-soft)] border-[var(--amber)]/30 text-[var(--ink)]"
                    }`}
                  >
                    {rl.roomSafety.bedroomSafe ? (
                      <ShieldCheck className="w-4 h-4 text-[var(--green)] shrink-0 mt-0.5" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-[var(--amber)] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <b>Room Safety: </b>
                      {rl.roomSafety.summary}
                    </div>
                  </div>

                  <div className="p-2.5 rounded border border-[var(--line)] bg-[var(--bg)] space-y-1.5">
                    <div className="flex items-center justify-between font-mono-tech text-[10px]">
                      <span className="text-[var(--muted)] inline-flex items-center gap-1">
                        <Volume2 className="w-3 h-3" /> NOISE
                      </span>
                      <span className="font-bold">{dbVal != null ? `${Math.round(dbVal)} dB` : "Unlisted"}</span>
                    </div>
                    <div className="h-2 rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 relative">
                      {dbVal != null && (
                        <div
                          className="absolute top-0 bottom-0 w-1.5 bg-white border border-black"
                          style={{ left: `calc(${dbPct}% - 3px)` }}
                        />
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--ink-soft)]">{rl.noiseAnalogy}</div>
                  </div>
                </div>
              </div>

              {/* Pros & Cons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-lg border border-[var(--green)]/30 bg-[var(--green-soft)]/50 space-y-1.5">
                  <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--green)]">PROS (STRENGTHS)</div>
                  {pros.map((x, i) => (
                    <div key={i} className="flex gap-1.5 text-[11.5px]">
                      <span className="text-[var(--green)] font-bold">✓</span>
                      <TermText text={x} />
                    </div>
                  ))}
                </div>
                <div className="p-3.5 rounded-lg border border-[var(--red)]/30 bg-[var(--red-soft)]/50 space-y-1.5">
                  <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--red)]">CONS (WATCH OUT FOR)</div>
                  {cons.map((x, i) => (
                    <div key={i} className="flex gap-1.5 text-[11.5px]">
                      <span className="text-[var(--red)] font-bold">✕</span>
                      <TermText text={x} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Personal SQLite Buying Notes */}
              <div className="p-3.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[10px] font-bold uppercase text-[var(--muted)]">
                    YOUR PERSONAL NOTES (SAVED ON THIS DEVICE)
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveNote}
                    disabled={savingNote}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--ink)] text-[var(--bg)] font-mono-tech text-[10px] font-bold"
                  >
                    <Save className="w-3 h-3" /> {savingNote ? "SAVING..." : "SAVE NOTE"}
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="E.g. Found combo deal on Amazon, check filament bundle price..."
                  className="w-full p-2 rounded border border-[var(--line)] bg-[var(--surface)] text-xs focus:outline-none focus:border-[var(--orange)]"
                />
              </div>

              {/* Smart Similar Alternatives */}
              {alternatives.length > 0 && (
                <div className="space-y-2">
                  <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    SMART ALTERNATIVES TO CONSIDER
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {alternatives.map(({ label, item }) => {
                      const ap = resolveRegionalPrice(item, country);
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => setInspectedSlug(item.slug)}
                          className="text-left p-2.5 rounded border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--orange)] transition-colors"
                        >
                          <div className="font-mono-tech text-[10px] font-bold text-[var(--orange)]">{label}</div>
                          <div className="font-bold text-xs truncate mt-0.5">
                            {item.brand} {item.model}
                          </div>
                          <div className="font-mono-tech text-[11px] text-[var(--muted)] mt-0.5">{ap.formatted}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Full Technical Specification Sheet */}
              <details className="rounded-lg border border-[var(--line)] bg-[var(--bg)]" open>
                <summary className="px-3.5 py-2.5 cursor-pointer font-mono-tech text-[11px] font-bold uppercase tracking-wider flex items-center justify-between">
                  <span>FULL TECHNICAL SPECIFICATION SHEET</span>
                  <span className="text-[var(--muted)]">CAD DATA</span>
                </summary>
                <div className="px-3.5 pb-3.5 space-y-4 border-t border-[var(--line-subtle)] pt-3">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {SCORE_KEYS.map((k) => {
                      const val = printer.scores[k];
                      return (
                        <div key={k} className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-[var(--muted)]">{SCORE_LABELS[k].pro}</span>
                            <span className="font-mono-tech font-bold">{val.toFixed(1)}</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
                            <div className="h-full bg-[var(--orange)]" style={{ width: `${val * 10}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="divide-y divide-[var(--line-subtle)] font-mono-tech text-[11px]">
                    {[
                      ["Technology", printer.technology],
                      ["Motion / Optical System", printer.motion],
                      ["Enclosure", `${printer.enclosure} · Chamber: ${printer.chamberHeating}`],
                      ["Build Volume", formatVolumeDims(printer, units)],
                      ["Build Litres", printer.buildLitres ? `${printer.buildLitres} L` : "TBA"],
                      ["Max Speed", printer.maxSpeed ? (printer.technology === "Resin" ? `${printer.maxSpeed} mm/hr` : `${printer.maxSpeed} mm/s`) : "—"],
                      ["Max Acceleration", printer.maxAccel ? `${printer.maxAccel.toLocaleString()} mm/s²` : "—"],
                      ["Volumetric Flow", printer.maxFlow ? `${printer.maxFlow} mm³/s` : "—"],
                      ["Hotend / Bed Max Temp", printer.technology === "Resin" ? "UV Photopolymer" : `${formatTemp(printer.hotendMax, units)} / ${formatTemp(printer.bedMax, units)}`],
                      ["Nozzle / Optics", `${printer.nozzle}${printer.hardenedNozzle ? " (Hardened)" : ""}${printer.quickSwapNozzle ? " · Quick-swap" : ""}`],
                      ["Extruder / Vat", printer.extruderType],
                      ["Layer Resolution", printer.layerResMicrons],
                      ["Materials", printer.materialsText],
                      ["Multi-Color / Material", printer.multiMaterial],
                      ["Auto Bed Leveling", printer.autoLeveling ? "Yes" : "Manual"],
                      ["Camera & AI Detection", `${printer.camera ? "Yes" : "No"}${printer.aiDetection ? " + AI Detection" : ""}`],
                      ["Air Filtration", printer.airFilter],
                      ["Build Plate Surface", printer.bedSurface],
                      ["Firmware & Connectivity", `${printer.firmware} · ${printer.connectivity}`],
                      ["LAN-Only Privacy", printer.software.lanOnly ? "Supported (Offline OK)" : "Cloud Required"],
                      ["Weight", formatWeight(printer.weightKg, units)],
                      ["Est. Assembly Time", rl.assemblyLabel],
                      ["Warranty", printer.warranty],
                    ].map(([label, val]) => (
                      <div key={label} className="py-1.5 flex items-start justify-between gap-4">
                        <span className="text-[var(--muted)] shrink-0">{label}</span>
                        <span className="text-right font-semibold text-[var(--ink)]">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </details>

              <div className="p-3 rounded-lg border border-[var(--line)] bg-[var(--bg)] text-[11px] text-[var(--muted)] space-y-1">
                <div>
                  <b className="text-[var(--ink)]">Where this data comes from:</b> {printer.dataNote}
                </div>
                <a
                  href={correctionIssueUrl(`${printer.brand} ${printer.model}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-bold text-[var(--cyan)] hover:underline"
                >
                  Report a wrong spec, price or link
                </a>
              </div>
            </>
          )}

          {/* ==================== TAB 2: PRICE HISTORY & DEAL INTELLIGENCE ==================== */}
          {tab === "history" && (
            <div className="space-y-4">
              {commLoading ? (
                <div className="p-8 text-center text-[var(--muted)] font-mono-tech">Loading price history...</div>
              ) : (
                <>
                  {/* Is Now a Good Time to Buy? Verdict Card */}
                  <div
                    className={`p-4 rounded-lg border space-y-2 ${
                      deal?.tier === "all_time_low" || deal?.tier === "below_avg"
                        ? "border-[var(--green)]/45 bg-[var(--green-soft)]/50"
                        : deal?.tier === "above_avg"
                        ? "border-[var(--amber)]/45 bg-[var(--amber-soft)]/50"
                        : "border-[var(--line)] bg-[var(--surface-2)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tech text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                        <TrendingDown className="w-3.5 h-3.5 text-[var(--orange)]" /> IS NOW A GOOD TIME TO BUY?
                      </span>
                      {deal && (
                        <span className="font-mono-tech text-[11px] font-black px-2 py-0.5 rounded bg-[var(--surface)] border border-[var(--line)]">
                          {deal.label}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-[var(--ink)]">{deal?.verdict ?? "Price tracking active."}</p>
                    <div className="grid grid-cols-3 gap-2 pt-2 font-mono-tech">
                      <div className="p-2 rounded bg-[var(--surface)] border border-[var(--line-subtle)]">
                        <div className="text-[9.5px] text-[var(--muted)]">LOWEST</div>
                        <div className="text-sm font-black text-[var(--green)]">
                          {deal?.minUsd ? formatMoney(Math.round(deal.minUsd * localMult), country) : price.formatted}
                        </div>
                      </div>
                      <div className="p-2 rounded bg-[var(--surface)] border border-[var(--line-subtle)]">
                        <div className="text-[9.5px] text-[var(--muted)]">AVERAGE</div>
                        <div className="text-sm font-black">
                          {deal?.avgUsd ? formatMoney(Math.round(deal.avgUsd * localMult), country) : price.formatted}
                        </div>
                      </div>
                      <div className="p-2 rounded bg-[var(--surface)] border border-[var(--line-subtle)]">
                        <div className="text-[9.5px] text-[var(--muted)]">HIGHEST</div>
                        <div className="text-sm font-black text-[var(--muted)]">
                          {deal?.maxUsd ? formatMoney(Math.round(deal.maxUsd * localMult), country) : price.formatted}
                        </div>
                      </div>
                    </div>

                    {/* V5 Quick Target Price-Drop Alert */}
                    {price.amount != null && (
                      <div className="pt-2 border-t border-[var(--line-subtle)] flex flex-wrap items-center gap-2">
                        <span className="font-mono-tech text-[10px] font-bold text-[var(--ink-soft)] inline-flex items-center gap-1">
                          <Bell className="w-3 h-3 text-[var(--orange)]" /> ALERT ME IF BELOW ({country.symbol}):
                        </span>
                        <input
                          type="number"
                          value={targetAlertLocal}
                          onChange={(e) => setTargetAlertLocal(e.target.value)}
                          placeholder={String(Math.round(price.amount * 0.9))}
                          className="w-24 px-2 py-1 rounded border border-[var(--line)] bg-[var(--surface)] font-mono-tech text-xs font-bold"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const val = Number(targetAlertLocal || Math.round(price.amount! * 0.9));
                            if (val > 0) {
                              await createPriceAlert(printer.slug, Math.max(50, Math.round(val / Math.max(0.01, localMult))), "From Inspector");
                              setTargetAlertLocal("");
                            }
                          }}
                          className="px-2.5 py-1 rounded bg-[var(--orange)] text-white font-bold text-[11px]"
                        >
                          Save Alert
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Recorded price chart */}
                  {historyPoints.length >= 2 ? (
                    <div className="p-4 rounded-lg border border-[var(--line)] bg-[var(--bg)] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tech text-[10px] font-bold uppercase text-[var(--muted)]">
                          RECORDED PRICES ({country.flag} {country.currency})
                        </span>
                        <span className="font-mono-tech text-[10px] text-[var(--cyan)]">
                          Auto-appends on every Live Sync
                        </span>
                      </div>

                      {(() => {
                        const vals = historyPoints.map((h) => Math.round(h.priceUsd * localMult));
                        const minV = Math.min(...vals) * 0.92;
                        const maxV = Math.max(...vals) * 1.06;
                        const span = Math.max(1, maxV - minV);
                        const w = 520;
                        const h = 175;
                        const padL = 62;
                        const padR = 20;
                        const padT = 18;
                        const padB = 30;
                        const plotW = w - padL - padR;
                        const plotH = h - padT - padB;

                        const coords = historyPoints.map((pt, i) => {
                          const v = Math.round(pt.priceUsd * localMult);
                          const x = padL + (i / Math.max(1, historyPoints.length - 1)) * plotW;
                          const y = padT + plotH - ((v - minV) / span) * plotH;
                          return { x, y, v, date: pt.recordedAt.slice(5) };
                        });

                        const linePts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
                        const areaPts = `${padL},${padT + plotH} ${linePts} ${padL + plotW},${padT + plotH}`;

                        return (
                          <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
                            {[0, 0.5, 1].map((t) => {
                              const y = padT + plotH - t * plotH;
                              const labelV = Math.round(minV + t * span);
                              return (
                                <g key={t}>
                                  <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="var(--line-subtle)" strokeWidth="1" />
                                  <text x={padL - 8} y={y + 3} textAnchor="end" fontSize="9.5" fill="var(--muted)" fontFamily="monospace">
                                    {formatMoney(labelV, country)}
                                  </text>
                                </g>
                              );
                            })}
                            <polygon points={areaPts} fill="var(--orange)" fillOpacity="0.16" />
                            <polyline points={linePts} fill="none" stroke="var(--orange)" strokeWidth="2.5" strokeLinejoin="round" />
                            {coords.map((c, i) => (
                              <g key={i}>
                                <circle cx={c.x} cy={c.y} r="4" fill="var(--surface)" stroke="var(--orange)" strokeWidth="2" />
                                <text x={c.x} y={h - 10} textAnchor="middle" fontSize="9" fill="var(--muted)" fontFamily="monospace">
                                  {c.date}
                                </text>
                              </g>
                            ))}
                          </svg>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="p-6 rounded-lg border border-[var(--line)] bg-[var(--bg)] text-center text-[var(--muted)]">
                      No historical price snapshots yet for this announced/unpriced model.
                    </div>
                  )}

                  {/* Snapshot Ledger Table */}
                  {historyPoints.length > 0 && (
                    <div className="rounded-lg border border-[var(--line)] overflow-hidden">
                      <table className="w-full text-left font-mono-tech text-[11px]">
                        <thead className="bg-[var(--surface-2)] text-[10px] uppercase text-[var(--muted)]">
                          <tr>
                            <th className="px-3 py-2">Date</th>
                            <th className="px-3 py-2">Local Est. ({country.currency})</th>
                            <th className="px-3 py-2">USD Base</th>
                            <th className="px-3 py-2">Source</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--line-subtle)] bg-[var(--bg)]">
                          {[...historyPoints].reverse().map((pt, i) => (
                            <tr key={i}>
                              <td className="px-3 py-1.5">{pt.recordedAt}</td>
                              <td className="px-3 py-1.5 font-bold">{formatMoney(Math.round(pt.priceUsd * localMult), country)}</td>
                              <td className="px-3 py-1.5 text-[var(--muted)]">${Math.round(pt.priceUsd)}</td>
                              <td className="px-3 py-1.5 text-[var(--muted)]">{pt.source}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ==================== TAB 3: COMMUNITY OWNER REVIEWS & BEGINNER Q&A ==================== */}
          {tab === "community" && (
            <div className="space-y-6">
              {/* Owner Reviews Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--orange)] flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" /> OWNER REVIEWS ({reviews.length})
                  </div>
                  {printer.ratingAvg != null && (
                    <span className="font-mono-tech text-xs font-black text-[var(--amber)]">
                      ★ {printer.ratingAvg.toFixed(1)} / 5.0
                    </span>
                  )}
                </div>

                {reviews.length === 0 ? (
                  <div className="p-4 rounded-lg border border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]">
                    No owner reviews yet for {printer.brand} {printer.model}. Own it? Share your honest Pros &amp; Cons below!
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {reviews.map((r) => (
                      <article key={r.id} className="p-3.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[var(--amber)] font-bold">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                              <span className="font-black text-xs">{r.title}</span>
                            </div>
                            <div className="font-mono-tech text-[10px] text-[var(--muted)] mt-0.5">
                              {r.author} · {r.regionCode} · {r.skillLevel} · Owned {r.monthsOwned} mo
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleUpvoteReview(r.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--cyan)] font-mono-tech text-[10px] font-bold shrink-0"
                          >
                            <ThumbsUp className="w-3 h-3 text-[var(--cyan)]" /> {r.helpfulCount}
                          </button>
                        </div>
                        {r.pros && (
                          <div className="text-[11.5px]">
                            <span className="font-bold text-[var(--green)]">✓ Pros: </span>
                            {r.pros}
                          </div>
                        )}
                        {r.cons && (
                          <div className="text-[11.5px]">
                            <span className="font-bold text-[var(--red)]">✕ Cons: </span>
                            {r.cons}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}

                {/* Submit Owner Review Form */}
                <form onSubmit={handleSubmitReview} className="p-3.5 rounded-lg lab-subpanel space-y-2.5">
                  <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--ink)]">
                    + ADD YOUR OWNER REVIEW 
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      value={revAuthor}
                      onChange={(e) => setRevAuthor(e.target.value)}
                      placeholder="Your name (e.g. Alex M.)"
                      className="px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs"
                    />
                    <select
                      value={revSkill}
                      onChange={(e) => setRevSkill(e.target.value as any)}
                      className="px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs"
                    >
                      <option value="Beginner">Beginner Owner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Pro">Pro / Print Farm</option>
                    </select>
                    <div className="flex items-center gap-2">
                      <select
                        value={revRating}
                        onChange={(e) => setRevRating(Number(e.target.value))}
                        className="flex-1 px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs font-bold"
                      >
                        <option value={5}>★★★★★ (5)</option>
                        <option value={4}>★★★★☆ (4)</option>
                        <option value={3}>★★★☆☆ (3)</option>
                        <option value={2}>★★☆☆☆ (2)</option>
                        <option value={1}>★☆☆☆☆ (1)</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        max={120}
                        value={revMonths}
                        onChange={(e) => setRevMonths(Number(e.target.value))}
                        title="Months owned"
                        className="w-16 px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs font-mono-tech"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    required
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                    placeholder="Short headline (e.g. Zero bed-leveling headaches after 6 months!)"
                    className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={revPros}
                      onChange={(e) => setRevPros(e.target.value)}
                      placeholder="Best pros..."
                      className="px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs"
                    />
                    <input
                      type="text"
                      value={revCons}
                      onChange={(e) => setRevCons(e.target.value)}
                      placeholder="Honest cons / quirks..."
                      className="px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submittingRev}
                    className="px-3.5 py-1.5 rounded bg-[var(--orange)] text-white font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" /> {submittingRev ? "Posting..." : "Post Owner Review"}
                  </button>
                </form>
              </div>

              {/* Beginner Q&A Section */}
              <div className="space-y-3 pt-4 border-t border-[var(--line)]">
                <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--cyan)] flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5" /> BEGINNER Q&amp;A ({questions.length})
                </div>

                {questions.length === 0 ? (
                  <div className="p-4 rounded-lg border border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]">
                    No questions asked yet about {printer.model}. Ask anything about noise, filament, or room setup below!
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {questions.map((q) => (
                      <div key={q.id} className="p-3.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] space-y-2">
                        <div>
                          <div className="font-bold text-xs text-[var(--ink)]">Q: {q.question}</div>
                          <div className="font-mono-tech text-[10px] text-[var(--muted)]">Asked by {q.author}</div>
                        </div>
                        {q.answer ? (
                          <div className="p-2.5 rounded bg-[var(--green-soft)]/50 border border-[var(--green)]/25 text-[11.5px]">
                            <span className="font-extrabold text-[var(--green)]">A ({q.answeredBy || "Community"}): </span>
                            {q.answer}
                          </div>
                        ) : answeringId === q.id ? (
                          <div className="space-y-2 pt-1">
                            <input
                              type="text"
                              value={answerAuthor}
                              onChange={(e) => setAnswerAuthor(e.target.value)}
                              placeholder="Your name (optional)"
                              className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs"
                            />
                            <textarea
                              rows={2}
                              value={answerText}
                              onChange={(e) => setAnswerText(e.target.value)}
                              placeholder="Write a helpful plain-English answer..."
                              className="w-full p-2 rounded border border-[var(--line)] bg-[var(--surface)] text-xs"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleAnswerQuestion(q.id)}
                                className="px-3 py-1 rounded bg-[var(--green)] text-white font-bold text-[11px]"
                              >
                                Submit Answer
                              </button>
                              <button
                                type="button"
                                onClick={() => setAnsweringId(null)}
                                className="px-3 py-1 rounded border border-[var(--line)] text-[11px]"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setAnsweringId(q.id)}
                            className="text-[11px] font-bold text-[var(--cyan)] hover:underline"
                          >
                            + Answer this question
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Ask a Beginner Question Form */}
                <form onSubmit={handleSubmitQuestion} className="p-3.5 rounded-lg lab-subpanel space-y-2">
                  <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--ink)]">
                    + ASK A QUESTION ABOUT {printer.model.toUpperCase()}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      value={qAuthor}
                      onChange={(e) => setQAuthor(e.target.value)}
                      placeholder="Your name"
                      className="px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={qText}
                      onChange={(e) => setQText(e.target.value)}
                      placeholder="e.g. Can this print quiet enough for a dorm room?"
                      className="sm:col-span-2 px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submittingQ}
                    className="px-3.5 py-1.5 rounded bg-[var(--ink)] text-[var(--bg)] font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" /> {submittingQ ? "Posting..." : "Post Question"}
                  </button>
                </form>

                {/* V5 Spec-Correction / Broken Link Reporter */}
                <div className="pt-3 border-t border-[var(--line-subtle)]">
                  {!corrOpen ? (
                    <button
                      type="button"
                      onClick={() => setCorrOpen(true)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--muted)] hover:text-[var(--orange)]"
                    >
                      <Flag className="w-3.5 h-3.5" /> Spot an outdated spec or broken store link? Submit a correction
                    </button>
                  ) : (
                    <div className="p-3 rounded-lg border border-[var(--line)] bg-[var(--bg)] space-y-2">
                      <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)]">
                        SUBMIT SPEC CORRECTION TO LOCAL ADMIN QUEUE
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={corrField}
                          onChange={(e) => setCorrField(e.target.value)}
                          placeholder="Field (e.g. Hotend temp, Price)"
                          className="px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs"
                        />
                        <input
                          type="text"
                          value={corrBy}
                          onChange={(e) => setCorrBy(e.target.value)}
                          placeholder="Your name (optional)"
                          className="px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs"
                        />
                      </div>
                      <input
                        type="text"
                        value={corrVal}
                        onChange={(e) => setCorrVal(e.target.value)}
                        placeholder="Correct value or official proof URL..."
                        className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!corrVal.trim()) return;
                            await api.submitCorrection({
                              printerSlug: printer.slug,
                              field: corrField,
                              suggestedValue: corrVal,
                              sourceUrl: "",
                              submittedBy: corrBy.trim() || "Community",
                            });
                            setCorrVal("");
                            setCorrOpen(false);
                            showToast("Spec correction saved — thank you!");
                          }}
                          className="px-3 py-1 rounded bg-[var(--orange)] text-white font-bold text-[11px]"
                        >
                          Submit Fix
                        </button>
                        <button
                          type="button"
                          onClick={() => setCorrOpen(false)}
                          className="px-3 py-1 rounded border border-[var(--line)] text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

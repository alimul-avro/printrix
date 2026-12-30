import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  ExternalLink,
  Flame,
  GitCompare,
  Layers,
  Rocket,
  Trash2,
  XCircle,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { formatMoney, resolveRegionalPrice } from "@shared/regions";
import {
  checkFilamentCompatibility,
  FILAMENT_CATALOG,
  matchWashCureStations,
} from "@shared/filaments";
import { computeUpgradeLeap, LEGACY_PRINTERS } from "@shared/v5Tools";
import { PrinterVisual } from "./PrinterVisual";

type SubTab = "deals" | "filaments" | "upgrade";

export const DealsAndFilamentsView: React.FC = () => {
  const {
    printers,
    country,
    alerts,
    createPriceAlert,
    deletePriceAlert,
    setInspectedSlug,
    setCompareSlugs,
    setActiveTab,
    showToast,
  } = useApp();

  const [sub, setSub] = useState<SubTab>("deals");

  // Alert creation form state
  const [alertSlug, setAlertSlug] = useState("bambu-p1s-combo");
  const [alertTargetLocal, setAlertTargetLocal] = useState(Math.round(499 * country.fxRate * country.taxMultiplier));
  const [alertNote, setAlertNote] = useState("");
  const [savingAlert, setSavingAlert] = useState(false);

  // Filament matrix state
  const [selectedPrinterSlug, setSelectedPrinterSlug] = useState("bambu-p1s");
  const [matDiffFilter, setMatDiffFilter] = useState<"all" | "Beginner" | "Intermediate" | "Pro">("all");

  // Upgrade My Printer state
  const [legacyId, setLegacyId] = useState(LEGACY_PRINTERS[0].id);

  // 1. Hot Deals ranked by discount vs list price
  const hotDeals = useMemo(() => {
    return printers
      .filter((p) => !p.isUpcoming && p.priceUsd != null && (p.deal?.savingsPct ?? 0) >= 4)
      .sort((a, b) => (b.deal?.savingsPct ?? 0) - (a.deal?.savingsPct ?? 0) || b.budgetScore - a.budgetScore);
  }, [printers]);

  const handleAddAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertSlug || alertTargetLocal <= 0) return;
    setSavingAlert(true);
    try {
      const targetUsd = Math.max(50, Math.round(alertTargetLocal / Math.max(0.01, country.fxRate * country.taxMultiplier)));
      await createPriceAlert(alertSlug, targetUsd, alertNote);
      setAlertNote("");
    } catch (err: any) {
      showToast(err?.message || "Could not create alert");
    } finally {
      setSavingAlert(false);
    }
  };

  // 2. Filament Compatibility Evaluation
  const selectedPrinter = useMemo(
    () => printers.find((p) => p.slug === selectedPrinterSlug) ?? printers[0],
    [printers, selectedPrinterSlug]
  );

  const filamentRows = useMemo(() => {
    if (!selectedPrinter) return [];
    return FILAMENT_CATALOG.filter((m) => matDiffFilter === "all" || m.difficulty === matDiffFilter)
      .map((mat) => ({
        mat,
        compat: checkFilamentCompatibility(selectedPrinter, mat),
      }))
      .sort((a, b) => {
        const order = { perfect: 0, needs_upgrade: 1, incompatible: 2 };
        return order[a.compat.status] - order[b.compat.status];
      });
  }, [selectedPrinter, matDiffFilter]);

  const washCureMatches = useMemo(() => (selectedPrinter ? matchWashCureStations(selectedPrinter) : []), [selectedPrinter]);

  // 3. Upgrade Advisor
  const legacyModel = LEGACY_PRINTERS.find((l) => l.id === legacyId) ?? LEGACY_PRINTERS[0];
  const upgradeMatches = useMemo(() => {
    return printers
      .filter(
        (p) =>
          !p.isUpcoming &&
          p.technology === legacyModel.tech &&
          p.rawBenchmarkScore > legacyModel.rawEst + 12 &&
          (p.priceUsd ?? 9999) <= 2600
      )
      .map((p) => ({ printer: p, leap: computeUpgradeLeap(legacyModel, p) }))
      .sort((a, b) => b.printer.budgetScore * 0.55 + b.printer.rawBenchmarkScore * 0.45 - (a.printer.budgetScore * 0.55 + a.printer.rawBenchmarkScore * 0.45))
      .slice(0, 6);
  }, [printers, legacyModel]);

  return (
    <div className="space-y-5 text-xs">
      {/* Header & Sub-Tabs */}
      <section className="lab-panel rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)]">
              V5 BUYER INTELLIGENCE HUB · {country.name.toUpperCase()} ({country.currency})
            </div>
            <h1 className="text-xl font-black tracking-tight mt-0.5">
              Discounts, Filament Compatibility &amp; Upgrade Advisor
            </h1>
          </div>

          <div className="inline-flex flex-wrap rounded border border-[var(--line)] bg-[var(--bg)] p-0.5 gap-0.5">
            {(
              [
                ["deals", `🔥 Discounts & Targets (${hotDeals.length})`],
                ["filaments", "🧵 Filament & Resin Matrix"],
                ["upgrade", "🚀 Upgrade My Printer"],
              ] as Array<[SubTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSub(id)}
                className={`px-3 py-1.5 rounded font-bold text-xs transition-colors ${
                  sub === id ? "bg-[var(--ink)] text-[var(--bg)]" : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== TAB 1: TODAY'S HOT DEALS & TARGET PRICE ALERTS ==================== */}
      {sub === "deals" && (
        <div className="space-y-5">
          {/* SQLite Target Price Drop Alert Manager */}
          <section className="lab-panel rounded-lg p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--cyan)] flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" /> TARGET PRICE-DROP TRACKER (SAVED ON THIS DEVICE)
                </div>
                <h2 className="text-sm font-black mt-0.5">Set a target price for a printer you are watching</h2>
              </div>
            </div>

            <form onSubmit={handleAddAlert} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
              <label className="md:col-span-5 space-y-1">
                <span className="font-bold">Printer to Watch</span>
                <select
                  value={alertSlug}
                  onChange={(e) => setAlertSlug(e.target.value)}
                  className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-semibold"
                >
                  {printers
                    .filter((p) => p.priceUsd != null)
                    .map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.brand} {p.model} (Now {resolveRegionalPrice(p, country).formatted})
                      </option>
                    ))}
                </select>
              </label>
              <label className="md:col-span-2 space-y-1">
                <span className="font-bold">Target ({country.symbol})</span>
                <input
                  type="number"
                  min={50}
                  required
                  value={alertTargetLocal}
                  onChange={(e) => setAlertTargetLocal(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech font-bold"
                />
              </label>
              <label className="md:col-span-3 space-y-1">
                <span className="font-bold">Personal Note (optional)</span>
                <input
                  type="text"
                  value={alertNote}
                  onChange={(e) => setAlertNote(e.target.value)}
                  placeholder="e.g. Wait for Black Friday combo"
                  className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)]"
                />
              </label>
              <button
                type="submit"
                disabled={savingAlert}
                className="md:col-span-2 py-2 px-3 rounded bg-[var(--orange)] text-white font-bold inline-flex items-center justify-center gap-1.5 hover:opacity-95"
              >
                <Bell className="w-3.5 h-3.5" /> {savingAlert ? "Saving..." : "Save Target"}
              </button>
            </form>

            {alerts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-[var(--line-subtle)]">
                {alerts.map((a) => {
                  const p = printers.find((x) => x.slug === a.printerSlug);
                  if (!p) return null;
                  const curPrice = resolveRegionalPrice(p, country);
                  const targetLocal = Math.round(a.targetUsd * country.fxRate * country.taxMultiplier);
                  return (
                    <div
                      key={a.id}
                      className={`p-3 rounded-lg border flex items-center justify-between gap-2 ${
                        a.triggered
                          ? "border-[var(--green)] bg-[var(--green-soft)]/50"
                          : "border-[var(--line)] bg-[var(--surface-2)]/60"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-mono-tech text-[9.5px] font-extrabold px-1.5 py-0.5 rounded ${
                              a.triggered ? "bg-[var(--green)] text-white" : "bg-[var(--surface)] border border-[var(--line)]"
                            }`}
                          >
                            {a.triggered ? "✓ TARGET HIT!" : "WATCHING"}
                          </span>
                          <button
                            type="button"
                            onClick={() => setInspectedSlug(p.slug)}
                            className="font-bold truncate hover:text-[var(--orange)]"
                          >
                            {p.brand} {p.model}
                          </button>
                        </div>
                        <div className="font-mono-tech text-[11px] text-[var(--muted)] mt-1">
                          Target: <b>{formatMoney(targetLocal, country)}</b> · Now: <b>{curPrice.formatted}</b>
                        </div>
                        {a.note && <div className="text-[10.5px] text-[var(--ink-soft)] italic mt-0.5">"{a.note}"</div>}
                      </div>
                      <button
                        type="button"
                        onClick={() => deletePriceAlert(a.id)}
                        aria-label="Delete price alert"
                        className="p-1.5 text-[var(--muted)] hover:text-[var(--red)] shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Today's Top Deals Grid */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[var(--orange)]" />
                Biggest Discounts vs. the Maker's List Price ({hotDeals.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {hotDeals.map((p) => {
                const pr = resolveRegionalPrice(p, country);
                const avgLocal = p.deal?.avgUsd
                  ? formatMoney(Math.round(p.deal.avgUsd * country.fxRate * country.taxMultiplier), country)
                  : null;
                return (
                  <article key={p.slug} className="lab-panel rounded-lg p-3.5 flex flex-col justify-between gap-3 hover:border-[var(--orange)] transition-colors">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-mono-tech text-[10px] font-extrabold px-2 py-0.5 rounded bg-[var(--red-soft)] text-[var(--red)]">
                          {p.deal?.label}
                        </span>
                        <span className="font-mono-tech text-[10px] font-bold text-[var(--muted)]">
                          SPEC {p.rawBenchmarkScore}
                        </span>
                      </div>
                      <div onClick={() => setInspectedSlug(p.slug)} className="cursor-pointer">
                        <PrinterVisual printer={p} />
                      </div>
                      <div>
                        <div className="font-mono-tech text-[10px] text-[var(--muted)] uppercase">{p.brand} · {p.technology}</div>
                        <button
                          type="button"
                          onClick={() => setInspectedSlug(p.slug)}
                          className="font-black text-sm hover:text-[var(--orange)] text-left"
                        >
                          {p.model}
                        </button>
                      </div>
                      <div className="flex items-baseline gap-2 font-mono-tech">
                        <span className="text-lg font-black text-[var(--green)]">{pr.formatted}</span>
                        {avgLocal && <span className="text-xs line-through text-[var(--muted)]">{avgLocal}</span>}
                      </div>
                      <p className="text-[11px] text-[var(--ink-soft)] line-clamp-2">{p.deal?.verdict}</p>
                    </div>
                    <div className="pt-2 border-t border-[var(--line-subtle)] flex gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectedSlug(p.slug)}
                        className="flex-1 py-1.5 rounded bg-[var(--ink)] text-[var(--bg)] font-bold text-[11px]"
                      >
                        Details →
                      </button>
                      <a
                        href={pr.primaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[var(--orange)] text-white font-bold text-[11px]"
                      >
                        Shop <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 2: FILAMENT & RESIN COMPATIBILITY MATRIX ==================== */}
      {sub === "filaments" && selectedPrinter && (
        <div className="space-y-5">
          <section className="lab-panel rounded-lg p-4 space-y-3">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
              <label className="lg:col-span-6 space-y-1">
                <span className="font-mono-tech text-[10px] font-bold uppercase text-[var(--cyan)]">
                  CHOOSE ANY OF {printers.length} PRINTERS TO TEST MATERIALS
                </span>
                <select
                  value={selectedPrinterSlug}
                  onChange={(e) => setSelectedPrinterSlug(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-bold text-xs"
                >
                  {printers.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.brand} {p.model} ({p.technology} · {p.enclosure} · {p.technology === "FDM" ? `${p.hotendMax ?? 260}°C` : `${p.xyResolutionUm ?? 22}µm`})
                    </option>
                  ))}
                </select>
              </label>

              <div className="lg:col-span-6 flex flex-wrap items-center gap-1.5">
                <span className="font-mono-tech text-[10px] font-bold text-[var(--muted)] mr-1">SKILL LEVEL:</span>
                {(["all", "Beginner", "Intermediate", "Pro"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setMatDiffFilter(d)}
                    className={`px-2.5 py-1.5 rounded border font-bold ${
                      matDiffFilter === d
                        ? "bg-[var(--orange)] text-white border-[var(--orange)]"
                        : "bg-[var(--bg)] border-[var(--line)] text-[var(--ink-soft)]"
                    }`}
                  >
                    {d === "all" ? "All Materials" : d}
                  </button>
                ))}
              </div>
            </div>

            {/* Resin Wash & Cure Matcher (automatically shown when testing a Resin printer!) */}
            {selectedPrinter.technology === "Resin" && (
              <div className="p-3.5 rounded-lg bg-[var(--cyan-soft)]/50 border border-[var(--cyan)]/35 space-y-2">
                <div className="font-mono-tech text-[10px] font-extrabold uppercase text-[var(--cyan)]">
                  COMPATIBLE WASH &amp; CURE STATIONS FOR {selectedPrinter.brand.toUpperCase()} {selectedPrinter.model.toUpperCase()} ({selectedPrinter.buildX}×{selectedPrinter.buildY} mm PLATE)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {washCureMatches.length > 0 ? (
                    washCureMatches.map((st) => (
                      <a
                        key={st.id}
                        href={st.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--cyan)] flex flex-col justify-between gap-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs">{st.brand} {st.name}</span>
                          <span className="font-mono-tech font-black text-[var(--orange)]">
                            {formatMoney(Math.round(st.priceUsd * country.fxRate * country.taxMultiplier), country)}
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--muted)]">{st.note}</div>
                      </a>
                    ))
                  ) : (
                    <div className="text-xs text-[var(--ink-soft)]">
                      Extra-large industrial build plate — use an industrial IPA ultrasonic tank or dual-bucket wash bath.
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* 28 Branded Spools & Resins Compatibility Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {filamentRows.map(({ mat, compat }) => {
              const localUnitPrice = formatMoney(Math.round(mat.priceUsdPerUnit * country.fxRate * country.taxMultiplier), country);
              const StatusIcon =
                compat.status === "perfect"
                  ? CheckCircle2
                  : compat.status === "needs_upgrade"
                  ? AlertTriangle
                  : XCircle;
              const statusStyle =
                compat.status === "perfect"
                  ? "border-[var(--green)]/40 bg-[var(--green-soft)]/35 text-[var(--green)]"
                  : compat.status === "needs_upgrade"
                  ? "border-[var(--amber)]/45 bg-[var(--amber-soft)]/40 text-[var(--amber)]"
                  : "border-[var(--red)]/40 bg-[var(--red-soft)]/35 text-[var(--red)]";

              return (
                <article key={mat.id} className="lab-panel rounded-lg p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono-tech text-[10px] text-[var(--muted)]">
                          {mat.brand} · {mat.materialCode} · {mat.difficulty}
                        </div>
                        <h3 className="font-black text-sm">{mat.name}</h3>
                      </div>
                      <div className="font-mono-tech text-sm font-black text-[var(--ink)] shrink-0">
                        {localUnitPrice}
                        <span className="text-[10px] text-[var(--muted)]">/{mat.technology === "Resin" ? "L" : "kg"}</span>
                      </div>
                    </div>

                    <div className={`p-2.5 rounded border text-[11.5px] flex items-start gap-2 ${statusStyle}`}>
                      <StatusIcon className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-mono-tech text-[10px] font-extrabold uppercase">{compat.badge}</div>
                        <div className="text-[var(--ink)] mt-0.5">{compat.reason}</div>
                      </div>
                    </div>

                    <div className="text-[11.5px] text-[var(--ink-soft)]">
                      <strong>Best for:</strong> {mat.bestFor}
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                      💡 {mat.plainTip}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--line-subtle)] flex items-center justify-between font-mono-tech text-[10px] text-[var(--muted)]">
                    <span>
                      {mat.technology === "FDM" ? `Nozzle ${mat.nozzleMinC}°C · Bed ${mat.bedMinC}°C` : "405nm UV Photopolymer"}
                    </span>
                    <span>Dry/Warm: {mat.dryingTempC}°C</span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: "UPGRADE MY CURRENT PRINTER" ADVISOR ==================== */}
      {sub === "upgrade" && (
        <div className="space-y-4">
          <section className="lab-panel rounded-lg p-4 space-y-3">
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)] flex items-center gap-1.5">
              <Rocket className="w-3.5 h-3.5" /> SIDE-BY-SIDE GENERATIONAL LEAP CALCULATOR
            </div>
            <h2 className="text-base font-black">What 3D printer do you own right now?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
              {LEGACY_PRINTERS.map((lp) => (
                <button
                  key={lp.id}
                  type="button"
                  onClick={() => setLegacyId(lp.id)}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    legacyId === lp.id
                      ? "border-[var(--orange)] bg-[var(--orange-soft)] ring-2 ring-[var(--orange)]/25"
                      : "border-[var(--line)] bg-[var(--bg)] hover:border-[var(--cyan)]"
                  }`}
                >
                  <div className="font-mono-tech text-[10px] text-[var(--muted)]">
                    {lp.tech} · ~{lp.year} · {lp.speedMm} {lp.tech === "Resin" ? "mm/h" : "mm/s"}
                  </div>
                  <div className="font-bold text-xs mt-0.5">{lp.name}</div>
                  <div className="text-[10.5px] text-[var(--muted)] mt-1 line-clamp-2">{lp.painPoints}</div>
                </button>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {upgradeMatches.map(({ printer: p, leap }) => {
              const pr = resolveRegionalPrice(p, country);
              return (
                <article key={p.slug} className="lab-panel rounded-lg p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tech text-[10.5px] font-extrabold px-2 py-0.5 rounded bg-[var(--green-soft)] text-[var(--green)]">
                        ⚡ {leap.speedMultiplier}× FASTER
                      </span>
                      <span className="font-mono-tech text-[10.5px] font-bold px-2 py-0.5 rounded bg-[var(--orange-soft)] text-[var(--orange)]">
                        +{leap.rawGain} SPEC PTS
                      </span>
                    </div>

                    <div onClick={() => setInspectedSlug(p.slug)} className="cursor-pointer">
                      <PrinterVisual printer={p} />
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono-tech text-[10px] text-[var(--muted)] uppercase">{p.brand}</div>
                        <button
                          type="button"
                          onClick={() => setInspectedSlug(p.slug)}
                          className="font-black text-base hover:text-[var(--orange)] text-left"
                        >
                          {p.model}
                        </button>
                      </div>
                      <div className="font-mono-tech text-base font-black shrink-0">{pr.formatted}</div>
                    </div>

                    <div className="p-2.5 rounded bg-[var(--surface-2)] border border-[var(--line-subtle)] space-y-1">
                      <div className="font-mono-tech text-[9.5px] font-bold uppercase text-[var(--cyan)]">
                        WHAT YOU GAIN OVER {legacyModel.name.split(" ")[0].toUpperCase()}
                      </div>
                      {leap.gains.map((g, i) => (
                        <div key={i} className="text-[11.5px] flex gap-1.5">
                          <span className="text-[var(--green)] font-bold">✓</span>
                          <span>{g}</span>
                        </div>
                      ))}
                      {leap.volChangePct > 15 && (
                        <div className="text-[11.5px] flex gap-1.5">
                          <span className="text-[var(--green)] font-bold">✓</span>
                          <span>+{leap.volChangePct}% larger build volume</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--line-subtle)] flex gap-2">
                    <button
                      type="button"
                      onClick={() => setInspectedSlug(p.slug)}
                      className="flex-1 py-2 rounded bg-[var(--ink)] text-[var(--bg)] font-bold text-xs inline-flex items-center justify-center gap-1"
                    >
                      Inspect Upgrade <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCompareSlugs([p.slug, "bambu-p1s"]);
                        setActiveTab("compare");
                      }}
                      className="px-3 py-2 rounded border border-[var(--line)] hover:border-[var(--orange)] font-bold text-xs inline-flex items-center gap-1"
                      title="Compare with the Bambu Lab P1S"
                    >
                      <GitCompare className="w-3.5 h-3.5" /> vs P1S
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

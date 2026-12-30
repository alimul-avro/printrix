import { IS_STATIC } from "../lib/env";
import React, { useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  FileText,
  Layers,
  Plus,
  Printer as PrintIcon,
  Radio,
  Sparkles,
  ThumbsUp,
  Trash2,
  Wrench,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import { formatMoney } from "@shared/regions";

type GarageSub = "printers" | "spools" | "quote" | "wishlist";

export const MyGarageView: React.FC = () => {
  const {
    printers,
    country,
    garage,
    setGarage,
    spools,
    setSpools,
    wishlist,
    setWishlist,
    setInspectedSlug,
    showToast,
  } = useApp();

  const [sub, setSub] = useState<GarageSub>("printers");

  // Garage add state
  const [gSlug, setGSlug] = useState("bambu-p1s");
  const [gNick, setGNick] = useState("");
  const [gNozzle, setGNozzle] = useState(0.4);
  const [gHours, setGHours] = useState(0);
  const [lanUrl, setLanUrl] = useState("http://printer.local:7125");
  const [lanStatus, setLanStatus] = useState<string | null>(null);

  // Spool add state
  const [sBrand, setSBrand] = useState("Bambu Lab");
  const [sMat, setSMat] = useState("PLA Basic");
  const [sColor, setSColor] = useState("Jet Black");
  const [sHex, setSHex] = useState("#1E293B");
  const [sTotal, setSTotal] = useState(1000);

  // Customer Quote Builder state
  const [qClient, setQClient] = useState("Alex Rivera");
  const [qPart, setQPart] = useState("Custom Desk Monitor Mount (PETG-CF)");
  const [qQty, setQQty] = useState(2);
  const [qGrams, setQGrams] = useState(145);
  const [qHours, setQHours] = useState(4.5);
  const [qLaborMin, setQLaborMin] = useState(20);
  const [qHourlyRate, setQHourlyRate] = useState(Math.round(25 * country.fxRate));
  const [qMarkup, setQMarkup] = useState(2.8);
  const [qTaxPct, setQTaxPct] = useState(country.code === "US" ? 8 : country.code === "UK" || country.code === "EU" ? 20 : 10);

  // Wishlist add state
  const [wTitle, setWTitle] = useState("");
  const [wCat, setWCat] = useState<"Printer" | "Feature" | "Material">("Printer");
  const [wDesc, setWDesc] = useState("");

  const quoteMath = useMemo(() => {
    const matCost = ((qGrams * qQty) / 1000) * country.filamentKgCost;
    const machineCost = qHours * qQty * (0.65 * country.fxRate);
    const laborCost = (qLaborMin / 60) * qHourlyRate;
    const base = matCost + machineCost + laborCost;
    const subtotal = base * qMarkup;
    const tax = subtotal * (qTaxPct / 100);
    const grandTotal = subtotal + tax;
    return { matCost, machineCost, laborCost, subtotal, tax, grandTotal };
  }, [qGrams, qQty, qHours, qLaborMin, qHourlyRate, qMarkup, qTaxPct, country]);

  const handleAddGarage = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.addGarage({
      printerSlug: gSlug,
      nickname: gNick.trim() || "Workshop Unit",
      purchasedAt: new Date().toISOString().slice(0, 10),
      nozzleMm: gNozzle,
      printHours: gHours,
      notes: "",
    });
    setGarage(res.garage);
    setGNick("");
    showToast("Added printer to My Garage!");
  };

  const handlePingLan = async () => {
    setLanStatus("Checking local Moonraker / OctoPrint endpoint...");
    try {
      const clean = lanUrl.replace(/\/$/, "");
      const r = await fetch(`${clean}/server/info`, { signal: AbortSignal.timeout(3000) });
      if (r.ok) setLanStatus("✓ Online! Local Klipper / Moonraker server responded.");
      else setLanStatus(`Server reached (HTTP ${r.status}) — check CORS/API key.`);
    } catch {
      setLanStatus("Offline or blocked by browser LAN CORS — open Moonraker directly on your home Wi-Fi or allow localhost origin in moonraker.conf.");
    }
  };

  const handleAddSpool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sBrand.trim() || !sColor.trim()) return;
    const res = await api.addSpool({
      brand: sBrand,
      material: sMat,
      colorName: sColor,
      colorHex: sHex,
      remainingG: sTotal,
      totalG: sTotal,
      costLocal: country.filamentKgCost,
      driedAt: new Date().toISOString().slice(0, 10),
    });
    setSpools(res.spools);
    setSColor("");
    showToast("Spool added to your inventory!");
  };

  const handleAddWish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (wTitle.trim().length < 3) return;
    const res = await api.addWishlist({ title: wTitle, category: wCat, description: wDesc });
    setWishlist(res.wishlist);
    setWTitle("");
    setWDesc("");
    showToast("Nomination added to Community Wishlist!");
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Header & Sub-Tabs */}
      <section className="lab-panel rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)]">
              V6 OWNER COMPANION · SAVED ON THIS DEVICE
            </div>
            <h1 className="text-xl font-black tracking-tight mt-0.5">
              My 3D Printer Garage, Spool Inventory &amp; Service Quotes
            </h1>
          </div>

          <div className="inline-flex flex-wrap rounded border border-[var(--line)] bg-[var(--bg)] p-0.5 gap-0.5">
            {(
              [
                ["printers", `🛠️ My Printers (${garage.length})`],
                ["spools", `🧵 Spool Inventory (${spools.length})`],
                ["quote", "🧾 Customer Quote Sheet"],
                ...(IS_STATIC ? [] : [["wishlist", `✨ Wishlist (${wishlist.length})`] as [GarageSub, string]]),
              ] as Array<[GarageSub, string]>
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSub(id)}
                className={`px-3 py-1.5 rounded font-bold text-xs transition-colors ${
                  sub === id ? "bg-[var(--ink)] text-[var(--bg)]" : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== SUB 1: MY PRINTERS & MAINTENANCE COUNTDOWN ==================== */}
      {sub === "printers" && (
        <div className="space-y-4">
          <form onSubmit={handleAddGarage} className="lab-panel rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
            <label className="md:col-span-5 space-y-1">
              <span className="font-bold">Register a Printer You Own</span>
              <select
                value={gSlug}
                onChange={(e) => setGSlug(e.target.value)}
                className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-bold"
              >
                {printers.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.brand} {p.model} ({p.technology})
                  </option>
                ))}
              </select>
            </label>
            <label className="md:col-span-3 space-y-1">
              <span className="font-bold">Nickname</span>
              <input
                type="text"
                value={gNick}
                onChange={(e) => setGNick(e.target.value)}
                placeholder="e.g. Desk Rig #1"
                className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)]"
              />
            </label>
            <label className="md:col-span-1 space-y-1">
              <span className="font-bold">Nozzle</span>
              <select
                value={gNozzle}
                onChange={(e) => setGNozzle(Number(e.target.value))}
                className="w-full px-2 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
              >
                {[0.2, 0.4, 0.6, 0.8].map((n) => (
                  <option key={n} value={n}>{n}mm</option>
                ))}
              </select>
            </label>
            <label className="md:col-span-1 space-y-1">
              <span className="font-bold">Hours</span>
              <input
                type="number"
                min={0}
                value={gHours}
                onChange={(e) => setGHours(Math.max(0, Number(e.target.value)))}
                className="w-full px-2 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
              />
            </label>
            <button
              type="submit"
              className="md:col-span-2 py-2 px-3 rounded bg-[var(--orange)] text-white font-bold inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add to Garage
            </button>
          </form>

          {garage.length === 0 ? (
            <div className="lab-panel rounded-lg p-8 text-center text-[var(--muted)] space-y-1">
              <Wrench className="w-7 h-7 mx-auto text-[var(--cyan)]" />
              <div className="font-bold text-[var(--ink)] text-sm">Your Garage is Empty</div>
              <p>Register any printer you own above to track print hours, installed nozzle size, and automatic 150h rail/filter maintenance countdowns.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {garage.map((g) => {
                const p = printers.find((x) => x.slug === g.printerSlug);
                const sinceMaint = Math.max(0, g.printHours - g.lastMaintainedHours);
                const interval = p?.technology === "Resin" ? 80 : 150;
                const duePct = Math.min(100, Math.round((sinceMaint / interval) * 100));
                const overdue = sinceMaint >= interval;
                return (
                  <article key={g.id} className="lab-panel rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono-tech text-[10px] text-[var(--orange)] font-bold uppercase">
                          {g.nickname} · {g.nozzleMm} mm nozzle · {p?.technology ?? "FDM"}
                        </div>
                        <button
                          type="button"
                          onClick={() => setInspectedSlug(g.printerSlug)}
                          className="font-black text-base hover:text-[var(--orange)] text-left"
                        >
                          {p ? `${p.brand} ${p.model}` : g.printerSlug}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={async () => setGarage((await api.deleteGarage(g.id)).garage)}
                        className="p-1 text-[var(--muted)] hover:text-[var(--red)]"
                        aria-label="Delete garage printer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between font-mono-tech text-[11px]">
                        <span>Total Runtime: <b>{g.printHours} hrs</b></span>
                        <span className={overdue ? "text-[var(--red)] font-black" : "text-[var(--green)] font-bold"}>
                          {overdue ? `⚠️ Maintenance Due (${sinceMaint}h)` : `Next check in ${interval - sinceMaint}h`}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${duePct}%`,
                            backgroundColor: overdue ? "var(--red)" : duePct > 75 ? "var(--amber)" : "var(--green)",
                          }}
                        />
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">
                        {p?.technology === "Resin"
                          ? "80h check: Inspect nFEP/ACF film clarity, wipe Z-rail, check IPA purity"
                          : "150h check: Wipe carbon/linear rails, lube Z-screws, inspect PTFE & carbon filter"}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--line-subtle)]">
                      {[10, 50].map((inc) => (
                        <button
                          key={inc}
                          type="button"
                          onClick={async () =>
                            setGarage((await api.updateGarage(g.id, { printHours: g.printHours + inc })).garage)
                          }
                          className="px-2.5 py-1 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--cyan)] font-mono-tech font-bold text-[11px]"
                        >
                          +{inc}h Print
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={async () => {
                          setGarage((await api.updateGarage(g.id, { lastMaintainedHours: g.printHours })).garage);
                          showToast("Maintenance timer reset!");
                        }}
                        className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--green-soft)] text-[var(--green)] font-bold text-[11px]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Serviced
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {!IS_STATIC && (
          <div className="lab-panel rounded-lg p-4 space-y-2.5">
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--cyan)] flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5" /> LOCAL LAN KLIPPER / MOONRAKER COMPANION PING
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={lanUrl}
                onChange={(e) => setLanUrl(e.target.value)}
                className="flex-1 min-w-[220px] px-3 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech text-xs"
                placeholder="http://192.168.1.50:7125"
              />
              <button
                type="button"
                onClick={handlePingLan}
                className="px-3.5 py-1.5 rounded bg-[var(--ink)] text-[var(--bg)] font-bold inline-flex items-center gap-1.5"
              >
                <Activity className="w-3.5 h-3.5" /> Test Local LAN Printer
              </button>
            </div>
            {lanStatus && <div className="text-[11px] font-mono-tech text-[var(--ink-soft)]">{lanStatus}</div>}
          </div>
          )}
        </div>
      )}

      {/* ==================== SUB 2: SPOOL & RESIN INVENTORY ==================== */}
      {sub === "spools" && (
        <div className="space-y-4">
          <form onSubmit={handleAddSpool} className="lab-panel rounded-lg p-4 grid grid-cols-2 md:grid-cols-12 gap-2.5 items-end">
            <label className="md:col-span-3 space-y-1">
              <span className="font-bold">Brand</span>
              <input
                type="text"
                required
                value={sBrand}
                onChange={(e) => setSBrand(e.target.value)}
                className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)]"
              />
            </label>
            <label className="md:col-span-2 space-y-1">
              <span className="font-bold">Material</span>
              <input
                type="text"
                required
                value={sMat}
                onChange={(e) => setSMat(e.target.value)}
                className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)]"
              />
            </label>
            <label className="md:col-span-3 space-y-1">
              <span className="font-bold">Color Name</span>
              <input
                type="text"
                required
                value={sColor}
                onChange={(e) => setSColor(e.target.value)}
                placeholder="e.g. Matte Olive"
                className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)]"
              />
            </label>
            <label className="md:col-span-1 space-y-1">
              <span className="font-bold">Swatch</span>
              <input
                type="color"
                value={sHex}
                onChange={(e) => setSHex(e.target.value)}
                className="w-full h-9 rounded border border-[var(--line)] bg-[var(--bg)] cursor-pointer"
              />
            </label>
            <label className="md:col-span-1 space-y-1">
              <span className="font-bold">Grams</span>
              <input
                type="number"
                min={100}
                value={sTotal}
                onChange={(e) => setSTotal(Number(e.target.value))}
                className="w-full px-2 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
              />
            </label>
            <button
              type="submit"
              className="col-span-2 md:col-span-2 py-2 px-3 rounded bg-[var(--orange)] text-white font-bold inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Spool
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {spools.map((sp) => {
              const pct = Math.min(100, Math.round((sp.remainingG / Math.max(1, sp.totalG)) * 100));
              const isLow = sp.remainingG <= 250;
              return (
                <article key={sp.id} className="lab-panel rounded-lg p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-8 h-8 rounded-full border-2 border-[var(--line)] shrink-0 shadow-inner"
                        style={{ backgroundColor: sp.colorHex }}
                      />
                      <div>
                        <div className="font-mono-tech text-[10px] text-[var(--muted)]">
                          {sp.brand} · {sp.material}
                        </div>
                        <div className="font-black text-sm">{sp.colorName}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => setSpools((await api.deleteSpool(sp.id)).spools)}
                      className="p-1 text-[var(--muted)] hover:text-[var(--red)]"
                      aria-label="Delete spool"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between font-mono-tech text-[11px]">
                      <span>
                        <b>{sp.remainingG}g</b> / {sp.totalG}g ({pct}%)
                      </span>
                      {isLow && <span className="text-[var(--red)] font-black">⚠️ REORDER SOON</span>}
                    </div>
                    <div className="h-2.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: sp.colorHex }} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--line-subtle)] font-mono-tech text-[10.5px]">
                    {[50, 150].map((useG) => (
                      <button
                        key={useG}
                        type="button"
                        onClick={async () =>
                          setSpools((await api.updateSpool(sp.id, { remainingG: Math.max(0, sp.remainingG - useG) })).spools)
                        }
                        className="px-2 py-1 rounded border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--orange)] font-bold"
                      >
                        −{useG}g Used
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={async () => {
                        const today = new Date().toISOString().slice(0, 10);
                        setSpools((await api.updateSpool(sp.id, { driedAt: today })).spools);
                        showToast("Marked spool freshly dried!");
                      }}
                      className="ml-auto text-[var(--cyan)] font-bold hover:underline"
                    >
                      {sp.driedAt ? `Dried ${sp.driedAt}` : "Mark Dried"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== SUB 3: CUSTOMER 3D-PRINT SERVICE QUOTE BUILDER ==================== */}
      {sub === "quote" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 lab-panel rounded-lg p-4 space-y-3">
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)] flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" /> SERVICE QUOTE INPUTS ({country.currency})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="font-bold">Customer Name</span>
                <input value={qClient} onChange={(e) => setQClient(e.target.value)} className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)]" />
              </label>
              <label className="space-y-1">
                <span className="font-bold">Part / Job Name</span>
                <input value={qPart} onChange={(e) => setQPart(e.target.value)} className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)]" />
              </label>
              <label className="space-y-1">
                <span className="font-bold">Quantity</span>
                <input type="number" min={1} value={qQty} onChange={(e) => setQQty(Math.max(1, Number(e.target.value)))} className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
              </label>
              <label className="space-y-1">
                <span className="font-bold">Weight / Unit (grams)</span>
                <input type="number" min={1} value={qGrams} onChange={(e) => setQGrams(Math.max(1, Number(e.target.value)))} className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
              </label>
              <label className="space-y-1">
                <span className="font-bold">Print Time / Unit (hrs)</span>
                <input type="number" step="0.5" min={0.5} value={qHours} onChange={(e) => setQHours(Math.max(0.5, Number(e.target.value)))} className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
              </label>
              <label className="space-y-1">
                <span className="font-bold">Post-Processing Labor (min)</span>
                <input type="number" min={0} value={qLaborMin} onChange={(e) => setQLaborMin(Math.max(0, Number(e.target.value)))} className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
              </label>
              <label className="space-y-1">
                <span className="font-bold">Your Hourly Rate ({country.symbol})</span>
                <input type="number" min={0} value={qHourlyRate} onChange={(e) => setQHourlyRate(Math.max(0, Number(e.target.value)))} className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
              </label>
              <label className="space-y-1">
                <span className="font-bold">Markup (×) &amp; Tax (%)</span>
                <div className="flex gap-2">
                  <input type="number" step="0.2" min={1} value={qMarkup} onChange={(e) => setQMarkup(Math.max(1, Number(e.target.value)))} className="w-1/2 px-2 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
                  <input type="number" min={0} max={50} value={qTaxPct} onChange={(e) => setQTaxPct(Math.max(0, Number(e.target.value)))} className="w-1/2 px-2 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
                </div>
              </label>
            </div>
          </div>

          <div className="lg:col-span-6 lab-panel rounded-lg p-5 space-y-4 border-t-4 border-t-[var(--orange)]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono-tech text-[10px] font-black text-[var(--orange)]">PRINTRIX 3D PRINT ESTIMATE</div>
                <h2 className="text-lg font-black mt-0.5">{qPart}</h2>
                <div className="text-[11px] text-[var(--muted)]">
                  Prepared for <b>{qClient}</b> · {new Date().toISOString().slice(0, 10)} · Qty {qQty}
                </div>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[var(--ink)] text-[var(--bg)] font-bold no-print"
              >
                <PrintIcon className="w-3.5 h-3.5" /> Print / PDF
              </button>
            </div>

            <div className="divide-y divide-[var(--line-subtle)] font-mono-tech text-xs">
              <div className="py-2 flex justify-between">
                <span>Material ({qGrams * qQty}g @ {formatMoney(country.filamentKgCost, country)}/kg)</span>
                <b>{formatMoney(quoteMath.matCost, country)}</b>
              </div>
              <div className="py-2 flex justify-between">
                <span>Machine Depreciation &amp; Power ({(qHours * qQty).toFixed(1)} hrs)</span>
                <b>{formatMoney(quoteMath.machineCost, country)}</b>
              </div>
              <div className="py-2 flex justify-between">
                <span>Setup, Support Removal &amp; QC ({qLaborMin} min)</span>
                <b>{formatMoney(quoteMath.laborCost, country)}</b>
              </div>
              <div className="py-2 flex justify-between">
                <span>Subtotal (incl. {qMarkup}× business margin)</span>
                <b>{formatMoney(quoteMath.subtotal, country)}</b>
              </div>
              <div className="py-2 flex justify-between">
                <span>Estimated Tax / VAT ({qTaxPct}%)</span>
                <b>{formatMoney(quoteMath.tax, country)}</b>
              </div>
              <div className="pt-3 flex justify-between text-base font-black text-[var(--green)]">
                <span>TOTAL CUSTOMER QUOTE</span>
                <span>{formatMoney(quoteMath.grandTotal, country)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SUB 4: COMMUNITY WISHLIST & FEATURE VOTING ==================== */}
      {sub === "wishlist" && (
        <div className="space-y-4">
          <form onSubmit={handleAddWish} className="lab-panel rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
            <label className="md:col-span-4 space-y-1">
              <span className="font-bold">Nominate a Printer or Feature</span>
              <input
                type="text"
                required
                value={wTitle}
                onChange={(e) => setWTitle(e.target.value)}
                placeholder="e.g. Add Bambu Lab H2S or Reddit real-print gallery"
                className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)]"
              />
            </label>
            <label className="md:col-span-2 space-y-1">
              <span className="font-bold">Category</span>
              <select
                value={wCat}
                onChange={(e) => setWCat(e.target.value as any)}
                className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-bold"
              >
                <option value="Printer">Printer</option>
                <option value="Feature">Feature</option>
                <option value="Material">Material</option>
              </select>
            </label>
            <label className="md:col-span-4 space-y-1">
              <span className="font-bold">Why it helps makers (optional)</span>
              <input
                type="text"
                value={wDesc}
                onChange={(e) => setWDesc(e.target.value)}
                placeholder="Short note..."
                className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)]"
              />
            </label>
            <button
              type="submit"
              className="md:col-span-2 py-2 px-3 rounded bg-[var(--orange)] text-white font-bold inline-flex items-center justify-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" /> Nominate
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {wishlist.map((w) => (
              <div key={w.id} className="lab-panel rounded-lg p-4 flex items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <span className="font-mono-tech text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-[var(--cyan-soft)] text-[var(--cyan)]">
                    {w.category.toUpperCase()}
                  </span>
                  <div className="font-black text-sm">{w.title}</div>
                  {w.description && <p className="text-[11.5px] text-[var(--muted)]">{w.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await api.voteWishlist(w.id);
                    setWishlist(res.wishlist);
                    showToast("Upvoted!");
                  }}
                  className="shrink-0 flex flex-col items-center justify-center px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--orange)] font-mono-tech"
                >
                  <ThumbsUp className="w-4 h-4 text-[var(--orange)]" />
                  <span className="font-black text-sm mt-0.5">{w.votes}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

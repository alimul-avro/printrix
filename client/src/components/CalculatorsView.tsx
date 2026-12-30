import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Box, Calculator, CheckCircle2, Factory, FileUp, Globe, LayoutDashboard, Thermometer, Zap } from "lucide-react";
import { useApp } from "../context/AppContext";
import { formatMoney, resolveRegionalPrice } from "@shared/regions";
import { parseStlArrayBuffer, SAMPLE_STL_OBJECTS, type StlAnalysisResult } from "@shared/v5Tools";
import { IsometricBuildBox } from "./IsometricBuildBox";
import { Stl3DCanvas } from "./Stl3DCanvas";
import { TermInfoIcon } from "./TermText";

const PROJECT_PRESETS = [
  { name: "Phone Stand / Desk Mug", x: 110, y: 110, z: 130 },
  { name: "D&D Miniature Squad", x: 140, y: 80, z: 75 },
  { name: "Sneaker / Plant Pot", x: 220, y: 220, z: 220 },
  { name: "Adult Cosplay Helmet (1-piece)", x: 280, y: 260, z: 300 },
  { name: "Full Armor Chestplate", x: 380, y: 320, z: 360 },
];

export const CalculatorsView: React.FC = () => {
  const { country, units, printers, setInspectedSlug } = useApp();

  // Tool 1: Print Cost & Profit Estimator
  const [tech, setTech] = useState<"FDM" | "Resin">("FDM");
  const [materialUnitCost, setMaterialUnitCost] = useState(country.filamentKgCost);
  const [partGrams, setPartGrams] = useState(120);
  const [printHours, setPrintHours] = useState(3.5);
  const [powerWatts, setPowerWatts] = useState(140);
  const [elecRate, setElecRate] = useState(country.electricityRate);
  const [failurePct, setFailurePct] = useState(10);
  const [markupX, setMarkupX] = useState(3.5);
  const [printerCost, setPrinterCost] = useState(Math.round(450 * country.fxRate * country.taxMultiplier));

  useEffect(() => {
    setMaterialUnitCost(tech === "FDM" ? country.filamentKgCost : country.resinLiterCost);
    setElecRate(country.electricityRate);
    setPowerWatts(tech === "FDM" ? 140 : 85);
    setPrinterCost(Math.round(450 * country.fxRate * country.taxMultiplier));
  }, [country, tech]);

  const costResult = useMemo(() => {
    const matCost = (partGrams / 1000) * materialUnitCost;
    const powerCost = (powerWatts / 1000) * printHours * elecRate;
    const wearCost = printHours * (0.12 * country.fxRate);
    const baseCost = matCost + powerCost + wearCost;
    const totalCost = baseCost * (1 + failurePct / 100);
    const sellPrice = totalCost * markupX;
    const profitPerUnit = Math.max(0.01, sellPrice - totalCost);
    const paybackUnits = Math.ceil(printerCost / profitPerUnit);
    return { matCost, powerCost, wearCost, totalCost, sellPrice, profitPerUnit, paybackUnits };
  }, [partGrams, materialUnitCost, powerWatts, printHours, elecRate, failurePct, markupX, printerCost, country.fxRate]);

  // Tool 2: "Will My Project Fit?" Build Volume Checker
  const [projX, setProjX] = useState(280);
  const [projY, setProjY] = useState(260);
  const [projZ, setProjZ] = useState(300);

  const fitResults = useMemo(() => {
    const fitsOnePiece = printers.filter(
      (p) =>
        !p.isUpcoming &&
        p.buildX != null &&
        p.buildY != null &&
        p.buildZ != null &&
        p.buildX >= projX &&
        p.buildY >= projY &&
        p.buildZ >= projZ
    );
    return fitsOnePiece.sort((a, b) => (a.priceUsd ?? 1e9) - (b.priceUsd ?? 1e9));
  }, [printers, projX, projY, projZ]);

  // Tool 3: International Import & Customs Calculator
  const [importUsd, setImportUsd] = useState(499);
  const [shippingUsd, setShippingUsd] = useState(85);
  const [dutyPct, setDutyPct] = useState(country.code === "BD" ? 37 : country.code === "UK" || country.code === "EU" ? 20 : 8);

  useEffect(() => {
    setDutyPct(country.code === "BD" ? 37 : country.code === "UK" || country.code === "EU" ? 20 : 8);
  }, [country.code]);

  const landedTotalLocal = useMemo(() => {
    const cifUsd = importUsd + shippingUsd;
    const totalUsd = cifUsd * (1 + dutyPct / 100);
    return totalUsd * country.fxRate;
  }, [importUsd, shippingUsd, dutyPct, country.fxRate]);

  // Tool 4: Print Farm & Side-Hustle ROI + Wall-Outlet Electrical Circuit Safety + Etsy Fee + Room Heat BTU
  const [farmSlug, setFarmSlug] = useState("bambu-p1s");
  const [farmQty, setFarmQty] = useState(4);
  const [farmJobsPerDay, setFarmJobsPerDay] = useState(3);
  const [farmProfitPerJob, setFarmProfitPerJob] = useState(Math.round(12 * country.fxRate));
  const [farmDaysPerMonth, setFarmDaysPerMonth] = useState(24);
  const [deductPlatformFee, setDeductPlatformFee] = useState(true);

  // Tool 5: Real Drag-and-Drop .STL File Fit, Weight & Cost Analyzer + 360° 3D Chamber + Bed Auto-Packer
  const [stlData, setStlData] = useState<StlAnalysisResult>(SAMPLE_STL_OBJECTS[0]);
  const [stlError, setStlError] = useState<string | null>(null);
  const [stlInfillPct, setStlInfillPct] = useState(15);
  const [stlBedPreset, setStlBedPreset] = useState(256);

  const stlAdjustedGrams = Math.max(3, Math.round(stlData.estFdmGrams * (0.76 + (stlInfillPct / 100) * 1.6)));
  const stlPackCols = Math.max(0, Math.floor((stlBedPreset - 8) / Math.max(10, stlData.dimX + 6)));
  const stlPackRows = Math.max(0, Math.floor((stlBedPreset - 8) / Math.max(10, stlData.dimY + 6)));
  const stlCopiesPerPlate = stlData.dimZ <= stlBedPreset ? stlPackCols * stlPackRows : 0;

  const handleStlFile = async (file: File | null) => {
    if (!file) return;
    setStlError(null);
    try {
      const buf = await file.arrayBuffer();
      const parsed = parseStlArrayBuffer(buf, file.name);
      setStlData(parsed);
      setProjX(Math.ceil(parsed.dimX));
      setProjY(Math.ceil(parsed.dimY));
      setProjZ(Math.ceil(parsed.dimZ));
    } catch (err: any) {
      setStlError(err?.message || "Could not parse STL mesh");
    }
  };

  const stlFittingPrinters = useMemo(() => {
    return printers
      .filter((p) => {
        if (p.isUpcoming || !p.buildX || !p.buildY || !p.buildZ) return false;
        const fitsDirect = p.buildX >= stlData.dimX && p.buildY >= stlData.dimY && p.buildZ >= stlData.dimZ;
        const fitsRot = p.buildX >= stlData.dimY && p.buildY >= stlData.dimX && p.buildZ >= stlData.dimZ;
        return fitsDirect || fitsRot;
      })
      .sort((a, b) => b.budgetScore - a.budgetScore)
      .slice(0, 8);
  }, [printers, stlData]);

  // Tool 6: Interactive Desk & Room Footprint Planner
  const [deskW, setDeskW] = useState(1200); // mm (120 cm IKEA Alex)
  const [deskD, setDeskD] = useState(600); // mm (60 cm)
  const [deskPrinterSlug, setDeskPrinterSlug] = useState("bambu-p1s-combo");
  const [deskAddAmsSide, setDeskAddAmsSide] = useState(false);
  const [deskAddWashCure, setDeskAddWashCure] = useState(false);

  const deskPlan = useMemo(() => {
    const p = printers.find((x) => x.slug === deskPrinterSlug) ?? printers[0];
    const pw = p?.footprintW ?? (p?.buildX ? p.buildX + 145 : 390);
    const pd = p?.footprintD ?? (p?.buildY ? p.buildY + 155 : 410);
    const amsW = deskAddAmsSide ? 280 : 0;
    const wcW = deskAddWashCure ? 240 : 0;
    const rearClearance = 100; // 10 cm cable/poop-chute clearance
    const totalW = pw + amsW + wcW + (amsW > 0 ? 40 : 0) + (wcW > 0 ? 40 : 0);
    const totalD = pd + rearClearance;
    const fitsW = totalW <= deskW;
    const fitsD = totalD <= deskD;
    return { p, pw, pd, amsW, wcW, rearClearance, totalW, totalD, fitsW, fitsD };
  }, [printers, deskPrinterSlug, deskW, deskD, deskAddAmsSide, deskAddWashCure]);

  useEffect(() => {
    setFarmProfitPerJob(Math.round(12 * country.fxRate));
  }, [country.fxRate]);

  const farmStats = useMemo(() => {
    const unitPrinter = printers.find((p) => p.slug === farmSlug) ?? printers[0];
    const unitPriceLocal = unitPrinter
      ? resolveRegionalPrice(unitPrinter, country).amount ?? Math.round(500 * country.fxRate)
      : Math.round(500 * country.fxRate);
    const totalCapex = unitPriceLocal * farmQty;
    const monthlyUnits = farmQty * farmJobsPerDay * farmDaysPerMonth;
    const monthlyProfitGross = monthlyUnits * farmProfitPerJob;
    const platformFee = deductPlatformFee ? Math.round(monthlyProfitGross * 0.15) : 0;
    const unitWatts = unitPrinter?.powerWatts ?? 350;
    const avgWattsAll = farmQty * unitWatts * 0.45;
    const peakWattsAll = farmQty * unitWatts;
    const heatBtuHr = Math.round(avgWattsAll * 3.412);
    const monthlyKwh = (avgWattsAll / 1000) * 14 * farmDaysPerMonth;
    const monthlyElecCost = Math.round(monthlyKwh * country.electricityRate);
    const monthlyNetProfit = Math.max(1, monthlyProfitGross - platformFee - monthlyElecCost);
    const breakEvenMonths = totalCapex / monthlyNetProfit;

    // Regional Wall-Outlet Breaker Math (80% NEC continuous load safety rule)
    const is120V = country.code === "US" || country.code === "CA" || country.code === "JP";
    const circuitVolts = country.code === "JP" ? 100 : is120V ? 120 : 230;
    const breakerAmps = is120V ? 15 : country.code === "UK" || country.code === "SG" || country.code === "AE" ? 13 : 16;
    const safeContinuousWatts = Math.round(circuitVolts * breakerAmps * 0.8);
    const peakAmps = peakWattsAll / circuitVolts;
    const circuitSafe = peakWattsAll <= safeContinuousWatts;
    const circuitsNeeded = Math.max(1, Math.ceil(peakWattsAll / safeContinuousWatts));

    return {
      unitPrinter,
      unitPriceLocal,
      totalCapex,
      monthlyUnits,
      platformFee,
      heatBtuHr,
      monthlyElecCost,
      monthlyNetProfit,
      breakEvenMonths,
      unitWatts,
      peakWattsAll,
      peakAmps,
      circuitVolts,
      breakerAmps,
      safeContinuousWatts,
      circuitSafe,
      circuitsNeeded,
    };
  }, [printers, farmSlug, farmQty, farmJobsPerDay, farmProfitPerJob, farmDaysPerMonth, deductPlatformFee, country]);

  return (
    <div className="space-y-6 text-xs">
      {/* Tool 1: Print Cost & Side-Business Profit Calculator */}
      <section className="lab-panel rounded-lg p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)]">
              TOOL 01 // REAL-WORLD RUNNING COST
            </div>
            <h1 className="text-lg font-black tracking-tight flex items-center gap-2 mt-0.5">
              <Calculator className="w-5 h-5 text-[var(--orange)]" />
              Print Cost &amp; Small-Business Profit Calculator ({country.flag} {country.currency})
            </h1>
          </div>
          <div className="inline-flex rounded border border-[var(--line)] bg-[var(--bg)] p-0.5">
            <button
              type="button"
              onClick={() => setTech("FDM")}
              className={`px-3 py-1 rounded font-bold ${tech === "FDM" ? "bg-[var(--ink)] text-[var(--bg)]" : "text-[var(--muted)]"}`}
            >
              Filament (FDM)
            </button>
            <button
              type="button"
              onClick={() => setTech("Resin")}
              className={`px-3 py-1 rounded font-bold ${tech === "Resin" ? "bg-[var(--ink)] text-[var(--bg)]" : "text-[var(--muted)]"}`}
            >
              Resin (MSLA)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-bold text-[var(--ink-soft)]">
                {tech === "FDM" ? "1 kg Spool Price" : "1 L Resin Bottle Price"} ({country.symbol})
              </span>
              <input
                type="number"
                value={materialUnitCost}
                onChange={(e) => setMaterialUnitCost(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[var(--ink-soft)]">
                Model Weight ({tech === "FDM" ? "grams" : "mL / g"}) <TermInfoIcon termId="spool-weight" />
              </span>
              <input
                type="number"
                value={partGrams}
                onChange={(e) => setPartGrams(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[var(--ink-soft)]">Print Time (hours)</span>
              <input
                type="number"
                step="0.5"
                value={printHours}
                onChange={(e) => setPrintHours(Math.max(0.1, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[var(--ink-soft)]">
                Electricity Rate ({country.symbol}/kWh) <TermInfoIcon termId="power-draw" />
              </span>
              <input
                type="number"
                step="0.01"
                value={elecRate}
                onChange={(e) => setElecRate(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[var(--ink-soft)]">Failed-Print Buffer (%)</span>
              <input
                type="number"
                value={failurePct}
                onChange={(e) => setFailurePct(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[var(--ink-soft)]">Retail Markup (× cost)</span>
              <input
                type="number"
                step="0.5"
                value={markupX}
                onChange={(e) => setMarkupX(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
              />
            </label>
          </div>

          <div className="lg:col-span-5 rounded-lg lab-subpanel p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--muted)]">BREAKDOWN PER PRINT</div>
              <div className="flex justify-between">
                <span>Material used ({partGrams}g):</span>
                <span className="font-mono-tech font-bold">
                  {country.symbol}
                  {costResult.matCost.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Electricity ({powerWatts}W × {printHours}h):</span>
                <span className="font-mono-tech font-bold">
                  {country.symbol}
                  {costResult.powerCost.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Nozzle / film wear + {failurePct}% safety buffer:</span>
                <span className="font-mono-tech font-bold">
                  {country.symbol}
                  {(costResult.totalCost - costResult.matCost - costResult.powerCost).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--line)] grid grid-cols-2 gap-3">
              <div>
                <div className="text-[10px] font-mono-tech uppercase text-[var(--muted)]">TRUE COST / PART</div>
                <div className="font-mono-tech text-xl font-black text-[var(--ink)]">
                  {country.symbol}
                  {costResult.totalCost.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-mono-tech uppercase text-[var(--muted)]">SUGGESTED SELL PRICE</div>
                <div className="font-mono-tech text-xl font-black text-[var(--green)]">
                  {country.symbol}
                  {costResult.sellPrice.toFixed(2)}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--line)] flex items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--muted)]">
                Printer cost ({formatMoney(printerCost, country)}) paid back in:
              </span>
              <span className="font-mono-tech font-extrabold text-[var(--orange)]">
                ~{costResult.paybackUnits} sales
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Tool 2: "Will My Project Fit?" Visual Build Volume Checker */}
      <section className="lab-panel rounded-lg p-4 sm:p-6 space-y-4">
        <div>
          <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--cyan)]">
            TOOL 02 // BUILD VOLUME FIT CHECKER
          </div>
          <h2 className="text-lg font-black tracking-tight flex items-center gap-2 mt-0.5">
            <Box className="w-5 h-5 text-[var(--cyan)]" />
            Will My Project Fit in One Solid Piece?
          </h2>
          <p className="text-[var(--muted)] mt-0.5">
            Pick an everyday example or enter your object's size in millimetres (25.4 mm = 1 inch) to see every matching printer.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PROJECT_PRESETS.map((pr) => (
            <button
              key={pr.name}
              type="button"
              onClick={() => {
                setProjX(pr.x);
                setProjY(pr.y);
                setProjZ(pr.z);
              }}
              className="px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--cyan)] font-semibold"
            >
              {pr.name} ({pr.x}×{pr.y}×{pr.z} mm)
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-5 space-y-3">
            <div className="grid grid-cols-3 gap-2.5">
              <label className="space-y-1">
                <span className="font-bold">Width X (mm)</span>
                <input
                  type="number"
                  value={projX}
                  onChange={(e) => setProjX(Math.max(10, Number(e.target.value)))}
                  className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">Depth Y (mm)</span>
                <input
                  type="number"
                  value={projY}
                  onChange={(e) => setProjY(Math.max(10, Number(e.target.value)))}
                  className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">Height Z (mm)</span>
                <input
                  type="number"
                  value={projZ}
                  onChange={(e) => setProjZ(Math.max(10, Number(e.target.value)))}
                  className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
                />
              </label>
            </div>
            <IsometricBuildBox buildX={projX} buildY={projY} buildZ={projZ} units={units} compact />
          </div>

          <div className="lg:col-span-7 space-y-2">
            <div className="flex items-center gap-2 font-bold text-[var(--green)]">
              <CheckCircle2 className="w-4 h-4" />
              {fitResults.length} in-stock printers can print {projX} × {projY} × {projZ} mm ({(projX / 25.4).toFixed(1)} ×{" "}
              {(projY / 25.4).toFixed(1)} × {(projZ / 25.4).toFixed(1)} in) in one solid piece:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {fitResults.slice(0, 12).map((p) => {
                const pr = resolveRegionalPrice(p, country);
                return (
                  <button
                    key={p.slug}
                    type="button"
                    onClick={() => setInspectedSlug(p.slug)}
                    className="text-left p-3 rounded border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--orange)] transition-colors"
                  >
                    <div className="font-mono-tech text-[10px] text-[var(--muted)]">
                      {p.technology} · {p.buildX}×{p.buildY}×{p.buildZ} mm
                    </div>
                    <div className="font-extrabold text-xs mt-0.5 truncate">
                      {p.brand} {p.model}
                    </div>
                    <div className="font-mono-tech text-xs font-bold text-[var(--orange)] mt-1">{pr.formatted}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Tool 3: Optional Cross-Border Import & Customs Estimator */}
      <section className="lab-panel rounded-lg p-4 sm:p-6 space-y-4">
        <div>
          <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--muted)]">
            TOOL 03 // OPTIONAL CROSS-BORDER IMPORT ESTIMATOR
          </div>
          <h2 className="text-base font-extrabold flex items-center gap-2 mt-0.5">
            <Globe className="w-4 h-4 text-[var(--blue)]" />
            Importing a Printer From Abroad? Estimate Landed Cost in {country.flag} {country.currency}
          </h2>
          <p className="text-[var(--muted)] mt-0.5">
            Only needed if a printer is not stocked inside your country (for domestic US/UK/EU warehouse stock, skip this tool).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <label className="space-y-1">
            <span className="font-bold">Base Store Price (USD)</span>
            <input
              type="number"
              value={importUsd}
              onChange={(e) => setImportUsd(Math.max(0, Number(e.target.value)))}
              className="w-full px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold">International Shipping (USD)</span>
            <input
              type="number"
              value={shippingUsd}
              onChange={(e) => setShippingUsd(Math.max(0, Number(e.target.value)))}
              className="w-full px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold">Customs Duty + VAT (%)</span>
            <input
              type="number"
              value={dutyPct}
              onChange={(e) => setDutyPct(Math.max(0, Number(e.target.value)))}
              className="w-full px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
            />
          </label>
          <div className="p-3 rounded-lg lab-subpanel">
            <div className="font-mono-tech text-[10px] text-[var(--muted)]">EST. LANDED TOTAL</div>
            <div className="font-mono-tech text-xl font-black text-[var(--orange)]">
              {formatMoney(landedTotalLocal, country)}
            </div>
          </div>
        </div>
      </section>

      {/* Tool 4: Print Farm ROI & Wall-Outlet Electrical Circuit Safety Planner */}
      <section className="lab-panel rounded-lg p-4 sm:p-6 space-y-4">
        <div>
          <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)]">
            TOOL 04 // ETSY &amp; SMALL-BUSINESS FLEET PLANNER
          </div>
          <h2 className="text-lg font-black tracking-tight flex items-center gap-2 mt-0.5">
            <Factory className="w-5 h-5 text-[var(--orange)]" />
            Print Farm ROI &amp; {country.flag} {country.shortName} Wall-Outlet Breaker Safety Check
          </h2>
          <p className="text-[var(--muted)] mt-0.5">
            Planning 2–12 printers for an Etsy shop or studio? Calculate exact monthly profit, payback time, and whether your home wall breaker ({farmStats.circuitVolts}V / {farmStats.breakerAmps}A) can safely power them all simultaneously.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 sm:col-span-2">
              <span className="font-bold">Choose Fleet Printer Model</span>
              <select
                value={farmSlug}
                onChange={(e) => setFarmSlug(e.target.value)}
                className="w-full px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] text-xs font-bold"
              >
                {printers
                  .filter((p) => !p.isUpcoming && p.priceUsd != null)
                  .sort((a, b) => b.scores.business - a.scores.business || b.rawBenchmarkScore - a.rawBenchmarkScore)
                  .map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.brand} {p.model} ({p.powerWatts ?? 350}W · {resolveRegionalPrice(p, country).formatted})
                    </option>
                  ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-bold">Number of Printers ({farmQty})</span>
              <input
                type="range"
                min={1}
                max={12}
                value={farmQty}
                onChange={(e) => setFarmQty(Number(e.target.value))}
                className="w-full accent-[var(--orange)]"
              />
              <div className="font-mono-tech text-[11px] text-[var(--orange)] font-bold">{farmQty} machines</div>
            </label>
            <label className="space-y-1">
              <span className="font-bold">Completed Orders / Printer / Day</span>
              <input
                type="number"
                min={1}
                max={20}
                value={farmJobsPerDay}
                onChange={(e) => setFarmJobsPerDay(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold">Net Profit / Order ({country.symbol})</span>
              <input
                type="number"
                min={1}
                value={farmProfitPerJob}
                onChange={(e) => setFarmProfitPerJob(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold">Active Print Days / Month</span>
              <input
                type="number"
                min={1}
                max={31}
                value={farmDaysPerMonth}
                onChange={(e) => setFarmDaysPerMonth(Math.min(31, Math.max(1, Number(e.target.value))))}
                className="w-full px-3 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
              />
            </label>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="p-3 rounded-lg lab-subpanel">
                <div className="font-mono-tech text-[9.5px] text-[var(--muted)]">FLEET INVESTMENT</div>
                <div className="font-mono-tech text-lg font-black">{formatMoney(farmStats.totalCapex, country)}</div>
              </div>
              <div className="p-3 rounded-lg lab-subpanel">
                <div className="font-mono-tech text-[9.5px] text-[var(--muted)]">EST. MONTHLY NET</div>
                <div className="font-mono-tech text-lg font-black text-[var(--green)]">
                  {formatMoney(farmStats.monthlyNetProfit, country)}
                </div>
                <div className="text-[10px] text-[var(--muted)]">after {formatMoney(farmStats.monthlyElecCost, country)} power</div>
              </div>
              <div className="p-3 rounded-lg lab-subpanel col-span-2 sm:col-span-1">
                <div className="font-mono-tech text-[9.5px] text-[var(--muted)]">FLEET PAYBACK</div>
                <div className="font-mono-tech text-lg font-black text-[var(--orange)]">
                  {farmStats.breakEvenMonths.toFixed(1)} mo
                </div>
                <div className="text-[10px] text-[var(--muted)]">{farmStats.monthlyUnits} orders/mo</div>
              </div>
            </div>

            {/* Wall-Outlet Electrical Circuit Safety Verdict */}
            <div
              className={`p-3.5 rounded-lg border space-y-1.5 ${
                farmStats.circuitSafe
                  ? "border-[var(--green)]/45 bg-[var(--green-soft)]/50"
                  : "border-[var(--red)]/50 bg-[var(--red-soft)]/50"
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-mono-tech text-[10.5px] font-extrabold">
                <span className="inline-flex items-center gap-1.5">
                  {farmStats.circuitSafe ? (
                    <Zap className="w-4 h-4 text-[var(--green)]" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[var(--red)]" />
                  )}
                  {country.flag} {farmStats.circuitVolts}V / {farmStats.breakerAmps}A WALL-OUTLET SAFETY CHECK
                </span>
                <span>
                  PEAK {farmStats.peakWattsAll}W ({farmStats.peakAmps.toFixed(1)}A)
                </span>
              </div>
              {farmStats.circuitSafe ? (
                <p className="text-[11.5px] text-[var(--ink)]">
                  <strong>Safe on 1 standard wall circuit!</strong> Peak simultaneous warm-up ({farmStats.peakWattsAll}W) stays safely under the 80% continuous limit ({farmStats.safeContinuousWatts}W) for a {farmStats.circuitVolts}V/{farmStats.breakerAmps}A breaker.
                </p>
              ) : (
                <p className="text-[11.5px] text-[var(--ink)]">
                  <strong>Breaker Trip Warning!</strong> Heating all {farmQty} printers simultaneously draws{" "}
                  <strong>{farmStats.peakWattsAll}W ({farmStats.peakAmps.toFixed(1)}A)</strong>, exceeding a single {farmStats.circuitVolts}V/{farmStats.breakerAmps}A outlet's safe continuous rating ({farmStats.safeContinuousWatts}W). Split across{" "}
                  <strong>{farmStats.circuitsNeeded} separate room circuits</strong> — or stagger bed warm-up starts by 3 minutes!
                </p>
              )}
            </div>

            {/* Etsy Platform Fee Toggle + Room Heat BTU/hr Output */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border border-[var(--line)] bg-[var(--bg)]">
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={deductPlatformFee}
                  onChange={(e) => setDeductPlatformFee(e.target.checked)}
                  className="accent-[var(--orange)]"
                />
                <span>Deduct ~15% Etsy / Shopify fees ({formatMoney(farmStats.platformFee, country)}/mo)</span>
              </label>
              <span className="font-mono-tech text-[11px] font-bold inline-flex items-center gap-1 text-[var(--amber)]">
                <Thermometer className="w-3.5 h-3.5" />
                Heat: ~{farmStats.heatBtuHr.toLocaleString()} BTU/hr · Rack Weight: ~{Math.round((farmStats.unitPrinter?.weightKg ?? 16) * farmQty)} kg
                {farmStats.heatBtuHr >= 2500 ? " (Needs AC/Exhaust!)" : ""}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Tool 5: Real Drag-and-Drop .STL Mesh Fit, Weight & Cost Analyzer */}
      <section className="lab-panel rounded-lg p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--cyan)]">
              TOOL 05 // 100% LOCAL BROWSER 3D MESH ANALYZER
            </div>
            <h2 className="text-lg font-black tracking-tight flex items-center gap-2 mt-0.5">
              <FileUp className="w-5 h-5 text-[var(--cyan)]" />
              Drop Any Real .STL File — Instant Size, Weight, Cost &amp; Printer Fit Check
            </h2>
            <p className="text-[var(--muted)] mt-0.5">
              Your file never leaves your PC. Drop any binary or ASCII <code>.stl</code> downloaded from Printables/Thingiverse — or test a sample mesh below!
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-5 space-y-3">
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleStlFile(e.dataTransfer.files?.[0] ?? null);
              }}
              className="flex flex-col items-center justify-center gap-2 p-6 rounded-lg border-2 border-dashed border-[var(--cyan)]/60 bg-[var(--cyan-soft)]/30 hover:bg-[var(--cyan-soft)]/50 cursor-pointer text-center transition-colors"
            >
              <FileUp className="w-7 h-7 text-[var(--cyan)]" />
              <div className="font-black text-sm">Drop a .STL file here or Click to Browse</div>
              <div className="text-[11px] text-[var(--muted)]">Supports both Binary &amp; ASCII .STL meshes</div>
              <input
                type="file"
                accept=".stl"
                className="hidden"
                onChange={(e) => handleStlFile(e.target.files?.[0] ?? null)}
              />
            </label>

            {stlError && (
              <div className="p-2.5 rounded bg-[var(--red-soft)] border border-[var(--red)]/40 text-[var(--red)] font-bold">
                {stlError}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="font-mono-tech text-[10px] font-bold text-[var(--muted)]">OR TRY A SAMPLE 3D MODEL:</div>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_STL_OBJECTS.map((s) => (
                  <button
                    key={s.fileName}
                    type="button"
                    onClick={() => {
                      setStlError(null);
                      setStlData(s);
                    }}
                    className={`px-2.5 py-1.5 rounded border text-[11px] font-bold ${
                      stlData.fileName === s.fileName
                        ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]"
                        : "bg-[var(--bg)] border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--cyan)]"
                    }`}
                  >
                    {s.fileName}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {/* V6 Interactive 360° Drag-to-Rotate 3D Chamber Preview */}
            <Stl3DCanvas stl={stlData} bedX={stlBedPreset} bedY={stlBedPreset} bedZ={stlBedPreset} />

            {/* Infill Slider + Bed Auto-Packer Bar */}
            <div className="p-3 rounded-lg border border-[var(--line)] bg-[var(--bg)] grid grid-cols-1 sm:grid-cols-3 gap-3 items-center text-[11px]">
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Infill Density</span>
                  <span className="font-mono-tech text-[var(--orange)]">{stlInfillPct}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={60}
                  step={5}
                  value={stlInfillPct}
                  onChange={(e) => setStlInfillPct(Number(e.target.value))}
                  className="w-full accent-[var(--orange)]"
                />
              </div>
              <div>
                <div className="font-bold mb-1">Test Bed Size</div>
                <select
                  value={stlBedPreset}
                  onChange={(e) => setStlBedPreset(Number(e.target.value))}
                  className="w-full px-2 py-1 rounded border border-[var(--line)] bg-[var(--surface)] font-mono-tech font-bold"
                >
                  <option value={180}>180³ mm (Mini)</option>
                  <option value={256}>256³ mm (Standard)</option>
                  <option value={300}>300³ mm (Large)</option>
                  <option value={350}>350³ mm (XL)</option>
                </select>
              </div>
              <div className="p-2 rounded bg-[var(--surface-2)] font-mono-tech">
                <div className="text-[9.5px] text-[var(--muted)]">BED AUTO-PACKER</div>
                <div className="font-black text-xs text-[var(--green)]">
                  {stlCopiesPerPlate > 0 ? `Fits ${stlCopiesPerPlate} copies / plate` : "Split model or pick larger bed"}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg lab-subpanel space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-tech text-xs font-black text-[var(--orange)]">{stlData.fileName}</span>
                <span className="font-mono-tech text-[10.5px] text-[var(--muted)]">
                  {stlData.triangles.toLocaleString()} triangles · {stlData.volumeCm3} cm³ mesh
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-tech">
                <div className="p-2.5 rounded bg-[var(--surface)] border border-[var(--line-subtle)]">
                  <div className="text-[9.5px] text-[var(--muted)]">EXACT SIZE</div>
                  <div className="font-black text-xs mt-0.5">
                    {stlData.dimX}×{stlData.dimY}×{stlData.dimZ} mm
                  </div>
                </div>
                <div className="p-2.5 rounded bg-[var(--surface)] border border-[var(--line-subtle)]">
                  <div className="text-[9.5px] text-[var(--muted)]">FDM ({stlInfillPct}% INFILL)</div>
                  <div className="font-black text-xs mt-0.5">
                    ~{stlAdjustedGrams}g ({formatMoney((stlAdjustedGrams / 1000) * country.filamentKgCost, country)})
                  </div>
                </div>
                <div className="p-2.5 rounded bg-[var(--surface)] border border-[var(--line-subtle)]">
                  <div className="text-[9.5px] text-[var(--muted)]">RESIN EST.</div>
                  <div className="font-black text-xs mt-0.5">
                    ~{stlData.estResinMl} mL ({formatMoney((stlData.estResinMl / 1000) * country.resinLiterCost, country)})
                  </div>
                </div>
                <div className="p-2.5 rounded bg-[var(--surface)] border border-[var(--line-subtle)]">
                  <div className="text-[9.5px] text-[var(--muted)]">EST. TIME</div>
                  <div className="font-black text-xs mt-0.5 text-[var(--cyan)]">~{stlData.estFdmHours} hrs</div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-[var(--green)]">
                ✓ Top value printers that fit <code>{stlData.fileName}</code> in one solid piece:
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {stlFittingPrinters.map((p) => (
                  <button
                    key={p.slug}
                    type="button"
                    onClick={() => setInspectedSlug(p.slug)}
                    className="p-2.5 rounded border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--orange)] text-left"
                  >
                    <div className="font-mono-tech text-[9.5px] text-[var(--muted)]">{p.technology} · SPEC {p.rawBenchmarkScore}</div>
                    <div className="font-bold text-xs truncate">{p.brand} {p.model}</div>
                    <div className="font-mono-tech text-[11px] font-bold text-[var(--orange)] mt-0.5">
                      {resolveRegionalPrice(p, country).formatted}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tool 6: Interactive Desk & Room Footprint Planner */}
      <section className="lab-panel rounded-lg p-4 sm:p-6 space-y-4">
        <div>
          <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)]">
            TOOL 06 // PHYSICAL SPACE &amp; DOOR CLEARANCE CHECK
          </div>
          <h2 className="text-lg font-black tracking-tight flex items-center gap-2 mt-0.5">
            <LayoutDashboard className="w-5 h-5 text-[var(--orange)]" />
            Will It Physically Fit On My Desk? (With Rear Cable &amp; Accessory Clearance)
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                ["IKEA Alex (120×60 cm)", 1200, 600],
                ["Small Study (90×50 cm)", 900, 500],
                ["IKEA Lack (55×55 cm)", 550, 550],
                ["Garage Bench (160×75 cm)", 1600, 750],
              ].map(([lbl, w, d]) => (
                <button
                  key={lbl as string}
                  type="button"
                  onClick={() => {
                    setDeskW(w as number);
                    setDeskD(d as number);
                  }}
                  className="px-2 py-1 rounded border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--cyan)] font-semibold text-[11px]"
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="font-bold">Desk Width (mm)</span>
                <input
                  type="number"
                  value={deskW}
                  onChange={(e) => setDeskW(Math.max(400, Number(e.target.value)))}
                  className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">Desk Depth (mm)</span>
                <input
                  type="number"
                  value={deskD}
                  onChange={(e) => setDeskD(Math.max(350, Number(e.target.value)))}
                  className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="font-bold">Printer to Place</span>
              <select
                value={deskPrinterSlug}
                onChange={(e) => setDeskPrinterSlug(e.target.value)}
                className="w-full px-2.5 py-2 rounded border border-[var(--line)] bg-[var(--bg)] font-bold"
              >
                {printers.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.brand} {p.model} ({p.footprintW ?? (p.buildX ? p.buildX + 145 : 390)}×{p.footprintD ?? (p.buildY ? p.buildY + 155 : 410)} mm)
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-wrap gap-3 pt-1">
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={deskAddAmsSide}
                  onChange={(e) => setDeskAddAmsSide(e.target.checked)}
                  className="accent-[var(--orange)]"
                />
                + Side AMS / Filament Dryer (+28 cm)
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={deskAddWashCure}
                  onChange={(e) => setDeskAddWashCure(e.target.checked)}
                  className="accent-[var(--cyan)]"
                />
                + Wash &amp; Cure Station (+24 cm)
              </label>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-2.5">
            <div
              className={`px-3 py-2 rounded border font-bold flex items-center justify-between gap-2 ${
                deskPlan.fitsW && deskPlan.fitsD
                  ? "border-[var(--green)]/45 bg-[var(--green-soft)]/50 text-[var(--green)]"
                  : "border-[var(--red)]/45 bg-[var(--red-soft)]/50 text-[var(--red)]"
              }`}
            >
              <span>
                {deskPlan.fitsW && deskPlan.fitsD
                  ? "✓ FITS COMFORTABLY ON YOUR DESK (incl. 10 cm rear cable room!)"
                  : "✕ OVERHANGS DESK — needs a deeper/wider table or mount AMS on top!"}
              </span>
              <span className="font-mono-tech text-[11px]">
                Needs {(deskPlan.totalW / 10).toFixed(0)}×{(deskPlan.totalD / 10).toFixed(0)} cm
              </span>
            </div>

            {/* Top-Down Blueprint SVG */}
            <div className="p-3 rounded-lg border border-[var(--line)] bg-[var(--bg)] blueprint-grid">
              {(() => {
                const maxDimW = Math.max(deskW, deskPlan.totalW) + 120;
                const maxDimD = Math.max(deskD, deskPlan.totalD) + 120;
                const scale = Math.min(460 / maxDimW, 200 / maxDimD);
                const dw = deskW * scale;
                const dd = deskD * scale;
                const pw = deskPlan.pw * scale;
                const pd = deskPlan.pd * scale;
                const rearH = deskPlan.rearClearance * scale;
                const ox = 30;
                const oy = 25;
                return (
                  <svg viewBox="0 0 540 245" className="w-full h-auto">
                    {/* Desk rectangle */}
                    <rect x={ox} y={oy} width={dw} height={dd} rx="6" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2" />
                    <text x={ox + 8} y={oy + dd - 8} fontSize="10" fontFamily="monospace" fill="var(--muted)">
                      DESK: {(deskW / 10).toFixed(0)} × {(deskD / 10).toFixed(0)} cm ({(deskW / 25.4).toFixed(0)}" × {(deskD / 25.4).toFixed(0)}")
                    </text>

                    {/* Rear cable / poop-chute clearance zone */}
                    <rect x={ox + 12} y={oy + 6} width={pw} height={rearH} fill="var(--amber-soft)" stroke="var(--amber)" strokeDasharray="4 2" />
                    <text x={ox + 16} y={oy + 6 + rearH / 2 + 3} fontSize="8.5" fontFamily="monospace" fill="var(--amber)">
                      10 cm cable/exhaust
                    </text>

                    {/* Printer footprint */}
                    <rect
                      x={ox + 12}
                      y={oy + 6 + rearH}
                      width={pw}
                      height={pd}
                      rx="4"
                      fill={deskPlan.fitsW && deskPlan.fitsD ? "var(--orange-soft)" : "var(--red-soft)"}
                      stroke={deskPlan.fitsW && deskPlan.fitsD ? "var(--orange)" : "var(--red)"}
                      strokeWidth="2"
                    />
                    <text x={ox + 18} y={oy + 22 + rearH} fontSize="10" fontWeight="bold" fill="var(--ink)">
                      {deskPlan.p?.model.slice(0, 18)}
                    </text>

                    {/* Optional Side AMS */}
                    {deskAddAmsSide && (
                      <g>
                        <rect
                          x={ox + 12 + pw + 10}
                          y={oy + 6 + rearH}
                          width={deskPlan.amsW * scale}
                          height={Math.min(pd, 280 * scale)}
                          rx="4"
                          fill="var(--cyan-soft)"
                          stroke="var(--cyan)"
                          strokeWidth="1.5"
                        />
                        <text x={ox + 16 + pw + 12} y={oy + 22 + rearH} fontSize="9" fontWeight="bold" fill="var(--cyan)">
                          AMS/Dryer
                        </text>
                      </g>
                    )}

                    {/* Optional Wash & Cure */}
                    {deskAddWashCure && (
                      <g>
                        <rect
                          x={ox + 12 + pw + (deskAddAmsSide ? deskPlan.amsW * scale + 20 : 10)}
                          y={oy + 6 + rearH}
                          width={deskPlan.wcW * scale}
                          height={Math.min(pd, 240 * scale)}
                          rx="4"
                          fill="rgba(139,92,246,0.18)"
                          stroke="#8B5CF6"
                          strokeWidth="1.5"
                        />
                        <text
                          x={ox + 16 + pw + (deskAddAmsSide ? deskPlan.amsW * scale + 22 : 12)}
                          y={oy + 22 + rearH}
                          fontSize="9"
                          fontWeight="bold"
                          fill="#8B5CF6"
                        >
                          Wash/Cure
                        </text>
                      </g>
                    )}
                  </svg>
                );
              })()}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

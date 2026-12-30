import React, { useState } from "react";
import { Database, Download, Lock, Plus, Save, ShieldCheck, Store, X } from "lucide-react";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import type { RegionCode } from "@shared/types";

export const AdminEditorModal: React.FC = () => {
  const { adminOpen, setAdminOpen, printers, countries, country, reloadBootstrap, meta, showToast } = useApp();
  const [tab, setTab] = useState<"printer" | "listing" | "fx" | "security">("printer");
  const [pin, setPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Add / Edit Printer form
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [technology, setTechnology] = useState<"FDM" | "Resin">("FDM");
  const [priceUsd, setPriceUsd] = useState("399");
  const [enclosure, setEnclosure] = useState<"Enclosed" | "Open" | "Optional" | "Hood (UV)">("Enclosed");
  const [buildX, setBuildX] = useState("256");
  const [buildY, setBuildY] = useState("256");
  const [buildZ, setBuildZ] = useState("256");
  const [storeUrl, setStoreUrl] = useState("https://");
  const [note, setNote] = useState("");
  const [watch, setWatch] = useState("");

  // Add Regional Store Listing form
  const [listingSlug, setListingSlug] = useState(printers[0]?.slug ?? "bambu-p1s");
  const [listingRegion, setListingRegion] = useState<RegionCode>(country.code);
  const [retailer, setRetailer] = useState("");
  const [priceLocal, setPriceLocal] = useState("");
  const [listingUrl, setListingUrl] = useState("https://");
  const [dealType, setDealType] = useState("printer only");

  // FX Rate edit form
  const [fxRegion, setFxRegion] = useState<RegionCode>(country.code);
  const selectedCountryObj = countries.find((c) => c.code === fxRegion) ?? country;
  const [fxRate, setFxRate] = useState(String(selectedCountryObj.fxRate));
  const [importMult, setImportMult] = useState(String(selectedCountryObj.importMultiplier));

  if (!adminOpen) return null;

  const runAction = async (fn: () => Promise<void>, successMsg: string) => {
    setBusy(true);
    setErr(null);
    try {
      await fn();
      await reloadBootstrap();
      showToast(successMsg);
    } catch (e: any) {
      setErr(e?.message || "Action failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print" role="dialog" aria-label="SQLite Catalog Editor">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setAdminOpen(false)} />

      <div className="relative z-10 w-full max-w-2xl max-h-[90vh] rounded-xl lab-panel shadow-2xl flex flex-col overflow-hidden text-xs">
        <div className="px-5 py-3.5 border-b border-[var(--line)] bg-[var(--surface-2)] flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono-tech font-extrabold text-xs">
            <Database className="w-4 h-4 text-[var(--orange)]" />
            PRINTRIX SQLITE EDITOR · data/printrix.db
          </div>
          <button type="button" onClick={() => setAdminOpen(false)} className="p-1 text-[var(--muted)] hover:text-[var(--ink)]">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Localhost vs Remote Tunnel Security Banner */}
        <div className="px-5 py-2.5 border-b border-[var(--line-subtle)] bg-[var(--bg)] flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            {meta.isLocalClient ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--green)]" />
                <span>
                  <b>Localhost Trusted:</b> Edits write straight to SQLite.
                </span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-[var(--amber)]" />
                <span>
                  <b>Remote Tunnel Session:</b> Enter Admin PIN to modify SQLite.
                </span>
              </>
            )}
          </span>
          {(!meta.isLocalClient || meta.hasAdminPin) && (
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Admin PIN"
              className="px-2.5 py-1 rounded border border-[var(--line)] bg-[var(--surface)] font-mono-tech w-32"
            />
          )}
        </div>

        {/* Subtabs */}
        <div className="px-5 pt-3 flex flex-wrap gap-1.5 border-b border-[var(--line-subtle)] pb-2.5">
          {(
            [
              ["printer", "+ Add / Edit Printer"],
              ["listing", "Regional Shop Price"],
              ["fx", "Currency & FX Rates"],
              ["security", "Tunnel PIN & Backup"],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setErr(null);
              }}
              className={`px-3 py-1.5 rounded font-bold ${
                tab === id ? "bg-[var(--ink)] text-[var(--bg)]" : "bg-[var(--surface-2)] text-[var(--ink-soft)]"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {err && (
            <div className="p-2.5 rounded border border-[var(--red)]/40 bg-[var(--red-soft)] text-[var(--red)] font-semibold">
              {err}
            </div>
          )}

          {tab === "printer" && (
            <div className="space-y-3">
              <p className="text-[var(--muted)]">
                Add any new global printer (or match an existing Brand + Model to update its specs &amp; price directly in SQLite).
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-bold">Brand *</span>
                  <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Bambu Lab" className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold">Model Name *</span>
                  <input value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. X2 Pro" className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold">Technology</span>
                  <select value={technology} onChange={(e) => setTechnology(e.target.value as any)} className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]">
                    <option value="FDM">Filament (FDM)</option>
                    <option value="Resin">Resin (MSLA/SLA)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold">Base US MSRP (USD)</span>
                  <input type="number" value={priceUsd} onChange={(e) => setPriceUsd(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold">Enclosure</span>
                  <select value={enclosure} onChange={(e) => setEnclosure(e.target.value as any)} className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]">
                    <option value="Enclosed">Enclosed</option>
                    <option value="Open">Open Frame</option>
                    <option value="Optional">Optional Cover</option>
                    <option value="Hood (UV)">UV Hood (Resin)</option>
                  </select>
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <label className="space-y-1">
                    <span className="font-bold">X mm</span>
                    <input type="number" value={buildX} onChange={(e) => setBuildX(e.target.value)} className="w-full px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold">Y mm</span>
                    <input type="number" value={buildY} onChange={(e) => setBuildY(e.target.value)} className="w-full px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold">Z mm</span>
                    <input type="number" value={buildZ} onChange={(e) => setBuildZ(e.target.value)} className="w-full px-2 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
                  </label>
                </div>
              </div>
              <label className="block space-y-1">
                <span className="font-bold">Official Store URL</span>
                <input value={storeUrl} onChange={(e) => setStoreUrl(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-bold">Top Pro / Highlight Note</span>
                  <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why beginners love it..." className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold">Watch Out / Main Con</span>
                  <input value={watch} onChange={(e) => setWatch(e.target.value)} placeholder="Trade-off to know..." className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]" />
                </label>
              </div>

              <button
                type="button"
                disabled={busy || !brand.trim() || !model.trim()}
                onClick={() =>
                  runAction(async () => {
                    await api.savePrinter(
                      {
                        brand,
                        model,
                        technology,
                        priceUsd: Number(priceUsd) || null,
                        enclosure,
                        buildX: Number(buildX) || null,
                        buildY: Number(buildY) || null,
                        buildZ: Number(buildZ) || null,
                        storeUrl: storeUrl.startsWith("http") ? storeUrl : "",
                        note,
                        watch,
                      },
                      pin || undefined
                    );
                    setBrand("");
                    setModel("");
                    setNote("");
                    setWatch("");
                  }, "Printer saved to SQLite database!")
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[var(--orange)] disabled:opacity-40 text-white font-bold"
              >
                <Plus className="w-4 h-4" /> Save Printer to SQLite
              </button>
            </div>
          )}

          {tab === "listing" && (
            <div className="space-y-3">
              <p className="text-[var(--muted)]">
                Attach a verified local shop price &amp; buy link for any country (US, UK, EU, BD, CA, AU).
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-bold">Printer</span>
                  <select value={listingSlug} onChange={(e) => setListingSlug(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]">
                    {printers.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.brand} {p.model}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold">Country / Region</span>
                  <select value={listingRegion} onChange={(e) => setListingRegion(e.target.value as RegionCode)} className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]">
                    {countries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.name} ({c.currency})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold">Retailer Name *</span>
                  <input value={retailer} onChange={(e) => setRetailer(e.target.value)} placeholder="e.g. Micro Center / 3DJake UK" className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold">Local Price</span>
                  <input type="number" value={priceLocal} onChange={(e) => setPriceLocal(e.target.value)} placeholder="e.g. 499" className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-bold">Product Buy URL *</span>
                  <input value={listingUrl} onChange={(e) => setListingUrl(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold">Bundle Type</span>
                  <select value={dealType} onChange={(e) => setDealType(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]">
                    <option value="printer only">Printer Only</option>
                    <option value="combo bundle">Multi-Color Combo Bundle</option>
                    <option value="wash & cure bundle">Wash &amp; Cure Bundle</option>
                    <option value="pre-order">Pre-Order</option>
                  </select>
                </label>
              </div>
              <button
                type="button"
                disabled={busy || !retailer.trim() || !listingUrl.startsWith("http")}
                onClick={() => {
                  const cObj = countries.find((c) => c.code === listingRegion) ?? country;
                  runAction(async () => {
                    await api.addListing(
                      {
                        printerSlug: listingSlug,
                        regionCode: listingRegion,
                        retailer: retailer.trim(),
                        priceLocal: priceLocal ? Number(priceLocal) : null,
                        currency: cObj.currency,
                        url: listingUrl.trim(),
                        dealType,
                        inStock: true,
                        isOfficial: false,
                        note: "Added via PRINTRIX Editor",
                      },
                      pin || undefined
                    );
                    setRetailer("");
                    setPriceLocal("");
                  }, "Regional shop price added to SQLite!");
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[var(--orange)] disabled:opacity-40 text-white font-bold"
              >
                <Store className="w-4 h-4" /> Save Regional Store Price
              </button>
            </div>
          )}

          {tab === "fx" && (
            <div className="space-y-3">
              <p className="text-[var(--muted)]">Update exchange rates or import multipliers stored in SQLite anytime.</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="font-bold">Country</span>
                  <select
                    value={fxRegion}
                    onChange={(e) => {
                      const code = e.target.value as RegionCode;
                      setFxRegion(code);
                      const cObj = countries.find((c) => c.code === code);
                      if (cObj) {
                        setFxRate(String(cObj.fxRate));
                        setImportMult(String(cObj.importMultiplier));
                      }
                    }}
                    className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)]"
                  >
                    {countries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-bold">FX Rate (per 1 USD)</span>
                  <input type="number" step="0.01" value={fxRate} onChange={(e) => setFxRate(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
                </label>
                <label className="space-y-1">
                  <span className="font-bold">Import Multiplier</span>
                  <input type="number" step="0.01" value={importMult} onChange={(e) => setImportMult(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--bg)] font-mono-tech" />
                </label>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(async () => {
                    await api.updateCountry(
                      fxRegion,
                      { fxRate: Number(fxRate), importMultiplier: Number(importMult) },
                      pin || undefined
                    );
                  }, "Updated regional FX settings in SQLite!")
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[var(--ink)] text-[var(--bg)] font-bold"
              >
                <Save className="w-4 h-4" /> Save FX Settings
              </button>
            </div>
          )}

          {tab === "security" && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-lg lab-subpanel space-y-2.5">
                <div className="font-bold">Protect Admin Edits Over Public Tunnel (`trycloudflare.com`)</div>
                <p className="text-[var(--muted)]">
                  By default, remote visitors over your tunnel link can browse, compare, and save shortlists, while Catalog/Price editing is locked to <b>localhost only</b>. Set an optional Admin PIN here if you also want to edit from your phone over the tunnel.
                </p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="New PIN (leave empty for localhost-only)"
                    className="flex-1 px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] font-mono-tech"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(async () => {
                        await api.setAdminPin(newPin, pin || undefined);
                        setNewPin("");
                      }, newPin ? "Admin PIN updated!" : "Reset to localhost-only mode!")
                    }
                    className="px-3.5 py-1.5 rounded bg-[var(--ink)] text-[var(--bg)] font-bold"
                  >
                    Save PIN
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-lg lab-subpanel flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold">Download Full SQLite JSON Backup</div>
                  <div className="text-[var(--muted)]">Exports all printers, regional prices, shortlists, comparisons &amp; presets.</div>
                </div>
                <a
                  href="/api/backup"
                  download
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[var(--orange)] text-white font-bold shrink-0"
                >
                  <Download className="w-4 h-4" /> Export JSON
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

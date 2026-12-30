import React, { useState } from "react";
import { AlertTriangle, ExternalLink, Lock, Rocket, Smartphone, Store } from "lucide-react";
import { useApp } from "../context/AppContext";
import { resolveRegionalPrice } from "@shared/regions";
import { PrinterCard } from "./PrinterCard";
import { computeMatchScore } from "@shared/scoring";

export const SoftwareLinksView: React.FC = () => {
  const { scoredPrinters, printers, country, region, weights, filters, setInspectedSlug } = useApp();
  const [sub, setSub] = useState<"software" | "stores" | "upcoming">("software");

  const upcomingPrinters = printers.filter((p) => p.isUpcoming);

  return (
    <div className="space-y-4 text-xs">
      {/* Sub-navigation */}
      <div className="lab-panel rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded border border-[var(--line)] bg-[var(--bg)] p-0.5">
          <button
            type="button"
            onClick={() => setSub("software")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-bold ${
              sub === "software" ? "bg-[var(--ink)] text-[var(--bg)]" : "text-[var(--muted)]"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" /> PC Slicers &amp; Phone Apps
          </button>
          <button
            type="button"
            onClick={() => setSub("stores")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-bold ${
              sub === "stores" ? "bg-[var(--ink)] text-[var(--bg)]" : "text-[var(--muted)]"
            }`}
          >
            <Store className="w-3.5 h-3.5" /> {country.shortName} Buy Links
          </button>
          <button
            type="button"
            onClick={() => setSub("upcoming")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-bold ${
              sub === "upcoming" ? "bg-[var(--orange)] text-white" : "text-[var(--muted)]"
            }`}
          >
            <Rocket className="w-3.5 h-3.5" /> Upcoming ({upcomingPrinters.length})
          </button>
        </div>

        <span className="font-mono-tech text-[11px] text-[var(--muted)]">
          Showing {scoredPrinters.length} filtered models · Region: {country.flag} {country.name}
        </span>
      </div>

      {/* Sub 1: Software, Phone Apps & Offline Privacy */}
      {sub === "software" && (
        <div className="lab-panel rounded-lg overflow-hidden">
          <div className="p-4 border-b border-[var(--line-subtle)]">
            <h1 className="text-base font-black">PC Slicers, Mobile Apps &amp; Offline Privacy Matrix</h1>
            <p className="text-[var(--muted)] mt-0.5">
              Every printer uses free computer software (a slicer) to prepare models. Check if it also supports phone app control and cloud-free LAN-only privacy.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--surface-2)] font-mono-tech text-[10px] uppercase text-[var(--muted)]">
                  <th className="py-2.5 px-3">Printer</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Recommended PC Slicer</th>
                  <th className="py-2.5 px-3">Phone Control</th>
                  <th className="py-2.5 px-3">Offline LAN Mode</th>
                  <th className="py-2.5 px-3">Firmware</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-subtle)]">
                {scoredPrinters.map(({ printer: p }) => (
                  <tr key={p.slug} className="hover:bg-[var(--surface-2)]/50">
                    <td className="py-2.5 px-3 font-bold whitespace-nowrap">
                      <button type="button" onClick={() => setInspectedSlug(p.slug)} className="hover:text-[var(--orange)]">
                        {p.brand} {p.model}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 font-mono-tech text-[10.5px]">{p.technology}</td>
                    <td className="py-2.5 px-3 font-semibold">{p.software.slicer}</td>
                    <td className="py-2.5 px-3 text-[var(--ink-soft)]">{p.software.phoneSummary}</td>
                    <td className="py-2.5 px-3">
                      {p.software.lanOnly ? (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--green-soft)] text-[var(--green)] font-mono-tech text-[10px] font-bold">
                          <Lock className="w-3 h-3" /> OFFLINE OK
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-[var(--amber-soft)] text-[var(--amber)] font-mono-tech text-[10px] font-bold">
                          CLOUD APP
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tech text-[11px] text-[var(--muted)]">{p.firmware || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub 2: Regional Store Links */}
      {sub === "stores" && (
        <div className="lab-panel rounded-lg overflow-hidden">
          <div className="p-4 border-b border-[var(--line-subtle)]">
            <h1 className="text-base font-black">
              {country.name} Store Links &amp; Regional Pricing ({country.currency})
            </h1>
            <p className="text-[var(--muted)] mt-0.5">
              Switch countries in the top bar anytime across all 12 global regions (US, UK, EU, DE, CA, AU, IN, JP, SG, AE, BD &amp; Global).
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--surface-2)] font-mono-tech text-[10px] uppercase text-[var(--muted)]">
                  <th className="py-2.5 px-3">Printer</th>
                  <th className="py-2.5 px-3">Est. Price ({country.currency})</th>
                  <th className="py-2.5 px-3">Availability</th>
                  <th className="py-2.5 px-3">Regional Retailers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-subtle)]">
                {scoredPrinters.map(({ printer: p }) => {
                  const pr = resolveRegionalPrice(p, country);
                  return (
                    <tr key={p.slug} className="hover:bg-[var(--surface-2)]/50">
                      <td className="py-2.5 px-3 font-bold whitespace-nowrap">
                        <button type="button" onClick={() => setInspectedSlug(p.slug)} className="hover:text-[var(--orange)]">
                          {p.brand} {p.model}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 font-mono-tech font-extrabold whitespace-nowrap">{pr.formatted}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`font-mono-tech text-[10px] font-bold px-2 py-0.5 rounded ${
                            pr.isVerifiedLocal
                              ? "bg-[var(--green-soft)] text-[var(--green)]"
                              : "bg-[var(--amber-soft)] text-[var(--amber)]"
                          }`}
                        >
                          {pr.badgeText}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap gap-1.5">
                          {pr.allListings.map((l, idx) => (
                            <a
                              key={idx}
                              href={l.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--orange)] font-semibold text-[11px]"
                            >
                              {l.retailer} <ExternalLink className="w-3 h-3 text-[var(--orange)]" />
                            </a>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub 3: Upcoming / Pre-Order Radar */}
      {sub === "upcoming" && (
        <div className="space-y-4">
          <div className="rounded-lg border border-[var(--amber)]/50 bg-[var(--amber-soft)] p-4 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[var(--amber)] shrink-0 mt-0.5" />
            <div>
              <div className="font-extrabold">Beginner Warning: Pre-Order &amp; Announced Printers Carry Early-Adopter Risk</div>
              <p className="text-[var(--ink-soft)] mt-0.5">
                First-batch machines often receive firmware patches and hardware revisions in their first 3–6 months. If this is your first 3D printer or for a paid business, buy a proven in-stock model instead.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {upcomingPrinters.map((p) => (
              <PrinterCard
                key={p.slug}
                printer={p}
                matchScore={computeMatchScore(p, weights, region, filters.goal)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

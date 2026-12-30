import React, { useState } from "react";
import { CheckCircle2, Clock, RefreshCw, Sparkles, TrendingDown, X } from "lucide-react";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";

export const SyncChangelogModal: React.FC = () => {
  const { syncOpen, setSyncOpen, syncState, reloadBootstrap, meta, showToast, setInspectedSlug } = useApp();
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState("");
  const [err, setErr] = useState<string | null>(null);

  if (!syncOpen) return null;

  const triggerSync = async () => {
    setBusy(true);
    setErr(null);
    try {
      const res = await api.runSync(pin || undefined);
      await reloadBootstrap();
      showToast(`Auto-Sync finished: ${res.run.summary}`);
    } catch (e: any) {
      setErr(e?.message || "Sync failed");
    } finally {
      setBusy(false);
    }
  };

  const updateSchedule = async (enabled: boolean, intervalHours: number) => {
    setBusy(true);
    setErr(null);
    try {
      await api.updateSyncConfig({ enabled, intervalHours }, pin || undefined);
      await reloadBootstrap();
      showToast(enabled ? `Auto-sync set to every ${intervalHours}h` : "Auto-sync paused (manual only)");
    } catch (e: any) {
      setErr(e?.message || "Could not save schedule");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print" role="dialog" aria-label="Live Auto-Update and Changelog">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setSyncOpen(false)} />

      <div className="relative z-10 w-full max-w-2xl max-h-[88vh] rounded-xl lab-panel shadow-2xl flex flex-col overflow-hidden text-xs">
        <div className="px-5 py-3.5 border-b border-[var(--line)] bg-[var(--surface-2)] flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono-tech font-extrabold text-xs">
            <RefreshCw className={`w-4 h-4 text-[var(--green)] ${busy ? "animate-spin" : ""}`} />
            LIVE DATABASE AUTO-UPDATER &amp; CHANGELOG
          </div>
          <button
            type="button"
            onClick={() => setSyncOpen(false)}
            aria-label="Close live updates modal"
            className="p-1 text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Status + Run Now Bar */}
          <div className="p-4 rounded-lg lab-subpanel flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4 text-[var(--green)]" />
                <span>
                  {syncState.enabled ? `Auto-Sync Active (Every ${syncState.intervalHours}h)` : "Manual Sync Mode"}
                </span>
              </div>
              <p className="text-[11px] text-[var(--muted)]">
                Automatically refreshes live global FX currency rates (GBP, EUR, BDT, CAD, AUD), checks official store prices for drops, and discovers newly released printers.
              </p>
              <div className="font-mono-tech text-[10.5px] text-[var(--ink-soft)] flex items-center gap-1.5 pt-0.5">
                <Clock className="w-3 h-3" />
                Last synced: {syncState.lastSyncIso ? new Date(syncState.lastSyncIso).toLocaleString() : "Ready for first live run"}
              </div>
            </div>

            <div className="flex flex-col gap-2 shrink-0">
              {!meta.isLocalClient && (
                <input
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Admin PIN"
                  className="px-2.5 py-1 rounded border border-[var(--line)] bg-[var(--surface)] font-mono-tech"
                />
              )}
              <button
                type="button"
                onClick={triggerSync}
                disabled={busy}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-[var(--orange)] disabled:opacity-50 text-white font-bold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${busy ? "animate-spin" : ""}`} />
                {busy ? "Syncing Live Feeds..." : "Check & Sync Latest Now"}
              </button>
            </div>
          </div>

          {err && (
            <div className="p-2.5 rounded border border-[var(--red)]/40 bg-[var(--red-soft)] text-[var(--red)] font-semibold">
              {err}
            </div>
          )}

          {/* Auto-Sync Schedule Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded border border-[var(--line)] bg-[var(--bg)]">
            <span className="font-bold">Background Update Frequency:</span>
            <div className="flex flex-wrap gap-1.5 font-mono-tech text-[11px]">
              {[
                { label: "6h", enabled: true, hrs: 6 },
                { label: "12h", enabled: true, hrs: 12 },
                { label: "24h (Default)", enabled: true, hrs: 24 },
                { label: "72h", enabled: true, hrs: 72 },
                { label: "Manual Only", enabled: false, hrs: 24 },
              ].map((opt) => {
                const active = opt.enabled === syncState.enabled && (!opt.enabled || opt.hrs === syncState.intervalHours);
                return (
                  <button
                    key={opt.label}
                    type="button"
                    disabled={busy}
                    onClick={() => updateSchedule(opt.enabled, opt.hrs)}
                    className={`px-2.5 py-1 rounded border font-bold ${
                      active ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]" : "border-[var(--line)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Changelog Feed */}
          <div className="space-y-2">
            <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--muted)]">
              RECENT CATALOG UPDATES, PRICE DROPS &amp; NEW RELEASES ({syncState.changelog.length})
            </div>
            {syncState.changelog.length === 0 ? (
              <div className="p-5 text-center rounded border border-dashed border-[var(--line)] text-[var(--muted)]">
                Click <b>Check &amp; Sync Latest Now</b> above to pull today's live FX rates, store sale prices, and newest releases into SQLite.
              </div>
            ) : (
              <div className="space-y-1.5">
                {syncState.changelog.map((c) => (
                  <div
                    key={c.id}
                    className="p-2.5 rounded border border-[var(--line)] bg-[var(--bg)] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5">
                        {c.eventType === "price_drop" ? (
                          <TrendingDown className="w-3.5 h-3.5 text-[var(--green)] shrink-0" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-[var(--orange)] shrink-0" />
                        )}
                        {c.printerSlug ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSyncOpen(false);
                              setInspectedSlug(c.printerSlug);
                            }}
                            className="font-bold hover:text-[var(--orange)] text-left"
                          >
                            {c.title}
                          </button>
                        ) : (
                          <span className="font-bold">{c.title}</span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--muted)] truncate">{c.details}</div>
                    </div>
                    <span className="font-mono-tech text-[10px] text-[var(--muted)] shrink-0">
                      {c.createdAt.slice(0, 16)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sync Runs History */}
          {syncState.runs.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-[var(--line-subtle)]">
              <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--muted)]">SYNC LOGS</div>
              {syncState.runs.slice(0, 5).map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 text-[11px] font-mono-tech text-[var(--ink-soft)]">
                  <span className="truncate">
                    [{r.trigger.toUpperCase()}] {r.summary}
                  </span>
                  <span className="text-[var(--muted)] shrink-0">{r.startedAt.slice(0, 16)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

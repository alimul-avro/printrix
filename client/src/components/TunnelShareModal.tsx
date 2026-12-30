import React, { useState } from "react";
import { Check, Copy, ExternalLink, Play, Radio, Square, X } from "lucide-react";
import { useApp } from "../context/AppContext";

export const TunnelShareModal: React.FC = () => {
  const { tunnelOpen, setTunnelOpen, tunnel, startTunnel, stopTunnel, showToast } = useApp();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!tunnelOpen) return null;

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast("Tunnel URL copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast("Select and copy the URL manually.");
    }
  };

  const handleStart = async () => {
    setBusy(true);
    setErr(null);
    try {
      await startTunnel();
    } catch (e: any) {
      setErr(e?.message || "Could not start tunnel");
    } finally {
      setBusy(false);
    }
  };

  const handleStop = async () => {
    setBusy(true);
    setErr(null);
    try {
      await stopTunnel();
    } catch (e: any) {
      setErr(e?.message || "Could not stop tunnel");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print" role="dialog" aria-label="Private Cloudflare Tunnel">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setTunnelOpen(false)} />

      <div className="relative z-10 w-full max-w-md rounded-xl lab-panel shadow-2xl overflow-hidden text-xs">
        <div className="px-4 py-3.5 border-b border-[var(--line)] bg-[var(--surface-2)] flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono-tech font-extrabold text-xs">
            <Radio className={`w-4 h-4 ${tunnel.url ? "text-[var(--green)] animate-pulse" : "text-[var(--orange)]"}`} />
            PRIVATE TUNNEL TO THIS PC (cloudflared)
          </div>
          <button
            type="button"
            onClick={() => setTunnelOpen(false)}
            aria-label="Close tunnel modal"
            className="p-1 text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-[var(--ink-soft)] leading-relaxed">
            Uses a free <b>Cloudflare Quick Tunnel</b> (<code>https://...trycloudflare.com</code>) straight to your local SQLite server at{" "}
            <code className="font-mono-tech">{tunnel.localUrl}</code>. No port forwarding or paid hosting needed!
          </p>

          {(err || tunnel.error) && (
            <div className="p-2.5 rounded border border-[var(--red)]/40 bg-[var(--red-soft)] text-[var(--red)] font-semibold">
              {err || tunnel.error}
            </div>
          )}

          {tunnel.url ? (
            <div className="space-y-3">
              <div className="p-3 rounded-lg border border-[var(--green)]/40 bg-[var(--green-soft)] space-y-2">
                <div className="font-mono-tech text-[10px] font-bold text-[var(--green)]">● TUNNEL ONLINE</div>
                <div className="flex items-center gap-2">
                  <input
                    readOnly
                    value={tunnel.url}
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] font-mono-tech text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => copyUrl(tunnel.url!)}
                    className="p-2 rounded bg-[var(--ink)] text-[var(--bg)]"
                    title="Copy URL"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <a
                    href={tunnel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded bg-[var(--orange)] text-white"
                    title="Open public tunnel link"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {tunnel.qrSvg && (
                <div className="flex flex-col items-center p-4 rounded-lg border border-[var(--line)] bg-white text-black space-y-2.5">
                  <div
                    className="w-48 h-48 flex items-center justify-center overflow-hidden [&_svg]:w-full [&_svg]:h-full"
                    dangerouslySetInnerHTML={{ __html: tunnel.qrSvg }}
                  />
                  <div className="font-mono-tech text-[10px] font-bold text-slate-600 text-center">
                    SCAN WITH PHONE CAMERA TO OPEN PRINTRIX
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleStop}
                disabled={busy}
                className="w-full py-2 px-3 rounded border border-[var(--red)]/40 bg-[var(--red-soft)] text-[var(--red)] font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Square className="w-3.5 h-3.5" /> Stop Tunnel
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-4 rounded-lg lab-subpanel text-center space-y-2">
                <div className="font-mono-tech text-[11px] font-bold text-[var(--muted)]">
                  TUNNEL IS CURRENTLY OFF (LOCAL-ONLY MODE)
                </div>
                <p className="text-[11px] text-[var(--muted)]">
                  Click below to open an instant HTTPS tunnel — or launch <code>Start-PRINTRIX.bat</code> to boot both server + tunnel automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={handleStart}
                disabled={busy}
                className="w-full py-2.5 px-4 rounded bg-[var(--orange)] hover:opacity-90 disabled:opacity-50 text-white font-bold inline-flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4" />
                {busy ? "Connecting to Cloudflare..." : "Start Private Tunnel Now"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

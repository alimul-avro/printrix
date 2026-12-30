import React, { useEffect, useMemo, useRef } from "react";
import { HelpCircle, Lightbulb, ShieldAlert, Sparkles, X } from "lucide-react";
import { useApp } from "../context/AppContext";

interface MatchEntry {
  regex: RegExp;
  aliasToId: Map<string, string>;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const TermTrigger: React.FC<{
  termId: string;
  children: React.ReactNode;
  className?: string;
}> = ({ termId, children, className = "" }) => {
  const { openGlossaryPopover } = useApp();
  const ref = useRef<HTMLButtonElement | null>(null);

  return (
    <button
      ref={ref}
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (ref.current) openGlossaryPopover(termId, ref.current);
      }}
      onMouseEnter={() => {
        if (window.matchMedia("(hover: hover)").matches && ref.current) {
          openGlossaryPopover(termId, ref.current);
        }
      }}
      className={`term-trigger inline text-left font-inherit p-0 border-0 bg-transparent ${className}`}
    >
      {children}
    </button>
  );
};

export const TermInfoIcon: React.FC<{ termId: string; label?: string }> = ({ termId, label }) => {
  const { openGlossaryPopover } = useApp();
  const ref = useRef<HTMLButtonElement | null>(null);

  return (
    <button
      ref={ref}
      type="button"
      aria-label={`Explain ${label || termId}`}
      onClick={(e) => {
        e.stopPropagation();
        if (ref.current) openGlossaryPopover(termId, ref.current);
      }}
      onMouseEnter={() => {
        if (window.matchMedia("(hover: hover)").matches && ref.current) {
          openGlossaryPopover(termId, ref.current);
        }
      }}
      className="inline-flex items-center justify-center align-middle ml-1 text-[var(--cyan)] hover:text-[var(--orange)] transition-colors cursor-help"
    >
      <HelpCircle className="w-3.5 h-3.5" />
    </button>
  );
};

export const TermText: React.FC<{ text: string; className?: string }> = ({ text, className = "" }) => {
  const { glossary } = useApp();

  const matcher = useMemo<MatchEntry | null>(() => {
    const aliasToId = new Map<string, string>();
    const patterns: string[] = [];
    for (const item of glossary) {
      for (const alias of item.aliases) {
        const clean = alias.trim();
        if (clean.length < 2) continue;
        // Skip super generic single words that would over-highlight prose
        if (["waste", "plate", "noise", "watts", "vat", "cf", "pa", "pc"].includes(clean.toLowerCase())) continue;
        const key = clean.toLowerCase();
        if (!aliasToId.has(key)) {
          aliasToId.set(key, item.id);
          patterns.push(escapeRe(clean));
        }
      }
    }
    patterns.sort((a, b) => b.length - a.length);
    if (patterns.length === 0) return null;
    return {
      regex: new RegExp(`\\b(${patterns.join("|")})\\b`, "gi"),
      aliasToId,
    };
  }, [glossary]);

  if (!matcher || !text) return <span className={className}>{text}</span>;

  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  const seen = new Set<string>();
  let match: RegExpExecArray | null;
  matcher.regex.lastIndex = 0;

  while ((match = matcher.regex.exec(text)) !== null) {
    const word = match[0];
    const id = matcher.aliasToId.get(word.toLowerCase());
    if (!id || seen.has(id)) continue;
    seen.add(id);
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }
    nodes.push(
      <TermTrigger key={`${id}-${match.index}`} termId={id}>
        {word}
      </TermTrigger>
    );
    lastIdx = match.index + word.length;
  }

  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }

  return <span className={className}>{nodes}</span>;
};

export const GlossaryPopover: React.FC = () => {
  const { activePopover, closeGlossaryPopover, setActiveTab } = useApp();
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activePopover) return;
    const onDown = (e: MouseEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        closeGlossaryPopover();
      }
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [activePopover, closeGlossaryPopover]);

  if (!activePopover) return null;

  const { term, rect } = activePopover;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cardW = Math.min(350, vw - 24);
  const left = Math.max(12, Math.min(rect.left, vw - cardW - 12));
  const preferBelow = rect.bottom + 260 < vh;
  const top = preferBelow ? rect.bottom + 8 : Math.max(12, rect.top - 250);

  const verdictStyle =
    term.verdict === "Safety Critical"
      ? "bg-[var(--red-soft)] text-[var(--red)] border-[var(--red)]/30"
      : term.verdict === "Must-Have"
      ? "bg-[var(--green-soft)] text-[var(--green)] border-[var(--green)]/30"
      : term.verdict === "Pro Only"
      ? "bg-[var(--orange-soft)] text-[var(--orange)] border-[var(--orange)]/30"
      : "bg-[var(--cyan-soft)] text-[var(--cyan)] border-[var(--cyan)]/30";

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-label={term.term}
      onMouseLeave={() => {
        if (window.matchMedia("(hover: hover)").matches) closeGlossaryPopover();
      }}
      style={{ top, left, width: cardW }}
      className="fixed z-50 rounded-lg lab-panel shadow-2xl p-3.5 text-xs space-y-2.5 animate-in fade-in duration-100"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-mono-tech font-bold uppercase ${verdictStyle}`}>
            {term.verdict === "Safety Critical" ? <ShieldAlert className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
            {term.verdict}
          </span>
          <h4 className="font-extrabold text-sm mt-1 text-[var(--ink)]">{term.term}</h4>
        </div>
        <button
          type="button"
          onClick={closeGlossaryPopover}
          aria-label="Close definition"
          className="p-1 rounded hover:bg-[var(--surface-2)] text-[var(--muted)]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <p className="text-[var(--ink-soft)] leading-relaxed">{term.meaning}</p>

      <div className="p-2.5 rounded-md bg-[var(--surface-2)] border border-[var(--line-subtle)] space-y-1">
        <div className="flex items-center gap-1.5 font-mono-tech text-[10px] font-bold uppercase text-[var(--orange)]">
          <Lightbulb className="w-3 h-3" /> Real-Life Example
        </div>
        <p className="text-[var(--ink)] leading-relaxed">{term.realLifeExample}</p>
      </div>

      <div className="text-[var(--muted)] leading-relaxed">
        <strong className="text-[var(--ink)]">For you:</strong> {term.whyItMatters}
      </div>

      <div className="pt-1 border-t border-[var(--line-subtle)] flex items-center justify-between text-[11px]">
        <span className="text-[var(--muted)]">{term.group}</span>
        <button
          type="button"
          onClick={() => {
            closeGlossaryPopover();
            setActiveTab("learn");
          }}
          className="font-mono-tech font-bold text-[var(--cyan)] hover:underline"
        >
          3D Printing 101 →
        </button>
      </div>
    </div>
  );
};

import React, { useState } from "react";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import type { UnitSystem } from "@shared/types";

interface RefObject {
  id: string;
  label: string;
  emoji: string;
  w: number; // mm
  d: number; // mm
  h: number; // mm
  color: string;
}

const REF_OBJECTS: RefObject[] = [
  { id: "mini", label: "D&D Mini", emoji: "🐉", w: 32, d: 32, h: 42, color: "#8B5CF6" },
  { id: "mug", label: "Coffee Mug", emoji: "☕", w: 85, d: 115, h: 100, color: "#00A8E8" },
  { id: "drone", label: '5" Drone Frame', emoji: "🚁", w: 195, d: 175, h: 45, color: "#10B981" },
  { id: "sneaker", label: "Adult Sneaker", emoji: "👟", w: 115, d: 285, h: 120, color: "#F59E0B" },
  { id: "ball", label: "Soccer Ball", emoji: "⚽", w: 220, d: 220, h: 220, color: "#0066FF" },
  { id: "helmet", label: "Cosplay Helmet", emoji: "🪖", w: 255, d: 280, h: 270, color: "#FF5A00" },
];

interface Props {
  buildX: number | null;
  buildY: number | null;
  buildZ: number | null;
  units: UnitSystem;
  compact?: boolean;
  defaultObjId?: string;
}

function isoProject(x: number, y: number, z: number, cx: number, cy: number, scale: number): [number, number] {
  const cos30 = 0.866;
  const sin30 = 0.5;
  const px = cx + (x - y) * cos30 * scale;
  const py = cy + (x + y) * sin30 * scale - z * scale;
  return [px, py];
}

function drawBoxFaces(
  w: number,
  d: number,
  h: number,
  ox: number,
  oy: number,
  oz: number,
  cx: number,
  cy: number,
  scale: number
) {
  const p = (dx: number, dy: number, dz: number) => isoProject(ox + dx, oy + dy, oz + dz, cx, cy, scale);
  const b00 = p(0, 0, 0);
  const b10 = p(w, 0, 0);
  const b11 = p(w, d, 0);
  const b01 = p(0, d, 0);
  const t00 = p(0, 0, h);
  const t10 = p(w, 0, h);
  const t11 = p(w, d, h);
  const t01 = p(0, d, h);
  const pts = (arr: Array<[number, number]>) => arr.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" ");

  return {
    floor: pts([b00, b10, b11, b01]),
    top: pts([t00, t10, t11, t01]),
    left: pts([b01, b11, t11, t01]),
    right: pts([b10, b11, t11, t10]),
    backLeft: pts([b00, b01, t01, t00]),
    backRight: pts([b00, b10, t10, t00]),
    b00,
    b10,
    b11,
    b01,
    t00,
    t10,
    t11,
    t01,
  };
}

export const IsometricBuildBox: React.FC<Props> = ({
  buildX,
  buildY,
  buildZ,
  units,
  compact = false,
  defaultObjId = "helmet",
}) => {
  const [objId, setObjId] = useState<string>(defaultObjId);
  const bx = buildX ?? 220;
  const by = buildY ?? 220;
  const bz = buildZ ?? 220;

  const refObj = REF_OBJECTS.find((o) => o.id === objId) ?? REF_OBJECTS[1];

  // Check fit allowing 90° horizontal rotation on the bed
  const fitsStraight = refObj.w <= bx && refObj.d <= by && refObj.h <= bz;
  const fitsRotated = refObj.d <= bx && refObj.w <= by && refObj.h <= bz;
  const fits = fitsStraight || fitsRotated;

  const drawW = fitsRotated && !fitsStraight ? refObj.d : refObj.w;
  const drawD = fitsRotated && !fitsStraight ? refObj.w : refObj.d;
  const drawH = refObj.h;

  const maxSpan = Math.max(bx, by, bz, drawW, drawD, drawH, 220);
  const scale = (compact ? 74 : 92) / maxSpan;
  const svgW = 340;
  const svgH = compact ? 210 : 250;
  const cx = svgW / 2;
  const cy = compact ? 132 : 162;

  const chamber = drawBoxFaces(bx, by, bz, -bx / 2, -by / 2, 0, cx, cy, scale);
  const item = drawBoxFaces(drawW, drawD, drawH, -drawW / 2, -drawD / 2, 0, cx, cy, scale);

  const fmtDim = (mm: number) => (units === "imperial" ? `${(mm / 25.4).toFixed(1)}"` : `${Math.round(mm)} mm`);
  const minClearanceMm = Math.min(bx - drawW, by - drawD, bz - drawH);

  return (
    <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-2)]/70 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
          ISOMETRIC 3D BUILD CHAMBER · {fmtDim(bx)} × {fmtDim(by)} × {fmtDim(bz)}
        </div>
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono-tech text-[10px] font-bold ${
            fits ? "bg-[var(--green-soft)] text-[var(--green)]" : "bg-[var(--red-soft)] text-[var(--red)]"
          }`}
        >
          {fits ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
          {fits
            ? `FITS IN 1 PIECE (+${fmtDim(Math.max(0, minClearanceMm))} margin)`
            : `TOO BIG — SPLIT BY ${fmtDim(Math.abs(minClearanceMm))}`}
        </span>
      </div>

      {/* Reference Object Pills */}
      <div className="flex flex-wrap gap-1">
        {REF_OBJECTS.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => setObjId(o.id)}
            className={`px-2 py-1 rounded border text-[11px] font-semibold transition-colors ${
              objId === o.id
                ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]"
                : "bg-[var(--surface)] border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--cyan)]"
            }`}
          >
            {o.emoji} {o.label}
          </button>
        ))}
      </div>

      {/* Isometric SVG */}
      <div className="rounded-md border border-[var(--line-subtle)] bg-[var(--surface)] overflow-hidden flex items-center justify-center">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full max-w-[360px] h-auto" role="img" aria-label="Isometric build volume comparison">
          {/* Printer chamber back walls & floor grid */}
          <polygon points={chamber.backLeft} fill="var(--cyan-soft)" fillOpacity="0.35" stroke="var(--line)" strokeWidth="1" />
          <polygon points={chamber.backRight} fill="var(--cyan-soft)" fillOpacity="0.22" stroke="var(--line)" strokeWidth="1" />
          <polygon points={chamber.floor} fill="var(--surface-2)" stroke="var(--cyan)" strokeWidth="1.4" />

          {/* Reference Object Solid Isometric Box */}
          <polygon
            points={item.left}
            fill={fits ? refObj.color : "#DC2626"}
            fillOpacity="0.58"
            stroke={fits ? refObj.color : "#DC2626"}
            strokeWidth="1.2"
          />
          <polygon
            points={item.right}
            fill={fits ? refObj.color : "#DC2626"}
            fillOpacity="0.80"
            stroke={fits ? refObj.color : "#DC2626"}
            strokeWidth="1.2"
          />
          <polygon
            points={item.top}
            fill={fits ? refObj.color : "#DC2626"}
            fillOpacity="0.38"
            stroke={fits ? refObj.color : "#DC2626"}
            strokeWidth="1.2"
          />

          {/* Printer chamber front wireframe edges */}
          <polygon points={chamber.top} fill="none" stroke="var(--cyan)" strokeWidth="1.2" strokeDasharray="4 3" />
          <line
            x1={chamber.b11[0]}
            y1={chamber.b11[1]}
            x2={chamber.t11[0]}
            y2={chamber.t11[1]}
            stroke="var(--cyan)"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />
          <line
            x1={chamber.b10[0]}
            y1={chamber.b10[1]}
            x2={chamber.t10[0]}
            y2={chamber.t10[1]}
            stroke="var(--cyan)"
            strokeWidth="1.1"
          />
          <line
            x1={chamber.b01[0]}
            y1={chamber.b01[1]}
            x2={chamber.t01[0]}
            y2={chamber.t01[1]}
            stroke="var(--cyan)"
            strokeWidth="1.1"
          />

          {/* Axis Labels */}
          <text x={chamber.b10[0] + 6} y={chamber.b10[1] + 12} fill="var(--muted)" fontSize="9.5" fontFamily="monospace">
            X: {fmtDim(bx)}
          </text>
          <text x={chamber.b01[0] - 46} y={chamber.b01[1] + 12} fill="var(--muted)" fontSize="9.5" fontFamily="monospace">
            Y: {fmtDim(by)}
          </text>
          <text x={chamber.t00[0] - 26} y={chamber.t00[1] - 5} fill="var(--cyan)" fontSize="9.5" fontFamily="monospace" fontWeight="bold">
            Z: {fmtDim(bz)}
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
        <span>
          <strong>{refObj.emoji} {refObj.label}</strong> needs{" "}
          <span className="font-mono-tech">
            {fmtDim(refObj.w)} × {fmtDim(refObj.d)} × {fmtDim(refObj.h)}
          </span>
        </span>
        {!fits && (
          <span className="text-[var(--orange)] font-semibold">
            Tip: You can still print it in 2–4 glued parts using your slicer's Cut tool!
          </span>
        )}
      </div>
    </div>
  );
};

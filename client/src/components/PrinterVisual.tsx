import React, { useState } from "react";
import type { Printer } from "@shared/types";

interface Props {
  printer: Printer;
  compact?: boolean;
  className?: string;
  hideBadge?: boolean;
}

export const PrinterVisual: React.FC<Props> = ({ printer, compact = false, className = "", hideBadge = false }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (printer.imageUrl && !imgFailed) {
    return (
      <div
        className={`group w-full aspect-[4/3] rounded-md border border-[var(--line-subtle)] bg-white overflow-hidden flex items-center justify-center relative shadow-2xs ${
          compact ? "max-h-24" : ""
        } ${className}`}
      >
        <img
          src={printer.imageUrl}
          alt={`${printer.brand} ${printer.model} 3D Printer`}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-contain ${compact ? "p-0.5" : "p-1.5"} transition-transform duration-300 group-hover:scale-[1.04]`}
        />
        {!hideBadge && (
          <span
            className={`absolute top-2 left-2 font-mono-tech text-[9.5px] font-extrabold px-1.5 py-0.5 rounded border shadow-xs ${
              printer.technology === "Resin"
                ? "bg-violet-600/95 text-white border-violet-400"
                : "bg-[#111317]/88 text-white border-white/15"
            }`}
          >
            {printer.technology === "Resin" ? "RESIN MSLA" : "FILAMENT FDM"}
          </span>
        )}
      </div>
    );
  }

  const isResin = printer.technology === "Resin";
  const accent = isResin ? "#8B5CF6" : printer.heatedChamber ? "#FF5A00" : "#00A8E8";
  const dims =
    printer.buildX && printer.buildY && printer.buildZ
      ? `${Math.round(printer.buildX)}×${Math.round(printer.buildY)}×${Math.round(printer.buildZ)} mm`
      : "SPEC SHEET";

  return (
    <div
      className={`w-full aspect-[4/3] rounded-md border border-[var(--line)] blueprint-grid bg-[var(--surface-2)] overflow-hidden relative flex flex-col items-center justify-center p-3 ${
        compact ? "max-h-24" : ""
      }`}
    >
      <span
        className="absolute top-2 left-2 font-mono-tech text-[10px] font-bold px-1.5 py-0.5 rounded text-white"
        style={{ backgroundColor: accent }}
      >
        {isResin ? `RESIN · ${printer.xyResolutionUm ?? 20}µm` : `FDM · ${printer.motion.split(" ")[0]}`}
      </span>
      <span className="absolute top-2 right-2 font-mono-tech text-[10px] text-[var(--muted)]">{dims}</span>
      <div className="font-mono-tech text-[10px] font-bold tracking-wider text-[var(--muted)] uppercase truncate max-w-full">
        {printer.brand} // {printer.model}
      </div>
      {!compact && <div className="text-[10px] text-[var(--muted)] mt-1">No photo of this model yet</div>}
    </div>
  );
};

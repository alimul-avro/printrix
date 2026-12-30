import React, { useEffect, useRef, useState } from "react";
import { Rotate3d } from "lucide-react";
import type { StlAnalysisResult } from "@shared/v5Tools";

interface Props {
  stl: StlAnalysisResult;
  bedX: number;
  bedY: number;
  bedZ: number;
}

export const Stl3DCanvas: React.FC<Props> = ({ stl, bedX, bedY, bedZ }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rotZ, setRotZ] = useState(0.62);
  const [rotX, setRotX] = useState(0.55);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle dark blueprint backdrop
    ctx.fillStyle = "#11151d";
    ctx.fillRect(0, 0, w, h);

    const maxSpan = Math.max(bedX, bedY, bedZ, stl.dimX, stl.dimY, stl.dimZ, 200);
    const scale = (Math.min(w, h) * 0.62) / maxSpan;
    const cx = w / 2;
    const cy = h * 0.62;

    const cosZ = Math.cos(rotZ);
    const sinZ = Math.sin(rotZ);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);

    const project = (x: number, y: number, z: number): [number, number] => {
      const rx = x * cosZ - y * sinZ;
      const ry = x * sinZ + y * cosZ;
      const py = ry * cosX - (z - maxSpan * 0.25) * sinX;
      return [cx + rx * scale, cy + py * scale];
    };

    const drawLine = (a: [number, number, number], b: [number, number, number], color: string, width = 1, dash: number[] = []) => {
      const p1 = project(a[0], a[1], a[2]);
      const p2 = project(b[0], b[1], b[2]);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
      ctx.restore();
    };

    // 1. Printer Build Chamber Grid Floor & Wireframe Cage
    const hx = bedX / 2;
    const hy = bedY / 2;
    for (let i = -2; i <= 2; i++) {
      const gx = (i / 2) * hx;
      const gy = (i / 2) * hy;
      drawLine([gx, -hy, 0], [gx, hy, 0], "rgba(0,168,232,0.22)", 1);
      drawLine([-hx, gy, 0], [hx, gy, 0], "rgba(0,168,232,0.22)", 1);
    }
    const corners: Array<[number, number, number]> = [
      [-hx, -hy, 0], [hx, -hy, 0], [hx, hy, 0], [-hx, hy, 0],
      [-hx, -hy, bedZ], [hx, -hy, bedZ], [hx, hy, bedZ], [-hx, hy, bedZ],
    ];
    const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    edges.forEach(([i, j], idx) => drawLine(corners[i], corners[j], "#00A8E8", idx < 4 ? 1.6 : 1, idx >= 4 ? [4, 3] : []));

    // 2. Render Real Uploaded STL Triangles OR Procedural 3D Sample Bounding Solid
    const fits =
      (stl.dimX <= bedX && stl.dimY <= bedY && stl.dimZ <= bedZ) ||
      (stl.dimY <= bedX && stl.dimX <= bedY && stl.dimZ <= bedZ);

    if (stl.previewTris && stl.previewTris.length > 0) {
      for (const t of stl.previewTris) {
        const p1 = project(t[0], t[1], t[2]);
        const p2 = project(t[3], t[4], t[5]);
        const p3 = project(t[6], t[7], t[8]);
        const isOverhang = t[9];
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.lineTo(p3[0], p3[1]);
        ctx.closePath();
        ctx.fillStyle = isOverhang ? "rgba(245,158,11,0.45)" : fits ? "rgba(255,90,0,0.38)" : "rgba(220,38,38,0.42)";
        ctx.strokeStyle = isOverhang ? "#F59E0B" : fits ? "#FF7B33" : "#EF4444";
        ctx.lineWidth = 0.7;
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // Draw crisp shaded 3D box for built-in sample meshes
      const mx = stl.dimX / 2;
      const my = stl.dimY / 2;
      const mz = stl.dimZ;
      const mc: Array<[number, number, number]> = [
        [-mx, -my, 0], [mx, -my, 0], [mx, my, 0], [-mx, my, 0],
        [-mx, -my, mz], [mx, -my, mz], [mx, my, mz], [-mx, my, mz],
      ];
      const faces = [
        [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7],
      ];
      for (const f of faces) {
        const pts = f.map((idx) => project(mc[idx][0], mc[idx][1], mc[idx][2]));
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        pts.slice(1).forEach((pt) => ctx.lineTo(pt[0], pt[1]));
        ctx.closePath();
        ctx.fillStyle = fits ? "rgba(255,90,0,0.32)" : "rgba(220,38,38,0.38)";
        ctx.strokeStyle = fits ? "#FF5A00" : "#EF4444";
        ctx.lineWidth = 1.5;
        ctx.fill();
        ctx.stroke();
      }
    }
  }, [stl, bedX, bedY, bedZ, rotX, rotZ]);

  return (
    <div className="rounded-lg border border-[var(--line)] overflow-hidden bg-[#11151d]">
      <div className="px-3 py-1.5 bg-[#181d27] border-b border-white/10 flex items-center justify-between text-[10px] font-mono-tech text-slate-300">
        <span className="inline-flex items-center gap-1.5 font-bold text-[#22c1f7]">
          <Rotate3d className="w-3.5 h-3.5" /> DRAG TO SPIN 360° IN CHAMBER ({bedX}×{bedY}×{bedZ} mm)
        </span>
        <span className="text-amber-400">
          {(stl.overhangPct ?? 0) > 12 ? `⚠️ ${stl.overhangPct}% overhang (enable Tree Supports)` : "✓ Low overhang"}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={480}
        height={240}
        onPointerDown={(e) => {
          dragRef.current = { active: true, x: e.clientX, y: e.clientY };
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.x;
          const dy = e.clientY - dragRef.current.y;
          dragRef.current = { active: true, x: e.clientX, y: e.clientY };
          setRotZ((r) => r + dx * 0.012);
          setRotX((r) => Math.max(0.15, Math.min(1.4, r + dy * 0.01)));
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        className="w-full h-56 cursor-grab active:cursor-grabbing touch-none block"
      />
    </div>
  );
};

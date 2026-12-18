'use client';
// ERP-ST • Sơ đồ mặt bằng sàn 2D Container / Thùng xe & Trọng tâm tải (CoG)
import React from 'react';
import type { ContainerConfig, PackingSimulationResult } from './packing.types';

export default function Packing2DFloorPlan({
  container,
  sim,
  visiblePallets,
}: {
  container: ContainerConfig;
  sim: PackingSimulationResult;
  visiblePallets: number;
}) {
  const pad = 28;
  const viewW = 760;
  const ratio = container.widthMm / Math.max(1, container.lengthMm);
  const drawW = viewW - pad * 2;
  const drawH = Math.max(120, Math.min(260, Math.round(drawW * ratio)));
  const viewH = drawH + pad * 2;

  const sx = drawW / Math.max(1, container.lengthMm);
  const sy = drawH / Math.max(1, container.widthMm);

  const visible = sim.pallets.slice(0, visiblePallets);
  const tier1 = visible.filter((p) => p.tier === 1);
  const tier2Set = new Set(visible.filter((p) => p.tier === 2).map((p) => `${p.x}_${p.y}`));

  const cogPxX = pad + sim.cogXMm * sx;
  const cogPxY = pad + sim.cogYMm * sy;
  const midX = pad + drawW / 2;
  const midY = pad + drawH / 2;

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        style={{ width: '100%', height: 'auto', display: 'block', background: '#f8fafc', borderRadius: 10, border: '1px solid var(--border-color)' }}
      >
        {/* Container floor */}
        <rect x={pad} y={pad} width={drawW} height={drawH} fill="#ffffff" stroke="#475569" strokeWidth={2} rx={3} />
        {/* Rear door indicator (right edge) */}
        <line x1={pad + drawW} y1={pad} x2={pad + drawW} y2={pad + drawH} stroke="#dc2626" strokeWidth={4} />
        <text x={pad + 6} y={pad - 8} fontSize={10} fill="#475569" fontWeight={700}>
          Đầu xe (Front)
        </text>
        <text x={pad + drawW - 6} y={pad - 8} fontSize={10} fill="#dc2626" fontWeight={700} textAnchor="end">
          Cửa sau ({container.lengthMm.toLocaleString('vi-VN')} × {container.widthMm.toLocaleString('vi-VN')} mm)
        </text>

        {/* Ideal center dashed lines */}
        <line x1={midX} y1={pad} x2={midX} y2={pad + drawH} stroke="#cbd5e1" strokeDasharray="4 4" strokeWidth={1} />
        <line x1={pad} y1={midY} x2={pad + drawW} y2={midY} stroke="#cbd5e1" strokeDasharray="4 4" strokeWidth={1} />

        {/* Pallets */}
        {tier1.map((p) => {
          const px = pad + p.x * sx;
          const py = pad + p.y * sy;
          const pw = p.l * sx;
          const ph = p.w * sy;
          const hasTier2 = tier2Set.has(`${p.x}_${p.y}`);
          return (
            <g key={p.index}>
              <rect
                x={px + 1}
                y={py + 1}
                width={Math.max(4, pw - 2)}
                height={Math.max(4, ph - 2)}
                fill={hasTier2 ? '#dbeafe' : '#eff6ff'}
                stroke={hasTier2 ? '#2563eb' : '#60a5fa'}
                strokeWidth={1.5}
                rx={3}
              />
              <text
                x={px + pw / 2}
                y={py + ph / 2 + (hasTier2 ? -2 : 4)}
                fontSize={11}
                fontWeight={800}
                fill="#1e3a8a"
                textAnchor="middle"
              >
                #{p.index}
              </text>
              {hasTier2 && (
                <text x={px + pw / 2} y={py + ph / 2 + 11} fontSize={9} fontWeight={700} fill="#059669" textAnchor="middle">
                  2 tầng
                </text>
              )}
            </g>
          );
        })}

        {/* CoG Red Crosshair */}
        {visible.length > 0 && (
          <g>
            <circle cx={cogPxX} cy={cogPxY} r={7} fill="#dc2626" fillOpacity={0.2} stroke="#dc2626" strokeWidth={2} />
            <circle cx={cogPxX} cy={cogPxY} r={2.5} fill="#dc2626" />
            <line x1={cogPxX - 11} y1={cogPxY} x2={cogPxX + 11} y2={cogPxY} stroke="#dc2626" strokeWidth={1.4} />
            <line x1={cogPxX} y1={cogPxY - 11} x2={cogPxX} y2={cogPxY + 11} stroke="#dc2626" strokeWidth={1.4} />
            <text x={cogPxX + 10} y={cogPxY - 6} fontSize={10} fontWeight={800} fill="#dc2626">
              CoG
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

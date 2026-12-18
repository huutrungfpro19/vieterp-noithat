'use client';
// ERP-ST • Bản vẽ 2D mặt trên lớp hàng của 1 Pallet (hỗ trợ đảo chiều lớp chẵn/lẻ)
import React from 'react';
import type { BoxConfig, PalletConfig, PalletLayerResult } from './packing.types';
import { buildInterlockLayer } from './packingEngine';

export default function Packing2DPalletTop({
  pallet,
  box,
  layer,
  layerNumber,
}: {
  pallet: PalletConfig;
  box: BoxConfig;
  layer: PalletLayerResult;
  layerNumber: number; // 1-based
}) {
  const pad = 26;
  const maxDraw = 320;
  const scale = maxDraw / Math.max(1, pallet.lengthMm, pallet.widthMm);
  const drawW = Math.round(pallet.lengthMm * scale);
  const drawH = Math.round(pallet.widthMm * scale);
  const viewW = drawW + pad * 2;
  const viewH = drawH + pad * 2;

  const activeBoxes = buildInterlockLayer(
    layer.boxes,
    pallet.lengthMm,
    pallet.widthMm,
    Math.max(0, layerNumber - 1),
    box.interlock,
  );

  return (
    <svg
      viewBox={`0 0 ${viewW} ${viewH}`}
      style={{ width: '100%', maxWidth: 380, height: 'auto', display: 'block', margin: '0 auto', background: '#f8fafc', borderRadius: 10, border: '1px solid var(--border-color)' }}
    >
      {/* Pallet deck */}
      <rect x={pad} y={pad} width={drawW} height={drawH} fill="#fef3c7" stroke="#b45309" strokeWidth={2} rx={4} />
      <text x={pad + drawW / 2} y={pad - 8} fontSize={11} fontWeight={700} fill="#475569" textAnchor="middle">
        Pallet {pallet.lengthMm} × {pallet.widthMm} mm (Lớp {layerNumber}{box.interlock ? (layerNumber % 2 === 0 ? ' • Đảo chiều' : ' • Chuẩn') : ''})
      </text>

      {activeBoxes.map((b, idx) => {
        const bx = pad + b.x * scale;
        const by = pad + b.y * scale;
        const bw = b.l * scale;
        const bh = b.w * scale;
        return (
          <g key={idx}>
            <rect
              x={bx + 1}
              y={by + 1}
              width={Math.max(4, bw - 2)}
              height={Math.max(4, bh - 2)}
              fill={b.rotated ? '#c7d2fe' : '#bfdbfe'}
              stroke={b.rotated ? '#4338ca' : '#1d4ed8'}
              strokeWidth={1.4}
              rx={2}
            />
            <text x={bx + bw / 2} y={by + bh / 2 + 3} fontSize={9.5} fontWeight={700} fill="#0f172a" textAnchor="middle">
              #{idx + 1} {b.rotated ? '90°' : '0°'}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

'use client';
// 03. Cân bằng tải & Lịch máy (Auto-Balance + Mô phỏng quá tải)
import React from 'react';
import { AlertTriangle, Cpu, Gauge, RotateCcw, Sparkles } from 'lucide-react';
import { copyJson, exportCsv } from '@/features/crm/exportUtils';
import { KpiGrid, PageHeader, Pill } from '@/features/crm/crmUi';
import { useProductionStore } from '../store/useProductionStore';

export default function MesCapacityScreen({
  toast,
}: {
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const { state, dispatch, stageLoads, overloadedStagesCount, oeePercent } = useProductionStore();

  const totalPlanned = Math.round(stageLoads.reduce((s, l) => s + l.plannedHours, 0) * 10) / 10;
  const totalCap = stageLoads.reduce((s, l) => s + l.capacityHours, 0);

  return (
    <>
      <PageHeader
        icon={<Cpu size={18} />}
        color="#8b5cf6"
        title="03. Cân bằng tải & Lịch máy"
        subtitle="Phát hiện tổ quá tải (>100% công suất ca) • Điều phối ca tối & ghép file Nesting 1 chạm"
        onExportCsv={() =>
          exportCsv(
            'can-bang-tai-may',
            stageLoads.map((l) => ({ ...l, name: state.stages.find((s) => s.id === l.stageId)?.name ?? '' })),
            [
              { header: 'Công đoạn', value: (r) => r.name },
              { header: 'Giờ kế hoạch', value: (r) => r.plannedHours },
              { header: 'Công suất ca (h)', value: (r) => r.capacityHours },
              { header: '% Tải', value: (r) => r.loadPct },
            ],
          )
        }
        onCopyJson={async () => toast((await copyJson(stageLoads)) ? 'Đã copy JSON tải máy' : 'Không copy được')}
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                dispatch({ type: 'SIMULATE_OVERLOAD' });
                toast('Đã mô phỏng tình huống quá tải tại tổ Dán chỉ & CNC');
              }}
            >
              <RotateCcw size={13} /> Mô phỏng quá tải
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                dispatch({ type: 'AUTO_BALANCE' });
                toast('Đã cân bằng tải toàn bộ 6 tổ máy về ngưỡng an toàn (<95%)');
              }}
            >
              <Sparkles size={13} /> Tự động cân bằng tải (Auto-Balance)
            </button>
          </>
        }
      />

      <KpiGrid
        items={[
          { label: 'Tổng giờ kế hoạch', value: `${totalPlanned}h`, sub: `Tổng công suất ca ${totalCap}h`, icon: <Cpu size={16} /> },
          { label: 'Tổ đang quá tải (>100%)', value: String(overloadedStagesCount), sub: overloadedStagesCount > 0 ? 'Cần bấm Auto-Balance' : 'Không có điểm nghẽn', color: overloadedStagesCount > 0 ? '#dc2626' : '#059669', icon: <AlertTriangle size={16} /> },
          { label: 'Hiệu suất OEE dự kiến', value: `${oeePercent}%`, sub: 'Cập nhật tức thời theo cân bằng tải', color: '#454CF2', icon: <Gauge size={16} /> },
          { label: 'Lệnh SX trong hàng đợi', value: String(state.orders.length), sub: 'Đang phân bổ trên 6 tổ máy', color: '#0ea5e9' },
        ]}
      />

      {/* Smart Capacity Balancing Banner */}
      <div
        className="panel"
        style={{
          padding: 14,
          background: overloadedStagesCount > 0 ? '#fef2f2' : '#ecfdf5',
          borderColor: overloadedStagesCount > 0 ? '#fecaca' : '#a7f3d0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ fontSize: 13.5 }}>
          <b>Smart Capacity Balancing:</b>{' '}
          {overloadedStagesCount > 0
            ? `Phát hiện ${overloadedStagesCount} tổ máy đang quá tải (>100%). Gợi ý: Mở ca tối 4h hoặc ghép file Nesting & bấm "Tự động cân bằng tải".`
            : 'Toàn bộ 6 tổ máy đang ở ngưỡng tải an toàn (<95%), sẵn sàng chạy đúng tiến độ.'}
        </div>
        {overloadedStagesCount > 0 && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              dispatch({ type: 'AUTO_BALANCE' });
              toast('Auto-Balance hoàn tất: tất cả tổ đã về <95%');
            }}
          >
            <Sparkles size={13} /> Cân bằng tải ngay
          </button>
        )}
      </div>

      {/* Grid 6 Tổ máy */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
        {state.stages.map((st) => {
          const load = stageLoads.find((l) => l.stageId === st.id)!;
          const badgeText = load.loadPct > 100 ? 'QUÁ TẢI' : load.loadPct >= 85 ? 'CẬN TẢI' : 'ỔN ĐỊNH';
          const badgeColor = load.loadPct > 100 ? '#dc2626' : load.loadPct >= 85 ? '#d97706' : '#059669';
          const queuedOrders = state.orders.filter((o) => (o.hoursRemainingByStage[st.id] ?? 0) > 0);
          return (
            <div key={st.id} className="panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{st.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{st.workcenterName}</div>
                </div>
                <Pill text={`${badgeText} (${load.loadPct}%)`} color={badgeColor} />
              </div>
              <div>
                <div style={{ height: 9, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(100, load.loadPct)}%`, height: '100%', background: badgeColor }} />
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                  Giờ kế hoạch: <b>{load.plannedHours}h</b> / Công suất ca: <b>{load.capacityHours}h</b>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, borderTop: '1px solid var(--border-color)', paddingTop: 8 }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>Lệnh SX xếp hàng tại máy ({queuedOrders.length}):</div>
                {queuedOrders.map((o) => (
                  <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '4px 8px', background: '#f8fafc', borderRadius: 6 }}>
                    <span><b className="mono">{o.orderCode}</b> • {o.projectName.slice(0, 26)}</span>
                    <b>{o.hoursRemainingByStage[st.id]}h</b>
                  </div>
                ))}
                {queuedOrders.length === 0 && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Không có LSX chờ tại tổ này.</div>}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

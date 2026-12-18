'use client';
// 01. Tổng quan Xưởng & AI Radar
import React, { useEffect, useMemo, useRef } from 'react';
import Chart from 'chart.js/auto';
import { Activity, AlertTriangle, Boxes, Cpu, Factory, Gauge, Radar } from 'lucide-react';
import { copyJson, exportCsv } from '@/features/crm/exportUtils';
import { KpiGrid, PageHeader, Pill } from '@/features/crm/crmUi';
import { useProductionStore } from '../store/useProductionStore';
import { PRIORITY_LABEL, type MesSubKey } from '../types/production';

function ChartBox({ config, height = 250 }: { config: ConstructorParameters<typeof Chart>[1]; height?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const chart = new Chart(ref.current, config);
    return () => chart.destroy();
  }, [config]);
  return (
    <div style={{ position: 'relative', height }}>
      <canvas ref={ref} />
    </div>
  );
}

export default function MesOverviewScreen({
  onNavigate,
  onOpenOrder,
  toast,
}: {
  onNavigate: (sub: MesSubKey) => void;
  onOpenOrder: (orderId: string) => void;
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const { state, stageLoads, overloadedStagesCount, shortageOrdersCount, oeePercent } = useProductionStore();

  const totalPlanned = state.orders.reduce((s, o) => s + o.qtyPlanned, 0);
  const totalCompleted = state.orders.reduce((s, o) => s + o.qtyCompleted, 0);
  const overallPct = totalPlanned ? Math.round((totalCompleted / totalPlanned) * 100) : 0;

  const todayOk = state.logs.reduce((s, l) => s + l.qtyOk, 0);
  const todayNg = state.logs.reduce((s, l) => s + l.qtyNg, 0);
  const ngRate = todayOk + todayNg > 0 ? ((todayNg / (todayOk + todayNg)) * 100).toFixed(1) : '0.0';

  const overloadedList = stageLoads
    .filter((l) => l.loadPct > 100)
    .map((l) => ({ ...l, stage: state.stages.find((s) => s.id === l.stageId)! }));
  const shortageOrders = state.orders.filter((o) => o.materialStatus === 'SHORTAGE');

  const capacityChart = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: state.stages.map((s) => s.shortName),
        datasets: [
          {
            label: '% Tải công suất',
            data: stageLoads.map((l) => l.loadPct),
            backgroundColor: stageLoads.map((l) => (l.loadPct > 100 ? '#dc2626' : l.loadPct >= 85 ? '#d97706' : '#059669')),
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true, suggestedMax: 130 } },
        plugins: { legend: { display: false } },
      },
    }),
    [state.stages, stageLoads],
  );

  const outputChart = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: state.stages.map((s) => s.shortName),
        datasets: [
          {
            label: 'Sản lượng Đạt (OK) hôm nay',
            data: state.stages.map((st) => state.logs.filter((l) => l.stageId === st.id).reduce((s, l) => s + l.qtyOk, 0)),
            backgroundColor: '#454CF2',
            borderRadius: 6,
          },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
    }),
    [state.stages, state.logs],
  );

  return (
    <>
      <PageHeader
        icon={<Factory size={18} />}
        color="#454CF2"
        title="01. Tổng quan Xưởng & AI Radar"
        subtitle="Giám sát OEE, cổ chai 6 công đoạn, cảnh báo Auto-MRP & nhật ký Trạm Xưởng trực tiếp"
        onExportCsv={() =>
          exportCsv('tong-quan-mes', state.orders, [
            { header: 'Mã LSX', value: (o) => o.orderCode },
            { header: 'Dự án', value: (o) => o.projectName },
            { header: 'Sản phẩm', value: (o) => o.productName },
            { header: 'Kế hoạch', value: (o) => o.qtyPlanned },
            { header: 'Hoàn thành', value: (o) => o.qtyCompleted },
            { header: 'Lỗi NG', value: (o) => o.qtyNg },
          ])
        }
        onCopyJson={async () => toast((await copyJson({ oeePercent, stageLoads, orders: state.orders })) ? 'Đã copy JSON tổng quan MES' : 'Không copy được')}
      />

      <KpiGrid
        items={[
          { label: 'Lệnh SX đang chạy', value: String(state.orders.length), sub: `Hoàn thành ${overallPct}% (${totalCompleted}/${totalPlanned} sp)`, icon: <Factory size={16} /> },
          { label: 'Hiệu suất OEE xưởng', value: `${oeePercent}%`, sub: overloadedStagesCount > 0 ? `Giảm do ${overloadedStagesCount} tổ quá tải` : 'Tải máy cân bằng tốt', color: oeePercent >= 80 ? '#059669' : '#d97706', icon: <Gauge size={16} /> },
          { label: 'Sản lượng hôm nay', value: `${todayOk} OK`, sub: `${state.logs.length} lượt quét Trạm Xưởng`, color: '#454CF2', icon: <Activity size={16} /> },
          { label: 'Tỷ lệ lỗi NG', value: `${ngRate}%`, sub: `${todayNg} chi tiết cần làm bù`, color: Number(ngRate) > 5 ? '#dc2626' : '#059669', icon: <AlertTriangle size={16} /> },
        ]}
      />

      {/* AI Production Radar */}
      <div className="panel" style={{ padding: 14, borderLeft: '4px solid #454CF2', background: '#f8fafc' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <b style={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 8, color: '#454CF2' }}>
            <Radar size={16} /> AI Production Radar ({overloadedList.length + shortageOrders.length} cảnh báo hành động)
          </b>
          <span className="badge badge-info">Tự động quét tải máy &amp; MRP</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {overloadedList.map((ov) => (
            <div key={ov.stageId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '8px 12px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca' }}>
              <div style={{ fontSize: 13 }}>
                <b style={{ color: '#dc2626' }}>Quá tải cổ chai:</b> <b>{ov.stage.name}</b> đang ở mức <b>{ov.loadPct}%</b> ({ov.plannedHours}h / {ov.capacityHours}h ca)
              </div>
              <button type="button" className="btn btn-sm" style={{ background: '#dc2626', color: '#fff' }} onClick={() => onNavigate('mes_capacity')}>
                <Cpu size={13} /> Sang 03. Cân bằng tải →
              </button>
            </div>
          ))}
          {shortageOrders.map((ord) => (
            <div key={ord.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '8px 12px', borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a' }}>
              <div style={{ fontSize: 13 }}>
                <b style={{ color: '#d97706' }}>Thiếu vật tư MRP:</b> <b className="mono">{ord.orderCode}</b> ({ord.projectName}) chưa đủ tồn kho khả dụng
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('mes_bom_mrp')}>
                <Boxes size={13} /> Sang 04. BOM &amp; Tạo PR →
              </button>
            </div>
          ))}
          {overloadedList.length === 0 && shortageOrders.length === 0 && (
            <div style={{ padding: '10px 12px', borderRadius: 8, background: '#ecfdf5', color: '#059669', fontSize: 13, fontWeight: 600 }}>
              ✓ Toàn xưởng ổn định: 6 công đoạn cân bằng tải (&lt;100%) và vật tư đáp ứng đủ.
            </div>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel-header"><h3 className="panel-title">% Tải công suất 6 công đoạn</h3></div>
          <div className="panel-body"><ChartBox config={capacityChart} /></div>
        </div>
        <div className="panel">
          <div className="panel-header"><h3 className="panel-title">Sản lượng Đạt (OK) ghi nhận hôm nay theo công đoạn</h3></div>
          <div className="panel-body"><ChartBox config={outputChart} /></div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h3 className="panel-title">Lệnh Sản Xuất trọng điểm (Nhấp dòng xem chi tiết &amp; hàng hóa)</h3>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('mes_orders')}>Mở Kanban 6 công đoạn →</button>
        </div>
        <div className="table-wrap">
          <table className="erp-table">
            <thead><tr><th>Mã LSX</th><th>Dự án &amp; Sản phẩm</th><th>Công đoạn hiện tại</th><th>Tiến độ</th><th>Vật tư MRP</th><th>Ưu tiên</th><th>Hạn giao</th></tr></thead>
            <tbody>
              {state.orders.map((o) => {
                const stg = state.stages.find((s) => s.id === o.currentStageId);
                const pct = o.qtyPlanned ? Math.round((o.qtyCompleted / o.qtyPlanned) * 100) : 0;
                const pr = PRIORITY_LABEL[o.priority];
                return (
                  <tr key={o.id} style={{ cursor: 'pointer' }} onClick={() => onOpenOrder(o.id)}>
                    <td className="mono" style={{ fontWeight: 700, color: '#454CF2' }}>{o.orderCode}</td>
                    <td><div style={{ fontWeight: 600 }}>{o.projectName}</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{o.productName}</div></td>
                    <td><Pill text={stg?.shortName ?? '—'} color={stg?.colorHex ?? '#454CF2'} /></td>
                    <td><b>{o.qtyCompleted}/{o.qtyPlanned}</b> ({pct}%)</td>
                    <td><Pill text={o.materialStatus === 'ENOUGH' ? 'Đủ vật tư' : o.materialStatus === 'PR_CREATED' ? 'Đã tạo PR' : 'Thiếu VT'} color={o.materialStatus === 'ENOUGH' ? '#059669' : o.materialStatus === 'PR_CREATED' ? '#0ea5e9' : '#dc2626'} /></td>
                    <td><Pill text={pr.label} color={pr.color} /></td>
                    <td>{o.dueDate}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

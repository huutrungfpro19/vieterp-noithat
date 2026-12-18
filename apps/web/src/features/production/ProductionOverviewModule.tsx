'use client';
// 01. Tổng quan Sản xuất & Trạm máy Gia công
import React, { useEffect, useMemo, useRef } from 'react';
import Chart from 'chart.js/auto';
import { CheckCircle2, Cpu, Factory, Layers, Wrench } from 'lucide-react';
import { copyJson, exportCsv } from '@/features/crm/exportUtils';
import { KpiGrid, PageHeader, Pill } from '@/features/crm/crmUi';
import { DEFAULT_STATION_TEMPLATES, PHASE_LABEL, type ProdDb, type ProdSubKey } from './prod.types';
import { orderProgressPct } from './prodApiService';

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

export default function ProductionOverviewModule({
  db,
  onNavigate,
  toast,
}: {
  db: ProdDb;
  onNavigate: (sub: ProdSubKey) => void;
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const runningOrders = db.orders.filter((o) => o.phase === 'IN_PRODUCTION');
  const waitCnc = db.orders.filter((o) => o.phase === 'WAIT_CNC' || o.phase === 'CNC_READY');
  const totalParts = db.orders.reduce((s, o) => s + o.totalParts, 0);
  const avgPct = Math.round(
    db.orders.reduce((s, o) => s + orderProgressPct(o), 0) / Math.max(db.orders.length, 1),
  );

  const stationStats = useMemo(() => {
    return DEFAULT_STATION_TEMPLATES.map((tpl) => {
      const steps = db.orders
        .filter((o) => o.phase === 'IN_PRODUCTION')
        .flatMap((o) => o.stations.filter((s) => s.stationCode === tpl.stationCode));
      const runningSteps = steps.filter((s) => s.status === 'RUNNING');
      const activeMachines = runningSteps.reduce((s, x) => s + x.machineCount, 0);
      const wipQty = runningSteps.reduce((s, x) => s + (x.targetQty - x.completedQty), 0);
      const totalMachines = db.machines.filter((m) => m.stationCode === tpl.stationCode && m.status === 'ACTIVE').length;
      return { ...tpl, runningOrders: runningSteps.length, activeMachines, totalMachines, wipQty };
    });
  }, [db.orders, db.machines]);

  const progressChart = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: db.orders.map((o) => o.code),
        datasets: [
          {
            label: 'Tiến độ hoàn thành (%)',
            data: db.orders.map((o) => orderProgressPct(o)),
            backgroundColor: db.orders.map((o) => PHASE_LABEL[o.phase].color),
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { max: 100, beginAtZero: true } },
        plugins: { legend: { display: false } },
      },
    }),
    [db.orders],
  );

  const stationChart = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: stationStats.map((s) => s.stationName),
        datasets: [
          { label: 'Chi tiết đang chờ / chạy', data: stationStats.map((s) => s.wipQty), backgroundColor: '#8b5cf6', borderRadius: 6 },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
    }),
    [stationStats],
  );

  return (
    <>
      <PageHeader
        icon={<Factory size={18} />}
        color="#8b5cf6"
        title="01. Tổng quan Sản xuất & Trạm Gia công"
        subtitle="Theo dõi đơn gia công theo thời gian thực • Cưa → Dán cạnh → Khoan → Đóng Chốt → Đánh góc → Vệ sinh → Đóng kiện"
        onExportCsv={() =>
          exportCsv('tong-quan-gia-cong', db.orders, [
            { header: 'Mã đơn', value: (o) => o.code },
            { header: 'Khách hàng', value: (o) => o.customerName },
            { header: 'Tên đơn', value: (o) => o.projectName },
            { header: 'Số chi tiết', value: (o) => o.totalParts },
            { header: 'Số công đoạn', value: (o) => o.stations.length },
            { header: 'Tiến độ %', value: (o) => orderProgressPct(o) },
          ])
        }
        onCopyJson={async () => toast((await copyJson({ orders: db.orders, stationStats })) ? 'Đã copy JSON sản xuất' : 'Không copy được')}
      />

      <KpiGrid
        items={[
          { label: 'Đơn đang gia công', value: String(runningOrders.length), sub: `${db.orders.length} tổng đơn hàng`, icon: <Factory size={16} />, color: '#454CF2' },
          { label: 'Chờ Kỹ thuật CNC', value: String(waitCnc.length), sub: 'Cần xuất file DXF / Nesting', color: '#d97706', icon: <Cpu size={16} /> },
          { label: 'Tổng chi tiết gia công', value: totalParts.toLocaleString('vi-VN'), sub: `${db.orders.reduce((s, o) => s + o.totalSheets, 0)} tấm ván`, color: '#8b5cf6', icon: <Layers size={16} /> },
          { label: 'Tiến độ trung bình', value: `${avgPct}%`, sub: `${db.machines.filter((m) => m.status === 'ACTIVE').length} máy sẵn sàng`, color: '#059669', icon: <CheckCircle2 size={16} /> },
        ]}
      />

      {/* Live Station Load Strip */}
      <div className="panel" style={{ padding: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <b style={{ fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Wrench size={15} color="#8b5cf6" /> Tải trọng 7 Trạm máy chuẩn (Shop-floor Live)
          </b>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('prod_stations')}>
            Mở Bảng điều độ Trạm →
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          {stationStats.map((st, idx) => (
            <div
              key={st.stationCode}
              style={{
                padding: 10,
                borderRadius: 10,
                border: '1px solid var(--border-color)',
                borderTop: `3px solid ${st.runningOrders > 0 ? '#454CF2' : '#cbd5e1'}`,
                background: st.runningOrders > 0 ? '#eef2ff40' : '#f8fafc',
              }}
            >
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>TRẠM {idx + 1}</div>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{st.stationName}</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>
                Máy chạy: <b>{st.activeMachines}</b>/{st.totalMachines} • Đơn: <b>{st.runningOrders}</b>
              </div>
              <div style={{ fontSize: 11.5, color: st.wipQty > 0 ? '#454CF2' : 'var(--text-muted)' }}>
                Còn lại: <b>{st.wipQty}</b> chi tiết
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel-header"><h3 className="panel-title">Tiến độ hoàn thành theo Đơn gia công (%)</h3></div>
          <div className="panel-body"><ChartBox config={progressChart} /></div>
        </div>
        <div className="panel">
          <div className="panel-header"><h3 className="panel-title">Khối lượng đang xử lý theo từng Trạm</h3></div>
          <div className="panel-body"><ChartBox config={stationChart} /></div>
        </div>
      </div>

      {/* Quick active orders list */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="panel-title">Theo dõi nhanh Đơn hàng đang triển khai</h3>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('prod_orders')}>Quản lý Đơn gia công →</button>
        </div>
        <div className="table-wrap">
          <table className="erp-table">
            <thead><tr><th>Mã đơn</th><th>Khách hàng &amp; Dự án</th><th>Trạng thái</th><th>Chuỗi công đoạn &amp; Tiến độ từng trạm</th><th>Hạn giao</th></tr></thead>
            <tbody>
              {db.orders.map((o) => {
                const ph = PHASE_LABEL[o.phase];
                return (
                  <tr key={o.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{o.code}</td>
                    <td><div style={{ fontWeight: 600 }}>{o.projectName}</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{o.customerName} • {o.totalSheets} tấm / {o.totalParts} chi tiết</div></td>
                    <td><Pill text={ph.label} color={ph.color} /></td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {o.stations.map((st) => {
                          const pct = st.targetQty ? Math.round((st.completedQty / st.targetQty) * 100) : 0;
                          const color = st.status === 'DONE' ? '#059669' : st.status === 'RUNNING' ? '#454CF2' : '#64748b';
                          return (
                            <span key={st.id} className="badge" style={{ background: `${color}15`, color, fontSize: 11 }}>
                              {st.stationName} {pct}% ({st.machineCount}m)
                            </span>
                          );
                        })}
                      </div>
                    </td>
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

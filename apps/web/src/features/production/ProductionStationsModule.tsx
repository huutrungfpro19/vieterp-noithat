'use client';
// 04. Bảng điều độ Trạm & Máy (Shop-floor Live)
import React, { useMemo } from 'react';
import { CheckCircle2, Wrench } from 'lucide-react';
import { copyJson, exportCsv } from '@/features/crm/exportUtils';
import { KpiGrid, PageHeader } from '@/features/crm/crmUi';
import type { OrderStationStep, ProcessingOrder, ProdDb } from './prod.types';
import { updateStationProgress } from './prodApiService';

export default function ProductionStationsModule({
  db,
  update,
  toast,
}: {
  db: ProdDb;
  update: (fn: (d: ProdDb) => ProdDb) => void;
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  // Collect unique stations across all active orders preserving standard flow
  const stationColumns = useMemo(() => {
    const map = new Map<string, string>();
    for (const o of db.orders) {
      for (const st of o.stations) {
        if (!map.has(st.stationCode)) map.set(st.stationCode, st.stationName);
      }
    }
    return Array.from(map.entries()).map(([code, name]) => ({ code, name }));
  }, [db.orders]);

  const activeJobs = useMemo(() => {
    const list: { order: ProcessingOrder; step: OrderStationStep }[] = [];
    for (const o of db.orders) {
      if (o.phase === 'WAIT_CNC') continue;
      for (const st of o.stations) {
        list.push({ order: o, step: st });
      }
    }
    return list;
  }, [db.orders]);

  const runningCount = activeJobs.filter((j) => j.step.status === 'RUNNING').length;
  const activeMachines = activeJobs
    .filter((j) => j.step.status === 'RUNNING')
    .reduce((s, j) => s + j.step.machineCount, 0);

  return (
    <>
      <PageHeader
        icon={<Wrench size={18} />}
        color="#059669"
        title="04. Bảng điều độ Trạm & Máy (Shop-floor Live)"
        subtitle="Theo dõi từng trạm Cưa → Dán cạnh → Khoan → Đóng Chốt → Đánh góc → Vệ sinh → Đóng kiện & bấm sản lượng trực tiếp"
        onExportCsv={() => exportCsv('dieu-do-tram-may', activeJobs, [
          { header: 'Trạm', value: (j) => j.step.stationName },
          { header: 'Mã đơn', value: (j) => j.order.code },
          { header: 'Số máy', value: (j) => j.step.machineCount },
          { header: 'Mã máy', value: (j) => j.step.machinesUsed },
          { header: 'Đạt', value: (j) => j.step.completedQty },
          { header: 'Tổng', value: (j) => j.step.targetQty },
        ])}
        onCopyJson={async () => toast((await copyJson(activeJobs)) ? 'Đã copy JSON điều độ trạm' : 'Không copy được')}
      />

      <KpiGrid items={[
        { label: 'Tổng trạm đang quản lý', value: String(stationColumns.length), sub: 'Tự đồng bộ theo các đơn', icon: <Wrench size={16} /> },
        { label: 'Công đoạn đang chạy', value: String(runningCount), sub: 'Đang gia công trên máy', color: '#454CF2' },
        { label: 'Số máy đang hoạt động', value: String(activeMachines), sub: `/${db.machines.length} máy toàn xưởng`, color: '#059669' },
        { label: 'Công đoạn đã xong', value: String(activeJobs.filter((j) => j.step.status === 'DONE').length), sub: 'Đã đạt 100% sản lượng', color: '#8b5cf6', icon: <CheckCircle2 size={16} /> },
      ]} />

      <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 10, alignItems: 'flex-start' }}>
        {stationColumns.map((col, idx) => {
          const jobs = activeJobs.filter((j) => j.step.stationCode === col.code);
          return (
            <div
              key={col.code}
              style={{
                flex: '1 1 220px',
                minWidth: 220,
                background: '#f1f5f9',
                border: '1px solid var(--border-color)',
                borderTop: '3px solid #454CF2',
                borderRadius: 12,
                padding: 10,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <b style={{ fontSize: 13 }}>{idx + 1}. {col.name}</b>
                <span className="badge badge-info">{jobs.filter((j) => j.step.status !== 'DONE').length} chờ/chạy</span>
              </div>
              {jobs.map(({ order, step }) => {
                const pct = step.targetQty ? Math.round((step.completedQty / step.targetQty) * 100) : 0;
                const color = step.status === 'DONE' ? '#059669' : step.status === 'RUNNING' ? '#454CF2' : '#64748b';
                return (
                  <div
                    key={step.id}
                    style={{
                      background: '#fff',
                      border: `1px solid ${step.status === 'RUNNING' ? '#454CF2' : 'var(--border-color)'}`,
                      borderRadius: 10,
                      padding: 10,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                      <span className="mono" style={{ fontWeight: 700, color: '#454CF2' }}>{order.code}</span>
                      <span style={{ fontWeight: 700, color }}>{pct}%</span>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 12.5 }}>{order.customerName}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      <b>{step.machineCount} máy</b> ({step.machinesUsed})
                    </div>
                    <div style={{ height: 6, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: color }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
                      <span>{step.completedQty}/{step.targetQty}</span>
                      {step.status !== 'DONE' && (
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ height: 24, padding: '0 6px', fontSize: 11 }}
                            onClick={() => update((d) => updateStationProgress(d, order.id, step.id, step.completedQty + 50, step.defectQty))}
                          >
                            +50
                          </button>
                          <button
                            type="button"
                            className="btn btn-teal btn-sm"
                            style={{ height: 24, padding: '0 6px', fontSize: 11 }}
                            onClick={() => {
                              update((d) => updateStationProgress(d, order.id, step.id, step.targetQty, step.defectQty));
                              toast(`Xong trạm ${col.name} (${order.code})`);
                            }}
                          >
                            Xong
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </>
  );
}

'use client';
// 06. Báo cáo 18:30 & Đối chiếu Giá thành (Định mức vs Thực tế + Email Preview + CSV)
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { BarChart3, Download, Mail, X } from 'lucide-react';
import { copyJson, exportCsv, fmtVnd } from '@/features/crm/exportUtils';
import { KpiGrid, PageHeader } from '@/features/crm/crmUi';
import { bomTotals, useProductionStore } from '../store/useProductionStore';

function ChartBox({ config, height = 260 }: { config: ConstructorParameters<typeof Chart>[1]; height?: number }) {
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

export default function MesReportsScreen({
  toast,
}: {
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const { state, oeePercent } = useProductionStore();
  const [emailPreviewOpen, setEmailPreviewOpen] = useState(false);

  const stageSummary = useMemo(
    () =>
      state.stages.map((st) => {
        const logs = state.logs.filter((l) => l.stageId === st.id);
        return {
          stage: st,
          count: logs.length,
          ok: logs.reduce((s, l) => s + l.qtyOk, 0),
          ng: logs.reduce((s, l) => s + l.qtyNg, 0),
        };
      }),
    [state.stages, state.logs],
  );

  const totalCount = stageSummary.reduce((s, r) => s + r.count, 0);
  const totalOk = stageSummary.reduce((s, r) => s + r.ok, 0);
  const totalNg = stageSummary.reduce((s, r) => s + r.ng, 0);

  const costRows = useMemo(
    () =>
      state.orders.map((o) => {
        const bom = state.boms.find((b) => b.id === o.bomId);
        const normCost = bom ? bomTotals(bom, o.qtyPlanned).totalCost : 0;
        const actualCost = o.actualCost ?? normCost;
        return { order: o, normCost, actualCost, diff: actualCost - normCost };
      }),
    [state.orders, state.boms],
  );

  const costChart = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: costRows.map((c) => c.order.orderCode),
        datasets: [
          { label: 'Giá thành Định mức (tr)', data: costRows.map((c) => Math.round(c.normCost / 1e6)), backgroundColor: '#454CF2', borderRadius: 6 },
          { label: 'Giá thành Thực tế (tr)', data: costRows.map((c) => Math.round(c.actualCost / 1e6)), backgroundColor: '#d97706', borderRadius: 6 },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' as const } } },
    }),
    [costRows],
  );

  return (
    <>
      <PageHeader
        icon={<BarChart3 size={18} />}
        color="#454CF2"
        title="06. Báo cáo 18:30 & Đối chiếu Giá thành"
        subtitle="Tổng hợp sản lượng cuối ngày theo 6 công đoạn • So sánh Giá thành Định mức vs Thực tế"
        onExportCsv={() =>
          exportCsv('bao-cao-san-xuat-18h30', stageSummary, [
            { header: 'Công đoạn', value: (r) => r.stage.name },
            { header: 'Tổ phụ trách', value: (r) => r.stage.workcenterName },
            { header: 'Số lượt báo', value: (r) => r.count },
            { header: 'Tổng Đạt (OK)', value: (r) => r.ok },
            { header: 'Tổng Lỗi (NG)', value: (r) => r.ng },
          ])
        }
        onCopyJson={async () => toast((await copyJson({ stageSummary, costRows })) ? 'Đã copy JSON báo cáo' : 'Không copy được')}
        actions={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setEmailPreviewOpen(true)}>
            <Mail size={14} /> Xem trước Email Báo cáo 18:30
          </button>
        }
      />

      <KpiGrid
        items={[
          { label: 'Tổng lượt báo hôm nay', value: String(totalCount), sub: 'Ghi nhận từ Trạm Xưởng 1-Chạm' },
          { label: 'Tổng sản lượng OK', value: String(totalOk), sub: 'Cập nhật live trong ngày', color: '#059669' },
          { label: 'Tổng lỗi NG', value: String(totalNg), sub: totalOk + totalNg > 0 ? `${((totalNg / (totalOk + totalNg)) * 100).toFixed(1)}% tổng lượt` : '0%', color: '#dc2626' },
          { label: 'Hiệu suất OEE xưởng', value: `${oeePercent}%`, sub: 'Chỉ số vận hành cuối ngày', color: '#454CF2' },
        ]}
      />

      <div className="grid-2">
        <div className="panel">
          <div className="panel-header"><h3 className="panel-title">Tổng hợp sản lượng theo 6 công đoạn</h3></div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead><tr><th>Công đoạn</th><th>Số lượt</th><th>Tổng OK</th><th>Tổng NG</th></tr></thead>
              <tbody>
                {stageSummary.map((r) => (
                  <tr key={r.stage.id}>
                    <td><b>{r.stage.name}</b><div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{r.stage.workcenterName}</div></td>
                    <td>{r.count}</td>
                    <td style={{ fontWeight: 700, color: '#059669' }}>{r.ok}</td>
                    <td style={{ fontWeight: 700, color: r.ng > 0 ? '#dc2626' : 'var(--text-muted)' }}>{r.ng}</td>
                  </tr>
                ))}
                <tr style={{ background: '#f8fafc', fontWeight: 800 }}>
                  <td>TỔNG CỘNG</td>
                  <td>{totalCount}</td>
                  <td style={{ color: '#059669' }}>{totalOk}</td>
                  <td style={{ color: '#dc2626' }}>{totalNg}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header"><h3 className="panel-title">So sánh Giá thành Định mức vs Thực tế (tr VNĐ)</h3></div>
          <div className="panel-body">
            <ChartBox config={costChart} />
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5 }}>
              {costRows.map((c) => (
                <div key={c.order.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f1f5f9' }}>
                  <span><b className="mono">{c.order.orderCode}</b> • ĐM {fmtVnd(c.normCost)}</span>
                  <span style={{ color: c.diff > 0 ? '#dc2626' : '#059669', fontWeight: 700 }}>
                    Thực tế {fmtVnd(c.actualCost)} ({c.diff > 0 ? `+${fmtVnd(c.diff)}` : fmtVnd(c.diff)})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Email Báo cáo 18:30 */}
      {emailPreviewOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 1050, display: 'grid', placeItems: 'center', padding: 16 }} onMouseDown={(e) => { if (e.target === e.currentTarget) setEmailPreviewOpen(false); }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 700, maxHeight: '90vh', background: '#fff', borderRadius: 14, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ fontSize: 15 }}>Xem trước Email Báo cáo 18:30 — Ban Giám đốc &amp; Kế toán</b>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEmailPreviewOpen(false)}><X size={14} /></button>
            </div>
            <div style={{ padding: 20, overflowY: 'auto', fontSize: 13.5, lineHeight: 1.6 }}>
              <p><b>Chủ đề:</b> [ERP-ST] Báo cáo Sản lượng Xưởng 18:30 — Ngày {new Date().toISOString().slice(0, 10)} (OEE: {oeePercent}%)</p>
              <p>Kính gửi Ban Giám đốc và Phòng Kế toán,</p>
              <p>Hệ thống Smart MES tổng hợp kết quả sản xuất toàn xưởng hôm nay: <b>{totalOk} sản phẩm/chi tiết Đạt (OK)</b>, <b>{totalNg} Lỗi (NG)</b> qua <b>{totalCount} lượt báo cáo</b>.</p>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, margin: '10px 0' }}>
                <thead>
                  <tr style={{ background: '#f1f5f9' }}>
                    <th style={{ border: '1px solid #cbd5e1', padding: 6, textAlign: 'left' }}>Công đoạn</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: 6 }}>Lượt</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: 6 }}>OK</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: 6 }}>NG</th>
                  </tr>
                </thead>
                <tbody>
                  {stageSummary.map((r) => (
                    <tr key={r.stage.id}>
                      <td style={{ border: '1px solid #cbd5e1', padding: 6 }}>{r.stage.name}</td>
                      <td style={{ border: '1px solid #cbd5e1', padding: 6, textAlign: 'center' }}>{r.count}</td>
                      <td style={{ border: '1px solid #cbd5e1', padding: 6, textAlign: 'center', color: '#059669', fontWeight: 700 }}>{r.ok}</td>
                      <td style={{ border: '1px solid #cbd5e1', padding: 6, textAlign: 'center', color: '#dc2626' }}>{r.ng}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Trân trọng, Hệ thống Next9ERP Nội Thất (ERP-ST).</p>
            </div>
            <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setEmailPreviewOpen(false)}>Đóng</button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  toast('Đã gửi bản tin Báo cáo 18:30 tới Ban Giám đốc & Kế toán');
                  setEmailPreviewOpen(false);
                }}
              >
                <Download size={14} /> Xác nhận gửi báo cáo
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

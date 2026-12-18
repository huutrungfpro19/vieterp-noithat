'use client';
// 01. Tổng quan & Cảnh báo WMS
import React, { useEffect, useMemo, useRef } from 'react';
import Chart from 'chart.js/auto';
import { AlertTriangle, BarChart3, Boxes, ClipboardCheck, Layers, PackageCheck } from 'lucide-react';
import { copyJson, exportCsv, fmtTr, fmtVnd } from '@/features/crm/exportUtils';
import { KpiGrid, PageHeader, Pill } from '@/features/crm/crmUi';
import { TX_TYPE_LABEL, type WmsDb, type WmsSubKey } from './wms.types';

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

const STEPS: { label: string; sub: WmsSubKey }[] = [
  { label: '1. PO / Ảnh OCR', sub: 'wms_inbound' },
  { label: '2. Kiểm KCS (QC)', sub: 'wms_inbound' },
  { label: '3. Putaway Bin 3D', sub: 'wms_3d' },
  { label: '4. Kho Tổng', sub: 'wms_warehouses' },
  { label: '5. Kho Dự Án / BOM', sub: 'wms_outbound' },
  { label: '6. Mượn & Cấp bù', sub: 'wms_borrow' },
];

export default function WmsOverview({
  db,
  onNavigate,
  toast,
}: {
  db: WmsDb;
  onNavigate: (sub: WmsSubKey) => void;
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const fefoCutoff = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);

  const totalValue = db.balances.reduce((s, b) => s + b.onHand * b.unitCost, 0);
  const avgFill = Math.round(db.warehouses.reduce((s, w) => s + w.fillPct, 0) / Math.max(db.warehouses.length, 1));
  const pendingInbound = db.inbounds.filter((i) => i.status !== 'COMPLETED').length;

  const ropAlerts = db.balances.filter((b) => b.onHand <= b.rop);
  const fefoAlerts = db.balances.filter((b) => b.expiryDate && b.expiryDate <= fefoCutoff);
  const overdueBorrows = db.borrows.filter((b) => b.status !== 'RETURNED' && b.dueDate < today);
  const totalAlerts = ropAlerts.length + fefoAlerts.length + overdueBorrows.length;

  const flowConfig = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: db.monthlyFlow.map((m) => `T${Number(m.month.slice(5))}/${m.month.slice(2, 4)}`),
        datasets: [
          { label: 'Nhập kho (tr)', data: db.monthlyFlow.map((m) => m.inboundValue / 1e6), backgroundColor: '#059669', borderRadius: 6 },
          { label: 'Xuất kho (tr)', data: db.monthlyFlow.map((m) => m.outboundValue / 1e6), backgroundColor: '#454CF2', borderRadius: 6 },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' as const } } },
    }),
    [db.monthlyFlow],
  );

  const whValueConfig = useMemo(
    () => ({
      type: 'doughnut' as const,
      data: {
        labels: db.warehouses.map((w) => w.code),
        datasets: [
          {
            data: db.warehouses.map((w) =>
              db.balances.filter((b) => b.warehouseId === w.id).reduce((s, b) => s + b.onHand * b.unitCost, 0) / 1e6,
            ),
            backgroundColor: ['#454CF2', '#dc2626', '#059669', '#d97706', '#0ea5e9'],
          },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' as const } } },
    }),
    [db.warehouses, db.balances],
  );

  const whName = (id: string) => db.warehouses.find((w) => w.id === id)?.code ?? id;

  return (
    <>
      <PageHeader
        icon={<BarChart3 size={18} />}
        title="01. Tổng quan & Cảnh báo WMS"
        subtitle="Giám sát tồn kho On-Hand, KCS, FEFO sơn/keo, ROP & tiến độ cấp bù"
        onExportCsv={() =>
          exportCsv('wms-canh-bao', ropAlerts, [
            { header: 'SKU', value: (b) => b.sku },
            { header: 'Tên vật tư', value: (b) => b.name },
            { header: 'Kho', value: (b) => whName(b.warehouseId) },
            { header: 'Tồn thực tế', value: (b) => b.onHand },
            { header: 'ROP', value: (b) => b.rop },
          ])
        }
        onCopyJson={async () => toast((await copyJson({ totalValue, totalAlerts, ropAlerts, overdueBorrows })) ? 'Đã copy JSON tổng quan WMS' : 'Không copy được')}
      />

      <KpiGrid
        items={[
          { label: 'Giá trị tồn thực tế (On-Hand)', value: fmtTr(totalValue), sub: `${db.balances.length} dòng lô/Bin`, icon: <Boxes size={16} /> },
          { label: 'Tỷ lệ lấp đầy kho 3D TB', value: `${avgFill}%`, sub: `${db.warehouses.length} kho đang vận hành`, color: '#059669', icon: <Layers size={16} /> },
          { label: 'Phiếu chờ KCS / Putaway', value: String(pendingInbound), sub: 'Cần kiểm & đưa lên kệ', color: '#d97706', icon: <ClipboardCheck size={16} /> },
          { label: 'Cảnh báo ROP / Quá hạn / FEFO', value: String(totalAlerts), sub: `${ropAlerts.length} ROP • ${overdueBorrows.length} quá hạn • ${fefoAlerts.length} FEFO`, color: '#dc2626', icon: <AlertTriangle size={16} /> },
        ]}
      />

      {/* Thanh Quy trình chuẩn WMS 6 bước */}
      <div className="panel" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
        <b style={{ fontSize: 12.5, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Quy trình chuẩn WMS:</b>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, flex: 1 }}>
          {STEPS.map((st) => (
            <button key={st.label} type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate(st.sub)}>
              {st.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel-header"><h3 className="panel-title">Lưu lượng Nhập vs Xuất (6 tháng gần nhất)</h3></div>
          <div className="panel-body"><ChartBox config={flowConfig} /></div>
        </div>
        <div className="panel">
          <div className="panel-header"><h3 className="panel-title">Phân bổ giá trị tồn theo Kho (tr VNĐ)</h3></div>
          <div className="panel-body"><ChartBox config={whValueConfig} /></div>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Cảnh báo hành động ưu tiên ({totalAlerts})</h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('wms_inventory')}>Xem Tồn kho →</button>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead><tr><th>Loại</th><th>Đối tượng</th><th>Chi tiết</th><th>Thao tác</th></tr></thead>
              <tbody>
                {overdueBorrows.map((br) => (
                  <tr key={br.id}>
                    <td><Pill text="Quá hạn mượn" color="#dc2626" /></td>
                    <td><b className="mono">{br.code}</b> • {br.itemName}</td>
                    <td>Hạn {br.dueDate} • Còn nợ {br.borrowedQty - br.returnedQty} {br.unit}</td>
                    <td><button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('wms_borrow')}>Cấp bù</button></td>
                  </tr>
                ))}
                {fefoAlerts.map((b) => (
                  <tr key={`fefo_${b.id}`}>
                    <td><Pill text="FEFO sắp hết hạn" color="#d97706" /></td>
                    <td><b className="mono">{b.sku}</b> • {b.name}</td>
                    <td>Lô {b.lotCode} • HSD {b.expiryDate} • Tồn {b.onHand}</td>
                    <td><button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('wms_outbound')}>Xuất trước</button></td>
                  </tr>
                ))}
                {ropAlerts.map((b) => (
                  <tr key={`rop_${b.id}`}>
                    <td><Pill text="Chạm điểm ROP" color="#454CF2" /></td>
                    <td><b className="mono">{b.sku}</b> • {b.name}</td>
                    <td>Tồn {b.onHand} / ROP {b.rop} {b.unit}</td>
                    <td><button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('wms_inbound')}>Nhập thêm</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Nhật ký Thẻ kho gần nhất</h3>
            <span className="badge badge-info"><PackageCheck size={12} style={{ marginRight: 4 }} /> Bất biến</span>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead><tr><th>Phiếu</th><th>SKU / Kho</th><th>Biến động</th><th>Người thao tác</th></tr></thead>
              <tbody>
                {db.ledger.slice(0, 6).map((lg) => (
                  <tr key={lg.id}>
                    <td><div className="mono" style={{ fontWeight: 700 }}>{lg.docCode}</div><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{TX_TYPE_LABEL[lg.txType]}</div></td>
                    <td><div>{lg.sku} • {whName(lg.warehouseId)}</div><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{lg.binCode} • {lg.lotCode}</div></td>
                    <td><b style={{ color: lg.qtyDelta >= 0 ? '#059669' : '#dc2626' }}>{lg.qtyDelta >= 0 ? `+${lg.qtyDelta}` : lg.qtyDelta}</b> <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>(→ {lg.qtyAfter})</span></td>
                    <td style={{ fontSize: 12 }}>{lg.operatorName}<div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{fmtVnd(lg.qtyAfter * (db.balances.find((b) => b.sku === lg.sku)?.unitCost ?? 0))}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

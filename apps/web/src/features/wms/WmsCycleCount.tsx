'use client';
// 08. Báo cáo & Kiểm kê (ABC Cycle Count)
import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, Scale } from 'lucide-react';
import { copyJson, exportCsv, fmtVnd } from '@/features/crm/exportUtils';
import { KpiGrid, PageHeader, Pill } from '@/features/crm/crmUi';
import type { CycleCountMode, WmsDb } from './wms.types';
import { reconcileCycleCount } from './wmsApiService';

const MODES: { key: CycleCountMode; label: string }[] = [
  { key: 'PRODUCT', label: 'Theo Sản phẩm TP' },
  { key: 'MATERIAL', label: 'Theo Nguyên vật liệu / Phụ kiện' },
  { key: 'BOM_OUTBOUND', label: 'Theo BOM xuất hàng' },
];

export default function WmsCycleCount({
  db,
  update,
  operatorName,
  toast,
}: {
  db: WmsDb;
  update: (fn: (d: WmsDb) => WmsDb) => void;
  operatorName: string;
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [mode, setMode] = useState<CycleCountMode>('MATERIAL');
  const whName = (id: string) => db.warehouses.find((w) => w.id === id)?.code ?? id;

  const rows = useMemo(() => db.cycleCounts.filter((c) => c.mode === mode), [db.cycleCounts, mode]);
  const totalVarValue = rows.reduce((s, r) => s + (r.actualQty - r.systemQty) * r.unitCost, 0);
  const diffCount = rows.filter((r) => r.actualQty !== r.systemQty).length;

  return (
    <>
      <PageHeader
        icon={<ClipboardList size={18} />}
        color="#059669"
        title="08. Báo cáo & Kiểm kê (ABC Cycle Count)"
        subtitle="3 chế độ kiểm kê • Nhập thực tế kiểm đếm • Chốt & Ghi Thẻ kho KIEM_KE"
        filters={
          <div style={{ display: 'inline-flex', border: '1px solid var(--border-color)', borderRadius: 8, overflow: 'hidden' }}>
            {MODES.map((m) => (
              <button key={m.key} type="button" className="btn btn-sm" style={{ borderRadius: 0, background: mode === m.key ? '#454CF2' : '#fff', color: mode === m.key ? '#fff' : 'var(--text-secondary)' }} onClick={() => setMode(m.key)}>
                {m.label}
              </button>
            ))}
          </div>
        }
        onExportCsv={() => exportCsv(`kiem-ke-${mode.toLowerCase()}`, rows, [
          { header: 'SKU', value: (r) => r.sku }, { header: 'Tên', value: (r) => r.name },
          { header: 'Kho / Bin', value: (r) => `${whName(r.warehouseId)} ${r.binCode}` },
          { header: 'Tồn sổ sách', value: (r) => r.systemQty }, { header: 'Thực tế đếm', value: (r) => r.actualQty },
          { header: 'Chênh lệch', value: (r) => r.actualQty - r.systemQty },
          { header: 'Giá trị lệch', value: (r) => (r.actualQty - r.systemQty) * r.unitCost },
        ])}
        onCopyJson={async () => toast((await copyJson(rows)) ? 'Đã copy JSON kiểm kê' : 'Không copy được')}
      />

      <KpiGrid items={[
        { label: 'Dòng kiểm kê chế độ này', value: String(rows.length), sub: MODES.find((m) => m.key === mode)?.label, icon: <ClipboardList size={16} /> },
        { label: 'Dòng có chênh lệch', value: String(diffCount), sub: 'Cần chốt điều chỉnh Thẻ kho', color: diffCount > 0 ? '#d97706' : '#059669', icon: <Scale size={16} /> },
        { label: 'Giá trị chênh lệch', value: fmtVnd(totalVarValue), sub: 'Âm = hao hụt • Dương = dư', color: totalVarValue < 0 ? '#dc2626' : '#059669' },
        { label: 'Đã chốt Thẻ kho', value: String(rows.filter((r) => r.reconciled).length), sub: `Người chốt: ${operatorName}`, color: '#059669', icon: <CheckCircle2 size={16} /> },
      ]} />

      <div className="panel">
        <div className="table-wrap">
          <table className="erp-table">
            <thead><tr><th>SKU &amp; Vật tư</th><th>Kho / Bin / Lô</th><th>Tồn hệ thống</th><th>Thực tế kiểm đếm</th><th>Chênh lệch</th><th>Giá trị lệch</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const diff = r.actualQty - r.systemQty;
                return (
                  <tr key={r.id}>
                    <td><div className="mono" style={{ fontWeight: 700 }}>{r.sku}</div><div style={{ fontSize: 12.5 }}>{r.name}{r.bomCode ? ` • ${r.bomCode}` : ''}</div></td>
                    <td><span className="badge badge-info">{whName(r.warehouseId)} • {r.binCode}</span><div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{r.lotCode}</div></td>
                    <td style={{ fontWeight: 600 }}>{r.systemQty} {r.unit}</td>
                    <td>
                      <input
                        className="input"
                        style={{ width: 95 }}
                        type="number"
                        min={0}
                        value={r.actualQty}
                        disabled={r.reconciled}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value));
                          update((d) => ({
                            ...d,
                            cycleCounts: d.cycleCounts.map((c) => (c.id === r.id ? { ...c, actualQty: val } : c)),
                          }));
                        }}
                      />
                    </td>
                    <td><b style={{ color: diff === 0 ? '#059669' : diff < 0 ? '#dc2626' : '#454CF2' }}>{diff > 0 ? `+${diff}` : diff}</b></td>
                    <td style={{ fontWeight: 600 }}>{fmtVnd(diff * r.unitCost)}</td>
                    <td><Pill text={r.reconciled ? 'Đã ghi Thẻ kho' : 'Chờ chốt'} color={r.reconciled ? '#059669' : '#d97706'} /></td>
                    <td>
                      {!r.reconciled && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            update((d) => reconcileCycleCount(d, r, operatorName));
                            toast(`Đã chốt kiểm kê ${r.sku} & ghi bút toán KIEM_KE`);
                          }}
                        >
                          Chốt &amp; Ghi Thẻ kho
                        </button>
                      )}
                    </td>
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

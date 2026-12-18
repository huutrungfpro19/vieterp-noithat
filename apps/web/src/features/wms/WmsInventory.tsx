'use client';
// 07. Tồn kho, Lô & Thẻ kho bất biến + In tem QR / Barcode
import React, { useMemo, useState } from 'react';
import { Boxes, MapPin, QrCode, ScrollText } from 'lucide-react';
import { copyJson, exportCsv, fmtVnd } from '@/features/crm/exportUtils';
import { Drawer, KpiGrid, PageHeader, Pill, SectionTitle } from '@/features/crm/crmUi';
import { TX_TYPE_LABEL, type InventoryBalance, type WmsDb } from './wms.types';
import { QrLabelModal } from './printTemplates';

export default function WmsInventory({
  db,
  onJumpTo3D,
  toast,
}: {
  db: WmsDb;
  onJumpTo3D: (warehouseId: string, sku: string) => void;
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [q, setQ] = useState('');
  const [whFilter, setWhFilter] = useState('ALL');
  const [ledgerSku, setLedgerSku] = useState<string | null>(null);
  const [qrBalance, setQrBalance] = useState<InventoryBalance | null>(null);

  const whName = (id: string) => db.warehouses.find((w) => w.id === id)?.code ?? id;

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.balances.filter(
      (b) =>
        (whFilter === 'ALL' || b.warehouseId === whFilter) &&
        (!s || `${b.sku} ${b.name} ${b.binCode} ${b.lotCode}`.toLowerCase().includes(s)),
    );
  }, [db.balances, q, whFilter]);

  const skuAllocations = ledgerSku ? db.balances.filter((b) => b.sku === ledgerSku) : [];
  const skuLedger = ledgerSku ? db.ledger.filter((l) => l.sku === ledgerSku) : [];

  return (
    <>
      <PageHeader
        icon={<Boxes size={18} />}
        title="07. Tồn kho, Lô & Thẻ kho"
        subtitle="On-Hand • Reserved (BOM) • Available • On-Order • ROP & ABC • Thẻ kho bất biến"
        search={q}
        onSearch={setQ}
        filters={
          <select className="select" value={whFilter} onChange={(e) => setWhFilter(e.target.value)}>
            <option value="ALL">Tất cả kho</option>
            {db.warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} • {w.name}</option>)}
          </select>
        }
        onExportCsv={() => exportCsv('ton-kho-wms', rows, [
          { header: 'SKU', value: (b) => b.sku }, { header: 'Tên vật tư', value: (b) => b.name },
          { header: 'Kho', value: (b) => whName(b.warehouseId) }, { header: 'Bin 3D', value: (b) => b.binCode },
          { header: 'Lô', value: (b) => b.lotCode }, { header: 'Thực tế', value: (b) => b.onHand },
          { header: 'Giữ chỗ', value: (b) => b.reserved }, { header: 'Khả dụng', value: (b) => b.onHand - b.reserved },
          { header: 'Đang về', value: (b) => b.onOrder }, { header: 'ROP', value: (b) => b.rop }, { header: 'ABC', value: (b) => b.abcClass },
        ])}
        onCopyJson={async () => toast((await copyJson(rows)) ? 'Đã copy JSON tồn kho' : 'Không copy được')}
      />

      <KpiGrid items={[
        { label: 'Tổng Thực tế (On-Hand)', value: rows.reduce((s, b) => s + b.onHand, 0).toLocaleString('vi-VN'), sub: 'Tổng đơn vị đang có tại kho', icon: <Boxes size={16} /> },
        { label: 'Giữ chỗ (Reserved)', value: rows.reduce((s, b) => s + b.reserved, 0).toLocaleString('vi-VN'), sub: 'Đã phân bổ cho BOM dự án', color: '#d97706' },
        { label: 'Khả dụng (Available)', value: rows.reduce((s, b) => s + (b.onHand - b.reserved), 0).toLocaleString('vi-VN'), sub: 'Sẵn sàng xuất / mượn', color: '#059669' },
        { label: 'Đang về (On-Order)', value: rows.reduce((s, b) => s + b.onOrder, 0).toLocaleString('vi-VN'), sub: 'PO nhà cung cấp đang giao', color: '#454CF2' },
      ]} />

      <div className="panel">
        <div className="table-wrap">
          <table className="erp-table">
            <thead><tr><th>SKU &amp; Vật tư</th><th>Kho / Bin 3D / Lô</th><th>ABC</th><th>Thực tế</th><th>Giữ chỗ</th><th>Khả dụng</th><th>Đang về</th><th>ROP</th><th></th></tr></thead>
            <tbody>
              {rows.map((b) => {
                const avail = b.onHand - b.reserved;
                const low = b.onHand <= b.rop;
                return (
                  <tr key={b.id}>
                    <td><div className="mono" style={{ fontWeight: 700 }}>{b.sku}</div><div style={{ fontSize: 12.5 }}>{b.name}</div></td>
                    <td><span className="badge badge-info">{whName(b.warehouseId)} • {b.binCode}</span><div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>{b.lotCode}{b.expiryDate ? ` • HSD ${b.expiryDate}` : ''}</div></td>
                    <td><Pill text={`Hạng ${b.abcClass}`} color={b.abcClass === 'A' ? '#dc2626' : b.abcClass === 'B' ? '#d97706' : '#64748b'} /></td>
                    <td style={{ fontWeight: 700 }}>{b.onHand} {b.unit}</td>
                    <td>{b.reserved}</td>
                    <td style={{ fontWeight: 700, color: '#059669' }}>{avail}</td>
                    <td>{b.onOrder}</td>
                    <td><span className="badge" style={{ background: low ? '#fef2f2' : '#f1f5f9', color: low ? '#dc2626' : '#475569' }}>{b.rop}{low ? ' ⚠' : ''}</span></td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setLedgerSku(b.sku)}><ScrollText size={12} /> Thẻ kho</button>{' '}
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setQrBalance(b)}><QrCode size={12} /> Tem QR</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Drawer Thẻ kho bất biến */}
      <Drawer open={!!ledgerSku} onClose={() => setLedgerSku(null)} width={760} title={ledgerSku ? `Thẻ kho bất biến • ${ledgerSku}` : ''}>
        {ledgerSku && (
          <>
            <SectionTitle>Phân bổ theo Kho / Bin 3D / Lô</SectionTitle>
            {skuAllocations.map((b) => (
              <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: 10, border: '1px solid var(--border-color)', borderRadius: 8 }}>
                <div>
                  <b>{whName(b.warehouseId)} • Bin {b.binCode}</b> <span className="mono" style={{ color: 'var(--text-muted)' }}>({b.lotCode})</span>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Thực tế: <b>{b.onHand}</b> • Giữ chỗ: {b.reserved} • Khả dụng: <b>{b.onHand - b.reserved}</b> ({fmtVnd(b.onHand * b.unitCost)})</div>
                </div>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onJumpTo3D(b.warehouseId, b.sku)}>
                  <MapPin size={13} /> Định vị trên 3D
                </button>
              </div>
            ))}

            <SectionTitle>Lịch sử biến động Thẻ kho ({skuLedger.length})</SectionTitle>
            <div className="table-wrap" style={{ border: '1px solid var(--border-color)', borderRadius: 8 }}>
              <table className="erp-table">
                <thead><tr><th>Thời gian / Phiếu</th><th>Nghiệp vụ</th><th>Kho / Bin</th><th>Tồn đầu → +/- → Tồn sau</th><th>Người thao tác</th></tr></thead>
                <tbody>
                  {skuLedger.map((lg) => (
                    <tr key={lg.id}>
                      <td><div className="mono" style={{ fontWeight: 700 }}>{lg.docCode}</div><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{lg.createdAt}</div></td>
                      <td><Pill text={TX_TYPE_LABEL[lg.txType]} color={lg.qtyDelta >= 0 ? '#059669' : '#454CF2'} /></td>
                      <td style={{ fontSize: 12 }}>{whName(lg.warehouseId)} • {lg.binCode}</td>
                      <td>{lg.qtyBefore} → <b style={{ color: lg.qtyDelta >= 0 ? '#059669' : '#dc2626' }}>{lg.qtyDelta >= 0 ? `+${lg.qtyDelta}` : lg.qtyDelta}</b> → <b>{lg.qtyAfter}</b></td>
                      <td style={{ fontSize: 12 }}>{lg.operatorName}<div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{lg.note}</div></td>
                    </tr>
                  ))}
                  {skuLedger.length === 0 && (
                    <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>Chưa có biến động Thẻ kho cho SKU này</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Drawer>

      {qrBalance && (
        <QrLabelModal
          balance={qrBalance}
          warehouse={db.warehouses.find((w) => w.id === qrBalance.warehouseId)}
          onClose={() => setQrBalance(null)}
        />
      )}
    </>
  );
}

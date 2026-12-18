'use client';
// 06. Mượn & Cấp bù vật tư (PMV-... + Cấp bù trừ nợ ghi Thẻ kho 2 đầu kho)
import React, { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Clock, Plus } from 'lucide-react';
import { copyJson, exportCsv } from '@/features/crm/exportUtils';
import { Field, KpiGrid, Modal, PageHeader, Pill, gridForm } from '@/features/crm/crmUi';
import { BORROW_STATUS_LABEL, type BorrowSlip, type BorrowStatus, type WmsDb } from './wms.types';
import { nextWmsCode, offsetBorrowSlip, wmsUid } from './wmsApiService';

const statusColor: Record<BorrowStatus, string> = {
  BORROWING: '#d97706',
  PARTIAL: '#454CF2',
  RETURNED: '#059669',
};

export default function WmsBorrow({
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
  const [createOpen, setCreateOpen] = useState(false);
  const [offsetSlip, setOffsetSlip] = useState<BorrowSlip | null>(null);
  const [offsetQty, setOffsetQty] = useState(1);
  const [offsetSourceWh, setOffsetSourceWh] = useState(db.warehouses[0]?.id ?? 'wh_main');

  // Create form
  const [fromWh, setFromWh] = useState('wh_main');
  const [toWh, setToWh] = useState('wh_cc1');
  const [sku, setSku] = useState('VT-MDF-17');
  const [qty, setQty] = useState(10);
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10));
  const [note, setNote] = useState('');

  const today = new Date().toISOString().slice(0, 10);
  const whName = (id: string) => db.warehouses.find((w) => w.id === id)?.code ?? id;

  const createBorrow = () => {
    if (fromWh === toWh) return toast('Kho cho mượn và kho mượn phải khác nhau', 'error');
    const item = db.balances.find((b) => b.sku === sku);
    const slip: BorrowSlip = {
      id: wmsUid('br'),
      code: nextWmsCode('PMV-2026', db.borrows.map((b) => b.code)),
      fromWarehouseId: fromWh,
      toWarehouseId: toWh,
      sku,
      itemName: item?.name ?? sku,
      unit: item?.unit ?? 'cái',
      borrowedQty: qty,
      returnedQty: 0,
      dueDate,
      status: 'BORROWING',
      operatorName,
      note: note.trim(),
      createdAt: today,
    };
    update((d) => ({ ...d, borrows: [slip, ...d.borrows] }));
    toast(`Đã tạo phiếu mượn ${slip.code}`);
    setCreateOpen(false);
  };

  const confirmOffset = () => {
    if (!offsetSlip) return;
    update((d) => offsetBorrowSlip(d, offsetSlip.id, offsetQty, offsetSourceWh, operatorName));
    toast(`Đã cấp bù ${offsetQty} ${offsetSlip.unit} cho ${offsetSlip.code} & ghi Thẻ kho 2 đầu`);
    setOffsetSlip(null);
  };

  const overdueCount = db.borrows.filter((b) => b.status !== 'RETURNED' && b.dueDate < today).length;

  return (
    <>
      <PageHeader
        icon={<ArrowLeftRight size={18} />}
        color="#d97706"
        title="06. Mượn & Cấp bù vật tư"
        subtitle="Lưu thông Kho Tổng → Kho Dự Án • Tổng hợp phiếu PMV • Cấp bù trừ nợ 2 đầu kho"
        onExportCsv={() => exportCsv('muon-cap-bu', db.borrows, [
          { header: 'Mã PMV', value: (b) => b.code }, { header: 'Từ kho', value: (b) => whName(b.fromWarehouseId) },
          { header: 'Đến kho', value: (b) => whName(b.toWarehouseId) }, { header: 'SKU', value: (b) => b.sku },
          { header: 'SL mượn', value: (b) => b.borrowedQty }, { header: 'Đã cấp bù', value: (b) => b.returnedQty },
          { header: 'Hạn cấp bù', value: (b) => b.dueDate }, { header: 'Trạng thái', value: (b) => BORROW_STATUS_LABEL[b.status] },
        ])}
        onCopyJson={async () => toast((await copyJson(db.borrows)) ? 'Đã copy JSON phiếu mượn' : 'Không copy được')}
        actions={<button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateOpen(true)}><Plus size={14} /> Tạo phiếu mượn</button>}
      />

      <KpiGrid items={[
        { label: 'Tổng phiếu mượn', value: String(db.borrows.length), sub: 'Lưu thông nội bộ giữa các kho', icon: <ArrowLeftRight size={16} /> },
        { label: 'Đang mượn / Cấp bù 1 phần', value: String(db.borrows.filter((b) => b.status !== 'RETURNED').length), sub: 'Cần theo dõi hoàn trả', color: '#454CF2' },
        { label: 'Quá hạn cấp bù', value: String(overdueCount), sub: 'Cảnh báo đỏ ưu tiên', color: '#dc2626', icon: <Clock size={16} /> },
        { label: 'Đã hoàn trả đủ', value: String(db.borrows.filter((b) => b.status === 'RETURNED').length), sub: 'Đã tất toán công nợ kho', color: '#059669', icon: <CheckCircle2 size={16} /> },
      ]} />

      <div className="panel">
        <div className="table-wrap">
          <table className="erp-table">
            <thead><tr><th>Mã PMV</th><th>Kho cho mượn → Kho mượn</th><th>Vật tư</th><th>Đã mượn</th><th>Đã cấp bù</th><th>Còn nợ</th><th>Hạn cấp bù</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {db.borrows.map((b) => {
                const remain = b.borrowedQty - b.returnedQty;
                const isOverdue = b.status !== 'RETURNED' && b.dueDate < today;
                return (
                  <tr key={b.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{b.code}</td>
                    <td>{whName(b.fromWarehouseId)} → <b>{whName(b.toWarehouseId)}</b></td>
                    <td><b>{b.sku}</b> • {b.itemName}</td>
                    <td>{b.borrowedQty} {b.unit}</td>
                    <td style={{ color: '#059669', fontWeight: 600 }}>{b.returnedQty}</td>
                    <td style={{ color: remain > 0 ? '#dc2626' : '#059669', fontWeight: 700 }}>{remain}</td>
                    <td><span className="badge" style={{ background: isOverdue ? '#fef2f2' : '#f1f5f9', color: isOverdue ? '#dc2626' : '#475569' }}>{b.dueDate}{isOverdue ? ' • Quá hạn' : ''}</span></td>
                    <td><Pill text={BORROW_STATUS_LABEL[b.status]} color={statusColor[b.status]} /></td>
                    <td>
                      {remain > 0 && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setOffsetSlip(b);
                            setOffsetQty(remain);
                            setOffsetSourceWh(b.toWarehouseId);
                          }}
                        >
                          Cấp bù trừ nợ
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

      {/* Modal Tạo phiếu mượn */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Tạo phiếu mượn vật tư (PMV)" footer={<><button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Hủy</button><button type="button" className="btn btn-primary" onClick={createBorrow}>Tạo phiếu mượn</button></>}>
        <div style={gridForm}>
          <Field label="Kho cho mượn"><select className="select" value={fromWh} onChange={(e) => setFromWh(e.target.value)}>{db.warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} • {w.name}</option>)}</select></Field>
          <Field label="Kho mượn"><select className="select" value={toWh} onChange={(e) => setToWh(e.target.value)}>{db.warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} • {w.name}</option>)}</select></Field>
          <Field label="Vật tư" span><select className="select" value={sku} onChange={(e) => setSku(e.target.value)}>{db.balances.map((b) => <option key={b.id} value={b.sku}>{b.sku} • {b.name}</option>)}</select></Field>
          <Field label="Số lượng mượn"><input className="input" type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} /></Field>
          <Field label="Hạn dự kiến cấp bù"><input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
          <Field label="Ghi chú" span><input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        </div>
      </Modal>

      {/* Modal Cấp bù trừ nợ */}
      <Modal open={!!offsetSlip} onClose={() => setOffsetSlip(null)} title={offsetSlip ? `Cấp bù trừ nợ • ${offsetSlip.code}` : ''} footer={<><button type="button" className="btn btn-secondary" onClick={() => setOffsetSlip(null)}>Hủy</button><button type="button" className="btn btn-primary" onClick={confirmOffset}>Xác nhận cấp bù &amp; Ghi Thẻ kho</button></>}>
        {offsetSlip && (
          <div style={gridForm}>
            <Field label="Vật tư" span><input className="input" value={`${offsetSlip.sku} • ${offsetSlip.itemName}`} readOnly /></Field>
            <Field label="Nguồn cấp bù"><select className="select" value={offsetSourceWh} onChange={(e) => setOffsetSourceWh(e.target.value)}>{db.warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} • {w.name}</option>)}</select></Field>
            <Field label={`SL hoàn trả (còn nợ ${offsetSlip.borrowedQty - offsetSlip.returnedQty} ${offsetSlip.unit})`}>
              <input className="input" type="number" min={1} max={offsetSlip.borrowedQty - offsetSlip.returnedQty} value={offsetQty} onChange={(e) => setOffsetQty(Number(e.target.value))} />
            </Field>
          </div>
        )}
      </Modal>
    </>
  );
}

'use client';
// 05. Xuất kho, BOM & Hoàn trả (4 tabs + Mẫu 02-VT)
import React, { useState } from 'react';
import { ArrowLeftRight, Layers, PackageMinus, Plus, Printer, Undo2 } from 'lucide-react';
import { copyJson, exportCsv, fmtVnd } from '@/features/crm/exportUtils';
import { Field, KpiGrid, Modal, PageHeader, Pill, gridForm } from '@/features/crm/crmUi';
import {
  RETURN_CONDITION_LABEL,
  type MaterialReturn,
  type OutboundDoc,
  type ReturnCondition,
  type WmsDb,
} from './wms.types';
import { createOutboundAndDeduct, nextWmsCode, recordMaterialReturn, wmsUid } from './wmsApiService';
import { OutboundPrintModal } from './printTemplates';

type OutTab = 'bom' | 'pxk' | 'transfers' | 'returns';

export default function WmsOutbound({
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
  const [tab, setTab] = useState<OutTab>('bom');
  const [createOpen, setCreateOpen] = useState(false);
  const [retOpen, setRetOpen] = useState(false);
  const [printDoc, setPrintDoc] = useState<OutboundDoc | null>(null);

  // PXK form state
  const [whId, setWhId] = useState(db.warehouses[0]?.id ?? 'wh_main');
  const [projectCode, setProjectCode] = useState('CC1-26MTL');
  const [bomCode, setBomCode] = useState('BOM-CC1-01');
  const [receiveDept, setReceiveDept] = useState('Tổ CNC & Lắp ráp Xưởng 1');
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [reason, setReason] = useState('Xuất vật tư sản xuất theo BOM');
  const [note, setNote] = useState('');
  const [pickSku, setPickSku] = useState(db.balances[0]?.sku ?? 'VT-MDF-17');
  const [pickQty, setPickQty] = useState(10);

  // Return form state
  const [retDept, setRetDept] = useState('Tổ Mộc Xưởng 1');
  const [retWhId, setRetWhId] = useState(db.warehouses[0]?.id ?? 'wh_main');
  const [retProject, setRetProject] = useState('CC1-26MTL');
  const [retSku, setRetSku] = useState('VT-MDF-17');
  const [retQty, setRetQty] = useState(2);
  const [retCond, setRetCond] = useState<ReturnCondition>('FULL_SHEET');
  const [retBin, setRetBin] = useState('MDF-01');

  const whName = (id: string) => db.warehouses.find((w) => w.id === id)?.code ?? id;

  const submitOutbound = () => {
    if (!receiveDept.trim() || !receiverName.trim()) {
      return toast('Vui lòng nhập Bộ phận nhận hàng và Người nhận hàng', 'error');
    }
    const bal = db.balances.find((b) => b.sku === pickSku && b.warehouseId === whId) ?? db.balances.find((b) => b.sku === pickSku);
    if (!bal) return toast('Không tìm thấy SKU trong kho', 'error');
    if (pickQty <= 0) return toast('Số lượng xuất phải > 0', 'error');

    const doc: OutboundDoc = {
      id: wmsUid('out'),
      code: nextWmsCode('PXK-2026', db.outbounds.map((o) => o.code)),
      warehouseId: whId,
      projectCode: projectCode.trim(),
      bomCode: bomCode.trim(),
      receiveDept: receiveDept.trim(),
      receiverName: receiverName.trim(),
      receiverPhone: receiverPhone.trim(),
      vehiclePlate: vehiclePlate.trim(),
      reason: reason.trim(),
      note: note.trim(),
      operatorName,
      createdAt: new Date().toISOString().slice(0, 10),
      lines: [{ id: wmsUid('ol'), sku: bal.sku, name: bal.name, unit: bal.unit, qty: pickQty, unitCost: bal.unitCost, binCode: bal.binCode, lotCode: bal.lotCode }],
    };
    update((d) => createOutboundAndDeduct(d, doc));
    toast(`Đã lập ${doc.code} & trừ tồn Thẻ kho`);
    setCreateOpen(false);
  };

  const submitReturn = () => {
    const bal = db.balances.find((b) => b.sku === retSku);
    const ret: MaterialReturn = {
      id: wmsUid('rt'),
      code: nextWmsCode('HTV-2026', db.returns.map((r) => r.code)),
      fromDept: retDept,
      toWarehouseId: retWhId,
      projectCode: retProject,
      sku: retSku,
      itemName: bal?.name ?? retSku,
      unit: bal?.unit ?? 'tấm',
      qty: retQty,
      condition: retCond,
      binCode: retBin,
      operatorName,
      note: 'Hoàn trả vật tư thừa từ xưởng',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    update((d) => recordMaterialReturn(d, ret));
    toast(`Đã ghi nhận hoàn trả ${ret.code} vào ${whName(retWhId)}`);
    setRetOpen(false);
  };

  return (
    <>
      <PageHeader
        icon={<PackageMinus size={18} />}
        color="#454CF2"
        title="05. Xuất kho, BOM & Hoàn trả"
        subtitle="Lệnh xuất theo BOM • Phiếu xuất kho (Mẫu 02-VT) • Chuyển Kho tổng → DA • Hoàn trả xưởng"
        filters={
          <div style={{ display: 'inline-flex', border: '1px solid var(--border-color)', borderRadius: 8, overflow: 'hidden' }}>
            {([
              { k: 'bom', l: 'Xuất theo BOM' },
              { k: 'pxk', l: 'Phiếu xuất kho (PXK)' },
              { k: 'transfers', l: 'Lịch sử Kho tổng → DA' },
              { k: 'returns', l: 'Hoàn trả xưởng' },
            ] as { k: OutTab; l: string }[]).map((t) => (
              <button key={t.k} type="button" className="btn btn-sm" style={{ borderRadius: 0, background: tab === t.k ? '#454CF2' : '#fff', color: tab === t.k ? '#fff' : 'var(--text-secondary)' }} onClick={() => setTab(t.k)}>
                {t.l}
              </button>
            ))}
          </div>
        }
        onExportCsv={() => exportCsv('phieu-xuat-kho', db.outbounds, [
          { header: 'Mã PXK', value: (o) => o.code }, { header: 'Kho xuất', value: (o) => whName(o.warehouseId) },
          { header: 'Dự án / BOM', value: (o) => `${o.projectCode} / ${o.bomCode}` }, { header: 'Bộ phận nhận', value: (o) => o.receiveDept },
          { header: 'Người nhận', value: (o) => o.receiverName }, { header: 'Ngày', value: (o) => o.createdAt },
        ])}
        onCopyJson={async () => toast((await copyJson({ bomIssues: db.bomIssues, outbounds: db.outbounds })) ? 'Đã copy JSON xuất kho' : 'Không copy được')}
        actions={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRetOpen(true)}><Undo2 size={14} /> Hoàn trả xưởng</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateOpen(true)}><Plus size={14} /> Lập PXK (02-VT)</button>
          </>
        }
      />

      <KpiGrid
        items={[
          { label: 'Lệnh BOM đang theo', value: String(db.bomIssues.length), sub: 'Đồng bộ từ BOQ / Dự án', icon: <Layers size={16} /> },
          { label: 'Phiếu xuất kho (PXK)', value: String(db.outbounds.length), sub: `Người lập: ${operatorName}`, color: '#454CF2' },
          { label: 'Chuyển Kho tổng → DA', value: String(db.transfers.length), sub: 'Điều chuyển công trình', color: '#0ea5e9', icon: <ArrowLeftRight size={16} /> },
          { label: 'Phiếu hoàn trả xưởng', value: String(db.returns.length), sub: 'Nguyên tấm, offcut, phụ kiện', color: '#059669', icon: <Undo2 size={16} /> },
        ]}
      />

      {tab === 'bom' && (
        <div className="panel">
          <div className="table-wrap">
            <table className="erp-table">
              <thead><tr><th>Mã BOM / Dự án</th><th>Vật tư</th><th>Kho cấp</th><th style={{ minWidth: 220 }}>Định mức / Đã cấp / Tiêu hao</th><th>Trạng thái</th><th></th></tr></thead>
              <tbody>
                {db.bomIssues.map((bm) => {
                  const pct = Math.min(100, Math.round((bm.issuedQty / Math.max(bm.quotaQty, 1)) * 100));
                  return (
                    <tr key={bm.id}>
                      <td><div className="mono" style={{ fontWeight: 700 }}>{bm.bomCode}</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{bm.projectName}</div></td>
                      <td><b>{bm.sku}</b> • {bm.itemName}</td>
                      <td><span className="badge badge-info">{whName(bm.warehouseId)}</span></td>
                      <td>
                        <div style={{ height: 8, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? '#059669' : '#454CF2' }} />
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 3 }}>
                          Định mức: <b>{bm.quotaQty}</b> • Đã cấp: <b>{bm.issuedQty}</b> • Tiêu hao: <b>{bm.consumedQty}</b> {bm.unit}
                        </div>
                      </td>
                      <td><Pill text={bm.status === 'DONE' ? 'Đủ định mức' : 'Đang cấp'} color={bm.status === 'DONE' ? '#059669' : '#d97706'} /></td>
                      <td><button type="button" className="btn btn-secondary btn-sm" onClick={() => { setProjectCode(bm.projectCode); setBomCode(bm.bomCode); setPickSku(bm.sku); setCreateOpen(true); }}>Xuất tiếp</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'pxk' && (
        <div className="panel">
          <div className="table-wrap">
            <table className="erp-table">
              <thead><tr><th>Mã PXK</th><th>Kho xuất</th><th>Dự án / BOM</th><th>Bộ phận &amp; Người nhận</th><th>Giá trị</th><th>Người lập</th><th></th></tr></thead>
              <tbody>
                {db.outbounds.map((o) => (
                  <tr key={o.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{o.code}</td>
                    <td><span className="badge badge-info">{whName(o.warehouseId)}</span></td>
                    <td><div className="mono">{o.projectCode}</div><div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{o.bomCode}</div></td>
                    <td><div style={{ fontWeight: 600 }}>{o.receiveDept}</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{o.receiverName} • {o.vehiclePlate || '—'}</div></td>
                    <td style={{ fontWeight: 700 }}>{fmtVnd(o.lines.reduce((s, l) => s + l.qty * l.unitCost, 0))}</td>
                    <td style={{ fontSize: 12 }}>{o.operatorName}</td>
                    <td><button type="button" className="btn btn-secondary btn-sm" onClick={() => setPrintDoc(o)}><Printer size={13} /> In phiếu</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'transfers' && (
        <div className="panel">
          <div className="table-wrap">
            <table className="erp-table">
              <thead><tr><th>Mã chuyển</th><th>Kho xuất → Kho nhận</th><th>Vật tư</th><th>Số lượng</th><th>Bộ phận / Người nhận</th><th></th></tr></thead>
              <tbody>
                {db.transfers.map((tr) => (
                  <tr key={tr.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{tr.code}</td>
                    <td>{whName(tr.fromWarehouseId)} → <b>{whName(tr.toWarehouseId)}</b></td>
                    <td><b>{tr.sku}</b> • {tr.itemName}</td>
                    <td style={{ fontWeight: 700 }}>{tr.qty} {tr.unit}</td>
                    <td>{tr.receiveDept} • {tr.receiverName}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          setPrintDoc({
                            id: tr.id, code: tr.code, warehouseId: tr.fromWarehouseId, projectCode: tr.projectCode, bomCode: '',
                            receiveDept: tr.receiveDept, receiverName: tr.receiverName, receiverPhone: '', vehiclePlate: '',
                            reason: `Điều chuyển từ ${whName(tr.fromWarehouseId)} sang ${whName(tr.toWarehouseId)}`,
                            note: '', operatorName: tr.operatorName, createdAt: tr.createdAt,
                            lines: [{ id: tr.id, sku: tr.sku, name: tr.itemName, unit: tr.unit, qty: tr.qty, unitCost: tr.unitCost, binCode: 'MDF-01', lotCode: 'LOT-DC' }],
                          })
                        }
                      >
                        <Printer size={13} /> In phiếu
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'returns' && (
        <div className="panel">
          <div className="table-wrap">
            <table className="erp-table">
              <thead><tr><th>Mã hoàn trả</th><th>Từ bộ phận</th><th>Nhập lại kho</th><th>Vật tư</th><th>SL</th><th>Tình trạng</th><th>Người lập</th></tr></thead>
              <tbody>
                {db.returns.map((r) => (
                  <tr key={r.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{r.code}</td>
                    <td>{r.fromDept} ({r.projectCode})</td>
                    <td><span className="badge badge-info">{whName(r.toWarehouseId)} • {r.binCode}</span></td>
                    <td><b>{r.sku}</b> • {r.itemName}</td>
                    <td style={{ fontWeight: 700, color: '#059669' }}>+{r.qty} {r.unit}</td>
                    <td><Pill text={RETURN_CONDITION_LABEL[r.condition]} color="#059669" /></td>
                    <td style={{ fontSize: 12 }}>{r.operatorName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Lập PXK 02-VT */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} width={760} title="Lập Phiếu xuất kho (Mẫu 02-VT)" footer={<><button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Hủy</button><button type="button" className="btn btn-primary" onClick={submitOutbound}>Xuất kho &amp; Ghi Thẻ kho</button></>}>
        <div style={gridForm}>
          <Field label="Kho xuất"><select className="select" value={whId} onChange={(e) => setWhId(e.target.value)}>{db.warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} • {w.name}</option>)}</select></Field>
          <Field label="Mã Dự án"><input className="input" value={projectCode} onChange={(e) => setProjectCode(e.target.value)} /></Field>
          <Field label="Mã BOM"><input className="input" value={bomCode} onChange={(e) => setBomCode(e.target.value)} /></Field>
          <Field label="Bộ phận nhận hàng *"><input className="input" value={receiveDept} onChange={(e) => setReceiveDept(e.target.value)} /></Field>
          <Field label="Người nhận hàng *"><input className="input" value={receiverName} onChange={(e) => setReceiverName(e.target.value)} /></Field>
          <Field label="SĐT người nhận"><input className="input" value={receiverPhone} onChange={(e) => setReceiverPhone(e.target.value)} /></Field>
          <Field label="Phương tiện / Biển số xe"><input className="input" value={vehiclePlate} onChange={(e) => setVehiclePlate(e.target.value)} /></Field>
          <Field label="Vật tư xuất"><select className="select" value={pickSku} onChange={(e) => setPickSku(e.target.value)}>{db.balances.map((b) => <option key={b.id} value={b.sku}>{b.sku} • {b.name} (Tồn {b.onHand})</option>)}</select></Field>
          <Field label="Số lượng xuất"><input className="input" type="number" min={1} value={pickQty} onChange={(e) => setPickQty(Number(e.target.value))} /></Field>
          <Field label="Lý do xuất" span><input className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <Field label="Ghi chú" span><input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        </div>
      </Modal>

      {/* Modal Hoàn trả */}
      <Modal open={retOpen} onClose={() => setRetOpen(false)} width={640} title="Hoàn trả vật tư thừa từ xưởng" footer={<><button type="button" className="btn btn-secondary" onClick={() => setRetOpen(false)}>Hủy</button><button type="button" className="btn btn-primary" onClick={submitReturn}>Xác nhận hoàn trả</button></>}>
        <div style={gridForm}>
          <Field label="Bộ phận trả"><input className="input" value={retDept} onChange={(e) => setRetDept(e.target.value)} /></Field>
          <Field label="Nhập lại vào kho"><select className="select" value={retWhId} onChange={(e) => setRetWhId(e.target.value)}>{db.warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} • {w.name}</option>)}</select></Field>
          <Field label="Mã dự án"><input className="input" value={retProject} onChange={(e) => setRetProject(e.target.value)} /></Field>
          <Field label="Vật tư"><select className="select" value={retSku} onChange={(e) => setRetSku(e.target.value)}>{db.balances.map((b) => <option key={b.id} value={b.sku}>{b.sku} • {b.name}</option>)}</select></Field>
          <Field label="Số lượng"><input className="input" type="number" min={1} value={retQty} onChange={(e) => setRetQty(Number(e.target.value))} /></Field>
          <Field label="Tình trạng"><select className="select" value={retCond} onChange={(e) => setRetCond(e.target.value as ReturnCondition)}>{Object.entries(RETURN_CONDITION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Bin 3D cất giữ"><input className="input" value={retBin} onChange={(e) => setRetBin(e.target.value)} /></Field>
        </div>
      </Modal>

      {printDoc && (
        <OutboundPrintModal
          doc={printDoc}
          warehouse={db.warehouses.find((w) => w.id === printDoc.warehouseId)}
          onClose={() => setPrintDoc(null)}
        />
      )}
    </>
  );
}

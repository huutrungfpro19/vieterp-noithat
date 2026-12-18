'use client';
// 04. Nhập kho, OCR & Kiểm KCS
import React, { useMemo, useState } from 'react';
import { Camera, CheckCircle2, ClipboardCheck, PackagePlus, Plus, Printer, ScanLine, Trash2 } from 'lucide-react';
import { copyJson, exportCsv, fmtTr, fmtVnd } from '@/features/crm/exportUtils';
import { Field, KpiGrid, Modal, PageHeader, Pill, SectionTitle, gridForm } from '@/features/crm/crmUi';
import { uploadHeavyFile } from '@/lib/fileStorageService';
import {
  INBOUND_STATUS_LABEL,
  type InboundDoc,
  type InboundLine,
  type InboundStatus,
  type WmsDb,
} from './wms.types';
import { nextWmsCode, putawayInboundDoc, wmsUid } from './wmsApiService';
import { InboundPrintModal } from './printTemplates';

const statusColor: Record<InboundStatus, string> = {
  WAIT_QC: '#d97706',
  WAIT_PUTAWAY: '#454CF2',
  COMPLETED: '#059669',
};

export default function WmsInbound({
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
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'ALL' | InboundStatus>('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [qcDocId, setQcDocId] = useState<string | null>(null);
  const [printDoc, setPrintDoc] = useState<InboundDoc | null>(null);

  // Create form state
  const [whId, setWhId] = useState(db.warehouses[0]?.id ?? 'wh_main');
  const [supId, setSupId] = useState(db.suppliers[0]?.id ?? 'sup_1');
  const [delivererName, setDelivererName] = useState('');
  const [delivererPhone, setDelivererPhone] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [skipQc, setSkipQc] = useState(false);
  const [note, setNote] = useState('');
  const [ocrUrl, setOcrUrl] = useState('');
  const [lines, setLines] = useState<InboundLine[]>([
    { id: wmsUid('il'), sku: 'VT-MDF-17', name: 'Ván MDF CARB P2 chống ẩm 17mm', unit: 'tấm', docQty: 60, actualQty: 60, passedQty: 60, failedQty: 0, unitPrice: 395_000, lotCode: 'LOT-NEW-01', targetBin: 'MDF-01' },
  ]);

  const sup = db.suppliers.find((s) => s.id === supId);
  const whName = (id: string) => db.warehouses.find((w) => w.id === id)?.code ?? id;

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.inbounds.filter(
      (i) =>
        (status === 'ALL' || i.status === status) &&
        (!s || `${i.code} ${i.supplierName} ${i.invoiceNo}`.toLowerCase().includes(s)),
    );
  }, [db.inbounds, q, status]);

  const handleOcrFile = async (file?: File) => {
    if (!file) return;
    try {
      const meta = await uploadHeavyFile(file, {
        module: 'wms',
        entityType: 'inbound_ocr',
        entityId: invoiceNo || 'draft',
        folder: 'WMS_OCR',
        uploadedBy: operatorName,
      });
      setOcrUrl(meta.viewUrl || meta.fileUrl);
      // Simulated OCR extraction from supplier invoice photo
      setInvoiceNo(`HDĐT-${Math.floor(100000 + Math.random() * 899999)}`);
      setLines([
        { id: wmsUid('il'), sku: 'VT-MDF-17', name: 'Ván MDF CARB P2 chống ẩm 17mm', unit: 'tấm', docQty: 100, actualQty: 100, passedQty: 100, failedQty: 0, unitPrice: 395_000, lotCode: `LOT-OCR-${new Date().toISOString().slice(5, 10).replace('-', '')}`, targetBin: 'MDF-01' },
        { id: wmsUid('il'), sku: 'VT-CHI-01', name: 'Chỉ dán cạnh PVC 1mm đồng màu', unit: 'cuộn', docQty: 20, actualQty: 20, passedQty: 20, failedQty: 0, unitPrice: 280_000, lotCode: 'LOT-OCR-PVC', targetBin: 'A1-01' },
      ]);
      toast(`Đã tải ảnh chứng từ (${meta.storageProvider === 'gdrive' ? 'Google Drive' : 'Hệ thống'}) & bóc tách OCR 2 dòng vật tư`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi tải ảnh OCR', 'error');
    }
  };

  const saveInbound = () => {
    if (!sup || lines.length === 0) return toast('Chọn nhà cung cấp và ít nhất 1 dòng vật tư', 'error');
    const code = nextWmsCode('PNK-2026', db.inbounds.map((i) => i.code));
    const id = wmsUid('in');
    const doc: InboundDoc = {
      id,
      code,
      warehouseId: whId,
      supplierId: sup.id,
      supplierName: sup.name,
      supplierTaxCode: sup.taxCode,
      supplierAddress: sup.address,
      delivererName: delivererName.trim(),
      delivererPhone: delivererPhone.trim(),
      vehiclePlate: vehiclePlate.trim(),
      invoiceNo: invoiceNo.trim(),
      invoiceDate,
      ocrImageUrl: ocrUrl || undefined,
      skipQc,
      status: skipQc ? 'WAIT_PUTAWAY' : 'WAIT_QC',
      vatPct: 8,
      operatorName,
      note: note.trim(),
      lines,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    update((d) => {
      const next = { ...d, inbounds: [doc, ...d.inbounds] };
      return skipQc ? putawayInboundDoc(next, id, operatorName) : next;
    });
    toast(skipQc ? `Đã tạo ${code} & Putaway thẳng (hàng khẩn)` : `Đã lập ${code} (Chờ kiểm KCS)`);
    setCreateOpen(false);
  };

  const qcDoc = db.inbounds.find((i) => i.id === qcDocId) ?? null;
  const whBins = (wId: string) => db.zones3d.filter((z) => z.warehouseId === wId);

  return (
    <>
      <PageHeader
        icon={<PackagePlus size={18} />}
        color="#059669"
        title="04. Nhập kho, OCR & Kiểm KCS"
        subtitle="Chờ KCS (WAIT_QC) → Chờ Putaway (WAIT_PUTAWAY) → Hoàn tất (COMPLETED)"
        search={q}
        onSearch={setQ}
        filters={
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="ALL">Tất cả trạng thái</option>
            {Object.entries(INBOUND_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        }
        onExportCsv={() =>
          exportCsv('phieu-nhap-kho', rows, [
            { header: 'Mã PNK', value: (i) => i.code },
            { header: 'Kho', value: (i) => whName(i.warehouseId) },
            { header: 'Nhà cung cấp', value: (i) => i.supplierName },
            { header: 'MST', value: (i) => i.supplierTaxCode },
            { header: 'Số HĐĐT', value: (i) => i.invoiceNo },
            { header: 'Trạng thái', value: (i) => INBOUND_STATUS_LABEL[i.status] },
            { header: 'Người lập', value: (i) => i.operatorName },
          ])
        }
        onCopyJson={async () => toast((await copyJson(rows)) ? 'Đã copy JSON phiếu nhập' : 'Không copy được')}
        actions={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateOpen(true)}>
            <Plus size={14} /> Lập phiếu nhập &amp; OCR
          </button>
        }
      />

      <KpiGrid
        items={[
          { label: 'Tổng phiếu nhập', value: String(db.inbounds.length), sub: `Người thao tác: ${operatorName}`, icon: <PackagePlus size={16} /> },
          { label: 'Chờ kiểm KCS', value: String(db.inbounds.filter((i) => i.status === 'WAIT_QC').length), sub: 'Cần tách Đạt / Lỗi', color: '#d97706' },
          { label: 'Chờ Putaway Bin 3D', value: String(db.inbounds.filter((i) => i.status === 'WAIT_PUTAWAY').length), sub: 'Sẵn sàng cộng tồn kho', color: '#454CF2' },
          { label: 'Tổng giá trị nhập', value: fmtTr(db.inbounds.reduce((s, i) => s + i.lines.reduce((a, l) => a + l.passedQty * l.unitPrice, 0), 0)), sub: 'Chưa bao gồm VAT 8%', color: '#059669' },
        ]}
      />

      <div className="panel">
        <div className="table-wrap">
          <table className="erp-table">
            <thead><tr><th>Mã PNK</th><th>Kho</th><th>Nhà cung cấp / HĐĐT</th><th>Giao hàng &amp; Xe</th><th>Giá trị</th><th>Trạng thái</th><th>Người lập</th><th></th></tr></thead>
            <tbody>
              {rows.map((i) => {
                const val = i.lines.reduce((s, l) => s + l.passedQty * l.unitPrice, 0);
                return (
                  <tr key={i.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{i.code}</td>
                    <td><span className="badge badge-info">{whName(i.warehouseId)}</span></td>
                    <td><div style={{ fontWeight: 600 }}>{i.supplierName}</div><div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>MST {i.supplierTaxCode} • HĐ {i.invoiceNo || '—'}</div></td>
                    <td style={{ fontSize: 12 }}>{i.delivererName || '—'}<div style={{ color: 'var(--text-muted)' }}>{i.vehiclePlate || '—'}</div></td>
                    <td style={{ fontWeight: 700 }}>{fmtVnd(val)}</td>
                    <td><Pill text={INBOUND_STATUS_LABEL[i.status]} color={statusColor[i.status]} /></td>
                    <td style={{ fontSize: 12 }}>{i.operatorName}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {i.status === 'WAIT_QC' && (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setQcDocId(i.id)}>
                          <ClipboardCheck size={13} /> Kiểm KCS
                        </button>
                      )}{' '}
                      {i.status === 'WAIT_PUTAWAY' && (
                        <button type="button" className="btn btn-teal btn-sm" onClick={() => { update((d) => putawayInboundDoc(d, i.id, operatorName)); toast(`Đã Putaway ${i.code} & cộng tồn Thẻ kho`); }}>
                          <CheckCircle2 size={13} /> Putaway &amp; Cộng tồn
                        </button>
                      )}{' '}
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPrintDoc(i)}>
                        <Printer size={13} /> In phiếu
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Lập phiếu nhập & OCR */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        width={880}
        title="Lập phiếu nhập kho & Quét ảnh chứng từ (OCR)"
        footer={<><button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Hủy</button><button type="button" className="btn btn-primary" onClick={saveInbound}>Lưu phiếu nhập</button></>}
      >
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', padding: 12, borderRadius: 10, background: '#eef2ff', border: '1px dashed #454CF2' }}>
          <ScanLine size={18} color="#454CF2" />
          <div style={{ flex: 1, fontSize: 12.5 }}>
            <b>Quét OCR chứng từ / Hóa đơn NCC:</b> Tải hoặc chụp ảnh hóa đơn — tự đẩy ảnh lên Google Drive và bóc tách dòng vật tư.
          </div>
          <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
            <Camera size={13} /> Chụp / Tải ảnh OCR
            <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void handleOcrFile(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>

        <SectionTitle>Nhà cung cấp &amp; chứng từ</SectionTitle>
        <div style={gridForm}>
          <Field label="Kho nhập"><select className="select" value={whId} onChange={(e) => setWhId(e.target.value)}>{db.warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} • {w.name}</option>)}</select></Field>
          <Field label="Nhà cung cấp"><select className="select" value={supId} onChange={(e) => setSupId(e.target.value)}>{db.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="MST (tự điền)"><input className="input" value={sup?.taxCode ?? ''} readOnly /></Field>
          <Field label="Địa chỉ NCC (tự điền)" span><input className="input" value={sup?.address ?? ''} readOnly /></Field>
          <Field label="Người giao hàng"><input className="input" value={delivererName} onChange={(e) => setDelivererName(e.target.value)} /></Field>
          <Field label="SĐT người giao"><input className="input" value={delivererPhone} onChange={(e) => setDelivererPhone(e.target.value)} /></Field>
          <Field label="Biển số xe"><input className="input" placeholder="VD: 51C-884.21" value={vehiclePlate} onChange={(e) => setVehiclePlate(e.target.value)} /></Field>
          <Field label="Số HĐĐT"><input className="input" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} /></Field>
          <Field label="Ngày hóa đơn"><input className="input" type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} /></Field>
          <Field label="Ghi chú"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
          <input type="checkbox" checked={skipQc} onChange={(e) => setSkipQc(e.target.checked)} /> Bỏ qua kiểm KCS (hàng khẩn công trình — Putaway &amp; cộng tồn ngay)
        </label>

        <SectionTitle>Chi tiết vật tư nhập</SectionTitle>
        <div className="table-wrap" style={{ border: '1px solid var(--border-color)', borderRadius: 8 }}>
          <table className="erp-table">
            <thead><tr><th>SKU</th><th>Tên vật tư</th><th>SL chứng từ</th><th>Đơn giá</th><th>Mã lô</th><th>Bin 3D</th><th></th></tr></thead>
            <tbody>
              {lines.map((l, idx) => (
                <tr key={l.id}>
                  <td><input className="input" style={{ width: 105 }} value={l.sku} onChange={(e) => setLines((p) => p.map((x, i) => (i === idx ? { ...x, sku: e.target.value } : x)))} /></td>
                  <td><input className="input" style={{ minWidth: 180 }} value={l.name} onChange={(e) => setLines((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} /></td>
                  <td><input className="input" style={{ width: 75 }} type="number" min={1} value={l.docQty} onChange={(e) => { const v = Number(e.target.value); setLines((p) => p.map((x, i) => (i === idx ? { ...x, docQty: v, actualQty: v, passedQty: v } : x))); }} /></td>
                  <td><input className="input" style={{ width: 110 }} type="number" min={0} value={l.unitPrice} onChange={(e) => setLines((p) => p.map((x, i) => (i === idx ? { ...x, unitPrice: Number(e.target.value) } : x)))} /></td>
                  <td><input className="input" style={{ width: 105 }} value={l.lotCode} onChange={(e) => setLines((p) => p.map((x, i) => (i === idx ? { ...x, lotCode: e.target.value } : x)))} /></td>
                  <td>
                    <select className="select" style={{ width: 100 }} value={l.targetBin} onChange={(e) => setLines((p) => p.map((x, i) => (i === idx ? { ...x, targetBin: e.target.value } : x)))}>
                      {whBins(whId).map((z) => <option key={z.id} value={z.binCode}>{z.binCode}</option>)}
                    </select>
                  </td>
                  <td><button type="button" className="btn btn-secondary btn-sm" style={{ color: '#dc2626' }} onClick={() => setLines((p) => p.filter((_, i) => i !== idx))}><Trash2 size={12} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setLines((p) => [...p, { id: wmsUid('il'), sku: 'PK-BL-HF', name: 'Bản lề giảm chấn Hafele Metallamat', unit: 'cái', docQty: 100, actualQty: 100, passedQty: 100, failedQty: 0, unitPrice: 48_000, lotCode: 'LOT-NEW', targetBin: whBins(whId)[0]?.binCode ?? 'A1-01' }])}>
          <Plus size={13} /> Thêm dòng vật tư
        </button>
      </Modal>

      {/* Modal Kiểm KCS */}
      <Modal
        open={!!qcDoc}
        onClose={() => setQcDocId(null)}
        width={760}
        title={qcDoc ? `Kiểm KCS (QC) • ${qcDoc.code}` : ''}
        footer={qcDoc && <>
          <button type="button" className="btn btn-secondary" onClick={() => setQcDocId(null)}>Đóng</button>
          <button type="button" className="btn btn-primary" onClick={() => {
            update((d) => ({ ...d, inbounds: d.inbounds.map((i) => (i.id === qcDoc.id ? { ...i, status: 'WAIT_PUTAWAY' } : i)) }));
            toast(`Đã chốt KCS ${qcDoc.code} — Chuyển sang Chờ Putaway`);
            setQcDocId(null);
          }}>Xác nhận Đạt KCS → Chờ Putaway</button>
        </>}
      >
        {qcDoc && (
          <div className="table-wrap">
            <table className="erp-table">
              <thead><tr><th>Vật tư</th><th>SL chứng từ</th><th>SL Đạt</th><th>SL Lỗi / Trả NCC</th><th>Bin 3D dự kiến</th></tr></thead>
              <tbody>
                {qcDoc.lines.map((l) => (
                  <tr key={l.id}>
                    <td><b>{l.sku}</b><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{l.name}</div></td>
                    <td>{l.docQty} {l.unit}</td>
                    <td>
                      <input className="input" style={{ width: 85 }} type="number" min={0} max={l.docQty} value={l.passedQty} onChange={(e) => {
                        const passed = Math.min(l.docQty, Math.max(0, Number(e.target.value)));
                        update((d) => ({
                          ...d,
                          inbounds: d.inbounds.map((i) => i.id === qcDoc.id ? { ...i, lines: i.lines.map((x) => x.id === l.id ? { ...x, passedQty: passed, failedQty: l.docQty - passed } : x) } : i),
                        }));
                      }} />
                    </td>
                    <td><b style={{ color: l.failedQty > 0 ? '#dc2626' : '#059669' }}>{l.failedQty}</b></td>
                    <td>
                      <select className="select" value={l.targetBin} onChange={(e) => {
                        const bin = e.target.value;
                        update((d) => ({
                          ...d,
                          inbounds: d.inbounds.map((i) => i.id === qcDoc.id ? { ...i, lines: i.lines.map((x) => x.id === l.id ? { ...x, targetBin: bin } : x) } : i),
                        }));
                      }}>
                        {whBins(qcDoc.warehouseId).map((z) => <option key={z.id} value={z.binCode}>{z.binCode} • {z.name}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      {printDoc && (
        <InboundPrintModal
          doc={printDoc}
          warehouse={db.warehouses.find((w) => w.id === printDoc.warehouseId)}
          onClose={() => setPrintDoc(null)}
        />
      )}
    </>
  );
}

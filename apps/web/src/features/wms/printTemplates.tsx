'use client';
// ERP-ST • Mẫu in A4 chuẩn 01-VT, 02-VT & Tem nhãn QR / Barcode (hỗ trợ @media print)
import React from 'react';
import { Printer, X } from 'lucide-react';
import { fmtVnd } from '@/features/crm/exportUtils';
import type { InboundDoc, InventoryBalance, OutboundDoc, Warehouse } from './wms.types';

const COMPANY = {
  name: 'CÔNG TY TNHH XÂY DỰNG NỘI THẤT SĨ TẤN',
  address: '59 Phạm Văn Chèo, Tân An Hội, Củ Chi, TP. Hồ Chí Minh',
  mst: 'MST: 0314XXXXXX • Hotline: 028 3790 XXXX',
};

function PrintShell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 1100, display: 'grid', placeItems: 'center', padding: 16 }} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #wms-print-sheet, #wms-print-sheet * { visibility: visible !important; }
          #wms-print-sheet { position: fixed !important; left: 0 !important; top: 0 !important; width: 100% !important; box-shadow: none !important; margin: 0 !important; padding: 16px !important; }
          .no-print { display: none !important; }
        }
      `}</style>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 860, maxHeight: '94vh', background: '#fff', borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div className="no-print" style={{ padding: '12px 16px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <b>{title}</b>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}><Printer size={14} /> In A4</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}><X size={14} /></button>
          </div>
        </div>
        <div id="wms-print-sheet" style={{ padding: 28, overflowY: 'auto', color: '#0f172a', fontSize: 13, lineHeight: 1.5 }}>
          {children}
        </div>
      </div>
    </div>
  );
}

export function InboundPrintModal({ doc, warehouse, onClose }: { doc: InboundDoc; warehouse?: Warehouse; onClose: () => void }) {
  const subTotal = doc.lines.reduce((s, l) => s + l.passedQty * l.unitPrice, 0);
  const vat = Math.round((subTotal * doc.vatPct) / 100);
  const grandTotal = subTotal + vat;

  return (
    <PrintShell title={`Xem trước in — ${doc.code}`} onClose={onClose}>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0f172a', paddingBottom: 10, marginBottom: 14 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 14 }}>{COMPANY.name}</div>
          <div style={{ fontSize: 12 }}>{COMPANY.address}</div>
          <div style={{ fontSize: 12 }}>{COMPANY.mst}</div>
        </div>
        <div style={{ textAlign: 'right', fontSize: 12 }}>
          <div><b>Mẫu số: 01 - VT</b></div>
          <div>Số phiếu: <b>{doc.code}</b></div>
          <div>Ngày lập: {doc.createdAt}</div>
        </div>
      </div>
      <div style={{ textAlign: 'center', marginBottom: 14 }}>
        <div style={{ fontSize: 18, fontWeight: 800 }}>PHIẾU NHẬP KHO</div>
        <div style={{ fontSize: 12 }}>Kho nhập: <b>{warehouse?.name ?? doc.warehouseId}</b> ({warehouse?.code})</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14, fontSize: 12.5 }}>
        <div><b>Nhà cung cấp:</b> {doc.supplierName}</div>
        <div><b>MST:</b> {doc.supplierTaxCode || '—'}</div>
        <div style={{ gridColumn: '1 / -1' }}><b>Địa chỉ NCC:</b> {doc.supplierAddress || '—'}</div>
        <div><b>Người giao hàng:</b> {doc.delivererName || '—'} ({doc.delivererPhone || '—'})</div>
        <div><b>Biển số xe:</b> {doc.vehiclePlate || '—'}</div>
        <div><b>Số HĐĐT:</b> {doc.invoiceNo || '—'} • Ngày: {doc.invoiceDate || '—'}</div>
        <div><b>Ghi chú:</b> {doc.note || '—'}</div>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginBottom: 12 }}>
        <thead>
          <tr style={{ background: '#f1f5f9' }}>
            {['STT', 'Mã SKU', 'Tên vật tư / quy cách', 'ĐVT', 'SL chứng từ', 'Thực nhập (Đạt)', 'Lỗi/Trả', 'Đơn giá', 'Thành tiền'].map((h) => (
              <th key={h} style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'left' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {doc.lines.map((l, i) => (
            <tr key={l.id}>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>{i + 1}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>{l.sku}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>{l.name} <span style={{ color: '#64748b' }}>({l.lotCode} → {l.targetBin})</span></td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>{l.unit}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'right' }}>{l.docQty}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}>{l.passedQty}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'right' }}>{l.failedQty}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'right' }}>{fmtVnd(l.unitPrice)}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}>{fmtVnd(l.passedQty * l.unitPrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3, marginBottom: 22, fontSize: 13 }}>
        <div>Cộng tiền hàng: <b>{fmtVnd(subTotal)}</b></div>
        <div>Thuế GTGT ({doc.vatPct}%): <b>{fmtVnd(vat)}</b></div>
        <div style={{ fontSize: 15 }}>Tổng thanh toán: <b>{fmtVnd(grandTotal)}</b></div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', textAlign: 'center', gap: 10, marginTop: 20 }}>
        <div><b>Người lập phiếu</b><div style={{ fontSize: 11, color: '#64748b', marginTop: 44 }}>{doc.operatorName}</div></div>
        <div><b>Người giao hàng</b><div style={{ fontSize: 11, color: '#64748b', marginTop: 44 }}>{doc.delivererName || '(Ký, ghi rõ họ tên)'}</div></div>
        <div><b>Thủ kho / KCS</b><div style={{ fontSize: 11, color: '#64748b', marginTop: 44 }}>(Ký, ghi rõ họ tên)</div></div>
        <div><b>Kế toán / Giám đốc</b><div style={{ fontSize: 11, color: '#64748b', marginTop: 44 }}>(Ký, đóng dấu)</div></div>
      </div>
    </PrintShell>
  );
}

export function OutboundPrintModal({ doc, warehouse, onClose }: { doc: OutboundDoc; warehouse?: Warehouse; onClose: () => void }) {
  const total = doc.lines.reduce((s, l) => s + l.qty * l.unitCost, 0);

  return (
    <PrintShell title={`Xem trước in — ${doc.code}`} onClose={onClose}>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0f172a', paddingBottom: 10, marginBottom: 14 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 14 }}>{COMPANY.name}</div>
          <div style={{ fontSize: 12 }}>{COMPANY.address}</div>
          <div style={{ fontSize: 12 }}>{COMPANY.mst}</div>
        </div>
        <div style={{ textAlign: 'right', fontSize: 12 }}>
          <div><b>Mẫu số: 02 - VT</b></div>
          <div>Số phiếu: <b>{doc.code}</b></div>
          <div>Ngày lập: {doc.createdAt}</div>
        </div>
      </div>
      <div style={{ textAlign: 'center', marginBottom: 14 }}>
        <div style={{ fontSize: 18, fontWeight: 800 }}>PHIẾU XUẤT KHO</div>
        <div style={{ fontSize: 12 }}>Kho xuất: <b>{warehouse?.name ?? doc.warehouseId}</b> • Dự án / BOM: <b>{doc.projectCode || '—'} / {doc.bomCode || '—'}</b></div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14, fontSize: 12.5 }}>
        <div><b>Bộ phận nhận hàng:</b> {doc.receiveDept}</div>
        <div><b>Người nhận hàng:</b> {doc.receiverName} ({doc.receiverPhone || '—'})</div>
        <div><b>Phương tiện / Biển số:</b> {doc.vehiclePlate || '—'}</div>
        <div><b>Lý do xuất:</b> {doc.reason || '—'}</div>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginBottom: 12 }}>
        <thead>
          <tr style={{ background: '#f1f5f9' }}>
            {['STT', 'Mã SKU', 'Tên vật tư', 'ĐVT', 'Bin 3D / Lô', 'Số lượng', 'Đơn giá vốn', 'Thành tiền'].map((h) => (
              <th key={h} style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'left' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {doc.lines.map((l, i) => (
            <tr key={l.id}>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>{i + 1}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>{l.sku}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>{l.name}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>{l.unit}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>{l.binCode} • {l.lotCode}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}>{l.qty}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'right' }}>{fmtVnd(l.unitCost)}</td>
              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}>{fmtVnd(l.qty * l.unitCost)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ textAlign: 'right', fontSize: 15, marginBottom: 22 }}>Tổng giá trị xuất kho: <b>{fmtVnd(total)}</b></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', textAlign: 'center', gap: 10, marginTop: 20 }}>
        <div><b>Người lập phiếu</b><div style={{ fontSize: 11, color: '#64748b', marginTop: 44 }}>{doc.operatorName}</div></div>
        <div><b>Người nhận hàng</b><div style={{ fontSize: 11, color: '#64748b', marginTop: 44 }}>{doc.receiverName}</div></div>
        <div><b>Thủ kho xuất</b><div style={{ fontSize: 11, color: '#64748b', marginTop: 44 }}>{warehouse?.keeperName || '(Ký, ghi rõ họ tên)'}</div></div>
        <div><b>Giám đốc duyệt</b><div style={{ fontSize: 11, color: '#64748b', marginTop: 44 }}>(Ký, đóng dấu)</div></div>
      </div>
    </PrintShell>
  );
}

export function QrLabelModal({ balance, warehouse, onClose }: { balance: InventoryBalance; warehouse?: Warehouse; onClose: () => void }) {
  const payload = `${balance.sku}|${warehouse?.code ?? balance.warehouseId}|${balance.binCode}|${balance.lotCode}`;
  // Deterministic 11x11 QR-like matrix for clean vector barcode/QR printing
  const grid = Array.from({ length: 121 }, (_, idx) => {
    const code = payload.charCodeAt(idx % payload.length) + idx * 7;
    return code % 3 === 0 || (idx < 33 && idx % 11 < 3) || (idx > 87 && idx % 11 < 3);
  });

  return (
    <PrintShell title={`Tem nhãn QR / Barcode — ${balance.sku}`} onClose={onClose}>
      <div style={{ border: '2px dashed #0f172a', borderRadius: 10, padding: 18, maxWidth: 420, margin: '0 auto', display: 'flex', gap: 16, alignItems: 'center' }}>
        <svg width="110" height="110" viewBox="0 0 11 11" style={{ flexShrink: 0, border: '1px solid #cbd5e1', padding: 4, background: '#fff' }}>
          {grid.map((on, i) =>
            on ? <rect key={i} x={i % 11} y={Math.floor(i / 11)} width="0.92" height="0.92" fill="#0f172a" /> : null,
          )}
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ fontWeight: 800, fontSize: 15 }}>{balance.sku}</div>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{balance.name}</div>
          <div style={{ fontSize: 12 }}>Kho: <b>{warehouse?.code ?? balance.warehouseId}</b> • Bin 3D: <b>{balance.binCode}</b></div>
          <div style={{ fontSize: 12 }}>Lô: <b>{balance.lotCode}</b>{balance.expiryDate ? ` • HSD: ${balance.expiryDate}` : ''}</div>
          <div style={{ fontSize: 11, fontFamily: 'monospace', color: '#475569', marginTop: 4 }}>{payload}</div>
        </div>
      </div>
    </PrintShell>
  );
}

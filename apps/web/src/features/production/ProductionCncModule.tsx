'use client';
// 03. Kỹ thuật & File CNC (Nesting DXF / NC / Google Drive)
import React, { useState } from 'react';
import { CheckCircle2, Cpu, ExternalLink, FileCode2, Send, Trash2, UploadCloud } from 'lucide-react';
import { copyJson, exportCsv } from '@/features/crm/exportUtils';
import { KpiGrid, PageHeader, Pill } from '@/features/crm/crmUi';
import { uploadHeavyFile } from '@/lib/fileStorageService';
import type { CncFileAttachment, ProcessingOrder, ProdDb, ProdSubKey } from './prod.types';
import { prodUid } from './prodApiService';

export default function ProductionCncModule({
  db,
  update,
  onNavigate,
  toast,
}: {
  db: ProdDb;
  update: (fn: (d: ProdDb) => ProdDb) => void;
  onNavigate: (sub: ProdSubKey) => void;
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const handleUploadCnc = async (order: ProcessingOrder, file?: File) => {
    if (!file) return;
    setUploadingId(order.id);
    try {
      const meta = await uploadHeavyFile(file, {
        module: 'production',
        entityType: 'cnc_nesting_file',
        entityId: order.code,
        folder: 'PRODUCTION_CNC',
      });
      const ext = file.name.split('.').pop()?.toUpperCase() || 'DXF';
      const att: CncFileAttachment = {
        id: meta.id,
        fileName: meta.fileName,
        fileUrl: meta.viewUrl || meta.fileUrl,
        fileType: ext,
        uploadedBy: order.cncEngineer || 'Kỹ thuật CNC',
        uploadedAt: new Date().toISOString().slice(0, 10),
      };
      update((d) => ({
        ...d,
        orders: d.orders.map((o) =>
          o.id === order.id
            ? { ...o, cncFiles: [att, ...o.cncFiles], cncStatus: 'CODING', phase: o.phase === 'WAIT_CNC' ? 'CNC_READY' : o.phase }
            : o,
        ),
      }));
      toast(`Đã tải file CNC "${file.name}" (${meta.storageProvider === 'gdrive' ? 'Google Drive' : 'Hệ thống'})`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi tải file CNC', 'error');
    } finally {
      setUploadingId(null);
    }
  };

  const approveAndPush = (order: ProcessingOrder) => {
    update((d) => ({
      ...d,
      orders: d.orders.map((o) =>
        o.id === order.id
          ? {
              ...o,
              cncStatus: 'APPROVED',
              phase: 'IN_PRODUCTION',
              stations: o.stations.map((s, idx) => (idx === 0 && s.status === 'WAITING' ? { ...s, status: 'RUNNING' } : s)),
            }
          : o,
      ),
    }));
    toast(`Đã duyệt file CNC ${order.code} & đẩy xuống trạm "${order.stations[0]?.stationName ?? 'Cưa'}"`);
    onNavigate('prod_stations');
  };

  const pending = db.orders.filter((o) => o.cncStatus !== 'APPROVED');

  return (
    <>
      <PageHeader
        icon={<Cpu size={18} />}
        color="#0ea5e9"
        title="03. Kỹ thuật & File CNC (Nesting)"
        subtitle="Tiếp nhận đơn → Lập trình file DXF / NC (Google Drive) → Duyệt & Đẩy xuống Sản xuất"
        onExportCsv={() => exportCsv('ky-thuat-cnc', db.orders, [
          { header: 'Mã đơn', value: (o) => o.code }, { header: 'Khách hàng', value: (o) => o.customerName },
          { header: 'Kỹ thuật CNC', value: (o) => o.cncEngineer }, { header: 'Số file', value: (o) => o.cncFiles.length },
          { header: 'Trạng thái CNC', value: (o) => o.cncStatus },
        ])}
        onCopyJson={async () => toast((await copyJson(db.orders)) ? 'Đã copy JSON kỹ thuật CNC' : 'Không copy được')}
      />

      <KpiGrid items={[
        { label: 'Đơn chờ / đang làm CNC', value: String(pending.length), sub: 'Cần xuất file DXF / NC', color: '#d97706', icon: <Cpu size={16} /> },
        { label: 'Đã duyệt file CNC', value: String(db.orders.filter((o) => o.cncStatus === 'APPROVED').length), sub: 'Đã đẩy xuống xưởng', color: '#059669', icon: <CheckCircle2 size={16} /> },
        { label: 'Tổng file Nesting', value: String(db.orders.reduce((s, o) => s + o.cncFiles.length, 0)), sub: 'Lưu Google Drive + Supabase', color: '#454CF2', icon: <FileCode2 size={16} /> },
        { label: 'Tổng tấm cần lập trình', value: pending.reduce((s, o) => s + o.totalSheets, 0).toLocaleString('vi-VN'), sub: 'Ván MDF / HDF / Plywood', color: '#0ea5e9' },
      ]} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {db.orders.map((o) => (
          <div key={o.id} className="panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="mono" style={{ fontWeight: 800, color: '#454CF2' }}>{o.code}</span>
                  <Pill
                    text={o.cncStatus === 'APPROVED' ? 'Đã duyệt CNC' : o.cncStatus === 'CODING' ? 'Đang lập trình' : 'Chờ nhận file'}
                    color={o.cncStatus === 'APPROVED' ? '#059669' : o.cncStatus === 'CODING' ? '#0ea5e9' : '#d97706'}
                  />
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>KT: <b>{o.cncEngineer}</b></span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 14.5, marginTop: 3 }}>{o.projectName} ({o.customerName})</div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{o.materialSpec} • {o.totalSheets} tấm / {o.totalParts} chi tiết</div>
              </div>
              <div className="toolbar">
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                  <UploadCloud size={13} /> {uploadingId === o.id ? 'Đang tải...' : 'Tải file DXF / NC / PDF'}
                  <input type="file" hidden disabled={uploadingId === o.id} onChange={(e) => { void handleUploadCnc(o, e.target.files?.[0]); e.target.value = ''; }} />
                </label>
                {o.cncStatus !== 'APPROVED' && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => approveAndPush(o)}>
                    <Send size={13} /> Duyệt CNC &amp; Đẩy Sản xuất
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'center' }}>
              <input
                className="input"
                placeholder="Ghi chú kỹ thuật CNC (tỷ lệ tối ưu cắt, hướng vân, mã dao)..."
                value={o.cncNotes}
                onChange={(e) => {
                  const val = e.target.value;
                  update((d) => ({ ...d, orders: d.orders.map((x) => (x.id === o.id ? { ...x, cncNotes: val } : x)) }));
                }}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const demoAtt: CncFileAttachment = {
                    id: prodUid('f'),
                    fileName: `${o.code}_Nesting_${o.totalSheets}tam.dxf`,
                    fileUrl: 'https://drive.google.com',
                    fileType: 'DXF',
                    uploadedBy: o.cncEngineer,
                    uploadedAt: new Date().toISOString().slice(0, 10),
                  };
                  update((d) => ({ ...d, orders: d.orders.map((x) => (x.id === o.id ? { ...x, cncFiles: [demoAtt, ...x.cncFiles], cncStatus: 'CODING' } : x)) }));
                  toast('Đã gắn file DXF mẫu');
                }}
              >
                + Gắn link DXF
              </button>
            </div>

            {o.cncFiles.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {o.cncFiles.map((f) => (
                  <div key={f.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 10px', borderRadius: 8, background: '#f8fafc', border: '1px solid var(--border-color)', fontSize: 12 }}>
                    <FileCode2 size={13} color="#454CF2" />
                    <span>{f.fileName}</span>
                    <a href={f.fileUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#454CF2' }}><ExternalLink size={12} /></a>
                    <button
                      type="button"
                      style={{ border: 'none', background: 'transparent', color: '#dc2626', cursor: 'pointer', padding: 0 }}
                      onClick={() => update((d) => ({ ...d, orders: d.orders.map((x) => (x.id === o.id ? { ...x, cncFiles: x.cncFiles.filter((y) => y.id !== f.id) } : x)) }))}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

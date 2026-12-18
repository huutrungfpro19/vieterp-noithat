'use client';
// 08. Danh mục Vật tư & Hàng hóa
import React, { useMemo, useState } from 'react';
import { AlertTriangle, Boxes, Pencil, Plus } from 'lucide-react';
import { CATALOG_GROUP_LABEL, type CatalogGroup, type CatalogItem } from './crm.types';
import { marginTone, uid } from './crmApiService';
import { copyJson, exportCsv, fmtVnd } from './exportUtils';
import { Field, KpiGrid, Modal, PageHeader, Pill, gridForm } from './crmUi';
import type { ScreenProps } from './screenProps';

const TABS: { key: 'ALL' | CatalogGroup; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'PRODUCT', label: 'Sản phẩm' },
  { key: 'OEM_SERVICE', label: 'Gia công' },
  { key: 'MATERIAL', label: 'Nguyên vật liệu' },
];
const groupColor: Record<CatalogGroup, string> = { PRODUCT: '#454CF2', OEM_SERVICE: '#8b5cf6', MATERIAL: '#0ea5e9' };
const PREFIX: Record<CatalogGroup, string> = { PRODUCT: 'SP', OEM_SERVICE: 'GC', MATERIAL: 'VT' };

export default function CrmCatalog({ db, update, toast, title = '08. Danh mục Vật tư & Hàng hóa' }: ScreenProps & { title?: string }) {
  const [tab, setTab] = useState<'ALL' | CatalogGroup>('ALL');
  const [q, setQ] = useState('');
  const [form, setForm] = useState<(Omit<CatalogItem, 'id'> & { id?: string }) | null>(null);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.catalog.filter((c) => (tab === 'ALL' || c.group === tab) && (!s || `${c.code} ${c.name} ${c.supplier} ${c.spec}`.toLowerCase().includes(s)));
  }, [db.catalog, tab, q]);

  const low = db.catalog.filter((c) => c.group === 'MATERIAL' && c.stock <= c.minStock);

  const save = () => {
    if (!form) return;
    if (!form.code.trim() || !form.name.trim()) return toast('Nhập mã và tên vật tư / sản phẩm', 'error');
    if (db.catalog.some((c) => c.code === form.code && c.id !== form.id)) return toast('Mã đã tồn tại', 'error');
    update((d) => (form.id ? { ...d, catalog: d.catalog.map((c) => (c.id === form.id ? { ...c, ...form, id: c.id } : c)) } : { ...d, catalog: [{ ...form, id: uid('i') }, ...d.catalog] }));
    toast(form.id ? 'Đã cập nhật danh mục' : 'Đã thêm mã mới');
    setForm(null);
  };

  return (
    <>
      <PageHeader
        icon={<Boxes size={18} />}
        color="#0ea5e9"
        title={title}
        subtitle="Sản phẩm thành phẩm • Dịch vụ gia công OEM • Nguyên vật liệu / Phụ kiện"
        search={q}
        onSearch={setQ}
        filters={
          <div style={{ display: 'inline-flex', border: '1px solid var(--border-color)', borderRadius: 8, overflow: 'hidden' }}>
            {TABS.map((t) => (
              <button key={t.key} type="button" className="btn btn-sm" style={{ borderRadius: 0, background: tab === t.key ? '#454CF2' : '#fff', color: tab === t.key ? '#fff' : 'var(--text-secondary)' }} onClick={() => setTab(t.key)}>{t.label}</button>
            ))}
          </div>
        }
        onExportCsv={() => exportCsv('danh-muc-vat-tu', rows, [
          { header: 'Mã', value: (c) => c.code }, { header: 'Tên', value: (c) => c.name }, { header: 'Phân loại', value: (c) => CATALOG_GROUP_LABEL[c.group] },
          { header: 'ĐVT', value: (c) => c.unit }, { header: 'Quy cách', value: (c) => c.spec }, { header: 'Nhà cung cấp', value: (c) => c.supplier },
          { header: 'Giá vốn', value: (c) => c.costPrice }, { header: 'Giá bán', value: (c) => c.salePrice }, { header: 'Tồn kho', value: (c) => c.stock },
          { header: 'Tồn tối thiểu', value: (c) => c.minStock }, { header: 'Lead time (ngày)', value: (c) => c.leadTimeDays },
        ])}
        onCopyJson={async () => toast((await copyJson(rows)) ? 'Đã copy JSON danh mục' : 'Không copy được')}
        actions={<button type="button" className="btn btn-primary btn-sm" onClick={() => setForm({ code: '', name: '', group: tab === 'ALL' ? 'MATERIAL' : tab, unit: 'tấm', spec: '', supplier: '', costPrice: 0, salePrice: 0, stock: 0, minStock: 0, leadTimeDays: 5 })}><Plus size={14} /> Thêm mã VT / SP</button>}
      />
      <KpiGrid items={[
        { label: 'Sản phẩm thành phẩm', value: String(db.catalog.filter((c) => c.group === 'PRODUCT').length), sub: 'Tủ bếp, tủ áo, quầy...', color: '#454CF2', icon: <Boxes size={16} /> },
        { label: 'Dịch vụ gia công', value: String(db.catalog.filter((c) => c.group === 'OEM_SERVICE').length), sub: 'CNC, dán cạnh, sơn PU', color: '#8b5cf6' },
        { label: 'Nguyên vật liệu', value: String(db.catalog.filter((c) => c.group === 'MATERIAL').length), sub: 'Ván, chỉ, sơn, phụ kiện', color: '#0ea5e9' },
        { label: 'Dưới tồn tối thiểu', value: String(low.length), sub: low.map((c) => c.code).join(', ') || 'Tồn kho an toàn', color: '#dc2626', icon: <AlertTriangle size={16} /> },
      ]} />
      <div className="panel">
        <div className="table-wrap">
          <table className="erp-table">
            <thead><tr><th>Mã</th><th>Tên & quy cách</th><th>Phân loại</th><th>ĐVT</th><th>Nhà cung cấp</th><th>Giá vốn / nhập</th><th>Giá bán chuẩn</th><th>Margin</th><th>Tồn kho</th><th>Lead time</th><th></th></tr></thead>
            <tbody>
              {rows.map((c) => {
                const m = c.salePrice > 0 ? ((c.salePrice - c.costPrice) / c.salePrice) * 100 : 0;
                const tone = marginTone(m);
                const isLow = c.group === 'MATERIAL' && c.stock <= c.minStock;
                return (
                  <tr key={c.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{c.code}</td>
                    <td><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.spec}</div></td>
                    <td><Pill text={CATALOG_GROUP_LABEL[c.group]} color={groupColor[c.group]} /></td>
                    <td>{c.unit}</td>
                    <td>{c.supplier}</td>
                    <td>{fmtVnd(c.costPrice)}</td>
                    <td style={{ fontWeight: 700 }}>{fmtVnd(c.salePrice)}</td>
                    <td><span className="badge" style={{ color: tone.color, background: tone.bg }}>{m.toFixed(1)}%</span></td>
                    <td>{c.group === 'MATERIAL' ? <span className="badge" style={{ color: isLow ? '#dc2626' : '#059669', background: isLow ? '#fef2f2' : '#ecfdf5' }}>{c.stock} / min {c.minStock}</span> : <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                    <td>{c.leadTimeDays} ngày</td>
                    <td><button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm({ ...c })}><Pencil size={12} /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} width={760} title={form?.id ? 'Cập nhật mã VT / SP' : 'Thêm mã VT / SP'} footer={<><button type="button" className="btn btn-secondary" onClick={() => setForm(null)}>Hủy</button><button type="button" className="btn btn-primary" onClick={save}>Lưu</button></>}>
        {form && (
          <div style={gridForm}>
            <Field label="Phân loại"><select className="select" value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value as CatalogGroup })}>{Object.entries(CATALOG_GROUP_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label={`Mã * (gợi ý ${PREFIX[form.group]}-...)`}><input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></Field>
            <Field label="Đơn vị tính"><input className="input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></Field>
            <Field label="Tên vật tư / sản phẩm *" span><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Quy cách kỹ thuật" span><input className="input" value={form.spec} onChange={(e) => setForm({ ...form, spec: e.target.value })} /></Field>
            <Field label="Nhà cung cấp"><input className="input" value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} /></Field>
            <Field label="Giá vốn / giá nhập (VND)"><input className="input" type="number" min={0} value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: Number(e.target.value) })} /></Field>
            <Field label="Giá bán chuẩn (VND)"><input className="input" type="number" min={0} value={form.salePrice} onChange={(e) => setForm({ ...form, salePrice: Number(e.target.value) })} /></Field>
            <Field label="Tồn kho hiện tại"><input className="input" type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} /></Field>
            <Field label="Tồn tối thiểu"><input className="input" type="number" min={0} value={form.minStock} onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })} /></Field>
            <Field label="Lead time (ngày)"><input className="input" type="number" min={0} value={form.leadTimeDays} onChange={(e) => setForm({ ...form, leadTimeDays: Number(e.target.value) })} /></Field>
          </div>
        )}
      </Modal>
    </>
  );
}

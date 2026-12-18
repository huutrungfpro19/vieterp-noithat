'use client';
// 02. Khách hàng & Chủ đầu tư
import React, { useMemo, useRef, useState } from 'react';
import { Building2, Globe, ImageUp, Pencil, Plus, Search, Trash2, Users, Wand2 } from 'lucide-react';
import { CUSTOMER_TYPE_LABEL, PIPELINE_STAGES, type Customer, type CustomerType } from './crm.types';
import { nextCode, uid } from './crmApiService';
import { copyJson, exportCsv, fmtTr, fmtVnd } from './exportUtils';
import { CustomerLogo, Drawer, Field, KpiGrid, Modal, PageHeader, Pill, SectionTitle, gridForm } from './crmUi';
import { uploadHeavyFile } from '@/lib/fileStorageService';
import type { ScreenProps } from './screenProps';

const EMPTY: Omit<Customer, 'id' | 'code' | 'createdAt'> = {
  name: '', shortName: '', logoUrl: '', website: '', taxCode: '', type: 'CONTRACTOR', industry: 'Nội thất / Xây dựng', tier: 'B', source: 'Giới thiệu',
  address: '', province: 'TP. Hồ Chí Minh', deliveryAddress: '', contactName: '', contactTitle: '', phone: '', zalo: '', email: '',
  paymentDays: 30, creditLimit: 500_000_000, salesId: '', notes: '',
};

const domainOf = (w: string) => w.trim().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];

export default function CrmCustomers({ db, update, emps, empName, toast }: ScreenProps) {
  const [q, setQ] = useState('');
  const [type, setType] = useState<'ALL' | CustomerType>('ALL');
  const [viewId, setViewId] = useState<string | null>(null);
  const [form, setForm] = useState<(typeof EMPTY & { id?: string }) | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.customers.filter((c) => (type === 'ALL' || c.type === type) && (!s || `${c.code} ${c.name} ${c.shortName} ${c.taxCode} ${c.contactName} ${c.phone}`.toLowerCase().includes(s)));
  }, [db.customers, q, type]);

  const viewing = db.customers.find((c) => c.id === viewId);
  const set = <K extends keyof typeof EMPTY>(k: K, v: (typeof EMPTY)[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  const save = () => {
    if (!form) return;
    if (!form.name.trim()) return toast('Vui lòng nhập tên công ty / CĐT', 'error');
    if (form.shortName.length > 4) return toast('Tên viết tắt tối đa 4 ký tự', 'error');
    update((d) => {
      if (form.id) return { ...d, customers: d.customers.map((c) => (c.id === form.id ? { ...c, ...form, id: c.id } : c)) };
      const { id: _drop, ...rest } = form;
      void _drop;
      const c: Customer = { ...rest, id: uid('c'), code: nextCode('KH', d.customers.map((x) => x.code)), createdAt: new Date().toISOString().slice(0, 10) };
      return { ...d, customers: [c, ...d.customers] };
    });
    toast(form.id ? 'Đã cập nhật khách hàng' : 'Đã thêm khách hàng mới');
    setForm(null);
  };

  const remove = (id: string) => {
    if (db.opportunities.some((o) => o.customerId === id)) return toast('Khách hàng đang có cơ hội liên quan, không thể xóa', 'error');
    update((d) => ({ ...d, customers: d.customers.filter((c) => c.id !== id) }));
    setViewId(null);
    toast('Đã xóa khách hàng');
  };

  const onUpload = async (file?: File) => {
    if (!file) return;
    if (file.size > 5_000_000) return toast('Ảnh logo tối đa 5MB', 'error');
    try {
      const meta = await uploadHeavyFile(file, {
        module: 'crm',
        entityType: 'customer_logo',
        entityId: form?.id || 'new',
        folder: 'CRM_LOGOS',
      });
      set('logoUrl', meta.fileUrl);
      toast(
        meta.storageProvider === 'gdrive'
          ? 'Đã tải logo lên Google Drive & lưu metadata Supabase'
          : 'Đã tải logo lên hệ thống',
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi tải logo', 'error');
    }
  };

  return (
    <>
      <PageHeader
        icon={<Building2 size={18} />}
        title="02. Khách hàng & Chủ đầu tư"
        subtitle={`${rows.length}/${db.customers.length} khách hàng`}
        search={q}
        onSearch={setQ}
        filters={
          <select className="select" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
            <option value="ALL">Tất cả loại hình</option>
            {Object.entries(CUSTOMER_TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        }
        onExportCsv={() => exportCsv('khach-hang', rows, [
          { header: 'Mã', value: (c) => c.code }, { header: 'Tên', value: (c) => c.name }, { header: 'Viết tắt', value: (c) => c.shortName },
          { header: 'MST', value: (c) => c.taxCode }, { header: 'Loại hình', value: (c) => CUSTOMER_TYPE_LABEL[c.type] }, { header: 'Hạng', value: (c) => c.tier },
          { header: 'Người liên hệ', value: (c) => c.contactName }, { header: 'SĐT', value: (c) => c.phone }, { header: 'Email', value: (c) => c.email },
          { header: 'Hạn mức công nợ', value: (c) => c.creditLimit }, { header: 'Sales', value: (c) => empName(c.salesId) },
        ])}
        onCopyJson={async () => toast((await copyJson(rows)) ? 'Đã copy JSON khách hàng' : 'Không copy được')}
        actions={<button type="button" className="btn btn-primary btn-sm" onClick={() => setForm({ ...EMPTY, salesId: emps[0]?.id ?? '' })}><Plus size={14} /> Thêm khách hàng</button>}
      />
      <KpiGrid
        items={[
          { label: 'Tổng khách hàng', value: String(db.customers.length), sub: `${db.customers.filter((c) => c.tier === 'A').length} khách hạng A`, icon: <Users size={16} /> },
          { label: 'Nhà thầu / CĐT', value: String(db.customers.filter((c) => c.type === 'CONTRACTOR').length), sub: 'Thi công trọn gói', color: '#0ea5e9' },
          { label: 'Gia công OEM', value: String(db.customers.filter((c) => c.type === 'OEM').length), sub: 'Đối tác sản xuất theo PO', color: '#8b5cf6' },
          { label: 'Tổng hạn mức công nợ', value: fmtTr(db.customers.reduce((s, c) => s + c.creditLimit, 0)), sub: 'Theo hồ sơ tài chính', color: '#d97706' },
        ]}
      />
      <div className="panel">
        <div className="table-wrap">
          <table className="erp-table">
            <thead><tr><th>Khách hàng</th><th>Loại hình</th><th>Hạng</th><th>Liên hệ chính</th><th>Tỉnh/TP</th><th>Hạn mức</th><th>Sales</th><th></th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => setViewId(c.id)}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <CustomerLogo c={c} />
                      <div><div style={{ fontWeight: 600 }}>{c.name}</div><div className="mono" style={{ color: 'var(--text-muted)' }}>{c.code} • MST {c.taxCode || '—'}</div></div>
                    </div>
                  </td>
                  <td><Pill text={CUSTOMER_TYPE_LABEL[c.type]} color={c.type === 'OEM' ? '#8b5cf6' : c.type === 'CHAIN' ? '#0ea5e9' : c.type === 'CONTRACTOR' ? '#454CF2' : '#059669'} /></td>
                  <td><Pill text={c.tier} color={c.tier === 'A' ? '#059669' : c.tier === 'B' ? '#d97706' : '#64748b'} /></td>
                  <td><div>{c.contactName}</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.phone}</div></td>
                  <td>{c.province}</td>
                  <td>{fmtTr(c.creditLimit)}</td>
                  <td>{empName(c.salesId)}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm({ ...c })}><Pencil size={13} /></button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 30 }}>Không có khách hàng phù hợp</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Drawer Hồ sơ 360° */}
      <Drawer
        open={!!viewing}
        onClose={() => setViewId(null)}
        width={620}
        title={viewing && <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><CustomerLogo c={viewing} size={38} /><div><div>Hồ sơ 360° • {viewing.shortName}</div><div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>{viewing.name}</div></div></div>}
        footer={viewing && <>
          <button type="button" className="btn btn-secondary btn-sm" style={{ color: '#dc2626' }} onClick={() => remove(viewing.id)}><Trash2 size={13} /> Xóa</button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => { setForm({ ...viewing }); setViewId(null); }}><Pencil size={13} /> Chỉnh sửa thông tin & Logo</button>
        </>}
      >
        {viewing && (
          <>
            <SectionTitle>Pháp lý & phân loại</SectionTitle>
            <div style={gridForm}>
              <Info k="Mã KH" v={viewing.code} /><Info k="MST" v={viewing.taxCode} /><Info k="Loại hình" v={CUSTOMER_TYPE_LABEL[viewing.type]} />
              <Info k="Ngành nghề" v={viewing.industry} /><Info k="Hạng" v={viewing.tier} /><Info k="Nguồn" v={viewing.source} />
              <Info k="Website" v={viewing.website} />
            </div>
            <SectionTitle>Địa chỉ & liên hệ</SectionTitle>
            <div style={gridForm}>
              <Info k="Trụ sở" v={`${viewing.address}, ${viewing.province}`} /><Info k="Giao hàng / công trình" v={viewing.deliveryAddress} />
              <Info k="Người liên hệ" v={`${viewing.contactName} — ${viewing.contactTitle}`} /><Info k="SĐT / Zalo" v={`${viewing.phone} / ${viewing.zalo}`} /><Info k="Email" v={viewing.email} />
            </div>
            <SectionTitle>Tài chính & phụ trách</SectionTitle>
            <div style={gridForm}>
              <Info k="Số ngày thanh toán" v={`${viewing.paymentDays} ngày`} /><Info k="Hạn mức công nợ" v={fmtVnd(viewing.creditLimit)} /><Info k="Sales phụ trách" v={empName(viewing.salesId)} />
              <Info k="Ghi chú" v={viewing.notes} />
            </div>
            <SectionTitle>Lịch sử cơ hội & dự án</SectionTitle>
            {db.opportunities.filter((o) => o.customerId === viewing.id).map((o) => {
              const st = PIPELINE_STAGES.find((s) => s.key === o.stage)!;
              return <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: 10, border: '1px solid var(--border-color)', borderRadius: 8 }}><div><div style={{ fontWeight: 600 }}>{o.name}</div><div className="mono" style={{ color: 'var(--text-muted)' }}>{o.code} • {fmtVnd(o.value)}</div></div><Pill text={st.label} color={st.color} /></div>;
            })}
            {db.contracts.filter((c) => c.customerId === viewing.id).map((h) => (
              <div key={h.id} style={{ padding: 10, border: '1px dashed var(--border-strong)', borderRadius: 8, fontSize: 13 }}>📄 <b className="mono">{h.code}</b> — {h.name} • {fmtVnd(h.value)}</div>
            ))}
            {!db.opportunities.some((o) => o.customerId === viewing.id) && <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Chưa có cơ hội nào.</div>}
          </>
        )}
      </Drawer>

      {/* Form thêm / sửa */}
      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        width={820}
        title={form?.id ? 'Chỉnh sửa khách hàng' : 'Thêm mới khách hàng'}
        footer={<><button type="button" className="btn btn-secondary" onClick={() => setForm(null)}>Hủy</button><button type="button" className="btn btn-primary" onClick={save}>Lưu khách hàng</button></>}
      >
        {form && (
          <>
            <SectionTitle>Logo khách hàng</SectionTitle>
            <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <CustomerLogo key={form.logoUrl} c={form} size={72} />
              <div style={{ flex: 1, minWidth: 260, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input className="input" style={{ flex: 1, minWidth: 180 }} placeholder="Website (vd: fursys.com)" value={form.website} onChange={(e) => set('website', e.target.value)} />
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => {
                    const d = domainOf(form.website);
                    if (!d) return toast('Nhập website trước khi lấy logo', 'error');
                    set('logoUrl', `https://www.google.com/s2/favicons?domain=${d}&sz=128`);
                    toast('Đã lấy logo tự động từ domain');
                  }}><Wand2 size={13} /> Lấy logo tự động</button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.open(`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${form.name || form.shortName} logo`)}`, '_blank', 'noopener')}><Search size={13} /> Tìm Google</button>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input className="input" style={{ flex: 1, minWidth: 180 }} placeholder="Dán URL ảnh logo thủ công" value={form.logoUrl.startsWith('data:') ? '(ảnh tải từ máy)' : form.logoUrl} onChange={(e) => set('logoUrl', e.target.value)} />
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()}><ImageUp size={13} /> Tải ảnh từ máy</button>
                  <button type="button" className="btn btn-secondary btn-sm" style={{ color: '#dc2626' }} onClick={() => set('logoUrl', '')}><Trash2 size={13} /> Xóa</button>
                  <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { onUpload(e.target.files?.[0]); e.target.value = ''; }} />
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}><Globe size={11} /> Nếu chưa có logo, hệ thống tự hiển thị avatar chữ viết tắt.</div>
              </div>
            </div>

            <SectionTitle>Pháp lý & phân loại</SectionTitle>
            <div style={gridForm}>
              <Field label="Tên công ty / CĐT *" span><input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} /></Field>
              <Field label="Tên viết tắt (≤ 4 ký tự)"><input className="input" maxLength={4} value={form.shortName} onChange={(e) => set('shortName', e.target.value.toUpperCase())} /></Field>
              <Field label="Mã số thuế"><input className="input" value={form.taxCode} onChange={(e) => set('taxCode', e.target.value)} /></Field>
              <Field label="Loại hình"><select className="select" value={form.type} onChange={(e) => set('type', e.target.value as CustomerType)}>{Object.entries(CUSTOMER_TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
              <Field label="Ngành nghề"><input className="input" value={form.industry} onChange={(e) => set('industry', e.target.value)} /></Field>
              <Field label="Hạng"><select className="select" value={form.tier} onChange={(e) => set('tier', e.target.value as Customer['tier'])}><option>A</option><option>B</option><option>C</option></select></Field>
              <Field label="Nguồn khách hàng"><select className="select" value={form.source} onChange={(e) => set('source', e.target.value)}>{['Giới thiệu', 'Khách cũ', 'Website', 'Facebook', 'Zalo OA', 'Đấu thầu', 'Hội chợ'].map((s) => <option key={s}>{s}</option>)}</select></Field>
            </div>

            <SectionTitle>Địa chỉ & liên hệ</SectionTitle>
            <div style={gridForm}>
              <Field label="Địa chỉ trụ sở" span><input className="input" value={form.address} onChange={(e) => set('address', e.target.value)} /></Field>
              <Field label="Tỉnh / TP"><input className="input" value={form.province} onChange={(e) => set('province', e.target.value)} /></Field>
              <Field label="Địa chỉ giao hàng / công trình mặc định"><input className="input" value={form.deliveryAddress} onChange={(e) => set('deliveryAddress', e.target.value)} /></Field>
              <Field label="Người liên hệ chính"><input className="input" value={form.contactName} onChange={(e) => set('contactName', e.target.value)} /></Field>
              <Field label="Chức vụ"><input className="input" value={form.contactTitle} onChange={(e) => set('contactTitle', e.target.value)} /></Field>
              <Field label="SĐT"><input className="input" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
              <Field label="Zalo"><input className="input" value={form.zalo} onChange={(e) => set('zalo', e.target.value)} /></Field>
              <Field label="Email"><input className="input" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></Field>
            </div>

            <SectionTitle>Tài chính & phụ trách</SectionTitle>
            <div style={gridForm}>
              <Field label="Số ngày thanh toán"><input className="input" type="number" min={0} value={form.paymentDays} onChange={(e) => set('paymentDays', Number(e.target.value))} /></Field>
              <Field label="Hạn mức công nợ (VND)"><input className="input" type="number" min={0} step={1_000_000} value={form.creditLimit} onChange={(e) => set('creditLimit', Number(e.target.value))} /></Field>
              <Field label="Sales phụ trách"><select className="select" value={form.salesId} onChange={(e) => set('salesId', e.target.value)}>{emps.map((e) => <option key={e.id} value={e.id}>{e.id} • {e.name}</option>)}</select></Field>
              <Field label="Ghi chú đặc thù" span><textarea className="input" style={{ height: 70, padding: 10 }} value={form.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}

function Info({ k, v }: { k: string; v?: string }) {
  return <div><div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>{k}</div><div style={{ fontSize: 13.5 }}>{v || '—'}</div></div>;
}

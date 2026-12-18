'use client';
// 06. Báo giá (thương mại)
import React, { useMemo, useState } from 'react';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { QUOTE_STATUS_LABEL, type Contract, type Quote, type QuoteLine, type QuoteStatus } from './crm.types';
import { marginTone, nextCode, quoteTotals, uid } from './crmApiService';
import { copyJson, exportCsv, fmtTr, fmtVnd } from './exportUtils';
import { Drawer, Field, KpiGrid, PageHeader, Pill, gridForm } from './crmUi';
import type { ScreenProps } from './screenProps';

const statusColor: Record<QuoteStatus, string> = { DRAFT: '#64748b', SENT: '#0ea5e9', ACCEPTED: '#059669', REJECTED: '#dc2626' };

export default function CrmQuotes({ db, update, toast, navigate }: ScreenProps) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'ALL' | QuoteStatus>('ALL');
  const [editId, setEditId] = useState<string | null>(null);
  const [pickItem, setPickItem] = useState('');

  const boq = (id: string) => db.boqs.find((b) => b.id === id);
  const cust = (id: string) => db.customers.find((c) => c.id === id);
  const opp = (id: string) => db.opportunities.find((o) => o.id === id);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.quotes.filter((x) => (status === 'ALL' || x.status === status) && (!s || `${x.code} ${boq(x.boqId)?.code ?? ''} ${cust(x.customerId)?.name ?? ''}`.toLowerCase().includes(s)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db.quotes, q, status]);

  const editing = db.quotes.find((x) => x.id === editId);
  const patch = (id: string, fn: (x: Quote) => Quote) => update((d) => ({ ...d, quotes: d.quotes.map((x) => (x.id === id ? fn(x) : x)) }));
  const patchLine = (lineId: string, p: Partial<QuoteLine>) => editing && patch(editing.id, (x) => ({ ...x, lines: x.lines.map((l) => (l.id === lineId ? { ...l, ...p } : l)) }));

  const addLine = () => {
    if (!editing) return;
    const it = db.catalog.find((c) => c.id === pickItem);
    if (!it) return toast('Chọn hạng mục từ Danh mục 08', 'error');
    patch(editing.id, (x) => ({ ...x, lines: [...x.lines, { id: uid('ql'), itemId: it.id, name: it.name, unit: it.unit, qty: 1, unitCost: it.costPrice, unitPrice: it.salePrice }] }));
    setPickItem('');
  };

  const toContract = (x: Quote) => {
    const t = quoteTotals(x);
    update((d) => {
      const c: Contract = {
        id: uid('h'), code: nextCode('HD', d.contracts.map((h) => h.code)), type: opp(x.opportunityId)?.businessLine === 'OEM' ? 'OEM_PO' : 'MAIN', quoteId: x.id,
        customerId: x.customerId, opportunityId: x.opportunityId, name: `HĐ theo ${x.code} v${x.version} – ${opp(x.opportunityId)?.name ?? ''}`, value: Math.round(t.total),
        signedDate: '', status: 'DRAFT',
        milestones: [
          { id: uid('m'), name: 'Tạm ứng 30%', pct: 30, dueDate: '', paid: false },
          { id: uid('m'), name: 'Giao hàng / lắp đặt 60%', pct: 60, dueDate: '', paid: false },
          { id: uid('m'), name: 'Nghiệm thu – bảo hành 10%', pct: 10, dueDate: '', paid: false },
        ],
      };
      return { ...d, contracts: [c, ...d.contracts], quotes: d.quotes.map((y) => (y.id === x.id ? { ...y, status: 'ACCEPTED' } : y)), opportunities: d.opportunities.map((o) => (o.id === x.opportunityId ? { ...o, stage: 'WON' } : o)) };
    });
    toast('Đã tạo dự thảo hợp đồng từ báo giá');
    setEditId(null);
    navigate('crm_contracts');
  };

  const all = db.quotes.map((x) => ({ x, t: quoteTotals(x) }));
  const t = editing ? quoteTotals(editing) : null;

  return (
    <>
      <PageHeader
        icon={<FileText size={18} />}
        title="06. Báo giá"
        subtitle="Thương mại hóa từ BOQ • chiết khấu • VAT • biên lợi nhuận"
        search={q}
        onSearch={setQ}
        filters={<select className="select" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}><option value="ALL">Tất cả trạng thái</option>{Object.entries(QUOTE_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}
        onExportCsv={() => exportCsv('bao-gia', rows, [
          { header: 'Mã BG', value: (x) => x.code }, { header: 'Nguồn BOQ', value: (x) => boq(x.boqId)?.code }, { header: 'Phiên bản', value: (x) => `v${x.version}` },
          { header: 'Khách hàng', value: (x) => cust(x.customerId)?.name }, { header: 'Giá vốn', value: (x) => Math.round(quoteTotals(x).cost) },
          { header: 'Chiết khấu %', value: (x) => x.discountPct }, { header: 'VAT %', value: (x) => x.vatPct }, { header: 'Tổng sau VAT', value: (x) => Math.round(quoteTotals(x).total) },
          { header: 'Margin %', value: (x) => quoteTotals(x).margin.toFixed(1) }, { header: 'Trạng thái', value: (x) => QUOTE_STATUS_LABEL[x.status] },
        ])}
        onCopyJson={async () => toast((await copyJson(rows)) ? 'Đã copy JSON báo giá' : 'Không copy được')}
        actions={<button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('crm_boq')}><Plus size={14} /> Lập từ BOQ</button>}
      />
      <KpiGrid items={[
        { label: 'Tổng báo giá', value: String(db.quotes.length), sub: fmtTr(all.reduce((s, a) => s + a.t.total, 0)), icon: <FileText size={16} /> },
        { label: 'Đã gửi khách', value: String(db.quotes.filter((x) => x.status === 'SENT').length), sub: 'Chờ phản hồi', color: '#0ea5e9' },
        { label: 'Margin TB', value: `${(all.reduce((s, a) => s + a.t.margin, 0) / Math.max(all.length, 1)).toFixed(1)}%`, sub: 'Mục tiêu ≥ 22%', color: marginTone(all.reduce((s, a) => s + a.t.margin, 0) / Math.max(all.length, 1)).color },
        { label: 'Margin dưới 18%', value: String(all.filter((a) => a.t.margin < 18).length), sub: 'Cần BGĐ phê duyệt', color: '#dc2626' },
      ]} />
      <div className="panel">
        <div className="table-wrap">
          <table className="erp-table">
            <thead><tr><th>Mã BG</th><th>Nguồn BOQ</th><th>Phiên bản</th><th>Khách hàng</th><th>Giá vốn</th><th>Chiết khấu</th><th>VAT</th><th>Tổng sau VAT</th><th>Margin %</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {rows.map((x) => {
                const tt = quoteTotals(x);
                const tone = marginTone(tt.margin);
                return (
                  <tr key={x.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{x.code}</td>
                    <td className="mono">{boq(x.boqId)?.code ?? '—'}</td>
                    <td><Pill text={`v${x.version}`} color="#454CF2" /></td>
                    <td>{cust(x.customerId)?.shortName}</td>
                    <td>{fmtVnd(tt.cost)}</td>
                    <td>{x.discountPct}%</td>
                    <td>{x.vatPct}%</td>
                    <td style={{ fontWeight: 700 }}>{fmtVnd(tt.total)}</td>
                    <td><span className="badge" style={{ color: tone.color, background: tone.bg }}>{tt.margin.toFixed(1)}%</span></td>
                    <td><Pill text={QUOTE_STATUS_LABEL[x.status]} color={statusColor[x.status]} /></td>
                    <td><button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditId(x.id)}>Chỉnh giá</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Drawer
        open={!!editing}
        onClose={() => setEditId(null)}
        width={980}
        title={editing && `Chỉnh giá thương mại • ${editing.code} v${editing.version} ← ${boq(editing.boqId)?.code ?? ''}`}
        footer={editing && <>
          {editing.status === 'DRAFT' && <button type="button" className="btn btn-secondary btn-sm" onClick={() => { patch(editing.id, (x) => ({ ...x, status: 'SENT' })); toast('Đã đánh dấu gửi khách'); }}>Gửi khách</button>}
          {editing.status !== 'REJECTED' && editing.status !== 'ACCEPTED' && <button type="button" className="btn btn-secondary btn-sm" style={{ color: '#dc2626' }} onClick={() => { patch(editing.id, (x) => ({ ...x, status: 'REJECTED' })); toast('Đã đánh dấu khách từ chối'); }}>Khách từ chối</button>}
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => {
            update((d) => ({ ...d, quotes: [{ ...editing, id: uid('q'), code: nextCode('BG', d.quotes.map((x) => x.code)), version: d.quotes.filter((x) => x.boqId === editing.boqId).length + 1, status: 'DRAFT', createdAt: new Date().toISOString().slice(0, 10), lines: editing.lines.map((l) => ({ ...l, id: uid('ql') })) }, ...d.quotes] }));
            toast('Đã tạo phiên bản báo giá mới');
          }}>Tạo phiên bản mới</button>
          {editing.status !== 'ACCEPTED' && <button type="button" className="btn btn-primary btn-sm" onClick={() => toContract(editing)}>Khách chốt → Lập HĐ</button>}
        </>}
      >
        {editing && t && (
          <>
            <div className="kpi-grid">
              <div className="kpi-card"><div className="kpi-header">Giá vốn</div><div className="kpi-value" style={{ fontSize: 18 }}>{fmtVnd(t.cost)}</div></div>
              <div className="kpi-card"><div className="kpi-header">Doanh thu sau CK</div><div className="kpi-value" style={{ fontSize: 18 }}>{fmtVnd(t.net)}</div></div>
              <div className="kpi-card"><div className="kpi-header">Tổng sau VAT</div><div className="kpi-value" style={{ fontSize: 18, color: '#454CF2' }}>{fmtVnd(t.total)}</div></div>
              <div className="kpi-card" style={{ background: marginTone(t.margin).bg }}><div className="kpi-header">Biên LN gộp</div><div className="kpi-value" style={{ fontSize: 18, color: marginTone(t.margin).color }}>{t.margin.toFixed(1)}%</div></div>
            </div>
            <div style={gridForm}>
              <Field label="Chiết khấu (%)"><input className="input" type="number" min={0} max={50} step={0.5} value={editing.discountPct} onChange={(e) => patch(editing.id, (x) => ({ ...x, discountPct: Number(e.target.value) }))} /></Field>
              <Field label="VAT"><select className="select" value={editing.vatPct} onChange={(e) => patch(editing.id, (x) => ({ ...x, vatPct: Number(e.target.value) as 8 | 10 }))}><option value={8}>8%</option><option value={10}>10%</option></select></Field>
              <Field label="Thêm nhanh từ Danh mục 08">
                <div style={{ display: 'flex', gap: 6 }}>
                  <select className="select" style={{ flex: 1 }} value={pickItem} onChange={(e) => setPickItem(e.target.value)}><option value="">— Chọn —</option>{db.catalog.map((c) => <option key={c.id} value={c.id}>{c.code} • {c.name}</option>)}</select>
                  <button type="button" className="btn btn-primary btn-sm" onClick={addLine}><Plus size={13} /></button>
                </div>
              </Field>
            </div>
            <div className="table-wrap" style={{ border: '1px solid var(--border-color)', borderRadius: 8 }}>
              <table className="erp-table">
                <thead><tr><th>Hạng mục</th><th>ĐVT</th><th>KL</th><th>Đơn giá vốn</th><th>Đơn giá bán</th><th>Thành tiền</th><th>Margin</th><th></th></tr></thead>
                <tbody>
                  {editing.lines.map((l) => {
                    const m = l.unitPrice > 0 ? ((l.unitPrice - l.unitCost) / l.unitPrice) * 100 : 0;
                    const tone = marginTone(m);
                    return (
                      <tr key={l.id}>
                        <td style={{ minWidth: 220 }}>{l.name}</td><td>{l.unit}</td>
                        <td><input className="input" style={{ width: 90 }} type="number" min={0} value={l.qty} onChange={(e) => patchLine(l.id, { qty: Number(e.target.value) })} /></td>
                        <td>{fmtVnd(l.unitCost)}</td>
                        <td><input className="input" style={{ width: 130 }} type="number" min={0} value={l.unitPrice} onChange={(e) => patchLine(l.id, { unitPrice: Number(e.target.value) })} /></td>
                        <td style={{ fontWeight: 700 }}>{fmtVnd(l.qty * l.unitPrice)}</td>
                        <td><span className="badge" style={{ color: tone.color, background: tone.bg }}>{m.toFixed(1)}%</span></td>
                        <td><button type="button" className="btn btn-secondary btn-sm" style={{ color: '#dc2626' }} onClick={() => patch(editing.id, (x) => ({ ...x, lines: x.lines.filter((y) => y.id !== l.id) }))}><Trash2 size={12} /></button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Ngưỡng margin: <b style={{ color: '#059669' }}>≥ 22%</b> tốt • <b style={{ color: '#d97706' }}>18–22%</b> cần cân nhắc • <b style={{ color: '#dc2626' }}>&lt; 18%</b> cần BGĐ duyệt.</div>
          </>
        )}
      </Drawer>
    </>
  );
}

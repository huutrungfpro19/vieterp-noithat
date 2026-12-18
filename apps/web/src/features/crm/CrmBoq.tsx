'use client';
// 05. Bóc tách khối lượng (BOQ)
import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Plus, Send, Trash2 } from 'lucide-react';
import { BOQ_STATUS_LABEL, type Boq, type BoqLine, type BoqStatus, type Quote } from './crm.types';
import { boqToQuoteLines, boqTotals, nextCode, uid } from './crmApiService';
import { copyJson, exportCsv, fmtTr, fmtVnd } from './exportUtils';
import { Drawer, Field, KpiGrid, Modal, PageHeader, Pill, gridForm } from './crmUi';
import type { ScreenProps } from './screenProps';

const statusColor: Record<BoqStatus, string> = { DRAFT: '#64748b', PENDING: '#d97706', APPROVED: '#059669' };

export default function CrmBoq({ db, update, emps, empName, toast, navigate }: ScreenProps) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'ALL' | BoqStatus>('ALL');
  const [editId, setEditId] = useState<string | null>(null);
  const [pickItem, setPickItem] = useState('');
  const [create, setCreate] = useState<{ surveyId: string; estimatorId: string } | null>(null);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.boqs.filter((b) => (status === 'ALL' || b.status === status) && (!s || `${b.code} ${db.surveys.find((x) => x.id === b.surveyId)?.code ?? ''}`.toLowerCase().includes(s)));
  }, [db.boqs, db.surveys, q, status]);

  const editing = db.boqs.find((b) => b.id === editId);
  const survey = (id: string) => db.surveys.find((s) => s.id === id);
  const opp = (id: string) => db.opportunities.find((o) => o.id === id);
  const cust = (id: string) => db.customers.find((c) => c.id === id);

  const patch = (id: string, fn: (b: Boq) => Boq) => update((d) => ({ ...d, boqs: d.boqs.map((b) => (b.id === id ? fn(b) : b)) }));
  const patchLine = (lineId: string, p: Partial<BoqLine>) => editing && patch(editing.id, (b) => ({ ...b, lines: b.lines.map((l) => (l.id === lineId ? { ...l, ...p } : l)) }));

  const addLine = () => {
    if (!editing) return;
    const it = db.catalog.find((c) => c.id === pickItem);
    if (!it) return toast('Chọn hạng mục từ Danh mục 08', 'error');
    patch(editing.id, (b) => ({ ...b, lines: [...b.lines, { id: uid('bl'), itemId: it.id, name: it.name, unit: it.unit, qty: 1, wastePct: it.group === 'MATERIAL' ? 8 : 3, unitCost: it.costPrice }] }));
    setPickItem('');
  };

  const createQuote = (b: Boq) => {
    if (b.status !== 'APPROVED') return toast('BOQ cần được duyệt kỹ thuật trước khi lập báo giá', 'error');
    if (b.lines.length === 0) return toast('BOQ chưa có hạng mục', 'error');
    let code = '';
    update((d) => {
      code = nextCode('BG', d.quotes.map((x) => x.code));
      const version = d.quotes.filter((x) => x.boqId === b.id).length + 1;
      const quote: Quote = { id: uid('q'), code, boqId: b.id, opportunityId: b.opportunityId, customerId: b.customerId, version, status: 'DRAFT', discountPct: 0, vatPct: 10, createdAt: new Date().toISOString().slice(0, 10), lines: boqToQuoteLines(b, (id) => d.catalog.find((c) => c.id === id)?.salePrice) };
      return { ...d, quotes: [quote, ...d.quotes], opportunities: d.opportunities.map((o) => (o.id === b.opportunityId && ['LEAD', 'SURVEY', 'DESIGN'].includes(o.stage) ? { ...o, stage: 'BOQ' } : o)) };
    });
    toast(`Đã lập báo giá từ ${b.code} (khối lượng đã cộng hao hụt)`);
    setEditId(null);
    navigate('crm_quotes');
  };

  const saveCreate = () => {
    if (!create) return;
    const s = survey(create.surveyId);
    if (!s) return toast('Chọn phiếu khảo sát', 'error');
    const id = uid('b');
    update((d) => ({ ...d, boqs: [{ id, code: nextCode('BOQ', d.boqs.map((b) => b.code)), surveyId: s.id, opportunityId: s.opportunityId, customerId: s.customerId, estimatorId: create.estimatorId, status: 'DRAFT', lines: [], createdAt: new Date().toISOString().slice(0, 10) }, ...d.boqs] }));
    setCreate(null);
    setEditId(id);
    toast('Đã tạo phiếu bóc tách mới');
  };

  const totalsAll = db.boqs.reduce((s, b) => s + boqTotals(b.lines).withWaste, 0);
  const t = editing ? boqTotals(editing.lines) : null;

  return (
    <>
      <PageHeader
        icon={<FileSpreadsheet size={18} />}
        color="#d97706"
        title="05. Bóc tách khối lượng (BOQ)"
        subtitle="Bóc tách kỹ thuật từ khảo sát • tỷ lệ hao hụt • giá vốn dự toán"
        search={q}
        onSearch={setQ}
        filters={<select className="select" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}><option value="ALL">Tất cả trạng thái</option>{Object.entries(BOQ_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}
        onExportCsv={() => exportCsv('boc-tach-boq', rows.flatMap((b) => b.lines.map((l) => ({ b, l }))), [
          { header: 'Mã BOQ', value: (r) => r.b.code }, { header: 'Mã KS', value: (r) => survey(r.b.surveyId)?.code }, { header: 'Hạng mục', value: (r) => r.l.name },
          { header: 'ĐVT', value: (r) => r.l.unit }, { header: 'KL bóc', value: (r) => r.l.qty }, { header: 'Hao hụt %', value: (r) => r.l.wastePct },
          { header: 'Đơn giá vốn', value: (r) => r.l.unitCost }, { header: 'Thành tiền có hao hụt', value: (r) => Math.round(r.l.qty * (1 + r.l.wastePct / 100) * r.l.unitCost) },
        ])}
        onCopyJson={async () => toast((await copyJson(rows)) ? 'Đã copy JSON BOQ' : 'Không copy được')}
        actions={<button type="button" className="btn btn-primary btn-sm" onClick={() => setCreate({ surveyId: db.surveys[0]?.id ?? '', estimatorId: emps[0]?.id ?? '' })}><Plus size={14} /> Tạo phiếu BOQ</button>}
      />
      <KpiGrid items={[
        { label: 'Tổng phiếu BOQ', value: String(db.boqs.length), sub: `${db.boqs.reduce((s, b) => s + b.lines.length, 0)} hạng mục`, icon: <FileSpreadsheet size={16} />, color: '#d97706' },
        { label: 'Đang bóc tách', value: String(db.boqs.filter((b) => b.status === 'DRAFT').length), sub: 'KS dự toán đang xử lý', color: '#64748b' },
        { label: 'Chờ duyệt kỹ thuật', value: String(db.boqs.filter((b) => b.status === 'PENDING').length), sub: 'Trưởng phòng kỹ thuật', color: '#d97706' },
        { label: 'Tổng giá vốn dự toán', value: fmtTr(totalsAll), sub: 'Đã cộng hao hụt', color: '#059669' },
      ]} />
      <div className="panel">
        <div className="table-wrap">
          <table className="erp-table">
            <thead><tr><th>Mã BOQ</th><th>Mã KS</th><th>Cơ hội / Khách hàng</th><th>KS dự toán</th><th>Hạng mục</th><th>Giá vốn gốc</th><th>Có hao hụt</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {rows.map((b) => {
                const tt = boqTotals(b.lines);
                return (
                  <tr key={b.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{b.code}</td>
                    <td className="mono">{survey(b.surveyId)?.code}</td>
                    <td><div style={{ fontWeight: 600 }}>{opp(b.opportunityId)?.name}</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{cust(b.customerId)?.shortName}</div></td>
                    <td>{empName(b.estimatorId)}</td>
                    <td>{b.lines.length}</td>
                    <td>{fmtVnd(tt.base)}</td>
                    <td style={{ fontWeight: 700 }}>{fmtVnd(tt.withWaste)}</td>
                    <td><Pill text={BOQ_STATUS_LABEL[b.status]} color={statusColor[b.status]} /></td>
                    <td><button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditId(b.id)}>Bóc tách</button></td>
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
        title={editing && `Bóc tách kỹ thuật • ${editing.code} ← ${survey(editing.surveyId)?.code ?? ''}`}
        footer={editing && <>
          {editing.status === 'DRAFT' && <button type="button" className="btn btn-secondary btn-sm" onClick={() => { patch(editing.id, (b) => ({ ...b, status: 'PENDING' })); toast('Đã gửi duyệt kỹ thuật'); }}><Send size={13} /> Gửi duyệt</button>}
          {editing.status !== 'APPROVED' && <button type="button" className="btn btn-teal btn-sm" onClick={() => { patch(editing.id, (b) => ({ ...b, status: 'APPROVED' })); toast('Đã duyệt kỹ thuật BOQ'); }}><CheckCircle2 size={13} /> Duyệt kỹ thuật</button>}
          <button type="button" className="btn btn-primary btn-sm" onClick={() => createQuote(editing)}>Lập Báo giá →</button>
        </>}
      >
        {editing && t && (
          <>
            <div className="kpi-grid">
              <div className="kpi-card"><div className="kpi-header">Chi phí gốc</div><div className="kpi-value" style={{ fontSize: 18 }}>{fmtVnd(t.base)}</div></div>
              <div className="kpi-card"><div className="kpi-header">Hao hụt TB</div><div className="kpi-value" style={{ fontSize: 18, color: '#d97706' }}>{t.avgWaste.toFixed(2)}%</div></div>
              <div className="kpi-card"><div className="kpi-header">Tổng giá vốn có hao hụt</div><div className="kpi-value" style={{ fontSize: 18, color: '#059669' }}>{fmtVnd(t.withWaste)}</div></div>
              <div className="kpi-card"><div className="kpi-header">Trạng thái</div><div><Pill text={BOQ_STATUS_LABEL[editing.status]} color={statusColor[editing.status]} /></div></div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select className="select" style={{ flex: 1, minWidth: 260 }} value={pickItem} onChange={(e) => setPickItem(e.target.value)}>
                <option value="">— Thêm hạng mục từ Danh mục 08 —</option>
                {db.catalog.map((c) => <option key={c.id} value={c.id}>{c.code} • {c.name} ({c.unit})</option>)}
              </select>
              <button type="button" className="btn btn-primary btn-sm" onClick={addLine}><Plus size={13} /> Thêm hạng mục</button>
            </div>
            <div className="table-wrap" style={{ border: '1px solid var(--border-color)', borderRadius: 8 }}>
              <table className="erp-table">
                <thead><tr><th>Hạng mục</th><th>ĐVT</th><th>KL bóc</th><th>Hao hụt %</th><th>Đơn giá vốn</th><th>KL có hao hụt</th><th>Thành tiền</th><th></th></tr></thead>
                <tbody>
                  {editing.lines.map((l) => (
                    <tr key={l.id}>
                      <td style={{ minWidth: 220 }}>{l.name}</td><td>{l.unit}</td>
                      <td><input className="input" style={{ width: 90 }} type="number" min={0} value={l.qty} onChange={(e) => patchLine(l.id, { qty: Number(e.target.value) })} /></td>
                      <td><input className="input" style={{ width: 70 }} type="number" min={0} step={0.5} value={l.wastePct} onChange={(e) => patchLine(l.id, { wastePct: Number(e.target.value) })} /></td>
                      <td><input className="input" style={{ width: 120 }} type="number" min={0} value={l.unitCost} onChange={(e) => patchLine(l.id, { unitCost: Number(e.target.value) })} /></td>
                      <td>{(l.qty * (1 + l.wastePct / 100)).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}</td>
                      <td style={{ fontWeight: 700 }}>{fmtVnd(l.qty * (1 + l.wastePct / 100) * l.unitCost)}</td>
                      <td><button type="button" className="btn btn-secondary btn-sm" style={{ color: '#dc2626' }} onClick={() => patch(editing.id, (b) => ({ ...b, lines: b.lines.filter((x) => x.id !== l.id) }))}><Trash2 size={12} /></button></td>
                    </tr>
                  ))}
                  {editing.lines.length === 0 && <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>Chưa có hạng mục — thêm từ Danh mục 08</td></tr>}
                </tbody>
              </table>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Báo giá đã lập từ BOQ này: {db.quotes.filter((x) => x.boqId === editing.id).map((x) => `${x.code} (v${x.version})`).join(', ') || 'chưa có'}</div>
          </>
        )}
      </Drawer>

      <Modal open={!!create} onClose={() => setCreate(null)} title="Tạo phiếu bóc tách BOQ" footer={<><button type="button" className="btn btn-secondary" onClick={() => setCreate(null)}>Hủy</button><button type="button" className="btn btn-primary" onClick={saveCreate}>Tạo & bóc tách</button></>}>
        {create && (
          <div style={gridForm}>
            <Field label="Phiếu khảo sát (KS-)"><select className="select" value={create.surveyId} onChange={(e) => setCreate({ ...create, surveyId: e.target.value })}>{db.surveys.map((s) => <option key={s.id} value={s.id}>{s.code} • {opp(s.opportunityId)?.name}</option>)}</select></Field>
            <Field label="KS dự toán"><select className="select" value={create.estimatorId} onChange={(e) => setCreate({ ...create, estimatorId: e.target.value })}>{emps.map((e) => <option key={e.id} value={e.id}>{e.id} • {e.name}</option>)}</select></Field>
          </div>
        )}
      </Modal>
    </>
  );
}

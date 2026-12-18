'use client';
// 03. Cơ hội & Pipeline
import React, { useMemo, useState } from 'react';
import { ChevronRight, KanbanSquare, Plus, Target } from 'lucide-react';
import { BUSINESS_LINE_LABEL, PIPELINE_STAGES, PRIORITY_LABEL, type BusinessLine, type Opportunity, type PipelineStage, type Priority } from './crm.types';
import { nextCode, uid } from './crmApiService';
import { copyJson, exportCsv, fmtTr, fmtVnd } from './exportUtils';
import { CustomerLogo, Field, Kanban, KpiGrid, Modal, PageHeader, Pill, ViewToggle, gridForm } from './crmUi';
import type { ScreenProps } from './screenProps';

const prioColor = (p: Priority) => (p === 'HIGH' ? '#dc2626' : p === 'MEDIUM' ? '#d97706' : '#64748b');

export default function CrmPipeline({ db, update, emps, empName, toast }: ScreenProps) {
  const [mode, setMode] = useState<'kanban' | 'table'>('kanban');
  const [q, setQ] = useState('');
  const [line, setLine] = useState<'ALL' | BusinessLine>('ALL');
  const [form, setForm] = useState<Omit<Opportunity, 'id' | 'code' | 'createdAt'> | null>(null);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.opportunities.filter((o) => (line === 'ALL' || o.businessLine === line) && (!s || `${o.code} ${o.name}`.toLowerCase().includes(s)));
  }, [db.opportunities, q, line]);

  const cust = (id: string) => db.customers.find((c) => c.id === id);

  const move = (id: string, stage: string) => {
    update((d) => ({ ...d, opportunities: d.opportunities.map((o) => (o.id === id ? { ...o, stage: stage as PipelineStage } : o)) }));
    toast(`Đã chuyển sang "${PIPELINE_STAGES.find((s) => s.key === stage)?.label}"`);
  };
  const stepNext = (o: Opportunity) => {
    const i = PIPELINE_STAGES.findIndex((s) => s.key === o.stage);
    if (i < PIPELINE_STAGES.length - 1) move(o.id, PIPELINE_STAGES[i + 1].key);
  };

  const save = () => {
    if (!form) return;
    if (!form.name.trim() || !form.customerId) return toast('Nhập tên cơ hội và chọn khách hàng', 'error');
    update((d) => ({ ...d, opportunities: [{ ...form, id: uid('o'), code: nextCode('CH', d.opportunities.map((o) => o.code)), createdAt: new Date().toISOString().slice(0, 10) }, ...d.opportunities] }));
    toast('Đã tạo cơ hội mới');
    setForm(null);
  };

  const open = rows.filter((o) => o.stage !== 'WON');
  const won = rows.filter((o) => o.stage === 'WON');

  return (
    <>
      <PageHeader
        icon={<KanbanSquare size={18} />}
        title="03. Cơ hội & Pipeline"
        subtitle="Tiếp nhận → Khảo sát → Thiết kế 3D → Báo giá BOQ → Đàm phán → Chốt HĐ"
        search={q}
        onSearch={setQ}
        filters={<>
          <select className="select" value={line} onChange={(e) => setLine(e.target.value as typeof line)}>
            <option value="ALL">Tất cả mảng KD</option>
            {Object.entries(BUSINESS_LINE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <ViewToggle value={mode} onChange={setMode} options={[{ key: 'kanban', label: 'Kanban' }, { key: 'table', label: 'Bảng' }]} />
        </>}
        onExportCsv={() => exportCsv('co-hoi-pipeline', rows, [
          { header: 'Mã', value: (o) => o.code }, { header: 'Cơ hội', value: (o) => o.name }, { header: 'Khách hàng', value: (o) => cust(o.customerId)?.name },
          { header: 'Mảng KD', value: (o) => BUSINESS_LINE_LABEL[o.businessLine] }, { header: 'Giai đoạn', value: (o) => PIPELINE_STAGES.find((s) => s.key === o.stage)?.label },
          { header: 'Giá trị', value: (o) => o.value }, { header: 'Ưu tiên', value: (o) => PRIORITY_LABEL[o.priority] }, { header: 'Sales', value: (o) => empName(o.salesId) },
        ])}
        onCopyJson={async () => toast((await copyJson(rows)) ? 'Đã copy JSON cơ hội' : 'Không copy được')}
        actions={<button type="button" className="btn btn-primary btn-sm" onClick={() => setForm({ name: '', customerId: db.customers[0]?.id ?? '', businessLine: 'TURNKEY', value: 500_000_000, priority: 'MEDIUM', stage: 'LEAD', salesId: emps[0]?.id ?? '', expectedClose: '' })}><Plus size={14} /> Tạo cơ hội</button>}
      />
      <KpiGrid items={[
        { label: 'Cơ hội đang mở', value: String(open.length), sub: fmtTr(open.reduce((s, o) => s + o.value, 0)), icon: <Target size={16} /> },
        { label: 'Đang đàm phán', value: String(rows.filter((o) => o.stage === 'NEGOTIATION').length), sub: fmtTr(rows.filter((o) => o.stage === 'NEGOTIATION').reduce((s, o) => s + o.value, 0)), color: '#454CF2' },
        { label: 'Đã chốt HĐ', value: String(won.length), sub: fmtTr(won.reduce((s, o) => s + o.value, 0)), color: '#059669' },
        { label: 'Ưu tiên cao', value: String(open.filter((o) => o.priority === 'HIGH').length), sub: 'Cần theo sát hằng tuần', color: '#dc2626' },
      ]} />
      <div className="panel" style={{ padding: mode === 'kanban' ? 12 : 0 }}>
        {mode === 'kanban' ? (
          <Kanban
            columns={PIPELINE_STAGES}
            items={rows}
            stageOf={(o) => o.stage}
            onMove={move}
            renderCard={(o) => {
              const c = cust(o.customerId);
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><CustomerLogo c={c} size={22} /><span className="mono" style={{ color: 'var(--text-muted)' }}>{o.code}</span><span style={{ marginLeft: 'auto' }}><Pill text={PRIORITY_LABEL[o.priority]} color={prioColor(o.priority)} /></span></div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{o.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{BUSINESS_LINE_LABEL[o.businessLine]} • {empName(o.salesId)}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b style={{ fontSize: 13 }}>{fmtTr(o.value)}</b>
                    {o.stage !== 'WON' && <button type="button" className="btn btn-secondary btn-sm" onClick={() => stepNext(o)}>Chuyển bước <ChevronRight size={12} /></button>}
                  </div>
                </div>
              );
            }}
          />
        ) : (
          <div className="table-wrap">
            <table className="erp-table">
              <thead><tr><th>Mã</th><th>Cơ hội</th><th>Khách hàng</th><th>Mảng KD</th><th>Giai đoạn</th><th>Giá trị</th><th>Ưu tiên</th><th>Sales</th><th></th></tr></thead>
              <tbody>
                {rows.map((o) => {
                  const st = PIPELINE_STAGES.find((s) => s.key === o.stage)!;
                  return (
                    <tr key={o.id}>
                      <td className="mono">{o.code}</td><td style={{ fontWeight: 600 }}>{o.name}</td><td>{cust(o.customerId)?.shortName}</td>
                      <td>{BUSINESS_LINE_LABEL[o.businessLine]}</td>
                      <td><select className="select" style={{ height: 30, color: st.color, fontWeight: 600 }} value={o.stage} onChange={(e) => move(o.id, e.target.value)}>{PIPELINE_STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select></td>
                      <td style={{ fontWeight: 700 }}>{fmtVnd(o.value)}</td>
                      <td><Pill text={PRIORITY_LABEL[o.priority]} color={prioColor(o.priority)} /></td>
                      <td>{empName(o.salesId)}</td>
                      <td>{o.stage !== 'WON' && <button type="button" className="btn btn-secondary btn-sm" onClick={() => stepNext(o)}>Chuyển bước</button>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} title="Tạo mới cơ hội bán hàng" footer={<><button type="button" className="btn btn-secondary" onClick={() => setForm(null)}>Hủy</button><button type="button" className="btn btn-primary" onClick={save}>Tạo cơ hội</button></>}>
        {form && (
          <div style={gridForm}>
            <Field label="Tên cơ hội *" span><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Khách hàng *"><select className="select" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>{db.customers.map((c) => <option key={c.id} value={c.id}>{c.shortName} • {c.name}</option>)}</select></Field>
            <Field label="Mảng kinh doanh"><select className="select" value={form.businessLine} onChange={(e) => setForm({ ...form, businessLine: e.target.value as BusinessLine })}>{Object.entries(BUSINESS_LINE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Giá trị dự kiến (VND)"><input className="input" type="number" min={0} step={10_000_000} value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} /></Field>
            <Field label="Ưu tiên"><select className="select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>{Object.entries(PRIORITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Sales phụ trách"><select className="select" value={form.salesId} onChange={(e) => setForm({ ...form, salesId: e.target.value })}>{emps.map((e) => <option key={e.id} value={e.id}>{e.id} • {e.name}</option>)}</select></Field>
            <Field label="Dự kiến chốt"><input className="input" type="date" value={form.expectedClose} onChange={(e) => setForm({ ...form, expectedClose: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
    </>
  );
}

'use client';
// 04. Khảo sát & Thiết kế 3D
import React, { useMemo, useState } from 'react';
import { ChevronRight, Pencil, Plus, Ruler } from 'lucide-react';
import { SURVEY_STAGES, type Survey, type SurveyStage } from './crm.types';
import { nextCode, uid } from './crmApiService';
import { copyJson, exportCsv } from './exportUtils';
import { Field, Kanban, KpiGrid, Modal, PageHeader, Pill, SectionTitle, ViewToggle, gridForm } from './crmUi';
import type { ScreenProps } from './screenProps';

type Form = Omit<Survey, 'id' | 'code'> & { id?: string };

export default function CrmSurveys({ db, update, emps, empName, toast }: ScreenProps) {
  const [mode, setMode] = useState<'table' | 'kanban'>('table');
  const [q, setQ] = useState('');
  const [form, setForm] = useState<Form | null>(null);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.surveys.filter((v) => !s || `${v.code} ${v.address}`.toLowerCase().includes(s));
  }, [db.surveys, q]);

  const opp = (id: string) => db.opportunities.find((o) => o.id === id);
  const cust = (id: string) => db.customers.find((c) => c.id === id);

  const move = (id: string, stage: string) => {
    update((d) => ({ ...d, surveys: d.surveys.map((s) => (s.id === id ? { ...s, stage: stage as SurveyStage } : s)) }));
    toast(`Đã chuyển sang "${SURVEY_STAGES.find((s) => s.key === stage)?.label}"`);
  };
  const stepNext = (s: Survey) => {
    const i = SURVEY_STAGES.findIndex((x) => x.key === s.stage);
    if (i < SURVEY_STAGES.length - 1) move(s.id, SURVEY_STAGES[i + 1].key);
  };

  const openCreate = () => {
    const o = db.opportunities.find((x) => x.stage !== 'WON') ?? db.opportunities[0];
    setForm({ opportunityId: o?.id ?? '', customerId: o?.customerId ?? '', address: cust(o?.customerId ?? '')?.deliveryAddress ?? '', scheduledDate: new Date().toISOString().slice(0, 10), stage: 'PENDING', areaM2: 0, ceilingHeight: 0, hasFreightElevator: false, hasThreePhase: false, architectId: emps[0]?.id ?? '', materialNotes: '' });
  };

  const save = () => {
    if (!form) return;
    if (!form.opportunityId || !form.address.trim()) return toast('Chọn cơ hội và nhập địa chỉ khảo sát', 'error');
    update((d) => {
      if (form.id) return { ...d, surveys: d.surveys.map((s) => (s.id === form.id ? { ...s, ...form, id: s.id } : s)) };
      const { id: _x, ...rest } = form;
      void _x;
      return { ...d, surveys: [{ ...rest, id: uid('s'), code: nextCode('KS', d.surveys.map((s) => s.code)) }, ...d.surveys] };
    });
    toast(form.id ? 'Đã cập nhật phiếu khảo sát' : 'Đã tạo phiếu khảo sát mới');
    setForm(null);
  };

  const createBtn = <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}><Plus size={14} /> Tạo mới khảo sát</button>;

  return (
    <>
      <PageHeader
        icon={<Ruler size={18} />}
        color="#8b5cf6"
        title="04. Khảo sát & Thiết kế 3D"
        subtitle="Đo hiện trạng, checklist mặt bằng & tiến độ bản vẽ"
        search={q}
        onSearch={setQ}
        filters={<ViewToggle value={mode} onChange={setMode} options={[{ key: 'table', label: 'Bảng' }, { key: 'kanban', label: 'Kanban' }]} />}
        onExportCsv={() => exportCsv('khao-sat-thiet-ke', rows, [
          { header: 'Mã KS', value: (s) => s.code }, { header: 'Cơ hội', value: (s) => opp(s.opportunityId)?.name }, { header: 'Địa chỉ', value: (s) => s.address },
          { header: 'Ngày KS', value: (s) => s.scheduledDate }, { header: 'Trạng thái', value: (s) => SURVEY_STAGES.find((x) => x.key === s.stage)?.label },
          { header: 'Diện tích m2', value: (s) => s.areaM2 }, { header: 'Trần (m)', value: (s) => s.ceilingHeight }, { header: 'Thang máy tải', value: (s) => (s.hasFreightElevator ? 'Có' : 'Không') },
          { header: 'Điện 3 pha', value: (s) => (s.hasThreePhase ? 'Có' : 'Không') }, { header: 'KTS', value: (s) => empName(s.architectId) },
        ])}
        onCopyJson={async () => toast((await copyJson(rows)) ? 'Đã copy JSON khảo sát' : 'Không copy được')}
        actions={createBtn}
      />
      <KpiGrid items={[
        { label: 'Tổng phiếu khảo sát', value: String(db.surveys.length), sub: `${db.surveys.reduce((s, v) => s + v.areaM2, 0).toLocaleString('vi-VN')} m² đã đo`, icon: <Ruler size={16} /> },
        { label: 'Chờ khảo sát', value: String(db.surveys.filter((s) => s.stage === 'PENDING').length), sub: 'Cần xếp lịch đo', color: '#64748b' },
        { label: 'Đang lên 3D', value: String(db.surveys.filter((s) => s.stage === 'MODELING').length), sub: 'KTS đang dựng phối cảnh', color: '#8b5cf6' },
        { label: 'Xong BV kỹ thuật', value: String(db.surveys.filter((s) => s.stage === 'TECH_DONE').length), sub: 'Sẵn sàng bóc tách BOQ', color: '#059669' },
      ]} />
      <div className="panel" style={{ padding: mode === 'kanban' ? 12 : 0 }}>
        {mode === 'kanban' ? (
          <Kanban columns={SURVEY_STAGES} items={rows} stageOf={(s) => s.stage} onMove={move} renderCard={(s) => (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="mono" style={{ color: 'var(--text-muted)' }}>{s.code}</span><span style={{ fontSize: 12 }}>{s.scheduledDate}</span></div>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{opp(s.opportunityId)?.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{s.address}</div>
              <div style={{ fontSize: 12 }}>📐 {s.areaM2} m² • KTS {empName(s.architectId)}</div>
              <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm({ ...s })}><Pencil size={12} /></button>
                {s.stage !== 'TECH_DONE' && <button type="button" className="btn btn-secondary btn-sm" onClick={() => stepNext(s)}>Chuyển bước <ChevronRight size={12} /></button>}
              </div>
            </div>
          )} />
        ) : (
          <div className="table-wrap">
            <table className="erp-table">
              <thead><tr><th>Mã KS</th><th>Cơ hội / Khách hàng</th><th>Địa chỉ</th><th>Ngày</th><th>Checklist mặt bằng</th><th>KTS</th><th>Trạng thái</th><th></th></tr></thead>
              <tbody>
                {rows.map((s) => {
                  const st = SURVEY_STAGES.find((x) => x.key === s.stage)!;
                  return (
                    <tr key={s.id}>
                      <td className="mono">{s.code}</td>
                      <td><div style={{ fontWeight: 600 }}>{opp(s.opportunityId)?.name}</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{cust(s.customerId)?.shortName}</div></td>
                      <td style={{ maxWidth: 220 }}>{s.address}</td>
                      <td>{s.scheduledDate}</td>
                      <td style={{ fontSize: 12 }}>{s.areaM2} m² • trần {s.ceilingHeight}m<br />{s.hasFreightElevator ? '✅' : '❌'} Thang máy tải • {s.hasThreePhase ? '✅' : '❌'} Điện 3 pha</td>
                      <td>{empName(s.architectId)}</td>
                      <td><Pill text={st.label} color={st.color} /></td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm({ ...s })}><Pencil size={12} /></button>{' '}
                        {s.stage !== 'TECH_DONE' && <button type="button" className="btn btn-secondary btn-sm" onClick={() => stepNext(s)}>Chuyển bước</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} width={720} title={form?.id ? 'Cập nhật phiếu khảo sát' : 'Tạo mới phiếu khảo sát'} footer={<><button type="button" className="btn btn-secondary" onClick={() => setForm(null)}>Hủy</button><button type="button" className="btn btn-primary" onClick={save}>Lưu phiếu</button></>}>
        {form && (
          <>
            <div style={gridForm}>
              <Field label="Cơ hội liên kết *"><select className="select" value={form.opportunityId} onChange={(e) => { const o = opp(e.target.value); setForm({ ...form, opportunityId: e.target.value, customerId: o?.customerId ?? '' }); }}>{db.opportunities.map((o) => <option key={o.id} value={o.id}>{o.code} • {o.name}</option>)}</select></Field>
              <Field label="Ngày khảo sát"><input className="input" type="date" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} /></Field>
              <Field label="Địa chỉ khảo sát *" span><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
              <Field label="KTS phụ trách"><select className="select" value={form.architectId} onChange={(e) => setForm({ ...form, architectId: e.target.value })}>{emps.map((e) => <option key={e.id} value={e.id}>{e.id} • {e.name}</option>)}</select></Field>
              <Field label="Trạng thái"><select className="select" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value as SurveyStage })}>{SURVEY_STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select></Field>
            </div>
            <SectionTitle>Checklist mặt bằng thực tế</SectionTitle>
            <div style={gridForm}>
              <Field label="Diện tích (m²)"><input className="input" type="number" min={0} value={form.areaM2} onChange={(e) => setForm({ ...form, areaM2: Number(e.target.value) })} /></Field>
              <Field label="Chiều cao trần (m)"><input className="input" type="number" min={0} step={0.1} value={form.ceilingHeight} onChange={(e) => setForm({ ...form, ceilingHeight: Number(e.target.value) })} /></Field>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={form.hasFreightElevator} onChange={(e) => setForm({ ...form, hasFreightElevator: e.target.checked })} /> Có thang máy tải ván MDF (1220×2440)</label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={form.hasThreePhase} onChange={(e) => setForm({ ...form, hasThreePhase: e.target.checked })} /> Có điện 3 pha thi công</label>
              <Field label="Ghi chú vật liệu" span><textarea className="input" style={{ height: 70, padding: 10 }} value={form.materialNotes} onChange={(e) => setForm({ ...form, materialNotes: e.target.value })} /></Field>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}

'use client';
// 07. Hợp đồng & Phụ lục
import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Factory, FileSignature, PenLine } from 'lucide-react';
import { CONTRACT_STATUS_LABEL, CONTRACT_TYPE_LABEL, type Contract, type ContractStatus, type ContractType } from './crm.types';
import { copyJson, exportCsv, fmtTr, fmtVnd } from './exportUtils';
import { CustomerLogo, Drawer, KpiGrid, PageHeader, Pill } from './crmUi';
import type { ScreenProps } from './screenProps';

const statusColor: Record<ContractStatus, string> = { DRAFT: '#64748b', SIGNED: '#454CF2', IN_PRODUCTION: '#d97706', COMPLETED: '#059669' };
const paidOf = (c: Contract) => c.milestones.filter((m) => m.paid).reduce((s, m) => s + (c.value * m.pct) / 100, 0);

export default function CrmContracts({ db, update, toast }: ScreenProps) {
  const [q, setQ] = useState('');
  const [type, setType] = useState<'ALL' | ContractType>('ALL');
  const [msId, setMsId] = useState<string | null>(null);

  const cust = (id: string) => db.customers.find((c) => c.id === id);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.contracts.filter((c) => (type === 'ALL' || c.type === type) && (!s || `${c.code} ${c.name}`.toLowerCase().includes(s)));
  }, [db.contracts, q, type]);

  const ms = db.contracts.find((c) => c.id === msId);
  const patch = (id: string, fn: (c: Contract) => Contract) => update((d) => ({ ...d, contracts: d.contracts.map((c) => (c.id === id ? fn(c) : c)) }));

  const toggle = (c: Contract, mid: string) => {
    patch(c.id, (x) => ({ ...x, milestones: x.milestones.map((m) => (m.id === mid ? { ...m, paid: !m.paid, paidDate: !m.paid ? new Date().toISOString().slice(0, 10) : undefined } : m)) }));
    toast('Đã cập nhật đợt thanh toán');
  };

  const totalValue = db.contracts.reduce((s, c) => s + c.value, 0);
  const totalPaid = db.contracts.reduce((s, c) => s + paidOf(c), 0);

  return (
    <>
      <PageHeader
        icon={<FileSignature size={18} />}
        color="#059669"
        title="07. Hợp đồng & Phụ lục"
        subtitle="Hợp đồng gốc • phụ lục • PO gia công • đợt thanh toán"
        search={q}
        onSearch={setQ}
        filters={<select className="select" value={type} onChange={(e) => setType(e.target.value as typeof type)}><option value="ALL">Tất cả loại</option>{Object.entries(CONTRACT_TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}
        onExportCsv={() => exportCsv('hop-dong', rows, [
          { header: 'Mã', value: (c) => c.code }, { header: 'Loại', value: (c) => CONTRACT_TYPE_LABEL[c.type] }, { header: 'Tên', value: (c) => c.name },
          { header: 'Khách hàng', value: (c) => cust(c.customerId)?.name }, { header: 'Giá trị', value: (c) => c.value }, { header: 'Đã thu', value: (c) => paidOf(c) },
          { header: 'Còn nợ', value: (c) => c.value - paidOf(c) }, { header: 'Ngày ký', value: (c) => c.signedDate }, { header: 'Trạng thái', value: (c) => CONTRACT_STATUS_LABEL[c.status] },
        ])}
        onCopyJson={async () => toast((await copyJson(rows)) ? 'Đã copy JSON hợp đồng' : 'Không copy được')}
      />
      <KpiGrid items={[
        { label: 'Tổng giá trị HĐ', value: fmtTr(totalValue), sub: `${db.contracts.length} hợp đồng / phụ lục / PO`, icon: <FileSignature size={16} />, color: '#454CF2' },
        { label: 'Đã thu', value: fmtTr(totalPaid), sub: `${totalValue ? Math.round((totalPaid / totalValue) * 100) : 0}% giá trị`, color: '#059669' },
        { label: 'Công nợ còn lại', value: fmtTr(totalValue - totalPaid), sub: 'Theo milestones chưa thu', color: '#d97706' },
        { label: 'Đã đẩy Xưởng', value: String(db.contracts.filter((c) => c.status === 'IN_PRODUCTION').length), sub: 'Lệnh sản xuất đang chạy', color: '#8b5cf6', icon: <Factory size={16} /> },
      ]} />
      <div className="panel">
        <div className="table-wrap">
          <table className="erp-table">
            <thead><tr><th>Mã</th><th>Loại</th><th>Hợp đồng</th><th>Khách hàng</th><th>Giá trị</th><th style={{ minWidth: 180 }}>Tiến độ thu tiền</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {rows.map((c) => {
                const paid = paidOf(c);
                const pct = c.value ? Math.round((paid / c.value) * 100) : 0;
                const parent = c.parentId ? db.contracts.find((x) => x.id === c.parentId) : undefined;
                return (
                  <tr key={c.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{c.code}</td>
                    <td><Pill text={CONTRACT_TYPE_LABEL[c.type]} color={c.type === 'OEM_PO' ? '#8b5cf6' : c.type === 'APPENDIX' ? '#0ea5e9' : '#454CF2'} /></td>
                    <td><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{parent ? `Thuộc ${parent.code} • ` : ''}Ký: {c.signedDate || 'chưa ký'}</div></td>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CustomerLogo c={cust(c.customerId)} size={26} />{cust(c.customerId)?.shortName}</div></td>
                    <td style={{ fontWeight: 700 }}>{fmtVnd(c.value)}</td>
                    <td>
                      <div style={{ height: 8, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}><div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? '#059669' : '#454CF2' }} /></div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 3 }}>{pct}% • đã thu {fmtTr(paid)}</div>
                    </td>
                    <td><Pill text={CONTRACT_STATUS_LABEL[c.status]} color={statusColor[c.status]} /></td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMsId(c.id)}>Đợt thanh toán</button>{' '}
                      {c.status === 'DRAFT' && <button type="button" className="btn btn-secondary btn-sm" onClick={() => { patch(c.id, (x) => ({ ...x, status: 'SIGNED', signedDate: new Date().toISOString().slice(0, 10) })); toast('Đã xác nhận ký hợp đồng'); }}><PenLine size={12} /> Ký</button>}
                      {c.status === 'SIGNED' && <button type="button" className="btn btn-primary btn-sm" onClick={() => { patch(c.id, (x) => ({ ...x, status: 'IN_PRODUCTION' })); toast(`Đã đẩy ${c.code} sang Dự án / Lệnh sản xuất Xưởng`); }}><Factory size={12} /> Đẩy Xưởng</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Drawer open={!!ms} onClose={() => setMsId(null)} width={560} title={ms && `Đợt thanh toán • ${ms.code}`}
        footer={ms && ms.status === 'IN_PRODUCTION' && ms.milestones.every((m) => m.paid) ? <button type="button" className="btn btn-teal btn-sm" onClick={() => { patch(ms.id, (x) => ({ ...x, status: 'COMPLETED' })); toast('Hợp đồng đã hoàn tất'); }}>Đánh dấu hoàn tất HĐ</button> : undefined}>
        {ms && (
          <>
            <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>
              <div className="kpi-card"><div className="kpi-header">Giá trị</div><div className="kpi-value" style={{ fontSize: 16 }}>{fmtVnd(ms.value)}</div></div>
              <div className="kpi-card"><div className="kpi-header">Đã thu</div><div className="kpi-value" style={{ fontSize: 16, color: '#059669' }}>{fmtVnd(paidOf(ms))}</div></div>
              <div className="kpi-card"><div className="kpi-header">Còn nợ</div><div className="kpi-value" style={{ fontSize: 16, color: '#d97706' }}>{fmtVnd(ms.value - paidOf(ms))}</div></div>
            </div>
            {ms.milestones.map((m) => (
              <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, border: '1px solid var(--border-color)', borderRadius: 10, background: m.paid ? '#ecfdf5' : '#fff' }}>
                <button type="button" onClick={() => toggle(ms, m.id)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: m.paid ? '#059669' : '#94a3b8' }} aria-label="Đánh dấu đã thu">
                  {m.paid ? <CheckCircle2 size={22} /> : <Circle size={22} />}
                </button>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{m.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Hạn: {m.dueDate || '—'}{m.paid ? ` • Đã thu ${m.paidDate}` : ''}</div>
                </div>
                <div style={{ textAlign: 'right' }}><div style={{ fontWeight: 700 }}>{fmtVnd((ms.value * m.pct) / 100)}</div><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.pct}%</div></div>
              </div>
            ))}
          </>
        )}
      </Drawer>
    </>
  );
}

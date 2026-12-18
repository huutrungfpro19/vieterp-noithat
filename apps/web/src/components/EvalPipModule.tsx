'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Plus, Search, Target, X } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { EvalPipRecord } from '@/lib/evaluationApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

export default function EvalPipModule({ specData, onSuiteAction }: Props) {
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    employeeId: 'NV005',
    cycleId: 'DG-Q4-2026',
    mentorId: 'NV002',
    weakAreas: '',
    actionPlan: '',
    durationDays: 30,
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const empName = (id: string) => specData.employees.find((e) => e.emp_id === id)?.full_name ?? id;

  const rows = useMemo(() => {
    const raw = (specData.evalPips ?? []) as unknown as EvalPipRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => !q || `${r.pip_code} ${r.employee_id} ${empName(r.employee_id)} ${r.weak_areas}`.toLowerCase().includes(q));
  }, [specData.evalPips, search, specData.employees]);

  const stats = useMemo(() => {
    const total = rows.length;
    const inProgress = rows.filter((r) => r.outcome === 'in_progress').length;
    const passed = rows.filter((r) => r.outcome === 'passed').length;
    const ack = rows.filter((r) => r.employee_acknowledged).length;
    return { total, inProgress, passed, ack };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaPIP,MaNV,HoTen,Mentor,DiemYeu,KeHoach,ThoiHanNgay,NgayDanhGia,KetQua\n';
    const body = rows.map((r) => `${r.pip_code},${r.employee_id},"${empName(r.employee_id)}",${r.mentor_id},"${r.weak_areas}","${r.action_plan}",${r.duration_days},${r.review_date},${r.outcome}`).join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '8.7_ke_hoach_pip.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Kế hoạch PIP');
  };

  const copyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(rows, null, 2));
    showToast('Đã copy JSON (NocoBase) vào clipboard');
  };

  return (
    <div className="panel">
      {toast && (
        <div style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 9999, background: '#0f172a', color: '#fff', padding: '10px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600 }}>
          {toast}
        </div>
      )}

      <div className="panel-header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Target size={18} /> 8.7 Phản hồi &amp; Kế hoạch Cải thiện Cá nhân – PIP (`evaluation_pip`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Theo dõi lộ trình cải thiện 30/60 ngày kèm Mentor hướng dẫn cho nhân sự xếp loại C/D
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mã PIP / nhân viên..." style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }} />
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Lập PIP mới
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}><Download size={14} /> Xuất CSV</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}><Copy size={14} /> Copy JSON</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng hồ sơ PIP</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#854d0e' }}>Đang theo dõi</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#a16207' }}>{stats.inProgress}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Cải thiện đạt</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.passed}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>NV đã xác nhận</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.ack}</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Mã PIP</th>
              <th>Nhân viên</th>
              <th>Mentor</th>
              <th>Điểm cần cải thiện</th>
              <th>Kế hoạch hành động</th>
              <th>Thời hạn</th>
              <th>Kết quả</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.pip_code}>
                <td className="mono" style={{ fontWeight: 600 }}>{r.pip_code}</td>
                <td style={{ fontWeight: 600 }}>{empName(r.employee_id)}</td>
                <td>{empName(r.mentor_id)}</td>
                <td style={{ fontSize: 12 }}>{r.weak_areas}</td>
                <td style={{ fontSize: 12 }}>{r.action_plan}</td>
                <td className="mono">{r.duration_days}n ({r.review_date})</td>
                <td>
                  <span className={`badge ${r.outcome === 'passed' ? 'badge-success' : r.outcome === 'failed' ? 'badge-danger' : 'badge-warning'}`}>
                    {r.outcome === 'passed' ? 'Đạt PIP' : r.outcome === 'failed' ? 'Không đạt' : 'Đang thực hiện'}
                  </span>
                </td>
                <td>
                  {r.outcome === 'in_progress' && (
                    <div className="toolbar">
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => onSuiteAction({ action: 'COMPLETE_PIP', pipCode: r.pip_code, outcome: 'passed' }, `Đã chốt ${r.pip_code}: Đạt`)}>
                        <Check size={12} /> Đạt
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSuiteAction({ action: 'COMPLETE_PIP', pipCode: r.pip_code, outcome: 'failed' }, `Đã chốt ${r.pip_code}: Không đạt`)}>
                        Không đạt
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <form
            style={{ width: 440, maxWidth: '95%', background: '#fff', borderRadius: 10, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
            onSubmit={async (e) => {
              e.preventDefault();
              await onSuiteAction({ action: 'CREATE_EVAL_PIP', ...form }, 'Đã lập kế hoạch PIP mới');
              setShowModal(false);
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Lập Kế hoạch Cải thiện (PIP)</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}><X size={14} /></button>
            </div>
            <input required placeholder="Mã NV" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input required placeholder="Điểm yếu cần khắc phục" value={form.weakAreas} onChange={(e) => setForm({ ...form, weakAreas: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <textarea required placeholder="Kế hoạch hành động cụ thể..." value={form.actionPlan} onChange={(e) => setForm({ ...form, actionPlan: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <select value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: Number(e.target.value) })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }}>
              <option value={30}>Lộ trình 30 ngày</option>
              <option value={60}>Lộ trình 60 ngày</option>
            </select>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
              <button type="submit" className="btn btn-primary">Lưu PIP</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

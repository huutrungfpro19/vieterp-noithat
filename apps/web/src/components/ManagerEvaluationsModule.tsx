'use client';

import React, { useMemo, useState } from 'react';
import { Copy, Download, Search, UserCheck } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { ManagerEvalRecord } from '@/lib/evaluationApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

export default function ManagerEvaluationsModule({ specData, onSuiteAction }: Props) {
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const empName = (id: string) => specData.employees.find((e) => e.emp_id === id)?.full_name ?? id;
  const deptOf = (id: string) => {
    const emp = specData.employees.find((e) => e.emp_id === id);
    return specData.departments.find((d) => d.dept_id === emp?.dept_id)?.dept_name ?? 'Phòng ban';
  };

  const rows = useMemo(() => {
    const raw = (specData.managerEvaluations ?? []) as unknown as ManagerEvalRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (gradeFilter !== 'ALL' && r.grade !== gradeFilter) return false;
      if (q && !`${r.mgr_eval_id} ${r.employee_id} ${empName(r.employee_id)} ${r.strengths}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.managerEvaluations, gradeFilter, search, specData.employees]);

  const stats = useMemo(() => {
    const total = rows.length;
    const reviewed = rows.filter((r) => r.status === 'reviewed').length;
    const gradeA = rows.filter((r) => r.grade === 'A').length;
    const avgFinal = total ? (rows.reduce((s, r) => s + Number(r.final_score || 0), 0) / total).toFixed(1) : '0';
    return { total, reviewed, gradeA, avgFinal };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaPhieu,KyDG,MaNV,HoTen,QuanLy,Diem360,DiemTong,XepLoai,DiemManh,CanCaiThien,TrangThai\n';
    const body = rows.map((r) => `${r.mgr_eval_id},${r.cycle_id},${r.employee_id},"${empName(r.employee_id)}",${r.manager_id},${r.peer_360_score ?? ''},${r.final_score},${r.grade},"${r.strengths}","${r.improvements}",${r.status}`).join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '8.4_quan_ly_cham_diem.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Quản lý chấm điểm');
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
            <UserCheck size={18} /> 8.4 Quản lý trực tiếp Chấm điểm &amp; Đánh giá 360° (`manager_evaluations`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Chấm điểm chính thức, ghi nhận đánh giá chéo 360° (Kỹ thuật ↔ Xưởng ↔ Công trình) &amp; đẩy sang Hội đồng 8.5
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm nhân viên..." style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }} />
          </div>
          <select value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)} style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}>
            <option value="ALL">Tất cả xếp loại</option>
            <option value="A">Hạng A (≥ 90)</option>
            <option value="B">Hạng B (75–89)</option>
            <option value="C">Hạng C (60–74)</option>
            <option value="D">Hạng D (&lt; 60)</option>
          </select>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}><Download size={14} /> Xuất CSV</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}><Copy size={14} /> Copy JSON</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng phiếu đánh giá</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Quản lý đã chấm</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.reviewed} / {stats.total}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Đạt Hạng A</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.gradeA} NV</div>
        </div>
        <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#854d0e' }}>Điểm tổng TB</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#a16207' }}>{stats.avgFinal} đ</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Nhân viên</th>
              <th>Quản lý chấm</th>
              <th>Điểm 360°</th>
              <th>Điểm tổng</th>
              <th>Xếp loại</th>
              <th>Điểm mạnh &amp; Cần cải thiện</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.mgr_eval_id}>
                <td style={{ fontWeight: 600 }}>{empName(r.employee_id)} <div className="mono" style={{ fontSize: 11, color: '#64748b' }}>{r.employee_id}</div></td>
                <td>{empName(r.manager_id)}</td>
                <td className="mono">{r.peer_360_score ?? '—'}</td>
                <td className="mono" style={{ fontWeight: 700 }}>{r.final_score}</td>
                <td>
                  <span className={`badge ${r.grade === 'A' ? 'badge-success' : r.grade === 'B' ? 'badge-info' : r.grade === 'C' ? 'badge-warning' : 'badge-danger'}`}>
                    Hạng {r.grade}
                  </span>
                </td>
                <td style={{ fontSize: 12 }}>
                  <div><strong>Mạnh:</strong> {r.strengths}</div>
                  <div style={{ color: '#64748b' }}><strong>Cải thiện:</strong> {r.improvements}</div>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onSuiteAction({ action: 'SAVE_MANAGER_EVAL', cycleId: r.cycle_id, employeeId: r.employee_id, finalScore: r.final_score, peer360Score: r.peer_360_score, strengths: r.strengths, improvements: r.improvements, department: deptOf(r.employee_id) }, `Đã đẩy ${empName(r.employee_id)} sang Hội đồng 8.5`)}
                  >
                    Đẩy Hội đồng 8.5
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

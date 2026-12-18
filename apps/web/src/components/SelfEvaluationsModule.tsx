'use client';

import React, { useMemo, useState } from 'react';
import { Copy, Download, FileEdit, RefreshCw, Search, Send } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SelfEvalRecord } from '@/lib/evaluationApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

export default function SelfEvaluationsModule({ specData, onSuiteAction }: Props) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const empName = (id: string) => specData.employees.find((e) => e.emp_id === id)?.full_name ?? id;

  const rows = useMemo(() => {
    const raw = (specData.selfEvaluations ?? []) as unknown as SelfEvalRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (q && !`${r.self_eval_id} ${r.cycle_id} ${r.employee_id} ${empName(r.employee_id)}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.selfEvaluations, statusFilter, search, specData.employees]);

  const stats = useMemo(() => {
    const total = rows.length;
    const submitted = rows.filter((r) => r.status === 'submitted').length;
    const avgScore = total ? (rows.reduce((s, r) => s + Number(r.self_total_score || 0), 0) / total).toFixed(1) : '0';
    const avgTrain = total ? (rows.reduce((s, r) => s + Number(r.system_training_hours || 0), 0) / total).toFixed(1) : '0';
    return { total, submitted, avgScore, avgTrain };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaPhieu,KyDG,MaNV,HoTen,DiemTuCham,NgayCong4.2,DiTre,GioDaoTao7.8,ThanhTich,TrangThai\n';
    const body = rows.map((r) => `${r.self_eval_id},${r.cycle_id},${r.employee_id},"${empName(r.employee_id)}",${r.self_total_score},${r.system_attendance_days},${r.system_late_count},${r.system_training_hours},"${r.achievements}",${r.status}`).join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '8.3_tu_danh_gia.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Phiếu Tự đánh giá');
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
            <FileEdit size={18} /> 8.3 Phiếu Tự đánh giá &amp; Kéo dữ liệu thực tế (`self_evaluations`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Tự động đối chiếu ngày công (4.2), giờ đào tạo (7.8) &amp; Khen thưởng/Kỷ luật (2.6) ngay trên phiếu
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm nhân viên / kỳ..." style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }} />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}>
            <option value="ALL">Tất cả trạng thái</option>
            <option value="draft">Đang nháp</option>
            <option value="submitted">Đã nộp</option>
          </select>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}><Download size={14} /> Xuất CSV</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}><Copy size={14} /> Copy JSON</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng phiếu tự ĐG</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Đã nộp quản lý</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.submitted} / {stats.total}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Điểm tự chấm TB</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.avgScore} đ</div>
        </div>
        <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#854d0e' }}>Giờ đào tạo TB (7.8)</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#a16207' }}>{stats.avgTrain}h</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Kỳ ĐG</th>
              <th>Nhân viên</th>
              <th>Điểm tự chấm</th>
              <th>Dữ liệu công (4.2)</th>
              <th>Giờ học (7.8)</th>
              <th>Khen thưởng / KL (2.6)</th>
              <th>Thành tích nổi bật</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.self_eval_id}>
                <td className="mono">{r.cycle_id}</td>
                <td style={{ fontWeight: 600 }}>{empName(r.employee_id)}</td>
                <td className="mono" style={{ fontWeight: 700 }}>{r.self_total_score}</td>
                <td className="mono">{r.system_attendance_days}c ({r.system_late_count} trễ)</td>
                <td className="mono">{r.system_training_hours}h</td>
                <td style={{ fontSize: 12 }}>{r.system_reward_discipline_summary}</td>
                <td style={{ fontSize: 12 }}>{r.achievements}</td>
                <td>
                  <span className={`badge ${r.status === 'submitted' ? 'badge-success' : 'badge-warning'}`}>
                    {r.status === 'submitted' ? 'Đã nộp' : 'Bản nháp'}
                  </span>
                </td>
                <td>
                  <div className="toolbar">
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSuiteAction({ action: 'PULL_SYSTEM_DATA_83', cycleId: r.cycle_id, employeeId: r.employee_id }, `Đã kéo công & đào tạo mới nhất cho ${empName(r.employee_id)}`)}>
                      <RefreshCw size={12} /> Kéo DL
                    </button>
                    {r.status === 'draft' && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => onSuiteAction({ action: 'SUBMIT_SELF_EVAL', cycleId: r.cycle_id, employeeId: r.employee_id, selfTotalScore: r.self_total_score, achievements: r.achievements }, `Đã nộp phiếu tự ĐG của ${empName(r.employee_id)}`)}>
                        <Send size={12} /> Nộp
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

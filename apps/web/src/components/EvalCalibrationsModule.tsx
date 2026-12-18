'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Copy, Download, Scale, Search } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { EvalCalibrationRecord } from '@/lib/evaluationApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

export default function EvalCalibrationsModule({ specData, onSuiteAction }: Props) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const empName = (id: string) => specData.employees.find((e) => e.emp_id === id)?.full_name ?? id;

  const rows = useMemo(() => {
    const raw = (specData.evalCalibrations ?? []) as unknown as EvalCalibrationRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (q && !`${r.calibration_id} ${r.department} ${r.employee_id} ${empName(r.employee_id)}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.evalCalibrations, statusFilter, search, specData.employees]);

  const stats = useMemo(() => {
    const total = rows.length;
    const approved = rows.filter((r) => r.status === 'approved').length;
    const pending = rows.filter((r) => r.status === 'pending').length;
    const gradeA = rows.filter((r) => r.calibrated_grade === 'A').length;
    return { total, approved, pending, gradeA };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaHieuChinh,KyDG,BoPhan,MaNV,HoTen,DiemGoc,HangGoc,DiemChot,HangChot,LyDo,NguoiDuyet,TrangThai\n';
    const body = rows.map((r) => `${r.calibration_id},${r.cycle_id},"${r.department}",${r.employee_id},"${empName(r.employee_id)}",${r.raw_score},${r.raw_grade},${r.calibrated_score},${r.calibrated_grade},"${r.calibration_reason}","${r.approved_by}",${r.status}`).join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '8.5_hoi_dong_hieu_chinh.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Hội đồng hiệu chỉnh');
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
            <Scale size={18} /> 8.5 Hội đồng Hiệu chỉnh &amp; Phê duyệt xếp loại (`evaluation_calibrations`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Cân đối tỷ lệ A/B/C/D giữa các xưởng &amp; phòng ban trước khi sinh đề xuất sang 8.6
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm nhân viên / bộ phận..." style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }} />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}>
            <option value="ALL">Tất cả trạng thái</option>
            <option value="pending">Chờ phê duyệt</option>
            <option value="approved">Đã phê duyệt</option>
          </select>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}><Download size={14} /> Xuất CSV</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}><Copy size={14} /> Copy JSON</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng hồ sơ hiệu chỉnh</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Đã chốt xếp loại</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.approved}</div>
        </div>
        <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#854d0e' }}>Chờ Hội đồng duyệt</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#a16207' }}>{stats.pending}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Tỷ lệ Hạng A chốt</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.gradeA} NV</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Bộ phận</th>
              <th>Nhân viên</th>
              <th>Điểm / Hạng gốc</th>
              <th>Điểm / Hạng chốt</th>
              <th>Lý do hiệu chỉnh</th>
              <th>Người duyệt</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.calibration_id}>
                <td>{r.department}</td>
                <td style={{ fontWeight: 600 }}>{empName(r.employee_id)}</td>
                <td className="mono">{r.raw_score} ({r.raw_grade})</td>
                <td className="mono" style={{ fontWeight: 700 }}>{r.calibrated_score} (Hạng {r.calibrated_grade})</td>
                <td style={{ fontSize: 12 }}>{r.calibration_reason}</td>
                <td>{r.approved_by || '—'}</td>
                <td>
                  <span className={`badge ${r.status === 'approved' ? 'badge-success' : 'badge-warning'}`}>
                    {r.status === 'approved' ? 'Đã phê duyệt' : 'Chờ duyệt'}
                  </span>
                </td>
                <td>
                  {r.status === 'pending' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onSuiteAction({ action: 'APPROVE_CALIBRATION_85', calibrationId: r.calibration_id, calibratedScore: r.calibrated_score, employeeId: r.employee_id, cycleId: r.cycle_id, calibrationReason: r.calibration_reason }, `Đã phê duyệt ${empName(r.employee_id)} & sinh đề xuất sang 8.6`)}
                    >
                      <CheckCircle2 size={13} /> Chốt &amp; Sinh 8.6
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

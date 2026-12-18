'use client';

import React, { useMemo, useState } from 'react';
import { BarChart3, Copy, Download, Search, UserCheck, X } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type {
  TrainingAttendanceRecord,
  TrainingClassRecord,
  TrainingCommitmentRecord,
  TrainingResultRecord,
} from '@/lib/trainingApiService';

interface Props {
  specData: HrSpecData;
}

const fmt = (n: number) => `${Math.round(n).toLocaleString('vi-VN')} đ`;

export default function TrainingReportsModule({ specData }: Props) {
  const [search, setSearch] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const deptName = (id: string) => specData.departments.find((d) => d.dept_id === id)?.dept_name ?? id;

  const attendance = (specData.trainingAttendance ?? []) as unknown as TrainingAttendanceRecord[];
  const results = (specData.trainingResults ?? []) as unknown as TrainingResultRecord[];
  const classes = (specData.trainingClasses ?? []) as unknown as TrainingClassRecord[];
  const commitments = (specData.trainingCommitments ?? []) as unknown as TrainingCommitmentRecord[];

  const employeeProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return specData.employees
      .map((emp) => {
        const empAtt = attendance.filter((a) => a.employee_id === emp.emp_id && a.status === 'present');
        const totalHours = empAtt.reduce((s, a) => s + Number(a.actual_hours || 0), 0);
        const empRes = results.filter((r) => r.employee_id === emp.emp_id);
        const passedCount = empRes.filter((r) => r.passed).length;
        const empCommit = commitments.filter((c) => c.employee_id === emp.emp_id);
        const totalCost = empCommit.reduce((s, c) => s + Number(c.training_cost || 0), 0);
        const salaryUpgradeEligible = passedCount >= 1 && totalHours >= 4;
        return {
          emp_id: emp.emp_id,
          full_name: emp.full_name,
          dept_name: deptName(emp.dept_id),
          totalHours,
          passedCount,
          totalCost,
          salaryUpgradeEligible,
          results: empRes,
          commitments: empCommit,
        };
      })
      .filter((p) => !q || `${p.emp_id} ${p.full_name} ${p.dept_name}`.toLowerCase().includes(q));
  }, [specData.employees, attendance, results, commitments, search]);

  const stats = useMemo(() => {
    const totalHours = attendance.filter((a) => a.status === 'present').reduce((s, a) => s + Number(a.actual_hours || 0), 0);
    const doneClasses = classes.filter((c) => c.status === 'done').length;
    const completionRate = classes.length ? Math.round((doneClasses / classes.length) * 100) : 0;
    const totalCost = classes.reduce((s, c) => s + Number(c.budget || 0), 0);
    const eligibleCount = employeeProfiles.filter((p) => p.salaryUpgradeEligible).length;
    return { totalHours, completionRate, totalCost, eligibleCount };
  }, [attendance, classes, employeeProfiles]);

  const activeProfile = employeeProfiles.find((p) => p.emp_id === selectedEmpId) ?? null;

  const exportCsv = () => {
    const header = 'MaNV,HoTen,BoPhan,TongGioDaoTao,SoChungChiDat,ChiPhiCamKet,DuDieuKienNangBac\n';
    const body = employeeProfiles
      .map((p) => `${p.emp_id},"${p.full_name}","${p.dept_name}",${p.totalHours},${p.passedCount},${p.totalCost},${p.salaryUpgradeEligible ? 'Co' : 'Chua'}`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '7.8_ho_so_bao_cao_dao_tao.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Báo cáo đào tạo');
  };

  const copyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(employeeProfiles, null, 2));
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
            <BarChart3 size={18} /> 7.8 Hồ sơ đào tạo cá nhân &amp; Báo cáo giờ/chi phí (`training_reports`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Tổng hợp giờ đào tạo, chi phí theo nhân sự &amp; xét điều kiện nâng bậc lương (`salary_upgrade_eligible`)
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm nhân viên / bộ phận..." style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }} />
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}><Download size={14} /> Xuất CSV</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}><Copy size={14} /> Copy JSON</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Tổng giờ đào tạo</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.totalHours}h</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Hoàn thành kế hoạch lớp</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.completionRate}%</div>
        </div>
        <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#854d0e' }}>Tổng ngân sách lớp học</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#a16207' }}>{fmt(stats.totalCost)}</div>
        </div>
        <div style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#5b21b6' }}>Đủ chuẩn xét nâng bậc</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#6d28d9' }}>{stats.eligibleCount} NV</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Mã NV</th>
              <th>Họ và tên</th>
              <th>Bộ phận</th>
              <th>Tổng giờ đào tạo</th>
              <th>Chứng chỉ đạt</th>
              <th>Chi phí cam kết</th>
              <th>Xét nâng bậc lương</th>
            </tr>
          </thead>
          <tbody>
            {employeeProfiles.map((p) => (
              <tr key={p.emp_id} onClick={() => setSelectedEmpId(p.emp_id)} style={{ cursor: 'pointer' }}>
                <td className="mono">{p.emp_id}</td>
                <td style={{ fontWeight: 600 }}>{p.full_name}</td>
                <td>{p.dept_name}</td>
                <td className="mono">{p.totalHours}h</td>
                <td className="mono">{p.passedCount}</td>
                <td>{fmt(p.totalCost)}</td>
                <td>
                  <span className={`badge ${p.salaryUpgradeEligible ? 'badge-success' : 'badge-warning'}`}>
                    {p.salaryUpgradeEligible ? 'Đủ ĐK nâng bậc' : 'Chưa đủ'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {activeProfile && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 999, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: 420, maxWidth: '100%', background: '#fff', height: '100%', padding: 20, overflowY: 'auto', boxShadow: '-4px 0 20px rgba(0,0,0,0.15)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <UserCheck size={16} /> Hồ sơ Đào tạo: {activeProfile.full_name}
              </h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedEmpId(null)}><X size={14} /></button>
            </div>
            <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div><strong>Bộ phận:</strong> {activeProfile.dept_name}</div>
              <div><strong>Tổng giờ đào tạo tích lũy:</strong> {activeProfile.totalHours}h</div>
              <div>
                <strong>Cờ xét nâng bậc (`salary_upgrade_eligible`):</strong>{' '}
                <span className={`badge ${activeProfile.salaryUpgradeEligible ? 'badge-success' : 'badge-warning'}`}>
                  {activeProfile.salaryUpgradeEligible ? 'TRUE (Đạt)' : 'FALSE'}
                </span>
              </div>
              <hr />
              <div style={{ fontWeight: 700 }}>Chứng chỉ &amp; Kết quả ({activeProfile.results.length})</div>
              {activeProfile.results.map((r) => (
                <div key={r.result_id} style={{ padding: 8, border: '1px solid #e2e8f0', borderRadius: 6 }}>
                  <div style={{ fontWeight: 600 }}>{r.course_code} — {r.total_score}đ ({r.passed ? 'Đạt' : 'Chưa đạt'})</div>
                  <div className="mono" style={{ fontSize: 12, color: '#64748b' }}>CC: {r.cert_code || '—'} • Hạn: {r.expiry_date || 'Vô thời hạn'}</div>
                </div>
              ))}
              {activeProfile.results.length === 0 && <div style={{ color: '#64748b' }}>Chưa có kết quả đánh giá.</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

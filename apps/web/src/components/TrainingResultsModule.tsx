'use client';

import React, { useMemo, useState } from 'react';
import { Award, Copy, Download, Plus, Search, X } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { TrainingResultRecord } from '@/lib/trainingApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

const daysLeft = (expiry: string | null) => {
  if (!expiry) return null;
  const diff = Math.ceil((new Date(expiry).getTime() - new Date('2026-12-12').getTime()) / 86400000);
  return diff;
};

export default function TrainingResultsModule({ specData, onSuiteAction }: Props) {
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    classCode: 'LOP-2026/01',
    employeeId: 'NV004',
    courseCode: 'KH-ATLD-01',
    theoryScore: 85,
    practiceScore: 90,
    expiryDate: '2028-12-12',
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const empName = (id: string) => specData.employees.find((e) => e.emp_id === id)?.full_name ?? id;

  const rows = useMemo(() => {
    const raw = (specData.trainingResults ?? []) as unknown as TrainingResultRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => !q || `${r.class_code} ${r.employee_id} ${empName(r.employee_id)} ${r.course_code} ${r.cert_code}`.toLowerCase().includes(q));
  }, [specData.trainingResults, search, specData.employees]);

  const stats = useMemo(() => {
    const total = rows.length;
    const passed = rows.filter((r) => r.passed).length;
    const expiringSoon = rows.filter((r) => {
      const d = daysLeft(r.expiry_date);
      return d !== null && d <= 30 && d >= 0;
    }).length;
    const expired = rows.filter((r) => {
      const d = daysLeft(r.expiry_date);
      return d !== null && d < 0;
    }).length;
    return { total, passed, expiringSoon, expired };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaLop,MaNV,HoTen,KhoaHoc,LyThuyet,ThucHanh,TongDiem,KetQua,SoChungChi,NgayCap,NgayHetHan\n';
    const body = rows
      .map((r) => `${r.class_code},${r.employee_id},"${empName(r.employee_id)}",${r.course_code},${r.theory_score},${r.practice_score},${r.total_score},${r.passed ? 'Dat' : 'KhongDat'},"${r.cert_code}",${r.issue_date ?? ''},${r.expiry_date ?? ''}`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '7.6_ket_qua_chung_chi.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Kết quả & Chứng chỉ');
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
            <Award size={18} /> 7.6 Kết quả đánh giá &amp; Cấp chứng chỉ (`training_results`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Điểm tổng = 40% Lý thuyết + 60% Thực hành (≥ 80đ Đạt) • Cảnh báo vàng ≤ 30 ngày &amp; đỏ khi quá hạn ATLĐ/PCCC
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm NV / số chứng chỉ..." style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }} />
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Chấm điểm &amp; Cấp CC
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}><Download size={14} /> Xuất CSV</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}><Copy size={14} /> Copy JSON</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng bài đánh giá</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Đạt chuẩn &amp; Cấp CC</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.passed}</div>
        </div>
        <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#854d0e' }}>Sắp hết hạn (≤ 30 ngày)</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#a16207' }}>{stats.expiringSoon}</div>
        </div>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#991b1b' }}>Đã quá hạn ATLĐ/PCCC</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#dc2626' }}>{stats.expired}</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Lớp</th>
              <th>Nhân viên</th>
              <th>Khóa học</th>
              <th>Lý thuyết (40%)</th>
              <th>Thực hành (60%)</th>
              <th>Tổng điểm</th>
              <th>Kết quả</th>
              <th>Số chứng chỉ</th>
              <th>Hạn chứng chỉ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const d = daysLeft(r.expiry_date);
              const isExpired = d !== null && d < 0;
              const isSoon = d !== null && d >= 0 && d <= 30;
              return (
                <tr key={r.result_id} style={isExpired ? { background: '#fef2f2' } : isSoon ? { background: '#fefce8' } : undefined}>
                  <td className="mono">{r.class_code}</td>
                  <td style={{ fontWeight: 600 }}>{empName(r.employee_id)}</td>
                  <td><span className="badge badge-info">{r.course_code}</span></td>
                  <td className="mono">{r.theory_score}</td>
                  <td className="mono">{r.practice_score}</td>
                  <td className="mono" style={{ fontWeight: 700 }}>{r.total_score}</td>
                  <td>
                    <span className={`badge ${r.passed ? 'badge-success' : 'badge-danger'}`}>
                      {r.passed ? 'Đạt' : 'Chưa đạt'}
                    </span>
                  </td>
                  <td className="mono">{r.cert_code || '—'}</td>
                  <td>
                    {r.expiry_date ? (
                      <span className={`badge ${isExpired ? 'badge-danger' : isSoon ? 'badge-warning' : 'badge-success'}`}>
                        {r.expiry_date} ({isExpired ? `Quá hạn ${Math.abs(d!)}n` : isSoon ? `Còn ${d}n` : 'Còn hạn'})
                      </span>
                    ) : 'Vô thời hạn'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <form
            style={{ width: 440, maxWidth: '95%', background: '#fff', borderRadius: 10, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
            onSubmit={async (e) => {
              e.preventDefault();
              await onSuiteAction({ action: 'SAVE_TRAINING_RESULT', ...form }, 'Đã lưu kết quả & cấp chứng chỉ');
              setShowModal(false);
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Chấm điểm &amp; Cấp Chứng chỉ</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}><X size={14} /></button>
            </div>
            <input required placeholder="Mã lớp" value={form.classCode} onChange={(e) => setForm({ ...form, classCode: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input required placeholder="Mã nhân viên" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input required placeholder="Mã khóa học" value={form.courseCode} onChange={(e) => setForm({ ...form, courseCode: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input type="number" placeholder="Điểm lý thuyết" value={form.theoryScore} onChange={(e) => setForm({ ...form, theoryScore: Number(e.target.value) })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
              <input type="number" placeholder="Điểm thực hành" value={form.practiceScore} onChange={(e) => setForm({ ...form, practiceScore: Number(e.target.value) })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            </div>
            <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
              <button type="submit" className="btn btn-primary">Lưu kết quả</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

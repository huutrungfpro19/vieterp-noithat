'use client';

import React, { useMemo, useState } from 'react';
import { BarChart3, Copy, Download, History, Search, X } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { EvalCalibrationRecord } from '@/lib/evaluationApiService';

interface Props {
  specData: HrSpecData;
}

export default function EvalReportsModule({ specData }: Props) {
  const [search, setSearch] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const empName = (id: string) => specData.employees.find((e) => e.emp_id === id)?.full_name ?? id;

  const calibrations = (specData.evalCalibrations ?? []) as unknown as EvalCalibrationRecord[];

  const matrixItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return calibrations
      .map((c) => {
        const perf = c.calibrated_score >= 90 ? 'High' : c.calibrated_score >= 75 ? 'Med' : 'Low';
        const pot = c.calibrated_score >= 88 ? 'High' : c.calibrated_score >= 75 ? 'Med' : 'Low';
        return { ...c, empName: empName(c.employee_id), perf, pot };
      })
      .filter((i) => !q || `${i.employee_id} ${i.empName} ${i.department}`.toLowerCase().includes(q));
  }, [calibrations, search, specData.employees]);

  const stats = useMemo(() => {
    const total = matrixItems.length;
    const gradeA = matrixItems.filter((i) => i.calibrated_grade === 'A').length;
    const gradeB = matrixItems.filter((i) => i.calibrated_grade === 'B').length;
    const gradeCD = matrixItems.filter((i) => i.calibrated_grade === 'C' || i.calibrated_grade === 'D').length;
    return { total, gradeA, gradeB, gradeCD };
  }, [matrixItems]);

  const selectedHistory = matrixItems.filter((i) => i.employee_id === selectedEmpId);

  const exportCsv = () => {
    const header = 'MaNV,HoTen,BoPhan,KyDG,DiemChot,XepLoai,HieuSuat,TiemNang\n';
    const body = matrixItems.map((i) => `${i.employee_id},"${i.empName}","${i.department}",${i.cycle_id},${i.calibrated_score},${i.calibrated_grade},${i.perf},${i.pot}`).join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '8.8_bao_cao_9box_danh_gia.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Báo cáo Năng lực 9-Box');
  };

  const copyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(matrixItems, null, 2));
    showToast('Đã copy JSON (NocoBase) vào clipboard');
  };

  const boxLevels: { pot: string; perf: string; label: string; bg: string }[] = [
    { pot: 'High', perf: 'Low', label: 'Tiềm năng cao / KQ thấp', bg: '#fefce8' },
    { pot: 'High', perf: 'Med', label: 'Ngôi sao đang lên', bg: '#eff6ff' },
    { pot: 'High', perf: 'High', label: 'Nhân tài cốt lõi (Star)', bg: '#dcfce7' },
    { pot: 'Med', perf: 'Low', label: 'Cần kèm cặp / PIP', bg: '#fee2e2' },
    { pot: 'Med', perf: 'Med', label: 'Lực lượng nòng cốt', bg: '#f8fafc' },
    { pot: 'Med', perf: 'High', label: 'Chuyên gia hiệu suất cao', bg: '#dbeafe' },
    { pot: 'Low', perf: 'Low', label: 'Rủi ro / Đào tạo lại', bg: '#fecaca' },
    { pot: 'Low', perf: 'Med', label: 'Ổn định vị trí', bg: '#f1f5f9' },
    { pot: 'Low', perf: 'High', label: 'Thợ lành nghề ổn định', bg: '#e0e7ff' },
  ];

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
            <BarChart3 size={18} /> 8.8 Báo cáo Năng lực, Ma trận 9-Box &amp; Hồ sơ lịch sử (`evaluation_reports`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Phân bổ xếp loại A/B/C/D, Ma trận 9-Box (Hiệu suất × Tiềm năng) &amp; bấm nhân sự để xem lịch sử các kỳ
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
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng nhân sự đã ĐG</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Xếp loại Hạng A</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.gradeA} NV</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Xếp loại Hạng B</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.gradeB} NV</div>
        </div>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#991b1b' }}>Hạng C / D (Cần PIP)</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#dc2626' }}>{stats.gradeCD} NV</div>
        </div>
      </div>

      <div style={{ padding: '0 16px 16px' }}>
        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>Ma trận 9-Box (Tiềm năng ↑ × Hiệu suất →)</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
          {boxLevels.map((b) => {
            const members = matrixItems.filter((m) => m.pot === b.pot && m.perf === b.perf);
            return (
              <div key={`${b.pot}-${b.perf}`} style={{ background: b.bg, border: '1px solid #cbd5e1', borderRadius: 8, padding: 10, minHeight: 84 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>{b.label}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {members.map((m) => (
                    <button
                      key={m.calibration_id}
                      type="button"
                      onClick={() => setSelectedEmpId(m.employee_id)}
                      className="badge badge-info"
                      style={{ cursor: 'pointer', border: 'none' }}
                    >
                      {m.empName} ({m.calibrated_score})
                    </button>
                  ))}
                  {members.length === 0 && <span style={{ fontSize: 11, color: '#94a3b8' }}>—</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedEmpId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 999, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: 400, maxWidth: '100%', background: '#fff', height: '100%', padding: 20, overflowY: 'auto', boxShadow: '-4px 0 20px rgba(0,0,0,0.15)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <History size={16} /> Lịch sử Đánh giá: {empName(selectedEmpId)}
              </h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedEmpId(null)}><X size={14} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              {selectedHistory.map((h) => (
                <div key={h.calibration_id} style={{ padding: 10, border: '1px solid #e2e8f0', borderRadius: 8 }}>
                  <div style={{ fontWeight: 700 }}>Kỳ {h.cycle_id} — Hạng {h.calibrated_grade} ({h.calibrated_score}đ)</div>
                  <div style={{ color: '#64748b', marginTop: 4 }}>{h.calibration_reason}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

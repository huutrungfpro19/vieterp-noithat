'use client';

import React, { useMemo, useState } from 'react';
import { CheckSquare, Copy, Download, RefreshCw } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { TrainingAttendanceRecord, TrainingClassRecord } from '@/lib/trainingApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

export default function TrainingAttendanceModule({ specData, onSuiteAction }: Props) {
  const classes = (specData.trainingClasses ?? []) as unknown as TrainingClassRecord[];
  const [selectedClass, setSelectedClass] = useState<string>(classes[0]?.class_code ?? 'LOP-2026/01');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const empName = (id: string) => specData.employees.find((e) => e.emp_id === id)?.full_name ?? id;

  const rows = useMemo(() => {
    const raw = (specData.trainingAttendance ?? []) as unknown as TrainingAttendanceRecord[];
    return raw.filter((r) => !selectedClass || r.class_code === selectedClass);
  }, [specData.trainingAttendance, selectedClass]);

  const stats = useMemo(() => {
    const total = rows.length;
    const present = rows.filter((r) => r.status === 'present').length;
    const synced = rows.filter((r) => r.sync_to_timesheet).length;
    const hours = rows.reduce((s, r) => s + Number(r.actual_hours || 0), 0);
    return { total, present, synced, hours };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaLop,MaNV,HoTen,TrangThai,GioThucTe,DongBoBangCong,KyHieuCong,GhiChu\n';
    const body = rows
      .map((r) => `${r.class_code},${r.employee_id},"${empName(r.employee_id)}",${r.status},${r.actual_hours},${r.sync_to_timesheet},${r.timesheet_code},"${r.note}"`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `7.5_diem_danh_${selectedClass}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Điểm danh lớp học');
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
            <CheckSquare size={18} /> 7.5 Điểm danh lớp học &amp; Đồng bộ công (`training_attendance`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Điểm danh học viên &amp; đẩy giờ công ký hiệu <strong className="mono">ĐT</strong> sang 4.1 Bảng tổng hợp công ngày
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}>
            <option value="">Tất cả lớp</option>
            {classes.map((c) => (
              <option key={c.class_code} value={c.class_code}>{c.class_code} ({c.course_code})</option>
            ))}
          </select>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}><Download size={14} /> Xuất CSV</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}><Copy size={14} /> Copy JSON</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng lượt điểm danh</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Có mặt (Present)</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.present}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Đã đẩy công 4.1 (ĐT)</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.synced}</div>
        </div>
        <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#854d0e' }}>Tổng giờ học thực tế</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#a16207' }}>{stats.hours}h</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Lớp</th>
              <th>Mã NV</th>
              <th>Họ và tên</th>
              <th>Trạng thái</th>
              <th>Giờ thực tế</th>
              <th>Ký hiệu công</th>
              <th>Đồng bộ 4.1</th>
              <th>Ghi chú</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.att_id}>
                <td className="mono">{r.class_code}</td>
                <td className="mono">{r.employee_id}</td>
                <td style={{ fontWeight: 600 }}>{empName(r.employee_id)}</td>
                <td>
                  <span className={`badge ${r.status === 'present' ? 'badge-success' : r.status === 'excused' ? 'badge-warning' : 'badge-danger'}`}>
                    {r.status === 'present' ? 'Có mặt' : r.status === 'excused' ? 'Có phép' : 'Vắng'}
                  </span>
                </td>
                <td className="mono">{r.actual_hours}h</td>
                <td><span className="badge badge-info">{r.timesheet_code}</span></td>
                <td>
                  <span className={`badge ${r.sync_to_timesheet ? 'badge-success' : 'badge-warning'}`}>
                    {r.sync_to_timesheet ? 'Đã đẩy 4.1' : 'Chưa đẩy'}
                  </span>
                </td>
                <td>{r.note}</td>
                <td>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      onSuiteAction(
                        { action: 'SAVE_TRAINING_ATTENDANCE', classCode: r.class_code, employeeId: r.employee_id, status: 'present', actualHours: r.actual_hours || 8, syncToTimesheet: true },
                        `Đã điểm danh & đẩy ký hiệu ĐT cho ${empName(r.employee_id)} sang 4.1`,
                      )
                    }
                  >
                    <RefreshCw size={13} /> Đẩy công ĐT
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

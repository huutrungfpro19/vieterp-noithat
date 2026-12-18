'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarRange, Copy, Download, PlusCircle, Search } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { AnnualLeaveSummaryRecord } from '@/lib/annualLeaveSummaryApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

export default function AnnualLeaveSummaryModule({ specData, onSuiteAction }: Props) {
  const [leaveYear, setLeaveYear] = useState(2026);
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const empInfo = (code: string) => specData.employees.find((e) => e.emp_id === code);
  const deptName = (id: string) => specData.departments.find((d) => d.dept_id === id)?.dept_name ?? id;

  const rows = useMemo<AnnualLeaveSummaryRecord[]>(() => {
    const raw = (specData.annualLeaveSummaries ?? []) as unknown as AnnualLeaveSummaryRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (Number(r.leave_year ?? 2026) !== leaveYear) return false;
      const emp = empInfo(r.emp_code);
      if (deptFilter !== 'ALL' && emp?.dept_id !== deptFilter) return false;
      if (q && !`${r.emp_code} ${emp?.full_name ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.annualLeaveSummaries, leaveYear, deptFilter, search, specData.employees]);

  const stats = useMemo(() => {
    const total = rows.length;
    const totalGranted = rows.reduce((s, r) => s + Number(r.total_granted || 0), 0);
    const totalUsed = rows.reduce((s, r) => s + Number(r.used_days || 0), 0);
    const highRemain = rows.filter((r) => Number(r.remaining_days || 0) >= 5).length;
    return { total, totalGranted, totalUsed, highRemain };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaNV,HoTen,Nam,TonNamTruoc,PhepChuan,ThamNien,TongDuocCap,DaNghi,ConLai\n';
    const body = rows
      .map((r) => `${r.emp_code},"${empInfo(r.emp_code)?.full_name ?? ''}",${r.leave_year},${r.carry_over_days},${r.standard_days},${r.seniority_days},${r.total_granted},${r.used_days},${r.remaining_days}`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `4.3_tong_hop_phep_nam_${leaveYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Bảng tổng hợp phép năm');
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
            <CalendarRange size={18} /> 4.3 Bảng tổng hợp phép năm (`annual_leave_summaries`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Theo dõi quỹ phép năm, cảnh báo đỏ nhân sự còn ≥ 5 ngày phép cuối năm để nhắc lịch nghỉ
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã NV / tên..."
              style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
            />
          </div>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
          >
            <option value="ALL">Tất cả bộ phận</option>
            {specData.departments.map((d) => (
              <option key={d.dept_id} value={d.dept_id}>{d.dept_name}</option>
            ))}
          </select>
          <select
            value={leaveYear}
            onChange={(e) => setLeaveYear(Number(e.target.value))}
            style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
          >
            <option value={2026}>Năm 2026</option>
            <option value={2025}>Năm 2025</option>
          </select>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onSuiteAction({ action: 'GRANT_MONTHLY_LEAVE', leaveYear, days: 1.0 }, `Đã cấp +1.0 ngày phép định kỳ năm ${leaveYear}`)}
          >
            <PlusCircle size={14} /> Cấp phép tháng (+1.0)
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}>
            <Download size={14} /> Xuất CSV
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
            <Copy size={14} /> Copy JSON
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng nhân sự</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Tổng quỹ phép được cấp</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.totalGranted.toFixed(1)} ngày</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Tổng phép đã nghỉ</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.totalUsed.toFixed(1)} ngày</div>
        </div>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#991b1b' }}>Cảnh báo còn ≥ 5 ngày</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#dc2626' }}>{stats.highRemain} nhân sự</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Mã NV</th>
              <th>Họ và tên</th>
              <th>Bộ phận</th>
              <th>Tồn năm trước</th>
              <th>Phép chuẩn</th>
              <th>Thâm niên</th>
              <th>Tổng được cấp</th>
              <th>Đã nghỉ</th>
              <th>Còn lại</th>
              <th>Cảnh báo</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const emp = empInfo(r.emp_code);
              const warn = Number(r.remaining_days) >= 5;
              return (
                <tr key={r.summary_id} style={warn ? { background: '#fef2f2' } : undefined}>
                  <td className="mono">{r.emp_code}</td>
                  <td style={{ fontWeight: 600 }}>{emp?.full_name ?? r.emp_code}</td>
                  <td>{emp ? deptName(emp.dept_id) : '—'}</td>
                  <td className="mono">{r.carry_over_days}</td>
                  <td className="mono">{r.standard_days}</td>
                  <td className="mono">{r.seniority_days}</td>
                  <td className="mono" style={{ fontWeight: 600 }}>{r.total_granted}</td>
                  <td className="mono">{r.used_days}</td>
                  <td className="mono" style={{ fontWeight: 700, color: warn ? '#dc2626' : '#15803d' }}>
                    {r.remaining_days} ngày
                  </td>
                  <td>
                    {warn ? (
                      <span className="badge badge-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <AlertTriangle size={12} /> Còn ≥ 5 ngày
                      </span>
                    ) : (
                      <span className="badge badge-success">Ổn định</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                  Chưa có dữ liệu tổng hợp phép năm {leaveYear}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

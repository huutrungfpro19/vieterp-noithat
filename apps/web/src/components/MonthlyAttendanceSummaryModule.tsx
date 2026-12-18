'use client';

import React, { useMemo, useState } from 'react';
import { CalendarCheck, Copy, Download, Lock, RefreshCw, Search, Unlock } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { MonthlyAttendanceSummaryRecord } from '@/lib/monthlySummaryApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

export default function MonthlyAttendanceSummaryModule({ specData, onSuiteAction }: Props) {
  const [periodMonth, setPeriodMonth] = useState('2026-12');
  const [search, setSearch] = useState('');
  const [lockFilter, setLockFilter] = useState<'ALL' | 'LOCKED' | 'UNLOCKED'>('ALL');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const empName = (code: string) => specData.employees.find((e) => e.emp_id === code)?.full_name ?? code;

  const rows = useMemo<MonthlyAttendanceSummaryRecord[]>(() => {
    const raw = (specData.monthlyAttendanceSummaries ?? []) as unknown as MonthlyAttendanceSummaryRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (String(r.period_month ?? '2026-12') !== periodMonth) return false;
      if (lockFilter === 'LOCKED' && !r.is_locked) return false;
      if (lockFilter === 'UNLOCKED' && r.is_locked) return false;
      if (q && !`${r.emp_code} ${empName(r.emp_code)}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.monthlyAttendanceSummaries, periodMonth, lockFilter, search, specData.employees]);

  const stats = useMemo(() => {
    const total = rows.length;
    const locked = rows.filter((r) => r.is_locked).length;
    const totalPayable = rows.reduce((s, r) => s + Number(r.payable_days || 0), 0);
    const totalOt = rows.reduce((s, r) => s + Number(r.ot_150_hours || 0) + Number(r.ot_200_hours || 0) + Number(r.ot_300_hours || 0) + Number(r.travel_hours || 0), 0);
    return { total, locked, totalPayable, totalOt };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaNV,HoTen,KyCong,CongChuan,CongX,PhepP,NghiBuNB,KhongLuongKL,OT150,OT200,OT300,DiDuong,CongTinhLuong,Khoa\n';
    const body = rows
      .map((r) => `${r.emp_code},"${empName(r.emp_code)}",${r.period_month},${r.std_days},${r.x_work_days},${r.p_leave_days},${r.nb_leave_days},${r.kl_leave_days},${r.ot_150_hours},${r.ot_200_hours},${r.ot_300_hours},${r.travel_hours},${r.payable_days},${r.is_locked}`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `4.2_cong_thang_${periodMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Bảng tổng hợp công tháng');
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
            <CalendarCheck size={18} /> 4.2 Bảng tổng hợp công tháng (`monthly_attendance_summaries`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Tổng hợp công chuẩn, công X/P/NB, giờ tăng ca 150%/200%/300% &amp; đi đường để khóa số liệu sang 4.5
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
            value={lockFilter}
            onChange={(e) => setLockFilter(e.target.value as 'ALL' | 'LOCKED' | 'UNLOCKED')}
            style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="LOCKED">Đã khóa công</option>
            <option value="UNLOCKED">Chưa khóa công</option>
          </select>
          <input
            type="month"
            value={periodMonth}
            onChange={(e) => setPeriodMonth(e.target.value)}
            style={{ padding: '5px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
          />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onSuiteAction({ action: 'RECALC_MONTHLY_SUMMARY', periodMonth }, `Đã tính lại công tháng ${periodMonth} từ 4.1`)}
          >
            <RefreshCw size={14} /> Tính lại từ 4.1
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onSuiteAction({ action: 'LOCK_MONTHLY_SUMMARY', periodMonth, isLocked: true }, `Đã khóa toàn bộ công tháng ${periodMonth}`)}
          >
            <Lock size={14} /> Khóa tất cả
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
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng nhân sự kỳ công</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Đã khóa số liệu</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.locked} / {stats.total}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Tổng công hưởng lương</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.totalPayable.toFixed(1)}</div>
        </div>
        <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#854d0e' }}>Tổng giờ OT &amp; Đi đường</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#a16207' }}>{stats.totalOt.toFixed(1)}h</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Mã NV</th>
              <th>Họ và tên</th>
              <th>Chuẩn</th>
              <th>Công X</th>
              <th>Phép (P)</th>
              <th>Nghỉ bù (NB)</th>
              <th>KL</th>
              <th>OT 150 / 200 / 300</th>
              <th>Đi đường</th>
              <th>Công tính lương</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.summary_id}>
                <td className="mono">{r.emp_code}</td>
                <td style={{ fontWeight: 600 }}>{empName(r.emp_code)}</td>
                <td className="mono">{r.std_days}</td>
                <td className="mono">{r.x_work_days}</td>
                <td className="mono">{r.p_leave_days}</td>
                <td className="mono">{r.nb_leave_days}</td>
                <td className="mono">{r.kl_leave_days}</td>
                <td className="mono">{r.ot_150_hours}h / {r.ot_200_hours}h / {r.ot_300_hours}h</td>
                <td className="mono">{r.travel_hours}h</td>
                <td className="mono" style={{ fontWeight: 700, color: 'var(--odoo-plum)' }}>{r.payable_days}</td>
                <td>
                  <span className={`badge ${r.is_locked ? 'badge-success' : 'badge-warning'}`}>
                    {r.is_locked ? 'Đã khóa' : 'Chưa khóa'}
                  </span>
                </td>
                <td>
                  <button
                    type="button"
                    className={`btn btn-sm ${r.is_locked ? 'btn-secondary' : 'btn-primary'}`}
                    onClick={() =>
                      onSuiteAction(
                        { action: 'LOCK_MONTHLY_SUMMARY', summaryId: r.summary_id, periodMonth, isLocked: !r.is_locked },
                        r.is_locked ? `Đã mở khóa công ${r.emp_code}` : `Đã khóa công ${r.emp_code}`,
                      )
                    }
                  >
                    {r.is_locked ? <><Unlock size={13} /> Mở khóa</> : <><Lock size={13} /> Khóa</>}
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={12} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                  Chưa có dữ liệu tổng hợp công tháng {periodMonth}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

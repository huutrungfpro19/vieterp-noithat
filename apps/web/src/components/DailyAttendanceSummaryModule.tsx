'use client';

import React, { useMemo, useState } from 'react';
import { CalendarDays, Copy, Download, RefreshCw, Search, X } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { DailyAttendanceSummaryRecord } from '@/lib/dailySummaryApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

const SYMBOL_STYLE: Record<string, { bg: string; color: string }> = {
  X: { bg: '#dcfce7', color: '#166534' },
  'X/2': { bg: '#fef9c3', color: '#854d0e' },
  P: { bg: '#dbeafe', color: '#1e40af' },
  CT: { bg: '#e0e7ff', color: '#3730a3' },
  NB: { bg: '#f3e8ff', color: '#6b21a8' },
  KL: { bg: '#fee2e2', color: '#991b1b' },
  KP: { bg: '#fecaca', color: '#7f1d1d' },
  L: { bg: '#f1f5f9', color: '#475569' },
};

export default function DailyAttendanceSummaryModule({ specData, onSuiteAction }: Props) {
  const [periodMonth, setPeriodMonth] = useState('2026-12');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedCell, setSelectedCell] = useState<DailyAttendanceSummaryRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const rows = useMemo<DailyAttendanceSummaryRecord[]>(() => {
    const raw = (specData.dailyAttendanceSummaries ?? []) as unknown as DailyAttendanceSummaryRecord[];
    return raw.filter((r) => String(r.period_month ?? '2026-12') === periodMonth);
  }, [specData.dailyAttendanceSummaries, periodMonth]);

  const deptName = (id: string) => specData.departments.find((d) => d.dept_id === id)?.dept_name ?? id;

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return specData.employees.filter((e) => {
      if (deptFilter !== 'ALL' && e.dept_id !== deptFilter) return false;
      if (q && !`${e.emp_id} ${e.full_name}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.employees, deptFilter, search]);

  const cellMap = useMemo(() => {
    const map = new Map<string, DailyAttendanceSummaryRecord>();
    for (const r of rows) {
      map.set(`${r.emp_code}::${r.day_of_month}`, r);
    }
    return map;
  }, [rows]);

  const stats = useMemo(() => {
    const totalCells = rows.length;
    const xCount = rows.filter((r) => r.attendance_symbol === 'X' || r.attendance_symbol === 'CT').length;
    const leaveCount = rows.filter((r) => ['P', 'NB', 'KL', 'KP'].includes(r.attendance_symbol)).length;
    const totalOt = rows.reduce((s, r) => s + Number(r.ot_hours || 0), 0);
    return { totalCells, xCount, leaveCount, totalOt };
  }, [rows]);

  const days = Array.from({ length: 15 }, (_, i) => i + 1);

  const exportCsv = () => {
    const header = 'MaNV,HoTen,Thang,Ngay,LoaiNgay,KyHieuCong,GioOT,Nguon\n';
    const body = rows
      .map((r) => {
        const emp = specData.employees.find((e) => e.emp_id === r.emp_code)?.full_name ?? '';
        return `${r.emp_code},"${emp}",${r.period_month},${r.day_of_month},${r.day_type},${r.attendance_symbol},${r.ot_hours},"${r.source_ref}"`;
      })
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `4.1_cong_ngay_${periodMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Bảng tổng hợp công ngày');
  };

  const copyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(rows, null, 2));
    showToast('Đã copy JSON (NocoBase) vào clipboard');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {toast && (
        <div style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 9999, background: '#0f172a', color: '#fff', padding: '10px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600 }}>
          {toast}
        </div>
      )}

      <div className="panel">
        <div className="panel-header" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CalendarDays size={18} /> 4.1 Bảng tổng hợp công ngày (`daily_attendance_summaries`)
            </h2>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              Ma trận nhân viên × ngày trong tháng • Bấm vào từng ô để xem chi tiết nguồn đồng bộ (3.4, 3.5, 3.9, 3.10, 3.12)
            </div>
          </div>
          <div className="toolbar" style={{ flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã NV / họ tên..."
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
            <input
              type="month"
              value={periodMonth}
              onChange={(e) => setPeriodMonth(e.target.value)}
              style={{ padding: '5px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onSuiteAction({ action: 'SYNC_DAILY_SUMMARIES', periodMonth }, `Đã đồng bộ công ngày kỳ ${periodMonth}`)}
            >
              <RefreshCw size={14} /> Đồng bộ nguồn 3.4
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
            <div style={{ fontSize: 12, color: '#64748b' }}>Tổng ô công ghi nhận</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#0f172a' }}>{stats.totalCells}</div>
          </div>
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
            <div style={{ fontSize: 12, color: '#166534' }}>Ngày công X / CT</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.xCount}</div>
          </div>
          <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
            <div style={{ fontSize: 12, color: '#1e40af' }}>Lượt nghỉ (P, NB, KL)</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.leaveCount}</div>
          </div>
          <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
            <div style={{ fontSize: 12, color: '#854d0e' }}>Tổng giờ OT phát sinh</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#a16207' }}>{stats.totalOt}h</div>
          </div>
        </div>

        <div className="table-wrap" style={{ overflowX: 'auto' }}>
          <table className="erp-table" style={{ minWidth: 980 }}>
            <thead>
              <tr>
                <th style={{ position: 'sticky', left: 0, zIndex: 2, background: '#f8fafc', minWidth: 80 }}>Mã NV</th>
                <th style={{ position: 'sticky', left: 80, zIndex: 2, background: '#f8fafc', minWidth: 160 }}>Họ và tên</th>
                <th style={{ minWidth: 130 }}>Bộ phận</th>
                {days.map((d) => (
                  <th key={d} style={{ textAlign: 'center', minWidth: 46 }}>N{d}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((emp) => (
                <tr key={emp.emp_id}>
                  <td className="mono" style={{ position: 'sticky', left: 0, zIndex: 1, background: '#fff', fontWeight: 600 }}>{emp.emp_id}</td>
                  <td style={{ position: 'sticky', left: 80, zIndex: 1, background: '#fff', fontWeight: 600 }}>{emp.full_name}</td>
                  <td style={{ fontSize: 12, color: '#475569' }}>{deptName(emp.dept_id)}</td>
                  {days.map((d) => {
                    const cell = cellMap.get(`${emp.emp_id}::${d}`);
                    const sym = cell?.attendance_symbol ?? '—';
                    const st = SYMBOL_STYLE[sym] ?? { bg: '#f8fafc', color: '#94a3b8' };
                    return (
                      <td
                        key={d}
                        onClick={() => cell && setSelectedCell(cell)}
                        style={{ textAlign: 'center', cursor: cell ? 'pointer' : 'default', padding: 4 }}
                        title={cell ? `Nguồn: ${cell.source_ref}` : 'Chưa có dữ liệu'}
                      >
                        <div style={{ background: st.bg, color: st.color, borderRadius: 6, padding: '3px 4px', fontSize: 11, fontWeight: 700 }}>
                          {sym}
                        </div>
                        {cell && Number(cell.ot_hours) > 0 && (
                          <div style={{ fontSize: 10, color: '#b45309', fontWeight: 600, marginTop: 1 }}>
                            +{cell.ot_hours}h
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedCell && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 999, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: 380, maxWidth: '100%', background: '#fff', height: '100%', padding: 20, overflowY: 'auto', boxShadow: '-4px 0 20px rgba(0,0,0,0.15)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Chi tiết công ngày {selectedCell.day_of_month}/{selectedCell.period_month}</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedCell(null)}><X size={14} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              <div><strong>Mã nhân viên:</strong> <span className="mono">{selectedCell.emp_code}</span></div>
              <div><strong>Loại ngày:</strong> {selectedCell.day_type}</div>
              <div><strong>Ký hiệu công:</strong> <span className="badge badge-info">{selectedCell.attendance_symbol}</span></div>
              <div><strong>Giờ OT:</strong> {selectedCell.ot_hours}h</div>
              <div><strong>Nguồn tham chiếu:</strong> <span className="mono">{selectedCell.source_ref || '—'}</span></div>
              <div><strong>Ghi chú:</strong> {selectedCell.note || 'Đồng bộ tự động từ bảng công'}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

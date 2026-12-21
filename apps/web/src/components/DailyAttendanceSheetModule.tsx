'use client';

import React, { useEffect, useMemo, useState } from 'react';
import TimeInput24h from '@/components/TimeInput24h';
import {
  AlertTriangle,
  Calculator,
  CalendarDays,
  CheckCircle2,
  Clock,
  Copy,
  FileSpreadsheet,
  RefreshCw,
  Save,
  Search,
  Users,
  X,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  DailyAttendanceApiService,
  type DailyAttendanceRow,
} from '@/lib/dailyAttendanceApiService';
import {
  LateEarlyRuleApiService,
  resolveLateEarlyRuleForDate,
} from '@/lib/lateEarlyRuleApiService';

interface Props {
  specData: HrSpecData | null;
  onSuiteAction?: SuiteActionFn;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '7px 10px',
  borderRadius: 8,
  border: '1px solid #CBD5E1',
  fontSize: 12.5,
  color: '#0F172A',
  background: '#FFFFFF',
  outline: 'none',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11.5,
  fontWeight: 600,
  color: '#475569',
  marginBottom: 4,
};

const thBase: React.CSSProperties = {
  borderRight: '1px solid #CBD5E1',
  borderBottom: '1px solid #CBD5E1',
  background: '#F1F5F9',
  color: '#1E293B',
  fontSize: 11,
  fontWeight: 700,
  padding: '6px 6px',
  textAlign: 'center',
  whiteSpace: 'nowrap',
};

const tdBase: React.CSSProperties = {
  borderRight: '1px solid #E2E8F0',
  borderBottom: '1px solid #E2E8F0',
  padding: '6px 7px',
  fontSize: 12,
  whiteSpace: 'nowrap',
  textAlign: 'center',
};

function getTodayVnDate(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
}

export default function DailyAttendanceSheetModule({ specData, onSuiteAction }: Props) {
  // Filters
  const [selectedDate, setSelectedDate] = useState(() => getTodayVnDate());
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all'); // all | valid | error | late_early | overtime
  const [search, setSearch] = useState('');

  const [rows, setRows] = useState<DailyAttendanceRow[]>(() =>
    DailyAttendanceApiService.getDailySheet({ date: getTodayVnDate() }, specData),
  );

  useEffect(() => {
    setRows(DailyAttendanceApiService.getDailySheet({ date: selectedDate }, specData));
  }, [specData, selectedDate]);

  // Drawer
  const [editingRow, setEditingRow] = useState<DailyAttendanceRow | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(
    null,
  );

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const deptOptions = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => {
      if (r.dept) set.add(r.dept);
    });
    return Array.from(set).sort();
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows
      .filter((r) => {
        if (selectedDate && r.date !== selectedDate) return false;
        if (deptFilter !== 'all' && r.dept !== deptFilter) return false;
        if (statusFilter === 'valid' && r.hasDataError) return false;
        if (statusFilter === 'error' && !r.hasDataError) return false;
        if (statusFilter === 'late_early' && r.lateMins === 0 && r.earlyMins === 0) return false;
        if (
          statusFilter === 'overtime' &&
          r.ot1Nt + r.ot2Nt + r.ot1Cn + r.ot2Cn + r.ot1Nl + r.ot2Nl <= 0
        ) {
          return false;
        }
        if (q) {
          const hay = `${r.empCode} ${r.empName} ${r.dept} ${r.parentDept}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          a.parentDept.localeCompare(b.parentDept) ||
          a.dept.localeCompare(b.dept) ||
          a.empCode.localeCompare(b.empCode),
      );
  }, [rows, selectedDate, deptFilter, statusFilter, search]);

  // Group rows by parentDept -> dept for hierarchical tree rendering
  const groupedTree = useMemo(() => {
    const parents = new Map<string, Map<string, DailyAttendanceRow[]>>();
    filteredRows.forEach((r) => {
      if (!parents.has(r.parentDept)) parents.set(r.parentDept, new Map());
      const depts = parents.get(r.parentDept)!;
      if (!depts.has(r.dept)) depts.set(r.dept, []);
      depts.get(r.dept)!.push(r);
    });
    return parents;
  }, [filteredRows]);

  // KPIs
  const stats = useMemo(() => {
    const dayRows = rows.filter((r) => !selectedDate || r.date === selectedDate);
    const totalEmp = dayRows.length;
    const totalWorkdays = dayRows.reduce((s, r) => s + r.workday, 0);
    const totalWorkHours = dayRows.reduce((s, r) => s + r.workHours, 0);
    const totalOtHours = dayRows.reduce(
      (s, r) => s + r.ot1Nt + r.ot2Nt + r.ot1Cn + r.ot2Cn + r.ot1Nl + r.ot2Nl,
      0,
    );
    const lateEarlyCount = dayRows.filter((r) => r.lateMins > 0 || r.earlyMins > 0).length;
    const errorCount = dayRows.filter((r) => r.hasDataError).length;
    return {
      totalEmp,
      totalWorkdays: Math.round(totalWorkdays * 100) / 100,
      totalWorkHours: Math.round(totalWorkHours * 10) / 10,
      totalOtHours: Math.round(totalOtHours * 10) / 10,
      lateEarlyCount,
      errorCount,
    };
  }, [rows, selectedDate]);

  const handleSyncSources = async () => {
    setSubmitting(true);
    try {
      const synced = await DailyAttendanceApiService.syncFromPunchSources(
        selectedDate,
        rows,
        specData,
        onSuiteAction,
      );
      setRows((prev) => [
        ...synced,
        ...prev.filter((r) => r.date !== selectedDate),
      ]);
      showToast(`Đã đồng bộ giờ Vào/Ra từ Máy & Mobile cho ngày ${selectedDate}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi đồng bộ nguồn chấm công', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecalculateAll = async () => {
    setSubmitting(true);
    try {
      const next = await DailyAttendanceApiService.recalculateAll(
        selectedDate,
        rows,
        onSuiteAction,
        specData,
      );
      setRows(next);
      showToast(`Đã tính lại công tự động cho ngày ${selectedDate}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tính công tự động', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDrawer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;
    setSubmitting(true);
    try {
      const saved = await DailyAttendanceApiService.updateRow(
        editingRow.id,
        editingRow,
        onSuiteAction,
        specData,
      );
      setRows((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
      showToast(`Đã lưu & tính lại công cho ${saved.empName}`);
      setEditingRow(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu chỉnh sửa', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Ngày',
      'Bộ phận cha',
      'Bộ phận',
      'Mã NV',
      'Tên nhân viên',
      'Ca',
      'Loại CC',
      'Công LV',
      'Giờ LV',
      'Giờ vào',
      'Nghỉ giữa giờ Ra',
      'Nghỉ giữa giờ Vào',
      'Giờ ra',
      'Đi trễ (p)',
      'Về sớm (p)',
      'Trừ công (p)',
      'TC1-NT',
      'TC2-NT',
      'TC1-CN',
      'TC2-CN',
      'TC1-NL',
      'TC2-NL',
      'Lỗi dữ liệu',
    ];
    const data = filteredRows.map((r) => [
      r.date,
      r.parentDept,
      r.dept,
      r.empCode,
      r.empName,
      r.shiftCode,
      r.attTypeCode,
      String(r.workday),
      String(r.workHours),
      r.timeIn,
      r.breakOut,
      r.breakIn,
      r.timeOut,
      String(r.lateMins),
      String(r.earlyMins),
      String(r.deductMins),
      String(r.ot1Nt),
      String(r.ot2Nt),
      String(r.ot1Cn),
      String(r.ot2Cn),
      String(r.ot1Nl),
      String(r.ot2Nl),
      r.hasDataError ? 'CÓ LỖI' : 'OK',
    ]);
    const csv =
      '\uFEFF' +
      [header, ...data]
        .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cong_vao_ra_${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất CSV (${filteredRows.length} dòng)`, 'info');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filteredRows, null, 2));
      showToast(`Đã copy ${filteredRows.length} dòng (JSON chuẩn NocoBase)`, 'info');
    } catch {
      showToast('Không thể copy vào clipboard', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, position: 'relative' }}>
      {/* Toast */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 22,
            right: 22,
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 10,
            background:
              toast.type === 'error'
                ? '#991B1B'
                : toast.type === 'info'
                ? '#1E40AF'
                : '#065F46',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 500,
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
          }}
        >
          <CheckCircle2 size={16} />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Top Header & Filter Bar */}
      <div
        className="panel"
        style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: '#EEF2FF',
                color: '#4F46E5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <CalendarDays size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
                3.4 Quản lý công vào ra hằng ngày (32 cột chuẩn Sĩ Tấn)
              </h1>
              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
                Bảng chi tiết 32 cột đa tầng • Tự động tổng hợp từ Máy chấm công &amp; Mobile App •
                Áp dụng{' '}
                <strong style={{ color: '#4F46E5' }}>
                  3.15 Quy tắc đi trễ về sớm (Mã{' '}
                  {
                    resolveLateEarlyRuleForDate(
                      selectedDate,
                      LateEarlyRuleApiService.list(specData),
                    ).code
                  }
                  )
                </strong>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleRecalculateAll}
            className="btn btn-primary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Calculator size={14} /> Tính công tự động
          </button>
        </div>

        {/* Filter Row */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 250 }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94A3B8',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã NV, tên, tổ/bộ phận..."
              style={{ ...inputStyle, paddingLeft: 30, paddingRight: 26, background: '#F8FAFC' }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute',
                  right: 7,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#94A3B8',
                  display: 'flex',
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>Ngày:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{ ...inputStyle, width: 145 }}
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto' }}
          >
            <option value="all">Tất cả bộ phận</option>
            {deptOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto' }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="valid">Đủ dữ liệu công</option>
            <option value="error">Có lỗi dữ liệu</option>
            <option value="late_early">Có đi trễ / về sớm</option>
            <option value="overtime">Có tăng ca</option>
          </select>
        </div>
      </div>

      {/* KPI Strip (4 cards) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 12,
        }}
      >
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Nhân sự trong ngày
            </span>
            <Users size={16} color="#4F46E5" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#0F172A' }}>
              {stats.totalEmp}
            </span>
            <span style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>
              • {stats.totalWorkdays} công
            </span>
          </div>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Tổng giờ làm &amp; Tăng ca
            </span>
            <Clock size={16} color="#0284C7" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#0284C7' }}>
              {stats.totalWorkHours}h
            </span>
            <span style={{ fontSize: 12, color: '#7C3AED', fontWeight: 600 }}>
              +{stats.totalOtHours}h OT
            </span>
          </div>
        </div>

        <div
          className="panel"
          onClick={() => setStatusFilter(statusFilter === 'late_early' ? 'all' : 'late_early')}
          style={{
            padding: '14px 16px',
            cursor: 'pointer',
            borderColor: statusFilter === 'late_early' ? '#F59E0B' : undefined,
            background: statusFilter === 'late_early' ? '#FFFBEB' : undefined,
          }}
          title="Bấm để lọc nhanh các dòng Đi trễ / Về sớm"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#B45309', fontWeight: 600 }}>
              Đi trễ / Về sớm (Lọc nhanh)
            </span>
            <Clock size={16} color="#D97706" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#D97706' }}>
              {stats.lateEarlyCount}
            </span>
            <span style={{ fontSize: 12, color: '#B45309' }}>nhân sự vi phạm</span>
          </div>
        </div>

        <div
          className="panel"
          onClick={() => setStatusFilter(statusFilter === 'error' ? 'all' : 'error')}
          style={{
            padding: '14px 16px',
            cursor: 'pointer',
            borderColor: statusFilter === 'error' ? '#E11D48' : undefined,
            background: statusFilter === 'error' ? '#FFF1F2' : undefined,
          }}
          title="Bấm để lọc nhanh các dòng thiếu Giờ vào / Giờ ra"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#BE123C', fontWeight: 600 }}>
              Có lỗi dữ liệu (Lọc nhanh)
            </span>
            <AlertTriangle size={16} color="#E11D48" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#E11D48' }}>
              {stats.errorCount}
            </span>
            <span style={{ fontSize: 12, color: '#BE123C' }}>dòng thiếu In/Out</span>
          </div>
        </div>
      </div>

      {/* Table Toolbar & 32-Column Multi-Tier Matrix */}
      <div className="panel" style={{ overflow: 'hidden' }}>
        <div
          className="panel-header"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            padding: '12px 16px',
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
            Bảng công vào ra chi tiết ({filteredRows.length} nhân sự) — Bấm vào dòng để chỉnh sửa
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSyncSources}
              className="btn btn-teal btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}
            >
              <RefreshCw size={12} /> Đồng bộ Vào/Ra (Máy &amp; Mobile)
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="btn btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}
            >
              <FileSpreadsheet size={12} /> Xuất CSV
            </button>
            <button
              type="button"
              onClick={handleCopyJson}
              className="btn btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}
            >
              <Copy size={12} /> Copy JSON (NocoBase)
            </button>
          </div>
        </div>

        <div style={{ overflow: 'auto', width: '100%', maxHeight: 'calc(100vh - 220px)', minHeight: 360 }}>
          <table style={{ borderCollapse: 'separate', borderSpacing: 0, width: 'max-content', minWidth: '100%' }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 25, background: '#F1F5F9' }}>
              {/* Header Row 1 */}
              <tr>
                <th
                  rowSpan={3}
                  style={{ ...thBase, position: 'sticky', left: 0, zIndex: 30, minWidth: 92 }}
                >
                  Ngày
                </th>
                <th
                  rowSpan={3}
                  style={{ ...thBase, position: 'sticky', left: 92, zIndex: 30, minWidth: 85 }}
                >
                  Mã nhân viên
                </th>
                <th
                  rowSpan={3}
                  style={{
                    ...thBase,
                    position: 'sticky',
                    left: 177,
                    zIndex: 30,
                    minWidth: 155,
                    boxShadow: '2px 0 4px rgba(15,23,42,0.06)',
                  }}
                >
                  Tên nhân viên
                </th>
                <th rowSpan={3} style={thBase}>
                  Ca
                </th>
                <th rowSpan={3} style={thBase}>
                  Loại chấm công
                </th>
                <th rowSpan={3} style={thBase}>
                  Công làm việc
                </th>
                <th rowSpan={3} style={thBase}>
                  Thời gian làm việc (giờ)
                </th>
                <th colSpan={4} style={thBase}>
                  Thời gian chấm công
                </th>
                <th colSpan={2} style={thBase}>
                  Đi trễ về sớm (phút)
                </th>
                <th rowSpan={3} style={thBase}>
                  Trừ công làm việc (phút)
                </th>
                <th colSpan={6} style={thBase}>
                  Thời gian ghi nhận tăng ca (giờ)
                </th>
                <th rowSpan={3} style={thBase}>
                  Tăng ca công trình
                </th>
                <th rowSpan={3} style={thBase}>
                  Tăng ca đi đường
                </th>
                <th rowSpan={3} style={thBase}>
                  Tăng ca nghỉ bù
                </th>
                <th colSpan={8} style={thBase}>
                  Thời gian ghi nhận công làm việc
                </th>
                <th rowSpan={3} style={thBase}>
                  Có lỗi dữ liệu
                </th>
              </tr>

              {/* Header Row 2 */}
              <tr>
                <th rowSpan={2} style={thBase}>
                  Giờ vào
                </th>
                <th colSpan={2} style={thBase}>
                  Nghỉ giữa giờ
                </th>
                <th rowSpan={2} style={thBase}>
                  Giờ ra
                </th>
                <th rowSpan={2} style={thBase}>
                  Đi trễ
                </th>
                <th rowSpan={2} style={thBase}>
                  Về sớm
                </th>
                {['TC 1 - NT', 'TC 2 - NT', 'TC 1 - CN', 'TC 2 - CN', 'TC 1 - NL', 'TC 2 - NL'].map(
                  (ot) => (
                    <th
                      key={ot}
                      rowSpan={2}
                      style={{
                        ...thBase,
                        height: 76,
                        padding: '4px 5px',
                      }}
                    >
                      <span
                        style={{
                          writingMode: 'vertical-rl',
                          transform: 'rotate(180deg)',
                          display: 'inline-block',
                        }}
                      >
                        {ot}
                      </span>
                    </th>
                  ),
                )}
                <th colSpan={2} style={thBase}>
                  Thời gian tính công
                </th>
                <th colSpan={2} style={thBase}>
                  Thời gian TC 2
                </th>
                <th colSpan={4} style={thBase}>
                  Thời gian ngày nghỉ trong năm
                </th>
              </tr>

              {/* Header Row 3 */}
              <tr>
                <th style={thBase}>Ra</th>
                <th style={thBase}>Vào</th>
                <th style={thBase}>Bắt đầu</th>
                <th style={thBase}>Kết thúc</th>
                <th style={thBase}>Bắt đầu</th>
                <th style={thBase}>Kết thúc</th>
                <th style={thBase}>Bắt đầu</th>
                <th style={thBase}>Kết thúc</th>
                <th style={thBase}>Công tính theo ngày lễ, tết</th>
                <th style={thBase}>Công tính theo ngày nghỉ</th>
              </tr>
            </thead>

            <tbody>
              {Array.from(groupedTree.entries()).map(([parentDept, deptMap]) => (
                <React.Fragment key={parentDept}>
                  {/* Parent Dept Group Row */}
                  <tr>
                    <td
                      colSpan={32}
                      style={{
                        background: '#E2E8F0',
                        color: '#0F172A',
                        fontWeight: 700,
                        fontSize: 12,
                        padding: '6px 12px',
                        textAlign: 'left',
                      }}
                    >
                      Khối: {parentDept}
                    </td>
                  </tr>

                  {Array.from(deptMap.entries()).map(([dept, deptRows]) => (
                    <React.Fragment key={`${parentDept}-${dept}`}>
                      {/* Child Dept Group Row */}
                      <tr>
                        <td
                          colSpan={32}
                          style={{
                            background: '#F8FAFC',
                            color: '#4338CA',
                            fontWeight: 700,
                            fontSize: 11.5,
                            padding: '5px 20px',
                            textAlign: 'left',
                            borderBottom: '1px solid #E2E8F0',
                          }}
                        >
                          ↳ {dept} ({deptRows.length} NV)
                        </td>
                      </tr>

                      {deptRows.map((r) => {
                        const errStyle: React.CSSProperties = r.hasDataError
                          ? { color: '#DC2626', background: '#FEF2F2' }
                          : { color: '#0F172A', background: '#FFFFFF' };

                        return (
                          <tr
                            key={r.id}
                            onClick={() => setEditingRow({ ...r })}
                            style={{ cursor: 'pointer', ...errStyle }}
                          >
                            {/* 1. Ngày */}
                            <td
                              className="mono"
                              style={{
                                ...tdBase,
                                position: 'sticky',
                                left: 0,
                                zIndex: 10,
                                background: r.hasDataError ? '#FEF2F2' : '#FFFFFF',
                              }}
                            >
                              {r.date}
                            </td>
                            {/* 2. Mã NV */}
                            <td
                              className="mono"
                              style={{
                                ...tdBase,
                                position: 'sticky',
                                left: 92,
                                zIndex: 10,
                                fontWeight: 700,
                                background: r.hasDataError ? '#FEF2F2' : '#FFFFFF',
                              }}
                            >
                              {r.empCode}
                            </td>
                            {/* 3. Tên NV */}
                            <td
                              style={{
                                ...tdBase,
                                position: 'sticky',
                                left: 177,
                                zIndex: 10,
                                textAlign: 'left',
                                fontWeight: 600,
                                background: r.hasDataError ? '#FEF2F2' : '#FFFFFF',
                                boxShadow: '2px 0 4px rgba(15,23,42,0.06)',
                              }}
                            >
                              {r.empName}
                            </td>
                            {/* 4. Ca */}
                            <td className="mono" style={tdBase}>
                              {r.shiftCode}
                            </td>
                            {/* 5. Loại chấm công */}
                            <td className="mono" style={tdBase}>
                              {r.attTypeCode}
                            </td>
                            {/* 6. Công làm việc */}
                            <td className="mono" style={{ ...tdBase, fontWeight: 700 }}>
                              {r.workday}
                            </td>
                            {/* 7. Thời gian làm việc */}
                            <td className="mono" style={tdBase}>
                              {r.workHours}
                            </td>
                            {/* 8. Giờ vào */}
                            <td
                              className="mono"
                              style={{ ...tdBase, fontWeight: 700 }}
                              title={r.sourceIn ? `Nguồn: ${r.sourceIn}` : 'Chưa có nguồn'}
                            >
                              {r.timeIn || '—'}
                            </td>
                            {/* 9. Nghỉ giữa giờ Ra */}
                            <td className="mono" style={tdBase}>
                              {r.breakOut || '—'}
                            </td>
                            {/* 10. Nghỉ giữa giờ Vào */}
                            <td className="mono" style={tdBase}>
                              {r.breakIn || '—'}
                            </td>
                            {/* 11. Giờ ra */}
                            <td
                              className="mono"
                              style={{ ...tdBase, fontWeight: 700 }}
                              title={r.sourceOut ? `Nguồn: ${r.sourceOut}` : 'Thiếu giờ ra'}
                            >
                              {r.timeOut || '—'}
                            </td>
                            {/* 12. Đi trễ */}
                            <td
                              className="mono"
                              style={{
                                ...tdBase,
                                color: r.lateMins > 0 ? '#D97706' : undefined,
                                fontWeight: r.lateMins > 0 ? 700 : 400,
                              }}
                            >
                              {r.lateMins}
                            </td>
                            {/* 13. Về sớm */}
                            <td
                              className="mono"
                              style={{
                                ...tdBase,
                                color: r.earlyMins > 0 ? '#D97706' : undefined,
                                fontWeight: r.earlyMins > 0 ? 700 : 400,
                              }}
                            >
                              {r.earlyMins}
                            </td>
                            {/* 14. Trừ công */}
                            <td className="mono" style={tdBase}>
                              {r.deductMins}
                            </td>
                            {/* 15-20. Tăng ca */}
                            <td className="mono" style={tdBase}>
                              {r.ot1Nt}
                            </td>
                            <td className="mono" style={tdBase}>
                              {r.ot2Nt}
                            </td>
                            <td className="mono" style={tdBase}>
                              {r.ot1Cn}
                            </td>
                            <td className="mono" style={tdBase}>
                              {r.ot2Cn}
                            </td>
                            <td className="mono" style={tdBase}>
                              {r.ot1Nl}
                            </td>
                            <td className="mono" style={tdBase}>
                              {r.ot2Nl}
                            </td>
                            {/* 21-23. Checkbox OT */}
                            <td style={tdBase}>
                              <input type="checkbox" readOnly checked={r.isSiteOt} />
                            </td>
                            <td style={tdBase}>
                              <input type="checkbox" readOnly checked={r.isTravelOt} />
                            </td>
                            <td style={tdBase}>
                              <input type="checkbox" readOnly checked={r.isCompOt} />
                            </td>
                            {/* 24-29. Thời gian ghi nhận công */}
                            <td className="mono" style={tdBase}>
                              {r.calcStart || '—'}
                            </td>
                            <td className="mono" style={tdBase}>
                              {r.calcEnd || '—'}
                            </td>
                            <td className="mono" style={tdBase}>
                              {r.ot2Start || '—'}
                            </td>
                            <td className="mono" style={tdBase}>
                              {r.ot2End || '—'}
                            </td>
                            <td className="mono" style={tdBase}>
                              {r.leaveStart || '—'}
                            </td>
                            <td className="mono" style={tdBase}>
                              {r.leaveEnd || '—'}
                            </td>
                            {/* 30-31. Checkbox lễ/nghỉ */}
                            <td style={tdBase}>
                              <input type="checkbox" readOnly checked={r.isHolidayPay} />
                            </td>
                            <td style={tdBase}>
                              <input type="checkbox" readOnly checked={r.isLeavePay} />
                            </td>
                            {/* 32. Có lỗi dữ liệu */}
                            <td style={tdBase}>
                              <input type="checkbox" readOnly checked={r.hasDataError} />
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </React.Fragment>
              ))}

              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={32} style={{ textAlign: 'center', color: '#94A3B8', padding: 28 }}>
                    Không có dữ liệu công vào ra cho ngày {selectedDate}. Bấm &quot;Đồng bộ
                    Vào/Ra (Máy &amp; Mobile)&quot; để kéo dữ liệu.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Detail & Edit Drawer */}
      {editingRow && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 900,
            display: 'flex',
            justifyContent: 'flex-end',
            background: 'rgba(15, 23, 42, 0.35)',
          }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setEditingRow(null); }}
        >
          <form
            onSubmit={handleSaveDrawer}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 520,
              height: '100%',
              background: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-10px 0 30px rgba(15, 23, 42, 0.15)',
            }}
          >
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
              }}
            >
              <div>
                <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: '#4F46E5' }}>
                  {editingRow.date} • {editingRow.empCode}
                </div>
                <h2 style={{ margin: '4px 0 2px', fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
                  {editingRow.empName}
                </h2>
                <div style={{ fontSize: 12, color: '#64748B' }}>
                  {editingRow.parentDept} → {editingRow.dept}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              {/* Source Box */}
              <div
                style={{
                  padding: 12,
                  borderRadius: 10,
                  border: '1px solid #C7D2FE',
                  background: '#EEF2FF',
                  fontSize: 12,
                }}
              >
                <div style={{ fontWeight: 700, color: '#3730A3', marginBottom: 4 }}>
                  Nguồn giờ Vào / Ra tự động
                </div>
                <div style={{ color: '#1E293B' }}>
                  • Giờ vào ({editingRow.timeIn || '—'}):{' '}
                  <strong>{editingRow.sourceIn || 'Chưa có'}</strong>
                  <br />• Giờ ra ({editingRow.timeOut || '—'}):{' '}
                  <strong>{editingRow.sourceOut || 'Thiếu giờ ra'}</strong>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Ca làm việc</label>
                  <select
                    value={editingRow.shiftCode}
                    onChange={(e) => setEditingRow({ ...editingRow, shiftCode: e.target.value })}
                    style={inputStyle}
                  >
                    <option value="CA_HC">CA_HC (08:00 – 17:30)</option>
                    <option value="CA_XSX">CA_XSX (07:30 – 17:00)</option>
                    <option value="CA_X2">CA_X2 (13:30 – 22:00)</option>
                    <option value="CA_CT">CA_CT (07:30 – 17:00)</option>
                    <option value="CA_DEM">CA_DEM (17:30 – 21:00)</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Loại chấm công</label>
                  <select
                    value={editingRow.attTypeCode}
                    onChange={(e) => setEditingRow({ ...editingRow, attTypeCode: e.target.value })}
                    style={inputStyle}
                  >
                    <option value="X">X — Công đủ ngày</option>
                    <option value="X/2">X/2 — Nửa ngày</option>
                    <option value="CT">CT — Công tác / Công trình</option>
                    <option value="P">P — Nghỉ phép năm</option>
                    <option value="KL">KL — Nghỉ không lương</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Giờ vào (HH:mm)</label>
                  <TimeInput24h
                    value={editingRow.timeIn}
                    onChange={(v) => setEditingRow({ ...editingRow, timeIn: v })}
                    placeholder="08:00"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Giờ ra (HH:mm)</label>
                  <TimeInput24h
                    value={editingRow.timeOut}
                    onChange={(v) => setEditingRow({ ...editingRow, timeOut: v })}
                    placeholder="17:00"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Nghỉ giữa giờ - Ra</label>
                  <TimeInput24h
                    value={editingRow.breakOut}
                    onChange={(v) => setEditingRow({ ...editingRow, breakOut: v })}
                    placeholder="12:00"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Nghỉ giữa giờ - Vào</label>
                  <TimeInput24h
                    value={editingRow.breakIn}
                    onChange={(v) => setEditingRow({ ...editingRow, breakIn: v })}
                    placeholder="13:00"
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#1E293B', marginBottom: 6 }}>
                  Thời gian ghi nhận tăng ca (giờ)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {[
                    { key: 'ot1Nt', label: 'TC 1 - NT' },
                    { key: 'ot2Nt', label: 'TC 2 - NT' },
                    { key: 'ot1Cn', label: 'TC 1 - CN' },
                    { key: 'ot2Cn', label: 'TC 2 - CN' },
                    { key: 'ot1Nl', label: 'TC 1 - NL' },
                    { key: 'ot2Nl', label: 'TC 2 - NL' },
                  ].map((f) => (
                    <div key={f.key}>
                      <label style={labelStyle}>{f.label}</label>
                      <input
                        type="number"
                        step={0.5}
                        min={0}
                        value={editingRow[f.key as keyof DailyAttendanceRow] as number}
                        onChange={(e) =>
                          setEditingRow({
                            ...editingRow,
                            [f.key]: Number(e.target.value) || 0,
                          })
                        }
                        style={inputStyle}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#1E293B', marginBottom: 6 }}>
                  Phân loại chế độ
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={editingRow.isSiteOt}
                      onChange={(e) => setEditingRow({ ...editingRow, isSiteOt: e.target.checked })}
                    />
                    Tăng ca công trình
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={editingRow.isTravelOt}
                      onChange={(e) =>
                        setEditingRow({ ...editingRow, isTravelOt: e.target.checked })
                      }
                    />
                    Tăng ca đi đường
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={editingRow.isCompOt}
                      onChange={(e) => setEditingRow({ ...editingRow, isCompOt: e.target.checked })}
                    />
                    Tăng ca nghỉ bù
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={editingRow.isHolidayPay}
                      onChange={(e) =>
                        setEditingRow({ ...editingRow, isHolidayPay: e.target.checked })
                      }
                    />
                    Công tính ngày lễ, tết
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={editingRow.isLeavePay}
                      onChange={(e) =>
                        setEditingRow({ ...editingRow, isLeavePay: e.target.checked })
                      }
                    />
                    Công tính ngày nghỉ
                  </label>
                </div>
              </div>
            </div>

            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid #E2E8F0',
                background: '#F8FAFC',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
              }}
            >
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                className="btn btn-secondary btn-sm"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Save size={13} /> Lưu &amp; Tính lại công
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

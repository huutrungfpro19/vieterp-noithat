'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  resolveShiftForCell,
  SCOPE_META,
  type ShiftAssignmentRecord,
  type ShiftAssignmentScope,
  ShiftAssignmentApiService,
  type ShiftEmployeeItem,
} from '@/lib/shiftAssignmentApiService';

interface Props {
  specData: HrSpecData | null;
  onSuiteAction?: SuiteActionFn;
}

type ViewMode = 'matrix' | 'rules';

interface SelectedCellState {
  employee: ShiftEmployeeItem;
  dateStr: string;
  dayLabel: string;
}

const WEEKDAY_NAMES = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function getMondayOfWeek(baseDate: Date): Date {
  const d = new Date(baseDate);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toDisplayDDMM(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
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

export default function ShiftAssignmentsMasterModule({ specData, onSuiteAction }: Props) {
  const shifts = useMemo(() => ShiftAssignmentApiService.listWorkShifts(specData), [specData]);
  const employees = useMemo(() => ShiftAssignmentApiService.listEmployees(specData), [specData]);

  const [assignments, setAssignments] = useState<ShiftAssignmentRecord[]>(() =>
    ShiftAssignmentApiService.listAssignments(specData),
  );

  useEffect(() => {
    setAssignments(ShiftAssignmentApiService.listAssignments(specData));
  }, [specData]);

  const [weekMonday, setWeekMonday] = useState<Date>(() => getMondayOfWeek(new Date()));
  const [viewMode, setViewMode] = useState<ViewMode>('matrix');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [shiftFilter, setShiftFilter] = useState('all');

  // Drawer state (when clicking a matrix cell)
  const [selectedCell, setSelectedCell] = useState<SelectedCellState | null>(null);
  const [drawerShiftCode, setDrawerShiftCode] = useState('CA_HC');
  const [drawerScope, setDrawerScope] = useState<'exception' | 'employee'>('exception');
  const [drawerStart, setDrawerStart] = useState('');
  const [drawerEnd, setDrawerEnd] = useState('');
  const [drawerNote, setDrawerNote] = useState('');

  // Add / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [mScope, setMScope] = useState<ShiftAssignmentScope>('department');
  const [mTarget, setMTarget] = useState('');
  const [mShiftCode, setMShiftCode] = useState('CA_HC');
  const [mStartDate, setMStartDate] = useState(() => toIsoDate(new Date()));
  const [mEndDate, setMEndDate] = useState('');
  const [mNote, setMNote] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<ShiftAssignmentRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(
    null,
  );

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekMonday);
      d.setDate(weekMonday.getDate() + i);
      return {
        date: d,
        iso: toIsoDate(d),
        ddmm: toDisplayDDMM(d),
        weekday: WEEKDAY_NAMES[i],
      };
    });
  }, [weekMonday]);

  const weekLabel = useMemo(() => {
    const start = weekDays[0];
    const end = weekDays[6];
    return `Tuần ${start.ddmm} – ${end.ddmm}/${end.date.getFullYear()}`;
  }, [weekDays]);

  const deptOptions = useMemo(() => {
    const map = new Map<string, string>();
    const rawDepts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];
    rawDepts.forEach((d) => {
      if (d.dept_id) map.set(String(d.dept_id), String(d.dept_name || d.dept_id));
    });
    employees.forEach((e) => {
      if (e.deptId && !map.has(e.deptId)) map.set(e.deptId, e.deptName);
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [specData, employees]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      if (deptFilter !== 'all' && emp.deptId !== deptFilter) return false;
      if (q) {
        const hay = `${emp.empCode} ${emp.fullName} ${emp.position} ${emp.deptName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (shiftFilter !== 'all') {
        const hasShiftInWeek = weekDays.some(
          (wd) => resolveShiftForCell(emp, wd.iso, assignments, shifts).shiftCode === shiftFilter,
        );
        if (!hasShiftInWeek) return false;
      }
      return true;
    });
  }, [employees, deptFilter, search, shiftFilter, weekDays, assignments, shifts]);

  const filteredAssignments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assignments.filter((a) => {
      if (shiftFilter !== 'all' && a.shiftCode !== shiftFilter) return false;
      if (deptFilter !== 'all') {
        if (a.scope === 'department' && a.target !== deptFilter) return false;
        if (a.scope !== 'department') {
          const emp = employees.find((e) => e.empCode === a.target);
          if (emp && emp.deptId !== deptFilter) return false;
        }
      }
      if (q) {
        const hay = `${a.target} ${a.targetLabel} ${a.shiftCode} ${a.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [assignments, shiftFilter, deptFilter, search, employees]);

  const stats = useMemo(() => {
    const t1 = assignments.filter((a) => a.scope === 'department').length;
    const t2 = assignments.filter((a) => a.scope === 'employee').length;
    const t3 = assignments.filter((a) => a.scope === 'exception').length;
    return {
      totalEmployees: employees.length,
      t1,
      t2,
      t3,
    };
  }, [assignments, employees]);

  const openCellDrawer = (employee: ShiftEmployeeItem, dateStr: string, dayLabel: string) => {
    const resolved = resolveShiftForCell(employee, dateStr, assignments, shifts);
    setSelectedCell({ employee, dateStr, dayLabel });
    setDrawerShiftCode(resolved.shiftCode);
    setDrawerScope('exception');
    setDrawerStart(dateStr);
    setDrawerEnd(dateStr);
    setDrawerNote('');
  };

  const handleApplyDrawerShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCell) return;
    if (!drawerStart) {
      showToast('Vui lòng chọn ngày bắt đầu áp dụng', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const targetLabel = `${selectedCell.employee.fullName} (${selectedCell.employee.empCode})`;
      const created = await ShiftAssignmentApiService.create(
        {
          scope: drawerScope,
          target: selectedCell.employee.empCode,
          targetLabel,
          shiftCode: drawerShiftCode,
          startDate: drawerStart,
          endDate: drawerEnd.trim() ? drawerEnd.trim() : null,
          note:
            drawerNote.trim() ||
            (drawerScope === 'exception'
              ? `Điều chỉnh nhanh ngày ${drawerStart}`
              : `Phân ca riêng cho ${selectedCell.employee.fullName}`),
        },
        onSuiteAction,
      );
      setAssignments((prev) => [created, ...prev]);
      showToast(
        `Đã áp dụng ca ${drawerShiftCode} (${SCOPE_META[drawerScope].short}) cho ${selectedCell.employee.fullName}`,
      );
      setSelectedCell(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi áp dụng phân ca', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openNewModal = () => {
    setEditingRuleId(null);
    setMScope('department');
    setMTarget(deptOptions[0]?.id || '');
    setMShiftCode(shifts[0]?.code || 'CA_HC');
    setMStartDate(toIsoDate(weekDays[0].date));
    setMEndDate('');
    setMNote('');
    setModalOpen(true);
  };

  const openEditModal = (rule: ShiftAssignmentRecord) => {
    setEditingRuleId(rule.id);
    setMScope(rule.scope);
    setMTarget(rule.target);
    setMShiftCode(rule.shiftCode);
    setMStartDate(rule.startDate);
    setMEndDate(rule.endDate || '');
    setMNote(rule.note || '');
    setModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTarget || !mShiftCode || !mStartDate) {
      showToast('Vui lòng chọn đầy đủ Đối tượng, Ca làm việc và Ngày bắt đầu', 'error');
      return;
    }
    setSubmitting(true);
    try {
      let targetLabel = mTarget;
      if (mScope === 'department') {
        const d = deptOptions.find((x) => x.id === mTarget);
        targetLabel = d ? d.name : mTarget;
      } else {
        const emp = employees.find((x) => x.empCode === mTarget);
        targetLabel = emp ? `${emp.fullName} (${emp.empCode})` : mTarget;
      }
      const payload = {
        scope: mScope,
        target: mTarget,
        targetLabel,
        shiftCode: mShiftCode,
        startDate: mStartDate,
        endDate: mEndDate.trim() ? mEndDate.trim() : null,
        note: mNote.trim(),
      };
      if (editingRuleId) {
        await ShiftAssignmentApiService.update(editingRuleId, payload, onSuiteAction);
        setAssignments((prev) =>
          prev.map((a) => (a.id === editingRuleId ? { ...a, ...payload } : a)),
        );
        showToast(`Đã cập nhật quy tắc phân ca ${mShiftCode} cho ${targetLabel}`);
      } else {
        const created = await ShiftAssignmentApiService.create(payload, onSuiteAction);
        setAssignments((prev) => [created, ...prev]);
        showToast(`Đã lưu quy tắc phân ca ${mShiftCode} cho ${targetLabel}`);
      }
      setModalOpen(false);
      setEditingRuleId(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu phân ca', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await ShiftAssignmentApiService.destroy(deleteTarget.id, onSuiteAction);
      setAssignments((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      showToast(`Đã xóa quy tắc ${deleteTarget.targetLabel}`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi xóa quy tắc', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(assignments, null, 2));
      showToast(`Đã copy ${assignments.length} quy tắc phân ca (JSON chuẩn NocoBase)`, 'info');
    } catch {
      showToast('Không thể copy vào clipboard', 'error');
    }
  };

  const shiftWeek = (daysDelta: number) => {
    setWeekMonday((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + daysDelta);
      return next;
    });
  };

  const currentCellResolved = selectedCell
    ? resolveShiftForCell(selectedCell.employee, selectedCell.dateStr, assignments, shifts)
    : null;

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

      {/* Top Header */}
      <div
        className="panel"
        style={{
          padding: '14px 18px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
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
            <CalendarClock size={20} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
              3.1 Quản lý phân ca &amp; Lịch phân ca
            </h1>
            <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
              {stats.totalEmployees} nhân sự • {stats.t1} quy tắc Bộ phận (T1) • {stats.t2} gắn
              riêng NV (T2) • {stats.t3} đặc biệt (T3)
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          {/* Search */}
          <div style={{ position: 'relative' }}>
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
              placeholder="Tìm mã NV, họ tên, chức vụ..."
              style={{
                ...inputStyle,
                paddingLeft: 30,
                paddingRight: 26,
                background: '#F8FAFC',
                width: 215,
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                title="Xóa tìm kiếm"
                style={{
                  position: 'absolute',
                  right: 7,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#94A3B8',
                  padding: 2,
                  display: 'flex',
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto' }}
          >
            <option value="all">Tất cả bộ phận</option>
            {deptOptions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={shiftFilter}
            onChange={(e) => setShiftFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto' }}
          >
            <option value="all">Tất cả ca làm việc</option>
            {shifts.map((sh) => (
              <option key={sh.code} value={sh.code}>
                {sh.code} — {sh.name}
              </option>
            ))}
          </select>

          {/* View Switcher */}
          <div
            style={{
              display: 'inline-flex',
              background: '#F1F5F9',
              padding: 3,
              borderRadius: 8,
              border: '1px solid #E2E8F0',
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              style={{
                padding: '5px 10px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                background: viewMode === 'matrix' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'matrix' ? '#4F46E5' : '#475569',
                boxShadow: viewMode === 'matrix' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              Lịch phân ca tuần
            </button>
            <button
              type="button"
              onClick={() => setViewMode('rules')}
              style={{
                padding: '5px 10px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                background: viewMode === 'rules' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'rules' ? '#4F46E5' : '#475569',
                boxShadow: viewMode === 'rules' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              Quy tắc 3 tầng
            </button>
          </div>

          <button
            type="button"
            onClick={openNewModal}
            className="btn btn-primary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Plus size={14} /> Phân ca mới
          </button>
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
              Nhân sự có lịch tuần
            </span>
            <Users size={16} color="#4F46E5" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#0F172A' }}>
              {filteredEmployees.length}
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>/{stats.totalEmployees} nhân sự</span>
          </div>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Quy tắc Bộ phận (Tầng 1)
            </span>
            <Building2 size={16} color="#475569" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#334155' }}>{stats.t1}</span>
            <span style={{ fontSize: 12, color: '#64748B' }}>mặc định theo BP</span>
          </div>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Gắn riêng Nhân viên (Tầng 2)
            </span>
            <UserCheck size={16} color="#7C3AED" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#7C3AED' }}>{stats.t2}</span>
            <span style={{ fontSize: 12, color: '#64748B' }}>ghi đè bộ phận</span>
          </div>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Trường hợp đặc biệt (Tầng 3)
            </span>
            <Sparkles size={16} color="#DC2626" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#DC2626' }}>{stats.t3}</span>
            <span style={{ fontSize: 12, color: '#64748B' }}>ưu tiên cao nhất</span>
          </div>
        </div>
      </div>

      {/* View 1: Weekly Shift Matrix */}
      {viewMode === 'matrix' && (
        <div className="panel" style={{ overflow: 'hidden' }}>
          {/* Week Navigation + Tier Legend */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '12px 16px',
              borderBottom: '1px solid #E2E8F0',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                onClick={() => shiftWeek(-7)}
                className="btn btn-secondary btn-sm"
                title="Tuần trước"
                style={{ padding: '5px 8px' }}
              >
                <ChevronLeft size={14} />
              </button>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A', minWidth: 195, textAlign: 'center' }}>
                {weekLabel}
              </span>
              <button
                type="button"
                onClick={() => shiftWeek(7)}
                className="btn btn-secondary btn-sm"
                title="Tuần sau"
                style={{ padding: '5px 8px' }}
              >
                <ChevronRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => setWeekMonday(getMondayOfWeek(new Date()))}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: 11.5 }}
              >
                Tuần này
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: '#475569' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#64748B' }} />
                T1: Bộ phận
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: '#6D28D9', fontWeight: 600 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#7C3AED' }} />
                T2: Nhân viên
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: '#B91C1C', fontWeight: 600 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#DC2626' }} />
                T3: Đặc biệt
              </span>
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

          <div className="table-wrap">
            <table className="erp-table" style={{ minWidth: 920 }}>
              <thead>
                <tr>
                  <th style={{ minWidth: 200 }}>Nhân sự &amp; Bộ phận</th>
                  {weekDays.map((wd) => (
                    <th key={wd.iso} style={{ textAlign: 'center', minWidth: 100 }}>
                      <div>{wd.weekday}</div>
                      <div style={{ fontSize: 11, fontWeight: 500, color: '#64748B' }}>{wd.ddmm}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp) => (
                  <tr key={emp.empCode}>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0F172A' }}>{emp.fullName}</div>
                      <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                        <span className="mono">{emp.empCode}</span> • {emp.deptName}
                      </div>
                    </td>
                    {weekDays.map((wd) => {
                      const cell = resolveShiftForCell(emp, wd.iso, assignments, shifts);
                      const shObj = shifts.find((s) => s.code === cell.shiftCode);
                      const isOff = cell.shiftCode === 'OFF';
                      const bg = isOff ? '#F8FAFC' : shObj?.bg || '#EFF6FF';
                      const color = isOff ? '#64748B' : shObj?.color || '#1D4ED8';
                      const border = isOff ? '#E2E8F0' : shObj?.border || '#BFDBFE';
                      const dotColor =
                        cell.tier === 3 ? '#DC2626' : cell.tier === 2 ? '#7C3AED' : null;

                      return (
                        <td
                          key={wd.iso}
                          onClick={() => openCellDrawer(emp, wd.iso, `${wd.weekday} (${wd.ddmm})`)}
                          style={{ padding: 6, textAlign: 'center', cursor: 'pointer' }}
                          title={`${cell.shiftName} (${cell.tierLabel}) — Click để điều chỉnh nhanh`}
                        >
                          <div
                            style={{
                              position: 'relative',
                              padding: '6px 6px',
                              borderRadius: 8,
                              background: bg,
                              color,
                              border: `1px solid ${border}`,
                              transition: 'transform 0.1s',
                            }}
                          >
                            {dotColor && (
                              <span
                                style={{
                                  position: 'absolute',
                                  top: 4,
                                  right: 4,
                                  width: 7,
                                  height: 7,
                                  borderRadius: '50%',
                                  background: dotColor,
                                }}
                              />
                            )}
                            <div style={{ fontSize: 11.5, fontWeight: 700 }}>{cell.shiftCode}</div>
                            <div style={{ fontSize: 10.5, opacity: 0.85, marginTop: 1 }}>
                              {cell.startTime}
                            </div>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
                {filteredEmployees.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', color: '#94A3B8', padding: 28 }}>
                      Không có nhân sự phù hợp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View 2: 3-Tier Rules Table */}
      {viewMode === 'rules' && (
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div
            className="panel-header"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 16px',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Layers size={15} color="#4F46E5" /> Danh sách quy tắc phân ca 3 tầng ({filteredAssignments.length})
            </span>
            <button
              type="button"
              onClick={handleCopyJson}
              className="btn btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}
            >
              <Copy size={12} /> Copy JSON (NocoBase)
            </button>
          </div>

          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Tầng ưu tiên</th>
                  <th>Đối tượng áp dụng</th>
                  <th>Ca làm việc (Từ Danh mục Ca)</th>
                  <th>Thời gian áp dụng</th>
                  <th>Ghi chú</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssignments.map((rule) => {
                  const sc = SCOPE_META[rule.scope];
                  const sh = shifts.find((s) => s.code === rule.shiftCode);
                  return (
                    <tr key={rule.id}>
                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '2px 9px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                            background: sc.bg,
                            color: sc.color,
                            border: `1px solid ${sc.border}`,
                          }}
                        >
                          <span
                            style={{ width: 6, height: 6, borderRadius: '50%', background: sc.dot }}
                          />
                          {sc.short}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600, color: '#0F172A' }}>{rule.targetLabel}</td>
                      <td>
                        <span className="mono" style={{ fontWeight: 700, color: '#4F46E5' }}>
                          {rule.shiftCode}
                        </span>
                        <span style={{ fontSize: 11.5, color: '#64748B', marginLeft: 6 }}>
                          {sh ? `${sh.name} (${sh.start})` : ''}
                        </span>
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {rule.startDate} → {rule.endDate ? rule.endDate : 'Lâu dài'}
                      </td>
                      <td style={{ fontSize: 12.5, color: '#475569' }}>{rule.note || '—'}</td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => openEditModal(rule)}
                            className="btn btn-secondary btn-sm"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <Edit3 size={12} /> Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(rule)}
                            className="btn btn-secondary btn-sm"
                            style={{
                              color: '#BE123C',
                              background: '#FFF1F2',
                              borderColor: '#FECDD3',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <Trash2 size={12} /> Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredAssignments.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: '#94A3B8', padding: 28 }}>
                      Chưa có quy tắc phân ca nào phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Right Detail Drawer (Quick Shift Adjustment) */}
      {selectedCell && currentCellResolved && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 900,
            display: 'flex',
            justifyContent: 'flex-end',
            background: 'rgba(15, 23, 42, 0.35)',
          }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedCell(null); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 460,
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
                <div style={{ fontSize: 11.5, fontWeight: 700, color: '#4F46E5' }}>
                  ĐIỀU CHỈNH CA NHANH • {selectedCell.dayLabel}
                </div>
                <h2 style={{ margin: '4px 0 2px', fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
                  {selectedCell.employee.fullName}
                </h2>
                <div style={{ fontSize: 12, color: '#64748B' }}>
                  {selectedCell.employee.empCode} • {selectedCell.employee.deptName}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCell(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#64748B',
                  padding: 4,
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleApplyDrawerShift}
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}
            >
              {/* Current Resolved Shift Card */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                  background: '#F8FAFC',
                }}
              >
                <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748B' }}>
                  Ca hiệu lực hiện tại ({selectedCell.dateStr})
                </div>
                <div
                  style={{
                    marginTop: 6,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <span style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                      {currentCellResolved.shiftCode}
                    </span>
                    <span style={{ fontSize: 12.5, color: '#475569', marginLeft: 8 }}>
                      {currentCellResolved.shiftName} ({currentCellResolved.startTime})
                    </span>
                  </div>
                </div>
                <div style={{ marginTop: 6, fontSize: 11.5, fontWeight: 600, color: '#4F46E5' }}>
                  Nguồn: {currentCellResolved.tierLabel}
                </div>
                {currentCellResolved.rule?.note && (
                  <div style={{ marginTop: 4, fontSize: 11.5, color: '#64748B' }}>
                    Ghi chú: {currentCellResolved.rule.note}
                  </div>
                )}
              </div>

              <div>
                <label style={labelStyle}>Chọn Ca làm việc mới (từ Danh mục Ca) *</label>
                <select
                  value={drawerShiftCode}
                  onChange={(e) => setDrawerShiftCode(e.target.value)}
                  style={inputStyle}
                >
                  {shifts.map((sh) => (
                    <option key={sh.code} value={sh.code}>
                      {sh.code} — {sh.name} ({sh.start} – {sh.end})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>Phạm vi ưu tiên ghi đè *</label>
                <select
                  value={drawerScope}
                  onChange={(e) => setDrawerScope(e.target.value as 'exception' | 'employee')}
                  style={inputStyle}
                >
                  <option value="exception">Tầng 3 — Trường hợp đặc biệt (Theo ngày/đợt)</option>
                  <option value="employee">Tầng 2 — Gắn riêng Nhân viên (Ghi đè Bộ phận)</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Từ ngày *</label>
                  <input
                    type="date"
                    required
                    value={drawerStart}
                    onChange={(e) => setDrawerStart(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Đến ngày (trống = lâu dài)</label>
                  <input
                    type="date"
                    value={drawerEnd}
                    onChange={(e) => setDrawerEnd(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Lý do / Ghi chú phân ca</label>
                <textarea
                  rows={3}
                  value={drawerNote}
                  onChange={(e) => setDrawerNote(e.target.value)}
                  placeholder="VD: Tăng ca gấp đơn hàng CNC, Nghỉ bù công trình..."
                  style={inputStyle}
                />
              </div>

              <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setSelectedCell(null)}
                  className="btn btn-secondary btn-sm"
                >
                  Đóng
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
                  Áp dụng phân ca
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: + Phân ca mới */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(15, 23, 42, 0.45)',
            padding: 16,
          }}
        >
          <form
            onSubmit={handleSaveModal}
            style={{
              width: '100%',
              maxWidth: 500,
              background: '#FFFFFF',
              borderRadius: 12,
              border: '1px solid #E2E8F0',
              boxShadow: '0 20px 40px rgba(15, 23, 42, 0.2)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 18px',
                borderBottom: '1px solid #E2E8F0',
              }}
            >
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                {editingRuleId ? 'Chỉnh sửa quy tắc phân ca' : 'Thiết lập phân ca mới (3 tầng ưu tiên)'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={labelStyle}>Tầng ưu tiên *</label>
                <select
                  value={mScope}
                  onChange={(e) => {
                    const nextScope = e.target.value as ShiftAssignmentScope;
                    setMScope(nextScope);
                    if (nextScope === 'department') {
                      setMTarget(deptOptions[0]?.id || '');
                    } else {
                      setMTarget(employees[0]?.empCode || '');
                    }
                  }}
                  style={inputStyle}
                >
                  <option value="department">Tầng 1 — Theo Bộ phận (Mặc định)</option>
                  <option value="employee">Tầng 2 — Theo Từng Nhân viên (Ghi đè Bộ phận)</option>
                  <option value="exception">Tầng 3 — Trường hợp đặc biệt (Theo ngày/đợt)</option>
                </select>
              </div>

              {mScope === 'department' ? (
                <div>
                  <label style={labelStyle}>Chọn Bộ phận *</label>
                  <select
                    value={mTarget}
                    onChange={(e) => setMTarget(e.target.value)}
                    style={inputStyle}
                  >
                    {deptOptions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.id})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label style={labelStyle}>Chọn Nhân viên *</label>
                  <select
                    value={mTarget}
                    onChange={(e) => setMTarget(e.target.value)}
                    style={inputStyle}
                  >
                    {employees.map((emp) => (
                      <option key={emp.empCode} value={emp.empCode}>
                        {emp.empCode} — {emp.fullName} ({emp.deptName})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label style={labelStyle}>Ca làm việc (Từ Danh mục Ca) *</label>
                <select
                  value={mShiftCode}
                  onChange={(e) => setMShiftCode(e.target.value)}
                  style={inputStyle}
                >
                  {shifts.map((sh) => (
                    <option key={sh.code} value={sh.code}>
                      {sh.code} — {sh.name} ({sh.start} – {sh.end})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Áp dụng từ ngày *</label>
                  <input
                    type="date"
                    required
                    value={mStartDate}
                    onChange={(e) => setMStartDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Đến ngày (trống = lâu dài)</label>
                  <input
                    type="date"
                    value={mEndDate}
                    onChange={(e) => setMEndDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Ghi chú / Lý do phân ca</label>
                <textarea
                  rows={2}
                  value={mNote}
                  onChange={(e) => setMNote(e.target.value)}
                  placeholder="VD: Tăng ca gấp đơn hàng CNC..."
                  style={inputStyle}
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                padding: '12px 18px',
                borderTop: '1px solid #E2E8F0',
                background: '#F8FAFC',
              }}
            >
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn btn-secondary btn-sm"
              >
                Hủy
              </button>
              <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
                Lưu phân ca
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(15, 23, 42, 0.45)',
            padding: 16,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 380,
              background: '#FFFFFF',
              borderRadius: 12,
              border: '1px solid #E2E8F0',
              padding: 20,
              boxShadow: '0 20px 40px rgba(15, 23, 42, 0.2)',
            }}
          >
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
              Xác nhận xóa quy tắc phân ca
            </h3>
            <p style={{ marginTop: 8, fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
              Bạn có chắc chắn muốn xóa quy tắc phân ca{' '}
              <strong style={{ color: '#0F172A' }}>{deleteTarget.shiftCode}</strong> của{' '}
              <strong style={{ color: '#0F172A' }}>{deleteTarget.targetLabel}</strong>?
            </p>
            <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="btn btn-secondary btn-sm"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDelete}
                className="btn btn-sm"
                style={{ background: '#DC2626', color: '#FFFFFF', borderColor: '#DC2626' }}
              >
                Xóa quy tắc
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

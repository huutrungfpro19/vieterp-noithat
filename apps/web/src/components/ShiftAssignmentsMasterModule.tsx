'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Building2,
  CalendarClock,
  CheckCircle2,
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

type ViewMode = 'employees' | 'rules' | 'archived';

function isArchivedEmployee(emp: ShiftEmployeeItem): boolean {
  return emp.employeeStatus === 'inactive' || Boolean(emp.terminationDecision);
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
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

  const activeEmployees = useMemo(
    () => employees.filter((e) => !isArchivedEmployee(e)),
    [employees],
  );
  const archivedEmployees = useMemo(
    () => employees.filter((e) => isArchivedEmployee(e)),
    [employees],
  );
  const archivedEmpCodes = useMemo(
    () => new Set(archivedEmployees.map((e) => e.empCode)),
    [archivedEmployees],
  );

  const [assignments, setAssignments] = useState<ShiftAssignmentRecord[]>(() =>
    ShiftAssignmentApiService.listAssignments(specData),
  );

  useEffect(() => {
    setAssignments(ShiftAssignmentApiService.listAssignments(specData));
  }, [specData]);

  const [viewMode, setViewMode] = useState<ViewMode>('employees');
  const [referenceDate, setReferenceDate] = useState<string>(() => toIsoDate(new Date()));
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [shiftFilter, setShiftFilter] = useState('all');

  // Drawer state (when clicking Điều chỉnh on an employee row)
  const [selectedEmployee, setSelectedEmployee] = useState<ShiftEmployeeItem | null>(null);
  const [drawerShiftCode, setDrawerShiftCode] = useState('CA_HC');
  const [drawerScope, setDrawerScope] = useState<'exception' | 'employee'>('employee');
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
    return activeEmployees.filter((emp) => {
      if (deptFilter !== 'all' && emp.deptId !== deptFilter) return false;
      if (q) {
        const hay = `${emp.empCode} ${emp.fullName} ${emp.position} ${emp.deptName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (shiftFilter !== 'all') {
        const resolved = resolveShiftForCell(emp, referenceDate, assignments, shifts);
        if (resolved.shiftCode !== shiftFilter) return false;
      }
      return true;
    });
  }, [activeEmployees, deptFilter, search, shiftFilter, referenceDate, assignments, shifts]);

  const filteredArchivedEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return archivedEmployees.filter((emp) => {
      if (deptFilter !== 'all' && emp.deptId !== deptFilter) return false;
      if (q) {
        const decNo = emp.terminationDecision?.decNo || '';
        const hay = `${emp.empCode} ${emp.fullName} ${emp.position} ${emp.deptName} ${decNo}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (shiftFilter !== 'all') {
        const resolved = resolveShiftForCell(emp, referenceDate, assignments, shifts);
        if (resolved.shiftCode !== shiftFilter) return false;
      }
      return true;
    });
  }, [archivedEmployees, deptFilter, search, shiftFilter, referenceDate, assignments, shifts]);

  const filteredAssignments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assignments.filter((a) => {
      if (a.scope !== 'department' && archivedEmpCodes.has(a.target)) return false;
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
  }, [assignments, archivedEmpCodes, shiftFilter, deptFilter, search, employees]);

  const stats = useMemo(() => {
    const activeRules = assignments.filter(
      (a) => a.scope === 'department' || !archivedEmpCodes.has(a.target),
    );
    const t1 = activeRules.filter((a) => a.scope === 'department').length;
    const t2 = activeRules.filter((a) => a.scope === 'employee').length;
    const t3 = activeRules.filter((a) => a.scope === 'exception').length;
    return {
      totalEmployees: activeEmployees.length,
      archivedCount: archivedEmployees.length,
      t1,
      t2,
      t3,
    };
  }, [assignments, archivedEmpCodes, activeEmployees.length, archivedEmployees.length]);

  const openEmployeeDrawer = (employee: ShiftEmployeeItem) => {
    const resolved = resolveShiftForCell(employee, referenceDate, assignments, shifts);
    setSelectedEmployee(employee);
    setDrawerShiftCode(resolved.shiftCode || shifts[0]?.code || 'CA_HC');
    setDrawerScope('employee');
    setDrawerStart(referenceDate);
    setDrawerEnd('');
    setDrawerNote('');
  };

  const handleApplyDrawerShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) return;
    if (!drawerStart) {
      showToast('Vui lòng chọn ngày bắt đầu áp dụng', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const targetLabel = `${selectedEmployee.fullName} (${selectedEmployee.empCode})`;
      const created = await ShiftAssignmentApiService.create(
        {
          scope: drawerScope,
          target: selectedEmployee.empCode,
          targetLabel,
          shiftCode: drawerShiftCode,
          startDate: drawerStart,
          endDate: drawerEnd.trim() ? drawerEnd.trim() : null,
          note:
            drawerNote.trim() ||
            (drawerScope === 'exception'
              ? `Điều chỉnh nhanh ngày ${drawerStart}`
              : `Phân ca riêng cho ${selectedEmployee.fullName}`),
        },
        onSuiteAction,
      );
      setAssignments((prev) => [created, ...prev]);
      showToast(
        `Đã áp dụng ca ${drawerShiftCode} (${SCOPE_META[drawerScope].short}) cho ${selectedEmployee.fullName}`,
      );
      setSelectedEmployee(null);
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
    setMStartDate(toIsoDate(new Date()));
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

  const currentEmployeeResolved = selectedEmployee
    ? resolveShiftForCell(selectedEmployee, referenceDate, assignments, shifts)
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
              onClick={() => setViewMode('employees')}
              style={{
                padding: '5px 10px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                background: viewMode === 'employees' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'employees' ? '#4F46E5' : '#475569',
                boxShadow: viewMode === 'employees' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              Danh sách phân ca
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
            <button
              type="button"
              onClick={() => setViewMode('archived')}
              style={{
                padding: '5px 10px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: viewMode === 'archived' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'archived' ? '#B45309' : '#475569',
                boxShadow: viewMode === 'archived' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              <Archive size={12} />
              Lưu trữ ({stats.archivedCount})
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
              Nhân sự trong danh sách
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

      {/* View 1: Employee Shift List (No weekly matrix) */}
      {viewMode === 'employees' && (
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div
            className="panel-header"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '12px 16px',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Users size={15} color="#4F46E5" /> Danh sách phân ca theo nhân viên ({filteredEmployees.length})
            </span>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Ngày áp dụng:</span>
                <input
                  type="date"
                  value={referenceDate}
                  onChange={(e) => setReferenceDate(e.target.value || toIsoDate(new Date()))}
                  style={{ ...inputStyle, width: 'auto', padding: '4px 8px', fontSize: 12 }}
                />
              </div>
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
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nhân sự &amp; Bộ phận</th>
                  <th>Chức vụ</th>
                  <th>Ca làm việc</th>
                  <th>Nguồn ưu tiên</th>
                  <th>Thời gian áp dụng</th>
                  <th>Ghi chú</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp) => {
                  const cell = resolveShiftForCell(emp, referenceDate, assignments, shifts);
                  const shObj = shifts.find((s) => s.code === cell.shiftCode);
                  const isOff = cell.shiftCode === 'OFF';
                  const personalRule =
                    cell.rule && cell.rule.scope !== 'department'
                      ? cell.rule
                      : assignments.find(
                          (a) => a.target === emp.empCode && a.scope !== 'department',
                        ) || null;
                  const tierBadge =
                    cell.tier === 3
                      ? SCOPE_META.exception
                      : cell.tier === 2
                      ? SCOPE_META.employee
                      : cell.tier === 1 && cell.rule
                      ? SCOPE_META.department
                      : {
                          short: cell.tierLabel,
                          bg: '#F8FAFC',
                          color: '#64748B',
                          border: '#E2E8F0',
                          dot: '#94A3B8',
                        };

                  return (
                    <tr key={emp.empCode}>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{emp.fullName}</div>
                        <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                          <span className="mono">{emp.empCode}</span> • {emp.deptName}
                        </div>
                      </td>
                      <td style={{ fontSize: 12.5, color: '#475569' }}>{emp.position}</td>
                      <td>
                        {cell.shiftCode ? (
                          <>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '3px 10px',
                                borderRadius: 8,
                                fontSize: 12,
                                fontWeight: 700,
                                background: isOff ? '#F8FAFC' : shObj?.bg || '#EFF6FF',
                                color: isOff ? '#64748B' : shObj?.color || '#1D4ED8',
                                border: `1px solid ${isOff ? '#E2E8F0' : shObj?.border || '#BFDBFE'}`,
                              }}
                            >
                              {cell.shiftCode}
                            </span>
                            <span style={{ fontSize: 11.5, color: '#64748B', marginLeft: 8 }}>
                              {cell.shiftName} {cell.startTime !== '—' ? `(${cell.startTime})` : ''}
                            </span>
                          </>
                        ) : (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              padding: '3px 10px',
                              borderRadius: 8,
                              fontSize: 12,
                              fontWeight: 600,
                              background: '#F8FAFC',
                              color: '#94A3B8',
                              border: '1px dashed #CBD5E1',
                            }}
                          >
                            Chưa phân ca
                          </span>
                        )}
                      </td>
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
                            background: tierBadge.bg,
                            color: tierBadge.color,
                            border: `1px solid ${tierBadge.border}`,
                          }}
                        >
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: tierBadge.dot,
                            }}
                          />
                          {cell.tier === 3
                            ? SCOPE_META.exception.short
                            : cell.tier === 2
                            ? SCOPE_META.employee.short
                            : cell.tier === 1 && cell.rule
                            ? SCOPE_META.department.short
                            : cell.tierLabel}
                        </span>
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {cell.rule
                          ? `${cell.rule.startDate} → ${cell.rule.endDate ? cell.rule.endDate : 'Lâu dài'}`
                          : 'Mặc định'}
                      </td>
                      <td style={{ fontSize: 12.5, color: '#475569' }}>
                        {cell.rule?.note || '—'}
                      </td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => openEmployeeDrawer(emp)}
                            className="btn btn-secondary btn-sm"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <Edit3 size={12} /> Điều chỉnh
                          </button>
                          <button
                            type="button"
                            disabled={!personalRule}
                            onClick={() => personalRule && setDeleteTarget(personalRule)}
                            title={
                              personalRule
                                ? `Xóa phân ca riêng (${personalRule.shiftCode})`
                                : 'Đang dùng ca mặc định bộ phận / hồ sơ'
                            }
                            className="btn btn-secondary btn-sm"
                            style={{
                              color: personalRule ? '#BE123C' : '#94A3B8',
                              background: personalRule ? '#FFF1F2' : '#F8FAFC',
                              borderColor: personalRule ? '#FECDD3' : '#E2E8F0',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              cursor: personalRule ? 'pointer' : 'not-allowed',
                              opacity: personalRule ? 1 : 0.7,
                            }}
                          >
                            <Trash2 size={12} /> Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredEmployees.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: '#94A3B8', padding: 28 }}>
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

      {/* View 3: Archived Shift Assignments (Resigned / Terminated Employees) */}
      {viewMode === 'archived' && (
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div
            className="panel-header"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '12px 16px',
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: '#0F172A',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Archive size={15} color="#B45309" /> Lưu trữ phân ca — Đã có quyết định nghỉ việc (
              {filteredArchivedEmployees.length})
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>
              Nhân sự đã có QĐ nghỉ việc hoặc ngừng hoạt động được tự động chuyển sang lưu trữ
            </span>
          </div>

          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nhân sự &amp; Bộ phận</th>
                  <th>Quyết định nghỉ việc</th>
                  <th>Ca làm việc lưu trữ</th>
                  <th>Thời gian áp dụng</th>
                  <th>Ghi chú</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredArchivedEmployees.map((emp) => {
                  const cell = resolveShiftForCell(emp, referenceDate, assignments, shifts);
                  const shObj = shifts.find((s) => s.code === cell.shiftCode);
                  const isOff = cell.shiftCode === 'OFF';
                  const personalRule =
                    cell.rule && cell.rule.scope !== 'department'
                      ? cell.rule
                      : assignments.find(
                          (a) => a.target === emp.empCode && a.scope !== 'department',
                        ) || null;

                  return (
                    <tr key={emp.empCode}>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{emp.fullName}</div>
                        <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                          <span className="mono">{emp.empCode}</span> • {emp.deptName}
                        </div>
                      </td>
                      <td>
                        {emp.terminationDecision ? (
                          <div>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                padding: '2px 8px',
                                borderRadius: 999,
                                fontSize: 11,
                                fontWeight: 600,
                                background: '#FEF3C7',
                                color: '#B45309',
                                border: '1px solid #FDE68A',
                              }}
                            >
                              {emp.terminationDecision.decNo}
                            </span>
                            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
                              Nghỉ từ: {emp.terminationDecision.lastWorkDate || '—'}
                            </div>
                          </div>
                        ) : (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              padding: '2px 8px',
                              borderRadius: 999,
                              fontSize: 11,
                              fontWeight: 600,
                              background: '#F1F5F9',
                              color: '#475569',
                              border: '1px solid #CBD5E1',
                            }}
                          >
                            Đã nghỉ việc
                          </span>
                        )}
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '3px 10px',
                            borderRadius: 8,
                            fontSize: 12,
                            fontWeight: 700,
                            background: isOff ? '#F8FAFC' : shObj?.bg || '#EFF6FF',
                            color: isOff ? '#64748B' : shObj?.color || '#1D4ED8',
                            border: `1px solid ${isOff ? '#E2E8F0' : shObj?.border || '#BFDBFE'}`,
                          }}
                        >
                          {personalRule ? personalRule.shiftCode : cell.shiftCode}
                        </span>
                        <span style={{ fontSize: 11.5, color: '#64748B', marginLeft: 8 }}>
                          {cell.shiftName}
                        </span>
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {personalRule
                          ? `${personalRule.startDate} → ${personalRule.endDate ? personalRule.endDate : 'Lâu dài'}`
                          : cell.rule
                          ? `${cell.rule.startDate} → ${cell.rule.endDate ? cell.rule.endDate : 'Lâu dài'}`
                          : 'Mặc định'}
                      </td>
                      <td style={{ fontSize: 12.5, color: '#475569' }}>
                        {personalRule?.note || cell.rule?.note || '—'}
                      </td>
                      <td>
                        {personalRule ? (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(personalRule)}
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
                            <Trash2 size={12} /> Xóa phân ca
                          </button>
                        ) : (
                          <span style={{ fontSize: 11.5, color: '#94A3B8' }}>Đã lưu trữ</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredArchivedEmployees.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: '#94A3B8', padding: 28 }}>
                      Chưa có nhân sự nào có quyết định nghỉ việc cần lưu trữ phân ca.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Right Detail Drawer (Quick Shift Adjustment) */}
      {selectedEmployee && currentEmployeeResolved && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 900,
            display: 'flex',
            justifyContent: 'flex-end',
            background: 'rgba(15, 23, 42, 0.35)',
          }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedEmployee(null); }}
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
                  ĐIỀU CHỈNH CA NHÂN VIÊN • {referenceDate}
                </div>
                <h2 style={{ margin: '4px 0 2px', fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
                  {selectedEmployee.fullName}
                </h2>
                <div style={{ fontSize: 12, color: '#64748B' }}>
                  {selectedEmployee.empCode} • {selectedEmployee.deptName}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmployee(null)}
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
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                  background: '#F8FAFC',
                }}
              >
                <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748B' }}>
                  Ca hiệu lực hiện tại ({referenceDate})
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
                      {currentEmployeeResolved.shiftCode}
                    </span>
                    <span style={{ fontSize: 12.5, color: '#475569', marginLeft: 8 }}>
                      {currentEmployeeResolved.shiftName} ({currentEmployeeResolved.startTime})
                    </span>
                  </div>
                </div>
                <div style={{ marginTop: 6, fontSize: 11.5, fontWeight: 600, color: '#4F46E5' }}>
                  Nguồn: {currentEmployeeResolved.tierLabel}
                </div>
                {currentEmployeeResolved.rule?.note && (
                  <div style={{ marginTop: 4, fontSize: 11.5, color: '#64748B' }}>
                    Ghi chú: {currentEmployeeResolved.rule.note}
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
                  <option value="employee">Tầng 2 — Gắn riêng Nhân viên (Ghi đè Bộ phận)</option>
                  <option value="exception">Tầng 3 — Trường hợp đặc biệt (Theo ngày/đợt)</option>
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
                  onClick={() => setSelectedEmployee(null)}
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
                      setMTarget(activeEmployees[0]?.empCode || '');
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
                    {activeEmployees.map((emp) => (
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

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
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
  SCOPE_META,
  type ShiftAssignmentRecord,
  type ShiftAssignmentScope,
  ShiftAssignmentApiService,
} from '@/lib/shiftAssignmentApiService';

interface Props {
  specData: HrSpecData | null;
  onSuiteAction?: SuiteActionFn;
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

  const [assignments, setAssignments] = useState<ShiftAssignmentRecord[]>(() =>
    ShiftAssignmentApiService.listAssignments(specData),
  );

  useEffect(() => {
    setAssignments(ShiftAssignmentApiService.listAssignments(specData));
  }, [specData]);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [shiftFilter, setShiftFilter] = useState('all');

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
              Tổng nhân sự
            </span>
            <Users size={16} color="#4F46E5" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#0F172A' }}>
              {stats.totalEmployees}
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>nhân sự</span>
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

      {/* 3-Tier Rules Table */}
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

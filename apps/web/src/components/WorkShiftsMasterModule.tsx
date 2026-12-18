'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calculator,
  Check,
  Clock,
  Coffee,
  Copy,
  Edit3,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { HrSpecData } from './HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  calcNetHours,
  SHIFT_GROUP_META,
  simulateShiftCalculation,
  timeToMins,
  WorkShiftApiService,
  type ShiftGroup,
  type WorkShiftRecord,
} from '@/lib/workShiftApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

export default function WorkShiftsMasterModule({ specData, onSuiteAction }: Props) {
  const shifts = useMemo(() => WorkShiftApiService.list(specData), [specData]);
  const shiftMap = useMemo(() => new Map(shifts.map((s) => [s.id, s])), [shifts]);

  // Header & View State
  const [viewMode, setViewMode] = useState<'timeline' | 'simulator'>('timeline');
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | ShiftGroup>('all');

  // Drawer & Modal State
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [editModal, setEditModal] = useState<{
    mode: 'create' | 'edit';
    shiftId?: string;
    code: string;
    name: string;
    group: ShiftGroup;
    start: string;
    end: string;
    breakStart: string;
    breakMins: number;
    graceLate: number;
    graceEarly: number;
    otStartAfter: number;
    mealAllowanceK: number;
    note: string;
  } | null>(null);

  // Simulator State
  const [simShiftId, setSimShiftId] = useState<string>('');
  const [simInTime, setSimInTime] = useState<string>('08:05');
  const [simOutTime, setSimOutTime] = useState<string>('19:45');
  const [simHasOtApproval, setSimHasOtApproval] = useState<boolean>(true);

  useEffect(() => {
    if (!simShiftId && shifts.length > 0) {
      setSimShiftId(shifts[0].id);
    }
  }, [shifts, simShiftId]);

  // Toast
  const [toast, setToast] = useState<{ id: number; message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  // KPIs
  const kpi = useMemo(() => {
    const officeCount = shifts.filter((s) => s.group === 'office').length;
    const factoryCount = shifts.filter((s) => s.group === 'factory').length;
    const siteCount = shifts.filter((s) => s.group === 'site').length;
    const totalAssigned = shifts.reduce((sum, s) => sum + s.assignedCount, 0);
    return {
      total: shifts.length,
      officeCount,
      factoryCount,
      siteCount,
      totalAssigned,
    };
  }, [shifts]);

  // Filtered shifts
  const filteredShifts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shifts.filter((s) => {
      if (groupFilter !== 'all' && s.group !== groupFilter) return false;
      if (q) {
        const hit =
          s.code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.note.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [shifts, groupFilter, searchQuery]);

  // Simulator calculation
  const simShift = shiftMap.get(simShiftId) ?? shifts[0] ?? null;
  const simResult = useMemo(() => {
    if (!simShift) return null;
    return simulateShiftCalculation(simShift, simInTime, simOutTime, simHasOtApproval);
  }, [simShift, simInTime, simOutTime, simHasOtApproval]);

  const openCreateModal = () => {
    setEditModal({
      mode: 'create',
      code: '',
      name: '',
      group: 'office',
      start: '08:00',
      end: '17:30',
      breakStart: '12:00',
      breakMins: 90,
      graceLate: 15,
      graceEarly: 5,
      otStartAfter: 30,
      mealAllowanceK: 35,
      note: '',
    });
  };

  const openEditModal = (s: WorkShiftRecord) => {
    setEditModal({
      mode: 'edit',
      shiftId: s.id,
      code: s.code,
      name: s.name,
      group: s.group,
      start: s.start,
      end: s.end,
      breakStart: s.breakStart,
      breakMins: s.breakMins,
      graceLate: s.graceLate,
      graceEarly: s.graceEarly,
      otStartAfter: s.otStartAfter,
      mealAllowanceK: s.mealAllowanceK,
      note: s.note,
    });
  };

  const handleSaveShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    setBusy(true);
    try {
      if (editModal.mode === 'create') {
        await WorkShiftApiService.create(
          {
            code: editModal.code,
            name: editModal.name,
            group: editModal.group,
            start: editModal.start,
            end: editModal.end,
            breakStart: editModal.breakStart,
            breakMins: editModal.breakMins,
            graceLate: editModal.graceLate,
            graceEarly: editModal.graceEarly,
            otStartAfter: editModal.otStartAfter,
            mealAllowanceK: editModal.mealAllowanceK,
            depts: [],
            note: editModal.note,
          },
          onSuiteAction,
        );
        showToast(`Đã thêm ca làm việc ${editModal.code} thành công.`, 'success');
      } else if (editModal.shiftId) {
        await WorkShiftApiService.update(
          editModal.shiftId,
          {
            code: editModal.code,
            name: editModal.name,
            group: editModal.group,
            start: editModal.start,
            end: editModal.end,
            breakStart: editModal.breakStart,
            breakMins: editModal.breakMins,
            graceLate: editModal.graceLate,
            graceEarly: editModal.graceEarly,
            otStartAfter: editModal.otStartAfter,
            mealAllowanceK: editModal.mealAllowanceK,
            note: editModal.note,
          },
          onSuiteAction,
        );
        showToast(`Đã cập nhật ca làm việc ${editModal.code}.`, 'success');
      }
      setEditModal(null);
    } finally {
      setBusy(false);
    }
  };

  const handleSafeDelete = async (s: WorkShiftRecord) => {
    if (s.assignedCount > 0) {
      showToast(
        `Không thể xóa ca ${s.code} vì đang có ${s.assignedCount} nhân sự phân ca. Vui lòng chuyển nhân sự sang ca khác trước!`,
        'error',
      );
      return;
    }
    setBusy(true);
    try {
      await WorkShiftApiService.remove(s.id, s.code, onSuiteAction);
      if (selectedId === s.id) {
        setSelectedId(null);
        setDrawerOpen(false);
      }
      showToast(`Đã xóa ca làm việc ${s.code}.`, 'success');
    } finally {
      setBusy(false);
    }
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(shifts, null, 2));
      showToast('Đã copy JSON bảng work_shifts!', 'success');
    } catch {
      showToast('Không thể truy cập clipboard.', 'error');
    }
  };

  const selectedShift = selectedId ? shiftMap.get(selectedId) ?? null : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* 1. COMPACT TOP HEADER */}
      <div className="panel">
        <div className="panel-header" style={{ flexWrap: 'wrap', gap: 8, padding: '10px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <Clock size={17} />
            </div>
            <div>
              <h2 className="panel-title" style={{ margin: 0, fontSize: 14.5 }}>
                6.9 Danh mục Ca làm việc
              </h2>
              <div style={{ display: 'flex', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1, flexWrap: 'wrap' }}>
                <span>
                  Tổng ca chuẩn: <strong>{kpi.total}</strong>
                </span>
                <span>•</span>
                <span>
                  Đã phân ca: <strong>{kpi.totalAssigned}</strong> NV
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: 165, minWidth: 135 }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                className="input"
                style={{ paddingLeft: 28, paddingRight: searchQuery ? 24 : 8, height: 30, fontSize: 12 }}
                placeholder="Tìm mã ca, tên ca, ghi chú..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'transparent', cursor: 'pointer', color: '#94a3b8', padding: 2 }}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <select
              className="select"
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 118, padding: '0 8px' }}
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value as 'all' | ShiftGroup)}
            >
              <option value="all">Khối: Tất cả</option>
              <option value="office">Văn phòng</option>
              <option value="factory">Xưởng sản xuất</option>
              <option value="site">Thi công công trình</option>
            </select>

            <div
              style={{
                display: 'inline-flex',
                border: '1px solid var(--border-color)',
                borderRadius: 8,
                overflow: 'hidden',
                background: '#f8fafc',
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode('timeline')}
                style={{
                  border: 'none',
                  padding: '5px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: viewMode === 'timeline' ? '#4f46e5' : 'transparent',
                  color: viewMode === 'timeline' ? '#fff' : '#475569',
                }}
              >
                <Clock size={13} /> Khung ca &amp; Timeline
              </button>
              <button
                type="button"
                onClick={() => setViewMode('simulator')}
                style={{
                  border: 'none',
                  padding: '5px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: viewMode === 'simulator' ? '#4f46e5' : 'transparent',
                  color: viewMode === 'simulator' ? '#fff' : '#475569',
                }}
              >
                <Calculator size={13} /> Thử tính công &amp; OT
              </button>
            </div>

            <button type="button" className="btn btn-primary btn-sm" style={{ height: 30 }} onClick={openCreateModal}>
              <Plus size={13} /> Thêm ca mới
            </button>
          </div>
        </div>
      </div>

      {/* 2. KPI STRIP (4 CARDS) */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Tổng ca làm việc chuẩn</div>
          <div className="kpi-value">{kpi.total} ca</div>
          <div className="kpi-sub">
            VP: <strong>{kpi.officeCount}</strong> • Xưởng: <strong>{kpi.factoryCount}</strong> • Công trình:{' '}
            <strong>{kpi.siteCount}</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Nhân sự đã phân ca</div>
          <div className="kpi-value" style={{ color: '#4f46e5' }}>{kpi.totalAssigned} NV</div>
          <div className="kpi-sub">Đồng bộ tự động từ 6.8 NV chấm công</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Giờ công chuẩn / ngày</div>
          <div className="kpi-value" style={{ fontSize: 20 }}>8.0 giờ = 1.0 công</div>
          <div className="kpi-sub">Đã trừ thời gian nghỉ giữa ca</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Quy tắc tăng ca (OT)</div>
          <div className="kpi-value" style={{ fontSize: 20, color: '#059669' }}>150% / 200%</div>
          <div className="kpi-sub">Làm tròn block 30 phút sau giờ tan ca</div>
        </div>
      </div>

      {/* 3. VIEW 1 — KHUNG CA & TIMELINE */}
      {viewMode === 'timeline' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Hiển thị <strong>{filteredShifts.length}</strong> khung ca làm việc
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
              <Copy size={13} /> Copy JSON (NocoBase)
            </button>
          </div>

          <div className="grid-3" style={{ gap: 16 }}>
            {filteredShifts.map((s) => {
              const gm = SHIFT_GROUP_META[s.group];
              const netHours = calcNetHours(s.start, s.end, s.breakMins);
              const startM = timeToMins(s.start);
              let endM = timeToMins(s.end);
              if (endM <= startM) endM += 24 * 60;
              const leftPct = (startM / (24 * 60)) * 100;
              const widthPct = Math.min(100 - leftPct, ((endM - startM) / (24 * 60)) * 100);

              const brStartM = timeToMins(s.breakStart);
              const brLeftPct = (brStartM / (24 * 60)) * 100;
              const brWidthPct = (s.breakMins / (24 * 60)) * 100;

              return (
                <div
                  key={s.id}
                  onClick={() => {
                    setSelectedId(s.id);
                    setDrawerOpen(true);
                  }}
                  style={{
                    background: '#ffffff',
                    border: '1px solid var(--border-color)',
                    borderRadius: 12,
                    overflow: 'hidden',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <div style={{ height: 5, background: gm.color }} />

                  <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#f1f5f9' }}>
                          {s.code}
                        </span>
                        <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 999, background: gm.bg, color: gm.badgeText }}>
                          {gm.shortLabel}
                        </span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>{s.name}</div>
                      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                        <strong className="mono">{s.start} – {s.end}</strong> • Thực làm: <strong>{netHours}h</strong>
                      </div>
                    </div>

                    {/* 24h Timeline Bar */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#94a3b8', marginBottom: 3 }}>
                        <span>00h</span>
                        <span>06h</span>
                        <span>12h</span>
                        <span>18h</span>
                        <span>24h</span>
                      </div>
                      <div style={{ position: 'relative', height: 10, borderRadius: 999, background: '#f1f5f9', overflow: 'hidden' }}>
                        <div
                          style={{
                            position: 'absolute',
                            top: 0,
                            bottom: 0,
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                            background: gm.color,
                            borderRadius: 999,
                          }}
                        />
                        {s.breakMins > 0 && (
                          <div
                            title={`Nghỉ giữa ca: ${s.breakStart} (${s.breakMins}p)`}
                            style={{
                              position: 'absolute',
                              top: 1,
                              bottom: 1,
                              left: `${brLeftPct}%`,
                              width: `${brWidthPct}%`,
                              background: '#ffffff',
                              opacity: 0.85,
                              borderRadius: 999,
                            }}
                          />
                        )}
                      </div>
                    </div>

                    {/* 3-metric grid */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: 8,
                        padding: '8px 10px',
                        borderRadius: 9,
                        background: '#f8fafc',
                        border: '1px solid #f1f5f9',
                        textAlign: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Nghỉ ca</div>
                        <div className="mono" style={{ fontWeight: 700, fontSize: 12, marginTop: 2 }}>{s.breakMins}p</div>
                      </div>
                      <div style={{ borderLeft: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0' }}>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Trễ tối đa</div>
                        <div className="mono" style={{ fontWeight: 700, fontSize: 12, marginTop: 2 }}>{s.graceLate}p</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Phụ cấp</div>
                        <div className="mono" style={{ fontWeight: 700, fontSize: 12, color: '#059669', marginTop: 2 }}>{s.mealAllowanceK}k</div>
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '9px 16px',
                      background: '#f8fafc',
                      borderTop: '1px solid var(--border-color)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 12,
                    }}
                  >
                    <span style={{ color: 'var(--text-secondary)' }}>
                      <Users size={12} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                      <strong>{s.assignedCount}</strong> nhân sự phân ca
                    </span>
                    <span style={{ color: '#4f46e5', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      Chi tiết <ArrowRight size={12} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. VIEW 2 — GIẢ LẬP TÍNH CÔNG & OT */}
      {viewMode === 'simulator' && simShift && simResult && (
        <div className="grid-2" style={{ alignItems: 'start', gap: 16 }}>
          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title" style={{ margin: 0, fontSize: 15 }}>
                Thông số quét vân tay / GPS thực tế
              </h3>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label>Chọn ca làm việc</label>
                <select className="select" value={simShift.id} onChange={(e) => setSimShiftId(e.target.value)}>
                  {shifts.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name} ({s.start}–{s.end})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Giờ quét VÀO thực tế</label>
                  <input className="input" type="time" value={simInTime} onChange={(e) => setSimInTime(e.target.value)} />
                </div>
                <div className="field">
                  <label>Giờ quét RA thực tế</label>
                  <input className="input" type="time" value={simOutTime} onChange={(e) => setSimOutTime(e.target.value)} />
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600, cursor: 'pointer', padding: '10px 12px', borderRadius: 9, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                <input
                  type="checkbox"
                  checked={simHasOtApproval}
                  onChange={(e) => setSimHasOtApproval(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: '#4f46e5' }}
                />
                <span>Có phiếu duyệt tăng ca (OT) được Trưởng bộ phận xác nhận</span>
              </label>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title" style={{ margin: 0, fontSize: 15 }}>
                Kết quả tính công &amp; OT real-time
              </h3>
              <span
                className={`badge ${
                  simResult.lateViolation || simResult.earlyViolation ? 'badge-danger' : 'badge-success'
                }`}
              >
                {simResult.lateViolation
                  ? `Đi trễ ${simResult.lateMins}p`
                  : simResult.earlyViolation
                    ? `Về sớm ${simResult.earlyMins}p`
                    : 'Hợp lệ đúng giờ'}
              </span>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                <div style={{ padding: 12, borderRadius: 10, background: '#eef2ff', border: '1px solid #c7d2fe' }}>
                  <div style={{ fontSize: 11, color: '#3730a3', fontWeight: 600 }}>Ngày công ghi nhận</div>
                  <div className="mono" style={{ fontSize: 18, fontWeight: 800, color: '#312e81', marginTop: 4 }}>
                    {simResult.workDay.toFixed(1)} công
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0' }}>
                  <div style={{ fontSize: 11, color: '#065f46', fontWeight: 600 }}>Giờ tăng ca (OT)</div>
                  <div className="mono" style={{ fontSize: 18, fontWeight: 800, color: '#064e3b', marginTop: 4 }}>
                    {simResult.otHours} giờ
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: '#fef3c7', border: '1px solid #fde68a' }}>
                  <div style={{ fontSize: 11, color: '#92400e', fontWeight: 600 }}>Phụ cấp ca / cơm OT</div>
                  <div className="mono" style={{ fontSize: 17, fontWeight: 800, color: '#78350f', marginTop: 4 }}>
                    {simResult.totalAllowanceVnd.toLocaleString('vi-VN')} đ
                  </div>
                </div>
              </div>

              <table className="erp-table">
                <tbody>
                  <tr>
                    <td>1. Kiểm tra giờ VÀO ({simInTime} vs chuẩn {simShift.start})</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: simResult.lateViolation ? '#dc2626' : '#059669' }}>
                      {simResult.lateMins === 0
                        ? 'Đúng giờ'
                        : simResult.lateViolation
                          ? `Trễ ${simResult.lateMins}p > dung sai ${simShift.graceLate}p (-0.5 công)`
                          : `Trễ ${simResult.lateMins}p (trong dung sai ${simShift.graceLate}p)`}
                    </td>
                  </tr>
                  <tr>
                    <td>2. Kiểm tra giờ RA ({simOutTime} vs chuẩn {simShift.end})</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: simResult.earlyViolation ? '#dc2626' : '#059669' }}>
                      {simResult.earlyMins === 0
                        ? 'Đủ giờ'
                        : simResult.earlyViolation
                          ? `Về sớm ${simResult.earlyMins}p > dung sai ${simShift.graceEarly}p (-0.5 công)`
                          : `Về sớm ${simResult.earlyMins}p (trong dung sai)`}
                    </td>
                  </tr>
                  <tr>
                    <td>3. Cách tính OT (làm tròn block 30p, đệm +{simShift.otStartAfter}p)</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: '#4f46e5' }}>
                      {simResult.otMins > 0
                        ? `${simResult.otMins} phút (${simResult.otHours}h)${simResult.otMealBonus > 0 ? ' + 30k cơm OT' : ''}`
                        : simHasOtApproval
                          ? 'Chưa vượt ngưỡng đệm OT'
                          : 'Không có phiếu duyệt OT'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. RIGHT DETAIL DRAWER */}
      {drawerOpen && selectedShift && (
        <div
          style={{
            position: 'fixed',
            top: 54,
            right: 0,
            bottom: 0,
            width: 410,
            maxWidth: '94vw',
            background: '#ffffff',
            borderLeft: '1px solid var(--border-color)',
            boxShadow: '-10px 0 30px rgba(15, 23, 42, 0.12)',
            zIndex: 75,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ padding: 18, borderBottom: '1px solid var(--border-color)', background: '#f8fafc' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <span className="mono" style={{ fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#e2e8f0' }}>
                    {selectedShift.code}
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 999, background: SHIFT_GROUP_META[selectedShift.group].bg, color: SHIFT_GROUP_META[selectedShift.group].badgeText }}>
                    {SHIFT_GROUP_META[selectedShift.group].label}
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>{selectedShift.name}</h3>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>
          </div>

          <div style={{ padding: 18, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <table className="erp-table">
              <tbody>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Khung giờ làm việc</td>
                  <td className="mono" style={{ fontWeight: 700, textAlign: 'right' }}>
                    {selectedShift.start} – {selectedShift.end} ({calcNetHours(selectedShift.start, selectedShift.end, selectedShift.breakMins)}h)
                  </td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Nghỉ giữa ca</td>
                  <td style={{ fontWeight: 600, textAlign: 'right' }}>
                    {selectedShift.breakMins > 0 ? `${selectedShift.breakMins} phút (từ ${selectedShift.breakStart})` : 'Không nghỉ'}
                  </td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Dung sai đi trễ / về sớm</td>
                  <td className="mono" style={{ fontWeight: 600, textAlign: 'right' }}>
                    +{selectedShift.graceLate}p / -{selectedShift.graceEarly}p
                  </td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Ngưỡng đệm tính OT</td>
                  <td className="mono" style={{ fontWeight: 600, textAlign: 'right' }}>Sau +{selectedShift.otStartAfter} phút</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Phụ cấp ca / cơm</td>
                  <td className="mono" style={{ fontWeight: 700, color: '#059669', textAlign: 'right' }}>
                    {(selectedShift.mealAllowanceK * 1000).toLocaleString('vi-VN')} đ
                  </td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Nhân sự đang phân ca</td>
                  <td style={{ fontWeight: 700, color: '#4f46e5', textAlign: 'right' }}>{selectedShift.assignedCount} NV</td>
                </tr>
              </tbody>
            </table>

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Quy định &amp; Lưu ý áp dụng
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.5, color: '#334155', background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #f1f5f9' }}>
                {selectedShift.note || '—'}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Bộ phận đang áp dụng
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selectedShift.depts.length > 0 ? (
                  selectedShift.depts.map((d) => (
                    <span key={d} style={{ fontSize: 12, padding: '4px 10px', borderRadius: 999, background: '#eef2ff', color: '#3730a3', fontWeight: 600 }}>
                      <Building2 size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                      {d}
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Áp dụng theo phân công bộ phận.</span>
                )}
              </div>
            </div>
          </div>

          <div style={{ padding: 14, borderTop: '1px solid var(--border-color)', background: '#f8fafc', display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => openEditModal(selectedShift)}>
              <Edit3 size={13} /> Chỉnh sửa ca
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              onClick={() => {
                setSimShiftId(selectedShift.id);
                setViewMode('simulator');
                setDrawerOpen(false);
              }}
            >
              <Calculator size={13} /> Thử tính công
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca' }}
              disabled={busy}
              onClick={() => handleSafeDelete(selectedShift)}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      )}

      {/* 6. MODAL THÊM / SỬA CA */}
      {editModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 90, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 540, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {editModal.mode === 'create' ? 'Thêm Ca làm việc mới' : `Chỉnh sửa ca: ${editModal.code}`}
              </h3>
              <button type="button" onClick={() => setEditModal(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveShift} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
                <div className="field">
                  <label>Mã ca *</label>
                  <input
                    className="input mono"
                    value={editModal.code}
                    onChange={(e) => setEditModal({ ...editModal, code: e.target.value.toUpperCase() })}
                    required
                    placeholder="VD: CA-X3"
                  />
                </div>
                <div className="field">
                  <label>Tên ca làm việc *</label>
                  <input
                    className="input"
                    value={editModal.name}
                    onChange={(e) => setEditModal({ ...editModal, name: e.target.value })}
                    required
                    placeholder="VD: Ca Xưởng Đêm"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Khối áp dụng</label>
                  <select className="select" value={editModal.group} onChange={(e) => setEditModal({ ...editModal, group: e.target.value as ShiftGroup })}>
                    <option value="office">Văn phòng</option>
                    <option value="factory">Xưởng sản xuất</option>
                    <option value="site">Thi công công trình</option>
                  </select>
                </div>
                <div className="field">
                  <label>Giờ VÀO chuẩn</label>
                  <input className="input" type="time" value={editModal.start} onChange={(e) => setEditModal({ ...editModal, start: e.target.value })} required />
                </div>
                <div className="field">
                  <label>Giờ RA chuẩn</label>
                  <input className="input" type="time" value={editModal.end} onChange={(e) => setEditModal({ ...editModal, end: e.target.value })} required />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                <div className="field">
                  <label>Nghỉ giữa ca (phút)</label>
                  <input className="input" type="number" min={0} step={15} value={editModal.breakMins} onChange={(e) => setEditModal({ ...editModal, breakMins: Number(e.target.value) })} />
                </div>
                <div className="field">
                  <label>Trễ tối đa (phút)</label>
                  <input className="input" type="number" min={0} value={editModal.graceLate} onChange={(e) => setEditModal({ ...editModal, graceLate: Number(e.target.value) })} />
                </div>
                <div className="field">
                  <label>Phụ cấp cơm (nghìn đ)</label>
                  <input className="input" type="number" min={0} step={5} value={editModal.mealAllowanceK} onChange={(e) => setEditModal({ ...editModal, mealAllowanceK: Number(e.target.value) })} />
                </div>
              </div>

              <div className="field">
                <label>Quy định &amp; Lưu ý áp dụng</label>
                <textarea className="input" rows={3} style={{ height: 'auto', padding: 10 }} value={editModal.note} onChange={(e) => setEditModal({ ...editModal, note: e.target.value })} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Đang lưu...' : 'Lưu ca làm việc'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            right: 20,
            bottom: 20,
            zIndex: 100,
            background: toast.type === 'error' ? '#dc2626' : toast.type === 'info' ? '#0f172a' : '#059669',
            color: '#ffffff',
            padding: '10px 16px',
            borderRadius: 10,
            boxShadow: '0 10px 25px rgba(15, 23, 42, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <Check size={15} />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

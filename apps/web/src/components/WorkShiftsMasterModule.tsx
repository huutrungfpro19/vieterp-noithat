'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import TimeInput24h from '@/components/TimeInput24h';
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
    name2: string;
    group: ShiftGroup;
    start: string;
    end: string;
    validInFrom: string;
    validInTo: string;
    validOutFrom: string;
    validOutTo: string;
    breakStart: string;
    breakEnd: string;
    validBreakOutFrom: string;
    validBreakOutTo: string;
    validBreakInFrom: string;
    validBreakInTo: string;
    breakMins: number;
    dayTypeCode: string;
    workdayValue: number;
    workHoursValue: number;
    nightBySystem: boolean;
    nightFrom: string;
    nightTo: string;
    nightBonusPct: number;
    compWholeShift: boolean;
    compOvertime: boolean;
    unitId: string;
    noBreak: boolean;
    graceLate: number;
    graceEarly: number;
    otStartAfter: number;
    mealAllowanceK: number;
    depts: string[];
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
      name2: '',
      group: 'office',
      start: '08:00',
      end: '17:00',
      validInFrom: '05:00',
      validInTo: '10:00',
      validOutFrom: '13:30',
      validOutTo: '23:00',
      breakStart: '12:00',
      breakEnd: '13:00',
      validBreakOutFrom: '10:01',
      validBreakOutTo: '12:30',
      validBreakInFrom: '12:30',
      validBreakInTo: '14:20',
      breakMins: 60,
      dayTypeCode: specData.dayTypes?.[0]?.code || 'HC',
      workdayValue: 1,
      workHoursValue: 8,
      nightBySystem: false,
      nightFrom: '22:00',
      nightTo: '06:00',
      nightBonusPct: 0,
      compWholeShift: false,
      compOvertime: false,
      unitId: specData.companies?.[0]?.company_name || 'Công Ty Sĩ Tấn',
      noBreak: false,
      graceLate: 15,
      graceEarly: 5,
      otStartAfter: 30,
      mealAllowanceK: 35,
      depts: [],
      note: '',
    });
  };

  const openEditModal = (s: WorkShiftRecord) => {
    setEditModal({
      mode: 'edit',
      shiftId: s.id,
      code: s.code,
      name: s.name,
      name2: s.name2 || '',
      group: s.group,
      start: s.start,
      end: s.end,
      validInFrom: s.validInFrom || '05:00',
      validInTo: s.validInTo || '10:00',
      validOutFrom: s.validOutFrom || '13:30',
      validOutTo: s.validOutTo || '23:00',
      breakStart: s.breakStart,
      breakEnd: s.breakEnd || '13:00',
      validBreakOutFrom: s.validBreakOutFrom || '10:01',
      validBreakOutTo: s.validBreakOutTo || '12:30',
      validBreakInFrom: s.validBreakInFrom || '12:30',
      validBreakInTo: s.validBreakInTo || '14:20',
      breakMins: s.breakMins,
      dayTypeCode: s.dayTypeCode || 'HC',
      workdayValue: s.workdayValue ?? 1,
      workHoursValue: s.workHoursValue ?? 8,
      nightBySystem: Boolean(s.nightBySystem),
      nightFrom: s.nightFrom || '22:00',
      nightTo: s.nightTo || '06:00',
      nightBonusPct: s.nightBonusPct ?? 0,
      compWholeShift: Boolean(s.compWholeShift),
      compOvertime: Boolean(s.compOvertime),
      unitId: s.unitId || specData.companies?.[0]?.company_name || 'Công Ty Sĩ Tấn',
      noBreak: Boolean(s.noBreak),
      graceLate: s.graceLate,
      graceEarly: s.graceEarly,
      otStartAfter: s.otStartAfter,
      mealAllowanceK: s.mealAllowanceK,
      depts: Array.isArray(s.depts) ? [...s.depts] : [],
      note: s.note,
    });
  };

  const handleSaveShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    if (!editModal.code.trim() || !editModal.name.trim()) {
      showToast('Vui lòng nhập đầy đủ Mã ca và Tên ca làm việc.', 'error');
      return;
    }
    if (!editModal.start.trim() || !editModal.end.trim()) {
      showToast('Vui lòng nhập Giờ vào ca và Giờ ra ca (HH:mm).', 'error');
      return;
    }
    setBusy(true);
    const payload = {
      code: editModal.code,
      name: editModal.name,
      name2: editModal.name2,
      group: editModal.group,
      start: editModal.start,
      end: editModal.end,
      validInFrom: editModal.validInFrom,
      validInTo: editModal.validInTo,
      validOutFrom: editModal.validOutFrom,
      validOutTo: editModal.validOutTo,
      breakStart: editModal.noBreak ? '00:00' : editModal.breakStart,
      breakEnd: editModal.noBreak ? '00:00' : editModal.breakEnd,
      validBreakOutFrom: editModal.validBreakOutFrom,
      validBreakOutTo: editModal.validBreakOutTo,
      validBreakInFrom: editModal.validBreakInFrom,
      validBreakInTo: editModal.validBreakInTo,
      breakMins: editModal.noBreak ? 0 : editModal.breakMins,
      dayTypeCode: editModal.dayTypeCode,
      workdayValue: editModal.workdayValue,
      workHoursValue: editModal.workHoursValue,
      nightBySystem: editModal.nightBySystem,
      nightFrom: editModal.nightFrom,
      nightTo: editModal.nightTo,
      nightBonusPct: editModal.nightBonusPct,
      compWholeShift: editModal.compWholeShift,
      compOvertime: editModal.compOvertime,
      unitId: editModal.unitId,
      noBreak: editModal.noBreak,
      graceLate: editModal.graceLate,
      graceEarly: editModal.graceEarly,
      otStartAfter: editModal.otStartAfter,
      mealAllowanceK: editModal.mealAllowanceK,
      depts: editModal.depts,
      note: editModal.note,
    };
    try {
      if (editModal.mode === 'create') {
        await WorkShiftApiService.create(payload, onSuiteAction);
        showToast(`Đã thêm ca làm việc ${editModal.code} thành công.`, 'success');
      } else if (editModal.shiftId) {
        await WorkShiftApiService.update(
          editModal.shiftId,
          payload,
          onSuiteAction,
        );
        showToast(`Đã cập nhật ca làm việc ${editModal.code}.`, 'success');
      }
      setEditModal(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu ca làm việc, vui lòng thử lại.', 'error');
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
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        height: 'calc(100vh - 104px)',
        minHeight: 520,
        overflow: 'hidden',
      }}
    >
      {/* 1. COMPACT TOP HEADER */}
      <div className="panel" style={{ flexShrink: 0 }}>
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
      <div className="kpi-grid" style={{ flexShrink: 0 }}>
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

      {/* 3. VIEW 1 — DANH SÁCH CA LÀM VIỆC */}
      {viewMode === 'timeline' && (
        <div
          className="panel"
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          <div
            className="panel-header"
            style={{
              flexShrink: 0,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 14px',
            }}
          >
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Danh sách Ca làm việc (<strong>{filteredShifts.length}</strong> khung ca)
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
              <Copy size={13} /> Copy JSON (NocoBase)
            </button>
          </div>

          <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead style={{ position: 'sticky', top: 0, zIndex: 2, background: '#F8FAFC' }}>
                <tr>
                  <th style={{ textAlign: 'left', padding: '10px 14px' }}>Mã ca</th>
                  <th style={{ textAlign: 'left', padding: '10px 14px' }}>Tên ca làm việc</th>
                  <th style={{ textAlign: 'left', padding: '10px 14px' }}>Khối</th>
                  <th style={{ textAlign: 'left', padding: '10px 14px' }}>Khung giờ</th>
                  <th style={{ textAlign: 'right', padding: '10px 14px' }}>Thực làm</th>
                  <th style={{ textAlign: 'right', padding: '10px 14px' }}>Nghỉ giữa ca</th>
                  <th style={{ textAlign: 'right', padding: '10px 14px' }}>Trễ tối đa</th>
                  <th style={{ textAlign: 'right', padding: '10px 14px' }}>Phụ cấp</th>
                  <th style={{ textAlign: 'right', padding: '10px 14px' }}>Nhân sự</th>
                  <th style={{ textAlign: 'right', padding: '10px 14px' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredShifts.map((s) => {
                  const gm = SHIFT_GROUP_META[s.group];
                  const netHours = calcNetHours(s.start, s.end, s.breakMins);
                  const active = selectedId === s.id && drawerOpen;
                  return (
                    <tr
                      key={s.id}
                      onClick={() => {
                        setSelectedId(s.id);
                        setDrawerOpen(true);
                      }}
                      style={{
                        cursor: 'pointer',
                        borderBottom: '1px solid #F1F5F9',
                        background: active ? '#EEF2FF' : '#FFFFFF',
                      }}
                    >
                      <td style={{ padding: '10px 14px' }}>
                        <span
                          className="mono"
                          style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 6,
                            background: '#F1F5F9',
                            color: '#0F172A',
                          }}
                        >
                          {s.code}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', fontWeight: 700, color: '#0F172A' }}>{s.name}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: gm.bg,
                            color: gm.badgeText,
                          }}
                        >
                          {gm.shortLabel}
                        </span>
                      </td>
                      <td className="mono" style={{ padding: '10px 14px', fontWeight: 600, color: '#334155' }}>
                        {s.start} – {s.end}
                      </td>
                      <td className="mono" style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700 }}>
                        {netHours}h
                      </td>
                      <td className="mono" style={{ padding: '10px 14px', textAlign: 'right', color: '#475569' }}>
                        {s.breakMins > 0 ? `${s.breakStart} (${s.breakMins}p)` : '0p'}
                      </td>
                      <td className="mono" style={{ padding: '10px 14px', textAlign: 'right', color: '#475569' }}>
                        {s.graceLate}p
                      </td>
                      <td className="mono" style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700, color: '#059669' }}>
                        {s.mealAllowanceK}k
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', color: '#475569' }}>
                        <strong>{s.assignedCount}</strong> NV
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                        <span style={{ color: '#4F46E5', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          Chi tiết <ArrowRight size={12} />
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {filteredShifts.length === 0 && (
                  <tr>
                    <td colSpan={10} style={{ padding: 32, textAlign: 'center', color: '#64748B' }}>
                      Không tìm thấy ca làm việc phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div
            style={{
              flexShrink: 0,
              padding: '8px 14px',
              background: '#F8FAFC',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 12,
              color: '#64748B',
            }}
          >
            <span>Tổng cộng {filteredShifts.length} khung ca làm việc</span>
            <span>Bấm vào một dòng để xem chi tiết hoặc chỉnh sửa</span>
          </div>
        </div>
      )}

      {/* 5. VIEW 2 — GIẢ LẬP TÍNH CÔNG & OT */}
      {viewMode === 'simulator' && simShift && simResult && (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: 4 }}>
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
                  <TimeInput24h value={simInTime} onChange={setSimInTime} />
                </div>
                <div className="field">
                  <label>Giờ quét RA thực tế</label>
                  <TimeInput24h value={simOutTime} onChange={setSimOutTime} />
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
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 840, maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                {editModal.mode === 'create' ? 'Thêm Ca làm việc mới' : `Chỉnh sửa ca: ${editModal.code}`}
              </h3>
              <button type="button" onClick={() => setEditModal(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form noValidate onSubmit={handleSaveShift} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div style={{ padding: '16px 20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                {/* Mã, Tên, Tên thứ 2 */}
                <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr 1fr', gap: 10 }}>
                  <div className="field">
                    <label>Mã *</label>
                    <input
                      className="input mono"
                      value={editModal.code}
                      onChange={(e) => setEditModal({ ...editModal, code: e.target.value.toUpperCase() })}
                      required
                      placeholder="VD: HC"
                    />
                  </div>
                  <div className="field">
                    <label>Tên *</label>
                    <input
                      className="input"
                      value={editModal.name}
                      onChange={(e) => setEditModal({ ...editModal, name: e.target.value })}
                      required
                      placeholder="VD: Ca hành chính"
                    />
                  </div>
                  <div className="field">
                    <label>Tên thứ 2</label>
                    <input
                      className="input"
                      value={editModal.name2}
                      onChange={(e) => setEditModal({ ...editModal, name2: e.target.value })}
                      placeholder="Tên tiếng Anh / tên phụ"
                    />
                  </div>
                </div>

                {/* Giờ vào ca / Giờ ra ca + Chấm công hợp lệ */}
                <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 12px', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr 1fr', gap: 10, alignItems: 'end' }}>
                    <div className="field">
                      <label>Giờ vào ca *</label>
                      <TimeInput24h value={editModal.start} onChange={(v) => setEditModal({ ...editModal, start: v })} required />
                    </div>
                    <div className="field">
                      <label>Chấm công hợp lệ từ</label>
                      <TimeInput24h value={editModal.validInFrom} onChange={(v) => setEditModal({ ...editModal, validInFrom: v })} />
                    </div>
                    <div className="field">
                      <label>đến</label>
                      <TimeInput24h value={editModal.validInTo} onChange={(v) => setEditModal({ ...editModal, validInTo: v })} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr 1fr', gap: 10, alignItems: 'end' }}>
                    <div className="field">
                      <label>Giờ ra ca *</label>
                      <TimeInput24h value={editModal.end} onChange={(v) => setEditModal({ ...editModal, end: v })} required />
                    </div>
                    <div className="field">
                      <label>Chấm công hợp lệ từ</label>
                      <TimeInput24h value={editModal.validOutFrom} onChange={(v) => setEditModal({ ...editModal, validOutFrom: v })} />
                    </div>
                    <div className="field">
                      <label>đến</label>
                      <TimeInput24h value={editModal.validOutTo} onChange={(v) => setEditModal({ ...editModal, validOutTo: v })} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr 1fr', gap: 10, alignItems: 'end', opacity: editModal.noBreak ? 0.55 : 1 }}>
                    <div className="field">
                      <label>Nghỉ giữa ca từ</label>
                      <TimeInput24h disabled={editModal.noBreak} value={editModal.breakStart} onChange={(v) => setEditModal({ ...editModal, breakStart: v })} />
                    </div>
                    <div className="field">
                      <label>Chấm công hợp lệ từ</label>
                      <TimeInput24h disabled={editModal.noBreak} value={editModal.validBreakOutFrom} onChange={(v) => setEditModal({ ...editModal, validBreakOutFrom: v })} />
                    </div>
                    <div className="field">
                      <label>đến</label>
                      <TimeInput24h disabled={editModal.noBreak} value={editModal.validBreakOutTo} onChange={(v) => setEditModal({ ...editModal, validBreakOutTo: v })} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr 1fr', gap: 10, alignItems: 'end', opacity: editModal.noBreak ? 0.55 : 1 }}>
                    <div className="field">
                      <label>Nghỉ giữa ca đến</label>
                      <TimeInput24h disabled={editModal.noBreak} value={editModal.breakEnd} onChange={(v) => setEditModal({ ...editModal, breakEnd: v })} />
                    </div>
                    <div className="field">
                      <label>Chấm công hợp lệ từ</label>
                      <TimeInput24h disabled={editModal.noBreak} value={editModal.validBreakInFrom} onChange={(v) => setEditModal({ ...editModal, validBreakInFrom: v })} />
                    </div>
                    <div className="field">
                      <label>đến</label>
                      <TimeInput24h disabled={editModal.noBreak} value={editModal.validBreakInTo} onChange={(v) => setEditModal({ ...editModal, validBreakInTo: v })} />
                    </div>
                  </div>
                </div>

                {/* Loại ngày công, Số ngày công, Số giờ tính công, Trừ thời gian nghỉ giữa ca */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr 1fr 1.2fr', gap: 10, alignItems: 'end' }}>
                  <div className="field">
                    <label>Loại ngày công</label>
                    <select className="select" value={editModal.dayTypeCode} onChange={(e) => setEditModal({ ...editModal, dayTypeCode: e.target.value })}>
                      {(specData.dayTypes && specData.dayTypes.length > 0
                        ? specData.dayTypes.map((dt) => ({ code: dt.code, name: dt.name }))
                        : [
                            { code: 'HC', name: 'Ca hành chính' },
                            { code: 'TC', name: 'Tăng ca' },
                            { code: 'CN', name: 'Chủ nhật' },
                            { code: 'LE', name: 'Nghỉ lễ' },
                          ]
                      ).map((dt) => (
                        <option key={dt.code} value={dt.code}>
                          {dt.code}: {dt.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Số ngày công</label>
                    <input
                      className="input"
                      type="number"
                      min={0}
                      step={0.05}
                      value={editModal.workdayValue}
                      onChange={(e) => setEditModal({ ...editModal, workdayValue: Number(e.target.value) })}
                    />
                  </div>
                  <div className="field">
                    <label>Số giờ tính công</label>
                    <input
                      className="input"
                      type="number"
                      min={0}
                      step={0.25}
                      value={editModal.workHoursValue}
                      onChange={(e) => setEditModal({ ...editModal, workHoursValue: Number(e.target.value) })}
                    />
                  </div>
                  <div className="field">
                    <label>Trừ nghỉ giữa ca (phút)</label>
                    <input
                      className="input"
                      type="number"
                      min={0}
                      step={5}
                      disabled={editModal.noBreak}
                      value={editModal.noBreak ? 0 : editModal.breakMins}
                      onChange={(e) => setEditModal({ ...editModal, breakMins: Number(e.target.value) })}
                    />
                  </div>
                </div>

                {/* Thời gian làm ban đêm + Phần trăm hưởng */}
                <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', gap: 10, alignItems: 'center' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', margin: 0 }}>
                      <input
                        type="checkbox"
                        checked={editModal.nightBySystem}
                        onChange={(e) => setEditModal({ ...editModal, nightBySystem: e.target.checked })}
                      />
                      Thời gian làm ban đêm theo tham số hệ thống
                    </label>
                    <div className="field" style={{ opacity: editModal.nightBySystem ? 0.55 : 1 }}>
                      <label>Thời gian làm đêm từ</label>
                      <TimeInput24h
                        disabled={editModal.nightBySystem}
                        value={editModal.nightFrom}
                        onChange={(v) => setEditModal({ ...editModal, nightFrom: v })}
                      />
                    </div>
                    <div className="field" style={{ opacity: editModal.nightBySystem ? 0.55 : 1 }}>
                      <label>đến</label>
                      <TimeInput24h
                        disabled={editModal.nightBySystem}
                        value={editModal.nightTo}
                        onChange={(v) => setEditModal({ ...editModal, nightTo: v })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: 12, alignItems: 'center' }}>
                    <div className="field">
                      <label>Phần trăm hưởng ban đêm (%)</label>
                      <input
                        className="input"
                        type="number"
                        min={0}
                        step={5}
                        value={editModal.nightBonusPct}
                        onChange={(e) => setEditModal({ ...editModal, nightBonusPct: Number(e.target.value) })}
                      />
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', paddingTop: 14 }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Tính làm bù cho:</span>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer', margin: 0 }}>
                        <input
                          type="checkbox"
                          checked={editModal.compWholeShift}
                          onChange={(e) => setEditModal({ ...editModal, compWholeShift: e.target.checked })}
                        />
                        Toàn bộ ca
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer', margin: 0 }}>
                        <input
                          type="checkbox"
                          checked={editModal.compOvertime}
                          onChange={(e) => setEditModal({ ...editModal, compOvertime: e.target.checked })}
                        />
                        Thời gian làm việc ngoài giờ
                      </label>
                    </div>
                  </div>
                </div>

                {/* Khối áp dụng, Trễ tối đa, Phụ cấp cơm, Đơn vị cơ sở */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1.4fr', gap: 10 }}>
                  <div className="field">
                    <label>Khối áp dụng</label>
                    <select className="select" value={editModal.group} onChange={(e) => setEditModal({ ...editModal, group: e.target.value as ShiftGroup })}>
                      <option value="all">Toàn công ty</option>
                      <option value="office">Văn phòng</option>
                      <option value="factory">Xưởng sản xuất</option>
                      <option value="site">Thi công công trình</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Trễ tối đa (phút)</label>
                    <input className="input" type="number" min={0} value={editModal.graceLate} onChange={(e) => setEditModal({ ...editModal, graceLate: Number(e.target.value) })} />
                  </div>
                  <div className="field">
                    <label>Phụ cấp cơm (nghìn đ)</label>
                    <input className="input" type="number" min={0} step={5} value={editModal.mealAllowanceK} onChange={(e) => setEditModal({ ...editModal, mealAllowanceK: Number(e.target.value) })} />
                  </div>
                  <div className="field">
                    <label>Đơn vị cơ sở</label>
                    <select className="select" value={editModal.unitId} onChange={(e) => setEditModal({ ...editModal, unitId: e.target.value })}>
                      {(specData.companies && specData.companies.length > 0
                        ? specData.companies.map((c) => c.company_name)
                        : ['Công Ty Sĩ Tấn']
                      ).map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Bộ phận áp dụng */}
                <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 12px', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(() => {
                    const deptOptions = Array.from(
                      new Set([
                        ...(specData.departments || [])
                          .filter((d) => d.status !== 'INACTIVE' && d.dept_name)
                          .map((d) => d.dept_name),
                        ...editModal.depts,
                      ]),
                    );
                    const toggleDept = (name: string) => {
                      const exists = editModal.depts.includes(name);
                      setEditModal({
                        ...editModal,
                        depts: exists
                          ? editModal.depts.filter((d) => d !== name)
                          : [...editModal.depts, name],
                      });
                    };
                    return (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                            Bộ phận áp dụng ({editModal.depts.length}/{deptOptions.length})
                          </span>
                          {deptOptions.length > 0 && (
                            <div style={{ display: 'flex', gap: 8 }}>
                              <button
                                type="button"
                                onClick={() => setEditModal({ ...editModal, depts: deptOptions })}
                                style={{ border: 'none', background: 'transparent', color: '#4f46e5', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0 }}
                              >
                                Chọn tất cả
                              </button>
                              {editModal.depts.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setEditModal({ ...editModal, depts: [] })}
                                  style={{ border: 'none', background: 'transparent', color: '#64748b', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0 }}
                                >
                                  Bỏ chọn
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {deptOptions.length > 0 ? (
                            deptOptions.map((deptName) => {
                              const selected = editModal.depts.includes(deptName);
                              return (
                                <button
                                  key={deptName}
                                  type="button"
                                  onClick={() => toggleDept(deptName)}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5,
                                    fontSize: 12,
                                    fontWeight: 600,
                                    padding: '4px 10px',
                                    borderRadius: 999,
                                    cursor: 'pointer',
                                    border: selected ? '1px solid #818cf8' : '1px solid #cbd5e1',
                                    background: selected ? '#eef2ff' : '#ffffff',
                                    color: selected ? '#3730a3' : '#475569',
                                    transition: 'all 0.15s ease',
                                  }}
                                >
                                  {selected ? <Check size={12} /> : <Building2 size={11} />}
                                  <span>{deptName}</span>
                                </button>
                              );
                            })
                          ) : (
                            <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Chưa có danh sách bộ phận.</span>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>

                {/* Diễn giải + Ca không nghỉ giữa giờ */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'start' }}>
                  <div className="field">
                    <label>Diễn giải / Quy định áp dụng</label>
                    <textarea className="input" rows={2} style={{ height: 'auto', padding: 8 }} value={editModal.note} onChange={(e) => setEditModal({ ...editModal, note: e.target.value })} />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', marginTop: 26 }}>
                    <input
                      type="checkbox"
                      checked={editModal.noBreak}
                      onChange={(e) =>
                        setEditModal({
                          ...editModal,
                          noBreak: e.target.checked,
                          breakMins: e.target.checked ? 0 : editModal.breakMins || 60,
                        })
                      }
                    />
                    Ca không nghỉ giữa giờ
                  </label>
                </div>
              </div>

              <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: '#f8fafc', flexShrink: 0 }}>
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

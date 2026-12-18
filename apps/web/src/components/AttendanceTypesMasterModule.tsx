'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  Check,
  Copy,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import type { HrSpecData } from './HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  ATT_CATEGORY_META,
  AttendanceTypeApiService,
  CYCLE_CODES,
  INITIAL_SAMPLE_TIMESHEET,
  type AttendanceTypeRecord,
  type AttTypeCategory,
  type SampleTimesheetRow,
} from '@/lib/attendanceTypeApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

export default function AttendanceTypesMasterModule({ specData, onSuiteAction }: Props) {
  const types = useMemo(() => AttendanceTypeApiService.list(specData), [specData]);
  const typeMap = useMemo(() => new Map(types.map((t) => [t.id, t])), [types]);
  const typeByCode = useMemo(() => new Map(types.map((t) => [t.code, t])), [types]);

  // Header & View State
  const [viewMode, setViewMode] = useState<'table' | 'matrix'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | AttTypeCategory>('all');

  // Interactive 10-day sample matrix state
  const [timesheetRows, setTimesheetRows] = useState<SampleTimesheetRow[]>(() =>
    INITIAL_SAMPLE_TIMESHEET.map((r) => ({ ...r, days: [...r.days] })),
  );

  // Drawer & Modals
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [editModal, setEditModal] = useState<{
    mode: 'create' | 'edit';
    atId?: string;
    code: string;
    name: string;
    category: AttTypeCategory;
    workdayFactor: number;
    payRatePct: number;
    deductAnnualLeave: boolean;
    keepDiligenceBonus: boolean;
    requireApproval: boolean;
    note: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<AttendanceTypeRecord | null>(null);

  // Toast
  const [toast, setToast] = useState<{ id: number; message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // KPIs
  const kpi = useMemo(() => {
    const fullPayCount = types.filter((t) => t.payRatePct === 100 && t.workdayFactor > 0).length;
    const otCount = types.filter((t) => t.category === 'overtime').length;
    const insUnpaidCount = types.filter((t) => t.category === 'insurance' || t.category === 'unpaid').length;
    const loseDiligenceCodes = types.filter((t) => !t.keepDiligenceBonus).map((t) => t.code);

    return {
      total: types.length,
      fullPayCount,
      otCount,
      insUnpaidCount,
      loseDiligenceCodes,
    };
  }, [types]);

  // Filtered table
  const filteredTypes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return types.filter((t) => {
      if (catFilter !== 'all' && t.category !== catFilter) return false;
      if (q) {
        const hit =
          t.code.toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q) ||
          t.note.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [types, catFilter, searchQuery]);

  const cycleCell = (rowIdx: number, dayIdx: number) => {
    setTimesheetRows((prev) =>
      prev.map((row, rI) => {
        if (rI !== rowIdx) return row;
        const cur = row.days[dayIdx];
        const nextIdx = (CYCLE_CODES.indexOf(cur) + 1) % CYCLE_CODES.length;
        const nextDays = [...row.days];
        nextDays[dayIdx] = CYCLE_CODES[nextIdx];
        return { ...row, days: nextDays };
      }),
    );
  };

  const resetTimesheet = () => {
    setTimesheetRows(INITIAL_SAMPLE_TIMESHEET.map((r) => ({ ...r, days: [...r.days] })));
    showToast('Đã khôi phục bảng công tuần mẫu.', 'info');
  };

  const computeRowSummary = (days: string[]) => {
    let paidWorkdays = 0;
    let leaveDeducted = 0;
    let keepDiligence = true;

    for (const code of days) {
      if (code === '—') continue;
      const meta = typeByCode.get(code);
      if (meta) {
        if (meta.payRatePct >= 100) paidWorkdays += meta.workdayFactor;
        if (meta.deductAnnualLeave) leaveDeducted += meta.workdayFactor;
        if (!meta.keepDiligenceBonus) keepDiligence = false;
      } else if (code === 'X' || code === 'CT' || code === 'P') {
        paidWorkdays += 1;
        if (code === 'P') leaveDeducted += 1;
      } else if (code === 'X/2') {
        paidWorkdays += 0.5;
      } else if (code === 'KP') {
        keepDiligence = false;
      }
    }

    return {
      paidWorkdays: Math.round(paidWorkdays * 10) / 10,
      leaveDeducted: Math.round(leaveDeducted * 10) / 10,
      keepDiligence,
    };
  };

  const openCreateModal = () => {
    setEditModal({
      mode: 'create',
      code: '',
      name: '',
      category: 'work',
      workdayFactor: 1.0,
      payRatePct: 100,
      deductAnnualLeave: false,
      keepDiligenceBonus: true,
      requireApproval: false,
      note: '',
    });
  };

  const openEditModal = (t: AttendanceTypeRecord) => {
    setEditModal({
      mode: 'edit',
      atId: t.id,
      code: t.code,
      name: t.name,
      category: t.category,
      workdayFactor: t.workdayFactor,
      payRatePct: t.payRatePct,
      deductAnnualLeave: t.deductAnnualLeave,
      keepDiligenceBonus: t.keepDiligenceBonus,
      requireApproval: t.requireApproval,
      note: t.note,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    setBusy(true);
    try {
      if (editModal.mode === 'create') {
        await AttendanceTypeApiService.create(
          {
            code: editModal.code,
            name: editModal.name,
            category: editModal.category,
            workdayFactor: editModal.workdayFactor,
            payRatePct: editModal.payRatePct,
            deductAnnualLeave: editModal.deductAnnualLeave,
            keepDiligenceBonus: editModal.keepDiligenceBonus,
            requireApproval: editModal.requireApproval,
            note: editModal.note,
          },
          onSuiteAction,
        );
        showToast(`Đã thêm ký hiệu ${editModal.code} thành công.`, 'success');
      } else if (editModal.atId) {
        await AttendanceTypeApiService.update(
          editModal.atId,
          {
            code: editModal.code,
            name: editModal.name,
            category: editModal.category,
            workdayFactor: editModal.workdayFactor,
            payRatePct: editModal.payRatePct,
            deductAnnualLeave: editModal.deductAnnualLeave,
            keepDiligenceBonus: editModal.keepDiligenceBonus,
            requireApproval: editModal.requireApproval,
            note: editModal.note,
          },
          onSuiteAction,
        );
        showToast(`Đã cập nhật ký hiệu ${editModal.code}.`, 'success');
      }
      setEditModal(null);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await AttendanceTypeApiService.remove(deleteTarget.id, deleteTarget.code, onSuiteAction);
      if (selectedId === deleteTarget.id) {
        setSelectedId(null);
        setDrawerOpen(false);
      }
      showToast(`Đã xóa ký hiệu ${deleteTarget.code}.`, 'success');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(types, null, 2));
      showToast('Đã copy JSON bảng attendance_types!', 'success');
    } catch {
      showToast('Không thể truy cập clipboard.', 'error');
    }
  };

  const selectedType = selectedId ? typeMap.get(selectedId) ?? null : null;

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
              <CalendarCheck size={17} />
            </div>
            <div>
              <h2 className="panel-title" style={{ margin: 0, fontSize: 14.5 }}>
                6.12 Danh mục Loại chấm công
              </h2>
              <div style={{ display: 'flex', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1, flexWrap: 'wrap' }}>
                <span>
                  Tổng ký hiệu: <strong>{kpi.total}</strong>
                </span>
                <span>•</span>
                <span style={{ color: '#059669' }}>
                  Hưởng 100% lương: <strong>{kpi.fullPayCount}</strong>
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: 155, minWidth: 135 }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                className="input"
                style={{ paddingLeft: 28, paddingRight: searchQuery ? 24 : 8, height: 30, fontSize: 12 }}
                placeholder="Tìm ký hiệu, tên, ghi chú..."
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
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 135, padding: '0 8px' }}
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as 'all' | AttTypeCategory)}
            >
              <option value="all">Nhóm công: Tất cả</option>
              {(Object.keys(ATT_CATEGORY_META) as AttTypeCategory[]).map((k) => (
                <option key={k} value={k}>
                  {ATT_CATEGORY_META[k].label}
                </option>
              ))}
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
                onClick={() => setViewMode('table')}
                style={{
                  border: 'none',
                  padding: '5px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: viewMode === 'table' ? '#4f46e5' : 'transparent',
                  color: viewMode === 'table' ? '#fff' : '#475569',
                }}
              >
                <Table2 size={13} /> Ký hiệu công
              </button>
              <button
                type="button"
                onClick={() => setViewMode('matrix')}
                style={{
                  border: 'none',
                  padding: '5px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: viewMode === 'matrix' ? '#4f46e5' : 'transparent',
                  color: viewMode === 'matrix' ? '#fff' : '#475569',
                }}
              >
                <CalendarCheck size={13} /> Thử trên Bảng công
              </button>
            </div>

            <button type="button" className="btn btn-primary btn-sm" style={{ height: 30 }} onClick={openCreateModal}>
              <Plus size={13} /> Thêm ký hiệu
            </button>
          </div>
        </div>
      </div>

      {/* 2. KPI STRIP (4 CARDS) */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Tổng ký hiệu chấm công</div>
          <div className="kpi-value">{kpi.total} ký hiệu</div>
          <div className="kpi-sub">
            Hưởng lương: <strong>{kpi.fullPayCount}</strong> • OT: <strong>{kpi.otCount}</strong> • BHXH/KL:{' '}
            <strong>{kpi.insUnpaidCount}</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Công hưởng 100% lương</div>
          <div className="kpi-value" style={{ color: '#059669' }}>{kpi.fullPayCount} loại</div>
          <div className="kpi-sub">X, X/2, CT, P, L, CH</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Hệ số tăng ca chuẩn</div>
          <div className="kpi-value" style={{ fontSize: 19, color: '#d97706' }}>150% / 200% / 300%</div>
          <div className="kpi-sub">Ngày thường • Chủ nhật • Lễ / Tết</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Kiểm soát chuyên cần</div>
          <div className="kpi-value" style={{ fontSize: 19, color: '#dc2626' }}>
            {kpi.loseDiligenceCodes.length > 0 ? kpi.loseDiligenceCodes.join(', ') : 'Không có'}
          </div>
          <div className="kpi-sub">Ký hiệu làm mất thưởng chuyên cần tháng</div>
        </div>
      </div>

      {/* 3. VIEW 1 — BẢNG KÝ HIỆU CÔNG */}
      {viewMode === 'table' && (
        <div className="panel">
          <div className="panel-header">
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Hiển thị <strong>{filteredTypes.length}</strong> / {types.length} ký hiệu chấm công (bấm dòng xem chi tiết)
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
              <Copy size={13} /> Copy JSON (NocoBase)
            </button>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Ký hiệu</th>
                  <th>Tên loại chấm công</th>
                  <th>Nhóm</th>
                  <th>Hệ số công</th>
                  <th>% Lương</th>
                  <th>Trừ phép</th>
                  <th>Chuyên cần</th>
                  <th>Đơn từ</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredTypes.map((t) => {
                  const cm = ATT_CATEGORY_META[t.category];
                  return (
                    <tr
                      key={t.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        setSelectedId(t.id);
                        setDrawerOpen(true);
                      }}
                    >
                      <td>
                        <span
                          className="mono"
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            padding: '3px 9px',
                            borderRadius: 6,
                            background: cm.bg,
                            color: cm.color,
                            border: `1px solid ${cm.border}`,
                          }}
                        >
                          {t.code}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600, color: '#0f172a' }}>{t.name}</td>
                      <td>
                        <span style={{ fontSize: 11.5, fontWeight: 600, color: cm.color }}>{cm.shortLabel}</span>
                      </td>
                      <td className="mono" style={{ fontWeight: 700 }}>
                        {t.category === 'overtime' ? 'Theo giờ' : `${t.workdayFactor.toFixed(1)} công`}
                      </td>
                      <td className="mono" style={{ fontWeight: 700, color: t.payRatePct >= 100 ? '#059669' : '#64748b' }}>
                        {t.payRatePct}%
                      </td>
                      <td>{t.deductAnnualLeave ? <span className="badge badge-warning">Trừ phép</span> : '—'}</td>
                      <td>
                        <span className={`badge ${t.keepDiligenceBonus ? 'badge-success' : 'badge-danger'}`}>
                          {t.keepDiligenceBonus ? 'Giữ' : 'Mất'}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${t.requireApproval ? 'badge-info' : 'badge-success'}`}>
                          {t.requireApproval ? 'Cần đơn duyệt' : 'Tự động'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            openEditModal(t);
                          }}
                        >
                          <Edit3 size={12} /> Sửa
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. VIEW 2 — XEM THỬ TRÊN BẢNG CÔNG TUẦN (10 NGÀY MẪU) */}
      {viewMode === 'matrix' && (
        <div className="panel">
          <div className="panel-header" style={{ flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h3 className="panel-title" style={{ margin: 0, fontSize: 15 }}>
                Xem thử quy đổi trên Bảng công tuần (10 ngày mẫu)
              </h3>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                Bấm vào từng ô ngày công để xoay vòng ký hiệu (<code>X → X/2 → CT → P → KL → KP → —</code>) và xem tính lại tự động.
              </div>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={resetTimesheet}>
              <RotateCcw size={13} /> Khôi phục mẫu
            </button>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nhân sự / Bộ phận</th>
                  {Array.from({ length: 10 }, (_, i) => (
                    <th key={i} style={{ textAlign: 'center', width: 52 }}>
                      N{i + 1}
                    </th>
                  ))}
                  <th style={{ textAlign: 'right' }}>Công hưởng lương</th>
                  <th style={{ textAlign: 'right' }}>Trừ phép</th>
                  <th style={{ textAlign: 'center' }}>Chuyên cần</th>
                </tr>
              </thead>
              <tbody>
                {timesheetRows.map((row, rIdx) => {
                  const sum = computeRowSummary(row.days);
                  return (
                    <tr key={row.empId}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{row.name}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{row.deptLabel}</div>
                      </td>
                      {row.days.map((code, dIdx) => {
                        const meta = typeByCode.get(code);
                        const cm = meta ? ATT_CATEGORY_META[meta.category] : null;
                        return (
                          <td key={dIdx} style={{ textAlign: 'center', padding: 4 }}>
                            <button
                              type="button"
                              onClick={() => cycleCell(rIdx, dIdx)}
                              title="Bấm để đổi ký hiệu công"
                              className="mono"
                              style={{
                                width: 42,
                                height: 30,
                                borderRadius: 7,
                                fontSize: 11.5,
                                fontWeight: 800,
                                cursor: 'pointer',
                                border: cm ? `1px solid ${cm.border}` : '1px dashed #cbd5e1',
                                background: cm ? cm.bg : '#f8fafc',
                                color: cm ? cm.color : '#94a3b8',
                              }}
                            >
                              {code}
                            </button>
                          </td>
                        );
                      })}
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 800, color: '#059669' }}>
                        {sum.paidWorkdays} công
                      </td>
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 700, color: sum.leaveDeducted > 0 ? '#d97706' : '#94a3b8' }}>
                        {sum.leaveDeducted} ngày
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`badge ${sum.keepDiligence ? 'badge-success' : 'badge-danger'}`}>
                          {sum.keepDiligence ? 'Đủ điều kiện' : 'Mất chuyên cần'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. RIGHT DETAIL DRAWER */}
      {drawerOpen && selectedType && (
        <div
          style={{
            position: 'fixed',
            top: 54,
            right: 0,
            bottom: 0,
            width: 400,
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
                  <span
                    className="mono"
                    style={{
                      fontSize: 13,
                      fontWeight: 800,
                      padding: '2px 9px',
                      borderRadius: 6,
                      background: ATT_CATEGORY_META[selectedType.category].bg,
                      color: ATT_CATEGORY_META[selectedType.category].color,
                    }}
                  >
                    {selectedType.code}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {ATT_CATEGORY_META[selectedType.category].label}
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>{selectedType.name}</h3>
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
                  <td style={{ color: 'var(--text-secondary)' }}>Hệ số quy đổi ngày công</td>
                  <td className="mono" style={{ fontWeight: 700, textAlign: 'right' }}>
                    {selectedType.category === 'overtime' ? 'Tính theo giờ' : `${selectedType.workdayFactor.toFixed(1)} công`}
                  </td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Tỷ lệ % đơn giá lương</td>
                  <td className="mono" style={{ fontWeight: 700, color: '#059669', textAlign: 'right' }}>{selectedType.payRatePct}%</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Trừ quỹ phép năm</td>
                  <td style={{ fontWeight: 600, textAlign: 'right' }}>{selectedType.deductAnnualLeave ? 'Có trừ phép năm' : 'Không'}</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Thưởng chuyên cần tháng</td>
                  <td style={{ fontWeight: 700, color: selectedType.keepDiligenceBonus ? '#059669' : '#dc2626', textAlign: 'right' }}>
                    {selectedType.keepDiligenceBonus ? 'Giữ thưởng chuyên cần' : 'Mất thưởng chuyên cần'}
                  </td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Yêu cầu đơn từ duyệt</td>
                  <td style={{ fontWeight: 600, textAlign: 'right' }}>
                    {selectedType.requireApproval ? 'Bắt buộc có đơn duyệt' : 'Ghi nhận tự động'}
                  </td>
                </tr>
              </tbody>
            </table>

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Quy định áp dụng &amp; Chứng từ đi kèm
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.5, color: '#334155', background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #f1f5f9' }}>
                {selectedType.note || '—'}
              </div>
            </div>
          </div>

          <div style={{ padding: 14, borderTop: '1px solid var(--border-color)', background: '#f8fafc', display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => openEditModal(selectedType)}>
              <Edit3 size={13} /> Chỉnh sửa ký hiệu
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              onClick={() => {
                setViewMode('matrix');
                setDrawerOpen(false);
              }}
            >
              <CalendarCheck size={13} /> Xem bảng công
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca' }}
              onClick={() => setDeleteTarget(selectedType)}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      )}

      {/* 6. MODAL THÊM / SỬA KÝ HIỆU */}
      {editModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 90, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 530, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {editModal.mode === 'create' ? 'Thêm Ký hiệu chấm công mới' : `Chỉnh sửa ký hiệu: ${editModal.code}`}
              </h3>
              <button type="button" onClick={() => setEditModal(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
                <div className="field">
                  <label>Ký hiệu *</label>
                  <input className="input mono" value={editModal.code} onChange={(e) => setEditModal({ ...editModal, code: e.target.value.toUpperCase() })} required placeholder="VD: NB" />
                </div>
                <div className="field">
                  <label>Tên loại chấm công *</label>
                  <input className="input" value={editModal.name} onChange={(e) => setEditModal({ ...editModal, name: e.target.value })} required placeholder="VD: Nghỉ bù tăng ca" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Nhóm công</label>
                  <select className="select" value={editModal.category} onChange={(e) => setEditModal({ ...editModal, category: e.target.value as AttTypeCategory })}>
                    {(Object.keys(ATT_CATEGORY_META) as AttTypeCategory[]).map((k) => (
                      <option key={k} value={k}>
                        {ATT_CATEGORY_META[k].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Hệ số công</label>
                  <input className="input" type="number" step={0.5} min={0} max={2} value={editModal.workdayFactor} onChange={(e) => setEditModal({ ...editModal, workdayFactor: Number(e.target.value) })} />
                </div>
                <div className="field">
                  <label>% Lương</label>
                  <input className="input" type="number" step={10} min={0} max={400} value={editModal.payRatePct} onChange={(e) => setEditModal({ ...editModal, payRatePct: Number(e.target.value) })} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, padding: '8px 10px', borderRadius: 8, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                  <input type="checkbox" checked={editModal.deductAnnualLeave} onChange={(e) => setEditModal({ ...editModal, deductAnnualLeave: e.target.checked })} />
                  Trừ phép năm
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                  <input type="checkbox" checked={editModal.keepDiligenceBonus} onChange={(e) => setEditModal({ ...editModal, keepDiligenceBonus: e.target.checked })} />
                  Giữ chuyên cần
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                  <input type="checkbox" checked={editModal.requireApproval} onChange={(e) => setEditModal({ ...editModal, requireApproval: e.target.checked })} />
                  Cần đơn duyệt
                </label>
              </div>

              <div className="field">
                <label>Quy định áp dụng &amp; Chứng từ đi kèm</label>
                <textarea className="input" rows={3} style={{ height: 'auto', padding: 10 }} value={editModal.note} onChange={(e) => setEditModal({ ...editModal, note: e.target.value })} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Đang lưu...' : 'Lưu ký hiệu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA */}
      {deleteTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 95, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 420, padding: 22, boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Xác nhận xóa ký hiệu chấm công</h3>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 18px' }}>
              Bạn chắc chắn muốn xóa ký hiệu <strong>{deleteTarget.code}</strong> ({deleteTarget.name})?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>
                Hủy
              </button>
              <button type="button" className="btn" style={{ background: '#dc2626', color: '#fff' }} disabled={busy} onClick={handleConfirmDelete}>
                Xác nhận xóa
              </button>
            </div>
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

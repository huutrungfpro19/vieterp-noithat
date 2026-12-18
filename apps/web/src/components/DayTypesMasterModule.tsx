'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarDays,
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
  buildDec2026Calendar,
  CALENDAR_CYCLE_CODES,
  DAY_CODE_STYLE,
  DAY_GROUP_META,
  DayTypeApiService,
  type DayTypeGroup,
  type DayTypeRecord,
} from '@/lib/dayTypeApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

const WEEKDAY_HEADERS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

export default function DayTypesMasterModule({ specData, onSuiteAction }: Props) {
  const dayTypes = useMemo(() => DayTypeApiService.list(specData), [specData]);
  const dtMap = useMemo(() => new Map(dayTypes.map((d) => [d.id, d])), [dayTypes]);

  // View & Filter State
  const [viewMode, setViewMode] = useState<'table' | 'calendar'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | DayTypeGroup>('all');

  // Calendar Preview State (Dec 2026)
  const [calendarMode, setCalendarMode] = useState<'factory' | 'office'>('factory');
  const [overrides, setOverrides] = useState<Record<number, string>>({});

  // Drawer & Modals
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [editModal, setEditModal] = useState<{
    mode: 'create' | 'edit';
    dtId?: string;
    code: string;
    name: string;
    group: DayTypeGroup;
    stdFactor: number;
    workPct: number;
    otPct: number;
    defaultAtt: string;
    note: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<DayTypeRecord | null>(null);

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

  // Calendar computation
  const calendar = useMemo(
    () => buildDec2026Calendar(calendarMode, overrides, dayTypes),
    [calendarMode, overrides, dayTypes],
  );

  // KPIs
  const kpi = useMemo(() => {
    const allCount = dayTypes.filter((d) => d.group === 'all').length;
    const groupCount = dayTypes.length - allCount;
    return {
      total: dayTypes.length,
      allCount,
      groupCount,
    };
  }, [dayTypes]);

  // Filtered Table
  const filteredTypes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dayTypes.filter((d) => {
      if (groupFilter !== 'all' && d.group !== groupFilter) return false;
      if (q) {
        const hit =
          d.code.toLowerCase().includes(q) ||
          d.name.toLowerCase().includes(q) ||
          d.note.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [dayTypes, groupFilter, searchQuery]);

  const cycleCalendarDay = (dayNum: number, currentCode: string) => {
    const idx = CALENDAR_CYCLE_CODES.indexOf(currentCode);
    const nextCode = CALENDAR_CYCLE_CODES[(idx + 1) % CALENDAR_CYCLE_CODES.length];
    setOverrides((prev) => ({ ...prev, [dayNum]: nextCode }));
  };

  const resetCalendar = () => {
    setOverrides({});
    showToast('Đã khôi phục lịch tháng 12/2026 về mặc định.', 'info');
  };

  const openCreateModal = () => {
    setEditModal({
      mode: 'create',
      code: '',
      name: '',
      group: 'all',
      stdFactor: 1.0,
      workPct: 100,
      otPct: 150,
      defaultAtt: 'X',
      note: '',
    });
  };

  const openEditModal = (d: DayTypeRecord) => {
    setEditModal({
      mode: 'edit',
      dtId: d.id,
      code: d.code,
      name: d.name,
      group: d.group,
      stdFactor: d.stdFactor,
      workPct: d.workPct,
      otPct: d.otPct,
      defaultAtt: d.defaultAtt,
      note: d.note,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    setBusy(true);
    try {
      if (editModal.mode === 'create') {
        await DayTypeApiService.create(
          {
            code: editModal.code,
            name: editModal.name,
            group: editModal.group,
            stdFactor: editModal.stdFactor,
            workPct: editModal.workPct,
            otPct: editModal.otPct,
            defaultAtt: editModal.defaultAtt,
            note: editModal.note,
          },
          onSuiteAction,
        );
        showToast(`Đã thêm loại ngày công ${editModal.code} thành công.`, 'success');
      } else if (editModal.dtId) {
        await DayTypeApiService.update(
          editModal.dtId,
          {
            code: editModal.code,
            name: editModal.name,
            group: editModal.group,
            stdFactor: editModal.stdFactor,
            workPct: editModal.workPct,
            otPct: editModal.otPct,
            defaultAtt: editModal.defaultAtt,
            note: editModal.note,
          },
          onSuiteAction,
        );
        showToast(`Đã cập nhật loại ngày công ${editModal.code}.`, 'success');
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
      await DayTypeApiService.remove(deleteTarget.id, deleteTarget.code, onSuiteAction);
      if (selectedId === deleteTarget.id) {
        setSelectedId(null);
        setDrawerOpen(false);
      }
      showToast(`Đã xóa loại ngày công ${deleteTarget.code}.`, 'success');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(dayTypes, null, 2));
      showToast('Đã copy JSON bảng day_types!', 'success');
    } catch {
      showToast('Không thể truy cập clipboard.', 'error');
    }
  };

  const selectedDt = selectedId ? dtMap.get(selectedId) ?? null : null;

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
              <CalendarDays size={17} />
            </div>
            <div>
              <h2 className="panel-title" style={{ margin: 0, fontSize: 14.5 }}>
                6.13 Danh mục Loại ngày công
              </h2>
              <div style={{ display: 'flex', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1, flexWrap: 'wrap' }}>
                <span>
                  Loại ngày công: <strong>{kpi.total}</strong>
                </span>
                <span>•</span>
                <span style={{ color: '#4f46e5' }}>
                  Công chuẩn T12: <strong>{calendar.totalStdWorkdays} công</strong>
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
                placeholder="Tìm mã, tên, quy tắc..."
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
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 120, padding: '0 8px' }}
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value as 'all' | DayTypeGroup)}
            >
              <option value="all">Khối: Tất cả</option>
              <option value="office">Văn phòng</option>
              <option value="factory">Xưởng sản xuất</option>
              <option value="site">Công trình</option>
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
                <Table2 size={13} /> Loại ngày công
              </button>
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                style={{
                  border: 'none',
                  padding: '5px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: viewMode === 'calendar' ? '#4f46e5' : 'transparent',
                  color: viewMode === 'calendar' ? '#fff' : '#475569',
                }}
              >
                <Calendar size={13} /> Lịch tháng &amp; Công chuẩn
              </button>
            </div>

            <button type="button" className="btn btn-primary btn-sm" style={{ height: 30 }} onClick={openCreateModal}>
              <Plus size={13} /> Thêm loại ngày
            </button>
          </div>
        </div>
      </div>

      {/* 2. KPI STRIP (4 CARDS) */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Tổng loại ngày công</div>
          <div className="kpi-value">{kpi.total} loại</div>
          <div className="kpi-sub">
            Toàn công ty: <strong>{kpi.allCount}</strong> • Theo khối riêng: <strong>{kpi.groupCount}</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Công chuẩn tháng mẫu (T12)</div>
          <div className="kpi-value" style={{ color: '#4f46e5' }}>{calendar.totalStdWorkdays} công</div>
          <div className="kpi-sub">
            Chế độ: <strong>{calendarMode === 'factory' ? 'Xưởng (T7 cả ngày)' : 'Văn phòng (T7 0.5)'}</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Hệ số ngày nghỉ / Lễ</div>
          <div className="kpi-value" style={{ fontSize: 19, color: '#dc2626' }}>200% / 300%</div>
          <div className="kpi-sub">CN 200% • Lễ Tết 300% + 100% sẵn</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Hoán đổi / Làm bù</div>
          <div className="kpi-value" style={{ fontSize: 19, color: '#059669' }}>Hỗ trợ</div>
          <div className="kpi-sub">Đổi ngày nghỉ ghép dịp Lễ / Bảo trì</div>
        </div>
      </div>

      {/* 3. VIEW 1 — BẢNG PHÂN LOẠI NGÀY */}
      {viewMode === 'table' && (
        <div className="panel">
          <div className="panel-header">
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Hiển thị <strong>{filteredTypes.length}</strong> / {dayTypes.length} loại ngày công (bấm dòng xem chi tiết)
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
              <Copy size={13} /> Copy JSON (NocoBase)
            </button>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã loại ngày</th>
                  <th>Tên loại ngày công</th>
                  <th>Khối áp dụng</th>
                  <th>Công chuẩn</th>
                  <th>Hệ số đi làm</th>
                  <th>Hệ số OT</th>
                  <th>Mã công mặc định</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredTypes.map((d) => {
                  const st = DAY_CODE_STYLE[d.code] ?? { bg: '#f1f5f9', color: '#0f172a', border: '#cbd5e1' };
                  return (
                    <tr
                      key={d.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        setSelectedId(d.id);
                        setDrawerOpen(true);
                      }}
                    >
                      <td>
                        <span
                          className="mono"
                          style={{
                            fontSize: 11.5,
                            fontWeight: 800,
                            padding: '3px 9px',
                            borderRadius: 6,
                            background: st.bg,
                            color: st.color,
                            border: `1px solid ${st.border}`,
                          }}
                        >
                          {d.code}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600, color: '#0f172a' }}>{d.name}</td>
                      <td style={{ fontSize: 12.5 }}>{DAY_GROUP_META[d.group].label}</td>
                      <td className="mono" style={{ fontWeight: 700, color: '#4f46e5' }}>{d.stdFactor.toFixed(1)} công</td>
                      <td className="mono" style={{ fontWeight: 700, color: d.workPct > 100 ? '#059669' : '#0f172a' }}>
                        {d.workPct}%
                      </td>
                      <td className="mono" style={{ fontWeight: 700, color: d.otPct >= 200 ? '#dc2626' : '#d97706' }}>
                        {d.otPct}%
                      </td>
                      <td>
                        <span className="mono badge badge-info">{d.defaultAtt}</span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            openEditModal(d);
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

      {/* 5. VIEW 2 — LỊCH THÁNG & CÔNG CHUẨN */}
      {viewMode === 'calendar' && (
        <div className="panel">
          <div className="panel-header" style={{ flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3 className="panel-title" style={{ margin: 0, fontSize: 15 }}>
                Lịch công ty Tháng 12/2026 (`company_calendar`)
              </h3>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                Bấm vào bất kỳ ô ngày nào để xoay vòng loại ngày (<code>NORMAL → HOLIDAY → COMP_OFF → WEEKEND</code>).
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ display: 'inline-flex', border: '1px solid var(--border-color)', borderRadius: 8, overflow: 'hidden', background: '#f8fafc' }}>
                <button
                  type="button"
                  onClick={() => setCalendarMode('factory')}
                  style={{
                    border: 'none',
                    padding: '5px 10px',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: calendarMode === 'factory' ? '#4f46e5' : 'transparent',
                    color: calendarMode === 'factory' ? '#fff' : '#475569',
                  }}
                >
                  Khối Xưởng (T7 cả ngày)
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarMode('office')}
                  style={{
                    border: 'none',
                    padding: '5px 10px',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: calendarMode === 'office' ? '#4f46e5' : 'transparent',
                    color: calendarMode === 'office' ? '#fff' : '#475569',
                  }}
                >
                  Văn phòng (T7 nửa ngày)
                </button>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={resetCalendar}>
                <RotateCcw size={13} /> Mặc định
              </button>
            </div>
          </div>

          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Thanh tổng kết tháng */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, padding: '10px 14px', borderRadius: 10, background: '#f8fafc', border: '1px solid var(--border-color)', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12.5 }}>
                <span>Ngày thường: <strong>{calendar.normalCount}</strong></span>
                <span>Thứ 7: <strong>{calendar.satCount}</strong></span>
                <span>Chủ nhật: <strong>{calendar.sunCount}</strong></span>
                <span>Lễ / Tết: <strong style={{ color: '#dc2626' }}>{calendar.holidayCount}</strong></span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#4f46e5' }}>
                Tổng công chuẩn tháng: {calendar.totalStdWorkdays} công
              </div>
            </div>

            {/* 7-column calendar grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}>
              {WEEKDAY_HEADERS.map((wh) => (
                <div key={wh} style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', padding: '4px 0' }}>
                  {wh}
                </div>
              ))}
              {/* Dec 1, 2026 is Tuesday -> 1 empty cell on Monday */}
              <div />
              {calendar.cells.map((cell) => {
                const st = DAY_CODE_STYLE[cell.dayTypeCode] ?? { bg: '#f8fafc', color: '#0f172a', border: '#e2e8f0' };
                return (
                  <button
                    key={cell.dayNum}
                    type="button"
                    onClick={() => cycleCalendarDay(cell.dayNum, cell.dayTypeCode)}
                    style={{
                      padding: '8px 6px',
                      borderRadius: 9,
                      border: cell.isOverridden ? '2px solid #4f46e5' : `1px solid ${st.border}`,
                      background: st.bg,
                      color: st.color,
                      cursor: 'pointer',
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3,
                      minHeight: 62,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                      <strong style={{ fontSize: 12.5 }}>{cell.dayNum}/12</strong>
                      <span className="mono" style={{ fontSize: 11, fontWeight: 800 }}>{cell.attSymbol}</span>
                    </div>
                    <div className="mono" style={{ fontSize: 10, opacity: 0.85, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>
                      {cell.dayTypeCode}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 4. RIGHT DETAIL DRAWER */}
      {drawerOpen && selectedDt && (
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
                  <span className="mono" style={{ fontSize: 12, fontWeight: 800, padding: '2px 8px', borderRadius: 6, background: '#e2e8f0' }}>
                    {selectedDt.code}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {DAY_GROUP_META[selectedDt.group].label}
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>{selectedDt.name}</h3>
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
                  <td style={{ color: 'var(--text-secondary)' }}>Đóng góp công chuẩn tháng</td>
                  <td className="mono" style={{ fontWeight: 700, color: '#4f46e5', textAlign: 'right' }}>{selectedDt.stdFactor.toFixed(1)} công</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Hệ số lương khi đi làm</td>
                  <td className="mono" style={{ fontWeight: 700, color: '#059669', textAlign: 'right' }}>{selectedDt.workPct}%</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Hệ số tăng ca (OT)</td>
                  <td className="mono" style={{ fontWeight: 700, color: '#d97706', textAlign: 'right' }}>{selectedDt.otPct}%</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Ký hiệu công mặc định</td>
                  <td className="mono" style={{ fontWeight: 800, textAlign: 'right' }}>{selectedDt.defaultAtt}</td>
                </tr>
              </tbody>
            </table>

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Quy tắc &amp; Lưu ý áp dụng
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.5, color: '#334155', background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #f1f5f9' }}>
                {selectedDt.note || '—'}
              </div>
            </div>
          </div>

          <div style={{ padding: 14, borderTop: '1px solid var(--border-color)', background: '#f8fafc', display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => openEditModal(selectedDt)}>
              <Edit3 size={13} /> Chỉnh sửa
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              onClick={() => {
                setViewMode('calendar');
                setDrawerOpen(false);
              }}
            >
              <Calendar size={13} /> Xem lịch tháng
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca' }}
              onClick={() => setDeleteTarget(selectedDt)}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      )}

      {/* 6. MODAL THÊM / SỬA LOẠI NGÀY CÔNG */}
      {editModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 90, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 530, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {editModal.mode === 'create' ? 'Thêm Loại ngày công mới' : `Chỉnh sửa: ${editModal.code}`}
              </h3>
              <button type="button" onClick={() => setEditModal(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
                <div className="field">
                  <label>Mã loại ngày *</label>
                  <input className="input mono" value={editModal.code} onChange={(e) => setEditModal({ ...editModal, code: e.target.value.toUpperCase() })} required placeholder="VD: SPECIAL" />
                </div>
                <div className="field">
                  <label>Tên loại ngày công *</label>
                  <input className="input" value={editModal.name} onChange={(e) => setEditModal({ ...editModal, name: e.target.value })} required />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Khối áp dụng</label>
                  <select className="select" value={editModal.group} onChange={(e) => setEditModal({ ...editModal, group: e.target.value as DayTypeGroup })}>
                    <option value="all">Toàn công ty</option>
                    <option value="office">Văn phòng</option>
                    <option value="factory">Xưởng sản xuất</option>
                    <option value="site">Công trình</option>
                  </select>
                </div>
                <div className="field">
                  <label>Công chuẩn</label>
                  <input className="input" type="number" step={0.5} min={0} max={2} value={editModal.stdFactor} onChange={(e) => setEditModal({ ...editModal, stdFactor: Number(e.target.value) })} />
                </div>
                <div className="field">
                  <label>Mã công mặc định</label>
                  <input className="input mono" value={editModal.defaultAtt} onChange={(e) => setEditModal({ ...editModal, defaultAtt: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>% Hệ số đi làm</label>
                  <input className="input" type="number" step={10} min={0} max={400} value={editModal.workPct} onChange={(e) => setEditModal({ ...editModal, workPct: Number(e.target.value) })} />
                </div>
                <div className="field">
                  <label>% Hệ số OT</label>
                  <input className="input" type="number" step={10} min={0} max={400} value={editModal.otPct} onChange={(e) => setEditModal({ ...editModal, otPct: Number(e.target.value) })} />
                </div>
              </div>

              <div className="field">
                <label>Quy tắc &amp; Lưu ý áp dụng</label>
                <textarea className="input" rows={3} style={{ height: 'auto', padding: 10 }} value={editModal.note} onChange={(e) => setEditModal({ ...editModal, note: e.target.value })} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Đang lưu...' : 'Lưu loại ngày'}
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
            <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Xác nhận xóa loại ngày công</h3>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 18px' }}>
              Bạn chắc chắn muốn xóa loại ngày công <strong>{deleteTarget.code}</strong> ({deleteTarget.name})?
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

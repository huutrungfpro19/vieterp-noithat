'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Briefcase,
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Grid3x3,
  Plus,
  Search,
  ShieldCheck,
  Table2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { HrSpecData } from './HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  LEVEL_META,
  PAY_TYPES,
  positionApiService,
  TRACK_META,
  type PositionComputed,
  type PositionLevel,
  type PositionPayType,
  type PositionTrack,
} from '@/lib/positionApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

const LEVELS: PositionLevel[] = ['L1', 'L2', 'L3', 'L4', 'L5'];
const TRACKS: PositionTrack[] = ['M', 'P', 'T'];

export default function PositionsMasterModule({ specData, onSuiteAction }: Props) {
  const positions = useMemo(() => positionApiService.list(specData), [specData]);
  const posMap = useMemo(() => new Map(positions.map((p) => [p.id, p])), [positions]);

  // View & Filter State
  const [viewMode, setViewMode] = useState<'table' | 'matrix'>('table');
  const [showSalary, setShowSalary] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [trackFilter, setTrackFilter] = useState<'all' | PositionTrack>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');

  // Drawer & Modals
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [editModal, setEditModal] = useState<{
    mode: 'create' | 'edit';
    positionId?: string;
    code: string;
    name: string;
    track: PositionTrack;
    level: PositionLevel;
    departmentId: string;
    salMin: number;
    salMax: number;
    payType: PositionPayType;
    approval: string;
    jd: string;
    kpisText: string;
    status: 'active' | 'inactive';
  } | null>(null);

  const [deleteModal, setDeleteModal] = useState<{
    pos: PositionComputed;
    blocked: boolean;
  } | null>(null);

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

  // 4 KPI Metrics
  const kpi = useMemo(() => {
    const active = positions.filter((p) => p.status === 'active');
    const countM = active.filter((p) => p.track === 'M').length;
    const countP = active.filter((p) => p.track === 'P').length;
    const countT = active.filter((p) => p.track === 'T').length;

    const totalIncumbents = positions.reduce((s, p) => s + p.incumbents.length, 0);
    const totalVacant = positions.reduce((s, p) => s + p.vacant, 0);

    const withApproval = active.filter((p) => p.approval.trim().length > 0).length;

    const avgMid =
      active.length > 0
        ? Math.round((active.reduce((s, p) => s + (p.salMin + p.salMax) / 2, 0) / active.length) * 10) / 10
        : 0;

    return {
      activeCount: active.length,
      countM,
      countP,
      countT,
      totalIncumbents,
      totalVacant,
      withApproval,
      avgMid,
    };
  }, [positions]);

  // Filtered Positions
  const filteredPositions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return positions.filter((p) => {
      if (trackFilter !== 'all' && p.track !== trackFilter) return false;
      if (deptFilter !== 'all' && p.department_id !== deptFilter) return false;
      if (q) {
        const hit =
          p.code.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.deptName.toLowerCase().includes(q) ||
          p.deptCode.toLowerCase().includes(q) ||
          p.approval.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [positions, trackFilter, deptFilter, searchQuery]);

  const formatSalaryRange = (min: number, max: number) => {
    if (!showSalary) return '••• – ••• Tr';
    return `${min} – ${max} Tr`;
  };

  const getAutoPositionCode = (deptId: string) => {
    const deptObj = specData.departments.find((d) => d.dept_id === deptId);
    const prefix = (
      deptObj?.code ||
      deptObj?.dept_id?.replace(/^DEPT_/, '').replace(/_/g, '-') ||
      'VT'
    )
      .trim()
      .toUpperCase();
    const usedCodes = new Set(positions.map((p) => p.code.toUpperCase()));
    const deptCount = positions.filter((p) => !deptId || p.department_id === deptId).length;
    let seq = deptCount + 1;
    let candidate = `${prefix}-${String(seq).padStart(2, '0')}`;
    while (usedCodes.has(candidate)) {
      seq += 1;
      candidate = `${prefix}-${String(seq).padStart(2, '0')}`;
    }
    return candidate;
  };

  const openCreateModal = (prefill?: Partial<PositionComputed>) => {
    const defaultDeptId = prefill?.department_id ?? specData.departments[0]?.dept_id ?? 'DEPT_TK';
    setEditModal({
      mode: 'create',
      code: getAutoPositionCode(defaultDeptId),
      name: prefill?.name ? `${prefill.name} (Bản sao)` : '',
      track: prefill?.track ?? 'P',
      level: prefill?.level ?? 'L4',
      departmentId: defaultDeptId,
      salMin: prefill?.salMin ?? 12,
      salMax: prefill?.salMax ?? 20,
      payType: prefill?.payType ?? 'Lương tháng + KPI',
      approval: prefill?.approval ?? '',
      jd: prefill?.jd ?? '',
      kpisText: prefill?.kpis ? prefill.kpis.join(', ') : '',
      status: 'active',
    });
  };

  const openEditModal = (p: PositionComputed) => {
    setEditModal({
      mode: 'edit',
      positionId: p.id,
      code: p.code,
      name: p.name,
      track: p.track,
      level: p.level,
      departmentId: p.department_id,
      salMin: p.salMin,
      salMax: p.salMax,
      payType: p.payType,
      approval: p.approval,
      jd: p.jd,
      kpisText: p.kpis.join(', '),
      status: p.status,
    });
  };

  const handleSavePosition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    if (editModal.salMax < editModal.salMin) {
      showToast('Mức lương tối đa phải lớn hơn hoặc bằng mức lương tối thiểu!', 'error');
      return;
    }
    setBusy(true);
    try {
      const kpis = editModal.kpisText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (editModal.mode === 'create') {
        await positionApiService.create(
          {
            code: editModal.code,
            positionName: editModal.name,
            track: editModal.track,
            level: editModal.level,
            departmentId: editModal.departmentId,
            salMin: editModal.salMin,
            salMax: editModal.salMax,
            payType: editModal.payType,
            approval: editModal.approval,
            jd: editModal.jd,
            kpis,
            status: editModal.status,
          },
          onSuiteAction,
        );
        showToast(`Đã thêm chức vụ "${editModal.name}" (${editModal.code}).`, 'success');
      } else if (editModal.positionId) {
        await positionApiService.update(
          editModal.positionId,
          {
            code: editModal.code,
            positionName: editModal.name,
            track: editModal.track,
            level: editModal.level,
            departmentId: editModal.departmentId,
            salMin: editModal.salMin,
            salMax: editModal.salMax,
            payType: editModal.payType,
            approval: editModal.approval,
            jd: editModal.jd,
            kpis,
            status: editModal.status,
          },
          onSuiteAction,
        );
        showToast(`Đã cập nhật chức vụ "${editModal.name}".`, 'success');
      }
      setEditModal(null);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteModal || deleteModal.blocked) return;
    setBusy(true);
    try {
      await positionApiService.destroy(deleteModal.pos.id, deleteModal.pos.name, onSuiteAction);
      if (selectedId === deleteModal.pos.id) {
        setSelectedId(null);
        setDrawerOpen(false);
      }
      showToast(`Đã xóa chức vụ "${deleteModal.pos.name}".`, 'success');
      setDeleteModal(null);
    } finally {
      setBusy(false);
    }
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(positions, null, 2));
      showToast('Đã copy JSON cấu trúc bảng positions!', 'success');
    } catch {
      showToast('Không thể truy cập clipboard.', 'error');
    }
  };

  const selectedPos = selectedId ? posMap.get(selectedId) ?? null : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* A. THANH CÔNG CỤ TRÊN CÙNG */}
      <div className="panel">
        <div className="panel-header" style={{ flexWrap: 'wrap', gap: 8, padding: '10px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <Briefcase size={19} />
            </div>
            <div>
              <h2 className="panel-title" style={{ margin: 0, fontSize: 14.5 }}>
                6.3 Danh mục Chức vụ
              </h2>
              <div style={{ display: 'flex', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1, flexWrap: 'wrap' }}>
                <span>
                  Chức vụ chuẩn: <strong>{kpi.activeCount}</strong>
                </span>
                <span>•</span>
                <span>3 Ngạch (M / P / T)</span>
                <span>•</span>
                <span>5 Cấp bậc (L1–L5)</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: 155, minWidth: 135 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                className="input"
                style={{ paddingLeft: 28, height: 30, fontSize: 12 }}
                placeholder="Tìm mã, tên chức vụ, quyền duyệt..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="select"
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 110, padding: '0 8px' }}
              value={trackFilter}
              onChange={(e) => setTrackFilter(e.target.value as 'all' | PositionTrack)}
            >
              <option value="all">Ngạch: Tất cả</option>
              <option value="M">M — Quản lý</option>
              <option value="P">P — Chuyên môn / VP</option>
              <option value="T">T — Kỹ thuật / Xưởng</option>
            </select>

            <select
              className="select"
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 118, padding: '0 8px' }}
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
            >
              <option value="all">Bộ phận: Tất cả</option>
              {specData.departments.map((d) => (
                <option key={d.dept_id} value={d.dept_id}>
                  {d.code || d.dept_id} — {d.dept_name}
                </option>
              ))}
            </select>

            {/* Bảo mật Khung lương */}
            <button
              type="button"
              onClick={() => setShowSalary((v) => !v)}
              className="btn btn-sm"
              style={{
                height: 30,
                background: showSalary ? '#f1f5f9' : '#fef3c7',
                color: showSalary ? '#334155' : '#92400e',
                border: showSalary ? '1px solid var(--border-color)' : '1px solid #fde68a',
                fontWeight: 600,
              }}
            >
              {showSalary ? <Eye size={14} /> : <EyeOff size={14} />}
              Khung lương: {showSalary ? 'Hiện' : 'Ẩn'}
            </button>

            {/* View Toggle */}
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
                <Table2 size={13} /> Danh sách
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
                <Grid3x3 size={13} /> Ma trận Ngạch – Bậc
              </button>
            </div>

            <button type="button" className="btn btn-primary btn-sm" style={{ height: 30 }} onClick={() => openCreateModal()}>
              <Plus size={14} /> Thêm chức vụ
            </button>
          </div>
        </div>
      </div>

      {/* B. THANH 4 Ô KPI TỔNG QUAN */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Tổng chức vụ chuẩn</div>
          <div className="kpi-value">{kpi.activeCount}</div>
          <div className="kpi-sub">
            Quản lý (M): <strong>{kpi.countM}</strong> • Chuyên môn (P): <strong>{kpi.countP}</strong> • Kỹ thuật (T):{' '}
            <strong>{kpi.countT}</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Nhân sự đã gán chức vụ</div>
          <div className="kpi-value">{kpi.totalIncumbents} NV</div>
          <div className="kpi-sub">
            Đang mở tuyển: <strong style={{ color: '#4f46e5' }}>{kpi.totalVacant} vị trí</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Chức vụ có quyền duyệt ERP</div>
          <div className="kpi-value" style={{ color: '#059669' }}>
            {kpi.withApproval} <span style={{ fontSize: 15, fontWeight: 500, color: 'var(--text-muted)' }}>/ {kpi.activeCount}</span>
          </div>
          <div className="kpi-sub">Tự động gán ma trận phê duyệt khi bổ nhiệm</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Mức lương trung vị tham chiếu</div>
          <div className="kpi-value" style={{ color: showSalary ? '#4f46e5' : '#94a3b8' }}>
            {showSalary ? `${kpi.avgMid} Tr/tháng` : 'Đã ẩn'}
          </div>
          <div className="kpi-sub">Trung bình điểm giữa (salMin + salMax) / 2</div>
        </div>
      </div>

      {/* C. CHẾ ĐỘ DANH SÁCH (TABLE VIEW) */}
      {viewMode === 'table' && (
        <div className="panel">
          <div className="panel-header">
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Hiển thị <strong>{filteredPositions.length}</strong> / {positions.length} chức vụ (bấm vào dòng để xem JD, KPI &amp; nhân sự)
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
              <Copy size={13} /> Copy JSON (NocoBase)
            </button>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Tên chức vụ</th>
                  <th>Ngạch / Bậc</th>
                  <th>Bộ phận áp dụng</th>
                  <th>Khung lương (Tr/tháng)</th>
                  <th>Quyền phê duyệt chính</th>
                  <th>Quân số</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredPositions.map((p) => {
                  const tm = TRACK_META[p.track];
                  return (
                    <tr
                      key={p.id}
                      style={{ cursor: 'pointer', opacity: p.status === 'inactive' ? 0.6 : 1 }}
                      onClick={() => {
                        setSelectedId(p.id);
                        setDrawerOpen(true);
                      }}
                    >
                      <td className="mono" style={{ fontWeight: 700 }}>{p.code}</td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{p.name}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{p.payType}</div>
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            padding: '3px 9px',
                            borderRadius: 999,
                            background: tm.bg,
                            color: tm.color,
                            border: `1px solid ${tm.border}`,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {p.track} • {p.level}
                        </span>
                      </td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: p.deptColor, flexShrink: 0 }} />
                          <span>{p.deptName}</span>
                        </span>
                      </td>
                      <td className="mono" style={{ fontWeight: 700, color: showSalary ? '#0f172a' : '#94a3b8' }}>
                        {formatSalaryRange(p.salMin, p.salMax)}
                      </td>
                      <td style={{ maxWidth: 240, fontSize: 12.5, color: p.approval ? '#334155' : 'var(--text-muted)' }}>
                        {p.approval || '—'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                          <span className="badge badge-info">{p.incumbents.length} NV</span>
                          {p.vacant > 0 && <span className="badge badge-warning">+{p.vacant} tuyển</span>}
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            openEditModal(p);
                          }}
                        >
                          <Edit3 size={12} /> Sửa
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredPositions.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      Không có chức vụ nào khớp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* D. CHẾ ĐỘ MA TRẬN NGẠCH – BẬC (CAREER LADDER MATRIX) */}
      {viewMode === 'matrix' && (
        <div className="panel">
          <div className="panel-header">
            <span style={{ fontSize: 13, fontWeight: 600 }}>
              Ma trận Lộ trình Nghề nghiệp (5 Cấp bậc L1–L5 × 3 Ngạch M / P / T)
            </span>
          </div>
          <div className="table-wrap">
            <table className="erp-table" style={{ tableLayout: 'fixed' }}>
              <thead>
                <tr>
                  <th style={{ width: 170 }}>Cấp bậc (Level)</th>
                  {TRACKS.map((t) => (
                    <th key={t}>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 999,
                          background: TRACK_META[t].bg,
                          color: TRACK_META[t].color,
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {t} — {TRACK_META[t].shortLabel}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {LEVELS.map((lvl) => (
                  <tr key={lvl}>
                    <td style={{ verticalAlign: 'top', background: '#f8fafc' }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>{lvl}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{LEVEL_META[lvl].desc}</div>
                    </td>
                    {TRACKS.map((tr) => {
                      const cellItems = filteredPositions.filter((p) => p.level === lvl && p.track === tr);
                      return (
                        <td key={tr} style={{ verticalAlign: 'top', padding: 10 }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {cellItems.map((p) => (
                              <div
                                key={p.id}
                                onClick={() => {
                                  setSelectedId(p.id);
                                  setDrawerOpen(true);
                                }}
                                style={{
                                  border: '1px solid var(--border-color)',
                                  borderRadius: 9,
                                  padding: '8px 10px',
                                  background: '#ffffff',
                                  cursor: 'pointer',
                                  boxShadow: '0 1px 3px rgba(15,23,42,0.04)',
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                                  <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: TRACK_META[tr].color }}>
                                    {p.code}
                                  </span>
                                  <span className="badge badge-info" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                                    {p.incumbents.length} NV
                                  </span>
                                </div>
                                <div style={{ fontWeight: 600, fontSize: 12.5, color: '#0f172a', marginBottom: 4 }}>{p.name}</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--text-muted)' }}>
                                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: p.deptColor }} />
                                    {p.deptCode}
                                  </span>
                                  <span className="mono" style={{ fontWeight: 700, color: showSalary ? '#059669' : '#94a3b8' }}>
                                    {formatSalaryRange(p.salMin, p.salMax)}
                                  </span>
                                </div>
                              </div>
                            ))}
                            {cellItems.length === 0 && (
                              <span style={{ fontSize: 11.5, color: '#cbd5e1', fontStyle: 'italic' }}>—</span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* E. NGĂN CHI TIẾT TRƯỢT BÊN PHẢI (SIDE DRAWER) */}
      {drawerOpen && selectedPos && (
        <div
          style={{
            position: 'fixed',
            top: 54,
            right: 0,
            bottom: 0,
            width: 420,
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                  <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: '#e2e8f0' }}>
                    {selectedPos.code}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: TRACK_META[selectedPos.track].bg,
                      color: TRACK_META[selectedPos.track].color,
                    }}
                  >
                    {selectedPos.track} • {selectedPos.level}
                  </span>
                  <span className={`badge ${selectedPos.status === 'active' ? 'badge-success' : 'badge-warning'}`}>
                    {selectedPos.status === 'active' ? 'Đang áp dụng' : 'Ngừng áp dụng'}
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>{selectedPos.name}</h3>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: selectedPos.deptColor }} />
                  <span>{selectedPos.deptName}</span>
                  <span>•</span>
                  <span>{LEVEL_META[selectedPos.level].label}</span>
                </div>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>
          </div>

          <div style={{ padding: 18, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Khối Lương */}
            <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Khung lương tham chiếu</div>
              <div className="mono" style={{ fontSize: 19, fontWeight: 800, color: showSalary ? '#4f46e5' : '#94a3b8', marginTop: 2 }}>
                {formatSalaryRange(selectedPos.salMin, selectedPos.salMax)} / tháng
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
                Cơ chế tính lương: <strong>{selectedPos.payType}</strong>
              </div>
            </div>

            {/* Quyền phê duyệt mặc định */}
            <div style={{ padding: 12, borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#065f46', marginBottom: 4 }}>
                <ShieldCheck size={14} /> Quyền phê duyệt mặc định trên ERP
              </div>
              <div style={{ fontSize: 13, color: '#064e3b' }}>
                {selectedPos.approval || 'Chưa cấu hình quyền phê duyệt đặc biệt.'}
              </div>
            </div>

            {/* Mô tả công việc (JD) */}
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Mô tả công việc (JD) &amp; Tiêu chuẩn
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.5, color: '#334155', background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #f1f5f9' }}>
                {selectedPos.jd}
              </div>
            </div>

            {/* KPI cốt lõi */}
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                KPI / Chỉ số đầu ra cốt lõi
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selectedPos.kpis.length > 0 ? (
                  selectedPos.kpis.map((tag) => (
                    <span
                      key={tag}
                      style={{
                        fontSize: 12,
                        padding: '4px 10px',
                        borderRadius: 999,
                        background: '#eef2ff',
                        color: '#3730a3',
                        fontWeight: 600,
                      }}
                    >
                      <Award size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                      {tag}
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Chưa gắn KPI chuẩn.</span>
                )}
              </div>
            </div>

            {/* Nhân sự đang giữ chức vụ */}
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Nhân sự đang giữ chức vụ ({selectedPos.incumbents.length})
                {selectedPos.vacant > 0 && ` • Đang tuyển: ${selectedPos.vacant}`}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {selectedPos.incumbents.map((inc) => (
                  <div
                    key={inc.emp_id}
                    style={{
                      padding: '8px 11px',
                      borderRadius: 8,
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{inc.full_name}</div>
                      <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{inc.emp_id}</div>
                    </div>
                    <span className="badge badge-success">{inc.status}</span>
                  </div>
                ))}
                {selectedPos.incumbents.length === 0 && (
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Chưa có nhân sự nào giữ chức vụ này.</span>
                )}
              </div>
            </div>
          </div>

          {/* Drawer Footer */}
          <div style={{ padding: 14, borderTop: '1px solid var(--border-color)', background: '#f8fafc', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => openEditModal(selectedPos)}>
              <Edit3 size={13} /> Chỉnh sửa
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              onClick={() => openCreateModal(selectedPos)}
            >
              <Copy size={13} /> Nhân bản
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca' }}
              onClick={() =>
                setDeleteModal({
                  pos: selectedPos,
                  blocked: selectedPos.incumbents.length > 0,
                })
              }
            >
              <Trash2 size={13} /> Xóa
            </button>
          </div>
        </div>
      )}

      {/* MODAL THÊM / SỬA CHỨC VỤ */}
      {editModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 90, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 740, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {editModal.mode === 'create' ? 'Thêm Chức vụ mới' : `Chỉnh sửa: ${editModal.name}`}
              </h3>
              <button type="button" onClick={() => setEditModal(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSavePosition} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2fr)', gap: 10 }}>
                <div className="field" style={{ minWidth: 0 }}>
                  <label>Mã chức vụ *</label>
                  <input
                    className="input mono"
                    value={editModal.code}
                    onChange={(e) => setEditModal({ ...editModal, code: e.target.value.toUpperCase() })}
                    required
                    placeholder="VD: SX-CNC-2"
                  />
                </div>
                <div className="field" style={{ minWidth: 0 }}>
                  <label>Tên chức vụ chuẩn *</label>
                  <input
                    className="input"
                    value={editModal.name}
                    onChange={(e) => setEditModal({ ...editModal, name: e.target.value })}
                    required
                    placeholder="VD: Thợ vận hành CNC Bậc 2"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.2fr)', gap: 10 }}>
                <div className="field" style={{ minWidth: 0 }}>
                  <label>Ngạch (Track)</label>
                  <select
                    className="select"
                    style={{ width: '100%' }}
                    value={editModal.track}
                    onChange={(e) => setEditModal({ ...editModal, track: e.target.value as PositionTrack })}
                  >
                    <option value="M">M — Quản lý</option>
                    <option value="P">P — Chuyên môn/VP</option>
                    <option value="T">T — Kỹ thuật/Xưởng</option>
                  </select>
                </div>
                <div className="field" style={{ minWidth: 0 }}>
                  <label>Cấp bậc (Level)</label>
                  <select
                    className="select"
                    style={{ width: '100%' }}
                    value={editModal.level}
                    onChange={(e) => setEditModal({ ...editModal, level: e.target.value as PositionLevel })}
                  >
                    {LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {LEVEL_META[l].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field" style={{ minWidth: 0 }}>
                  <label>Bộ phận áp dụng</label>
                  <select
                    className="select"
                    style={{ width: '100%' }}
                    value={editModal.departmentId}
                    onChange={(e) => {
                      const nextDeptId = e.target.value;
                      setEditModal({
                        ...editModal,
                        departmentId: nextDeptId,
                        code: editModal.mode === 'create' ? getAutoPositionCode(nextDeptId) : editModal.code,
                      });
                    }}
                  >
                    {specData.departments.map((d) => (
                      <option key={d.dept_id} value={d.dept_id}>
                        {d.code || d.dept_id} — {d.dept_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.5fr)', gap: 10 }}>
                <div className="field">
                  <label>Lương Min (Tr)</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    step={0.5}
                    value={editModal.salMin}
                    onChange={(e) => setEditModal({ ...editModal, salMin: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Lương Max (Tr)</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    step={0.5}
                    value={editModal.salMax}
                    onChange={(e) => setEditModal({ ...editModal, salMax: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Cơ chế lương</label>
                  <select
                    className="select"
                    value={editModal.payType}
                    onChange={(e) => setEditModal({ ...editModal, payType: e.target.value as PositionPayType })}
                  >
                    {PAY_TYPES.map((pt) => (
                      <option key={pt} value={pt}>
                        {pt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label>Quyền phê duyệt mặc định trên ERP</label>
                <input
                  className="input"
                  value={editModal.approval}
                  onChange={(e) => setEditModal({ ...editModal, approval: e.target.value })}
                  placeholder="VD: Phê duyệt lệnh sản xuất & xuất kho vật tư"
                />
              </div>

              <div className="field">
                <label>Mô tả công việc (JD) &amp; Tiêu chuẩn năng lực</label>
                <textarea
                  className="input"
                  rows={3}
                  style={{ height: 'auto', padding: 10 }}
                  value={editModal.jd}
                  onChange={(e) => setEditModal({ ...editModal, jd: e.target.value })}
                />
              </div>

              <div className="field">
                <label>KPI cốt lõi (cách nhau bởi dấu phẩy)</label>
                <input
                  className="input"
                  value={editModal.kpisText}
                  onChange={(e) => setEditModal({ ...editModal, kpisText: e.target.value })}
                  placeholder="VD: Sản lượng m2/ngày, Tỷ lệ hao hụt < 3%"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Đang lưu...' : 'Lưu chức vụ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XÓA AN TOÀN (SAFE DELETE) */}
      {deleteModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 95, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 460, padding: 22, boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <AlertTriangle size={20} color={deleteModal.blocked ? '#d97706' : '#dc2626'} />
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {deleteModal.blocked ? 'Không thể xóa chức vụ đang có nhân sự' : 'Xác nhận xóa chức vụ'}
              </h3>
            </div>
            {deleteModal.blocked ? (
              <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 16 }}>
                <p style={{ margin: '0 0 8px' }}>
                  Chức vụ <strong>{deleteModal.pos.name}</strong> hiện đang được gán cho{' '}
                  <strong>{deleteModal.pos.incumbents.length} nhân sự</strong>. Vui lòng chuyển chức vụ cho các nhân sự sau trước khi xóa:
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {deleteModal.pos.incumbents.map((i) => (
                    <span key={i.emp_id} className="demo-chip" style={{ cursor: 'default' }}>
                      {i.emp_id} • {i.full_name}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 18px' }}>
                Bạn chắc chắn muốn xóa chức vụ <strong>{deleteModal.pos.name}</strong> ({deleteModal.pos.code})?
              </p>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteModal(null)}>
                Đóng
              </button>
              {!deleteModal.blocked && (
                <button
                  type="button"
                  className="btn"
                  style={{ background: '#dc2626', color: '#ffffff' }}
                  disabled={busy}
                  onClick={handleConfirmDelete}
                >
                  Xác nhận xóa
                </button>
              )}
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

'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Check,
  Copy,
  Database,
  Edit3,
  Plus,
  Search,
  ShieldCheck,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import type { HrSpecData } from './HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  ACTION_TYPE_META,
  AttendanceRuleApiService,
  RULE_GROUP_META,
  RULE_TYPE_META,
  simulatePenaltyCalculation,
  type AttendanceRuleRecord,
  type RuleActionType,
  type RuleGroup,
  type RuleType,
} from '@/lib/attendanceRuleApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

const LADDER_TIERS = [
  { label: '0 – Dung sai', desc: 'Miễn phạt (theo quota)', bg: '#dcfce7', color: '#166534', border: '#86efac' },
  { label: 'Vượt – 30p', desc: 'Phạt 50.000 đ', bg: '#fef9c3', color: '#854d0e', border: '#fde047' },
  { label: '31 – 60p', desc: 'Phạt 100.000 đ', bg: '#ffedd5', color: '#9a3412', border: '#fdba74' },
  { label: '61 – 120p', desc: 'Trừ 0.5 công', bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
  { label: '> 120p', desc: 'Trừ 1.0 công', bg: '#fecdd3', color: '#881337', border: '#fda4af' },
];

export default function AttendanceRulesMasterModule({ specData, onSuiteAction }: Props) {
  const rules = useMemo(() => AttendanceRuleApiService.list(specData), [specData]);
  const ruleMap = useMemo(() => new Map(rules.map((r) => [r.id, r])), [rules]);

  // View & Filter State
  const [viewMode, setViewMode] = useState<'table' | 'simulator'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | RuleGroup>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | RuleType>('all');

  // Drawer & Modals
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [editModal, setEditModal] = useState<{
    mode: 'create' | 'edit';
    ruleId?: string;
    code: string;
    name: string;
    type: RuleType;
    group: RuleGroup;
    minMins: number;
    maxMins: number;
    actionType: RuleActionType;
    actionVal: number;
    monthlyFreeQuota: number;
    isActive: boolean;
    note: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<AttendanceRuleRecord | null>(null);

  // Simulator State
  const [simGroup, setSimGroup] = useState<RuleGroup>('office');
  const [simType, setSimType] = useState<RuleType>('late');
  const [simMins, setSimMins] = useState<number>(25);
  const [simMonthlyCount, setSimMonthlyCount] = useState<number>(2);
  const [simHasLeave, setSimHasLeave] = useState<boolean>(false);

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
    const active = rules.filter((r) => r.isActive);
    const lateCount = active.filter((r) => r.type === 'late').length;
    const earlyCount = active.filter((r) => r.type === 'early').length;
    const missingCount = active.filter((r) => r.type === 'missing_punch').length;
    return {
      activeCount: active.length,
      total: rules.length,
      lateCount,
      earlyCount,
      missingCount,
    };
  }, [rules]);

  // Filtered Rules
  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rules.filter((r) => {
      if (groupFilter !== 'all' && r.group !== groupFilter) return false;
      if (typeFilter !== 'all' && r.type !== typeFilter) return false;
      if (q) {
        const hit =
          r.code.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q) ||
          r.note.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [rules, groupFilter, typeFilter, searchQuery]);

  // Simulator Result
  const simResult = useMemo(
    () => simulatePenaltyCalculation(simGroup, simType, simMins, simMonthlyCount, simHasLeave),
    [simGroup, simType, simMins, simMonthlyCount, simHasLeave],
  );

  const fmtMinsRange = (r: AttendanceRuleRecord) => {
    if (r.type === 'missing_punch' || (r.minMins === 0 && r.maxMins === 0)) return 'Thiếu VÀO/RA';
    if (r.maxMins >= 480) return `> ${Math.max(0, r.minMins - 1)} phút`;
    return `${r.minMins} – ${r.maxMins} phút`;
  };

  const fmtActionVal = (r: AttendanceRuleRecord) => {
    if (r.actionType === 'exempt') return 'Miễn phạt';
    if (r.actionType === 'fine') return `Phạt ${r.actionVal.toLocaleString('vi-VN')} đ`;
    return `Trừ ${r.actionVal} công`;
  };

  const openCreateModal = () => {
    setEditModal({
      mode: 'create',
      code: '',
      name: '',
      type: 'late',
      group: 'all',
      minMins: 1,
      maxMins: 30,
      actionType: 'fine',
      actionVal: 50000,
      monthlyFreeQuota: 0,
      isActive: true,
      note: '',
    });
  };

  const openEditModal = (r: AttendanceRuleRecord) => {
    setEditModal({
      mode: 'edit',
      ruleId: r.id,
      code: r.code,
      name: r.name,
      type: r.type,
      group: r.group,
      minMins: r.minMins,
      maxMins: r.maxMins,
      actionType: r.actionType,
      actionVal: r.actionVal,
      monthlyFreeQuota: r.monthlyFreeQuota,
      isActive: r.isActive,
      note: r.note,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    setBusy(true);
    try {
      if (editModal.mode === 'create') {
        await AttendanceRuleApiService.create(
          {
            code: editModal.code,
            name: editModal.name,
            type: editModal.type,
            group: editModal.group,
            minMins: editModal.minMins,
            maxMins: editModal.maxMins,
            actionType: editModal.actionType,
            actionVal: editModal.actionVal,
            monthlyFreeQuota: editModal.monthlyFreeQuota,
            isActive: editModal.isActive,
            note: editModal.note,
          },
          onSuiteAction,
        );
        showToast(`Đã thêm quy định ${editModal.code} thành công.`, 'success');
      } else if (editModal.ruleId) {
        await AttendanceRuleApiService.update(
          editModal.ruleId,
          {
            code: editModal.code,
            name: editModal.name,
            type: editModal.type,
            group: editModal.group,
            minMins: editModal.minMins,
            maxMins: editModal.maxMins,
            actionType: editModal.actionType,
            actionVal: editModal.actionVal,
            monthlyFreeQuota: editModal.monthlyFreeQuota,
            isActive: editModal.isActive,
            note: editModal.note,
          },
          onSuiteAction,
        );
        showToast(`Đã cập nhật quy định ${editModal.code}.`, 'success');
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
      await AttendanceRuleApiService.remove(deleteTarget.id, deleteTarget.code, onSuiteAction);
      if (selectedId === deleteTarget.id) {
        setSelectedId(null);
        setDrawerOpen(false);
      }
      showToast(`Đã xóa quy định ${deleteTarget.code}.`, 'success');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(rules, null, 2));
      showToast('Đã copy JSON bảng attendance_rules!', 'success');
    } catch {
      showToast('Không thể truy cập clipboard.', 'error');
    }
  };

  const selectedRule = selectedId ? ruleMap.get(selectedId) ?? null : null;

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
              <AlertTriangle size={17} />
            </div>
            <div>
              <h2 className="panel-title" style={{ margin: 0, fontSize: 14.5 }}>
                6.10 Quy định đi trễ &amp; về sớm
              </h2>
              <div style={{ display: 'flex', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1, flexWrap: 'wrap' }}>
                <span>
                  Đang hiệu lực: <strong>{kpi.activeCount} / {kpi.total}</strong> quy định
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
                placeholder="Tìm mã, tên quy định..."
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
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 115, padding: '0 8px' }}
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value as 'all' | RuleGroup)}
            >
              <option value="all">Khối: Tất cả</option>
              <option value="office">Văn phòng</option>
              <option value="factory">Xưởng sản xuất</option>
              <option value="site">Thi công công trình</option>
            </select>

            <select
              className="select"
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 115, padding: '0 8px' }}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | RuleType)}
            >
              <option value="all">Loại: Tất cả</option>
              <option value="late">Đi trễ</option>
              <option value="early">Về sớm</option>
              <option value="missing_punch">Quên chấm công</option>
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
                <Table2 size={13} /> Bảng quy tắc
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
                <Calculator size={13} /> Thử tính phạt
              </button>
            </div>

            <button type="button" className="btn btn-primary btn-sm" style={{ height: 30 }} onClick={openCreateModal}>
              <Plus size={13} /> Thêm quy định
            </button>
          </div>
        </div>
      </div>

      {/* 2. KPI STRIP (4 CARDS) */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Quy tắc đang hiệu lực</div>
          <div className="kpi-value">
            {kpi.activeCount} <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-muted)' }}>/ {kpi.total}</span>
          </div>
          <div className="kpi-sub">
            Trễ: <strong>{kpi.lateCount}</strong> • Sớm: <strong>{kpi.earlyCount}</strong> • Quên CC:{' '}
            <strong>{kpi.missingCount}</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Hạn mức miễn trừ / tháng</div>
          <div className="kpi-value" style={{ fontSize: 18, color: '#059669' }}>3 lần (VP) / 2 lần (Xưởng)</div>
          <div className="kpi-sub">Áp dụng khi vi phạm trong dung sai ca</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Ngưỡng trừ 0.5 ngày công</div>
          <div className="kpi-value" style={{ color: '#d97706' }}>&gt; 60 phút</div>
          <div className="kpi-sub">Trễ &gt; 120 phút tính nghỉ 1.0 công</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Nguyên tắc chống phạt kép</div>
          <div className="kpi-value" style={{ fontSize: 18, color: '#4f46e5' }}>1 hình thức / lần</div>
          <div className="kpi-sub">Đã trừ ngày công thì không phạt tiền thêm</div>
        </div>
      </div>

      {/* 3. VIEW 1 — BẢNG QUY TẮC & THƯỚC ĐO BẬC THANG */}
      {viewMode === 'table' && (
        <>
          {/* Thước đo bậc thang 5 nấc */}
          <div className="panel">
            <div className="panel-body" style={{ padding: '12px 16px' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
                Thước đo bậc thang xử lý vi phạm (từ Miễn phạt → Trừ 1.0 công)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 8 }}>
                {LADDER_TIERS.map((t, idx) => (
                  <div
                    key={t.label}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 9,
                      background: t.bg,
                      border: `1px solid ${t.border}`,
                      color: t.color,
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 800 }}>Nấc {idx + 1}: {t.label}</div>
                    <div style={{ fontSize: 12, fontWeight: 600, marginTop: 2 }}>{t.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                Hiển thị <strong>{filteredRules.length}</strong> / {rules.length} quy định (bấm vào dòng để xem chi tiết)
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
                <Copy size={13} /> Copy JSON (NocoBase)
              </button>
            </div>
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Mã &amp; Tên quy định</th>
                    <th>Loại</th>
                    <th>Khối áp dụng</th>
                    <th>Ngưỡng phút</th>
                    <th>Hình thức xử lý</th>
                    <th>Miễn / tháng</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRules.map((r) => {
                    const tm = RULE_TYPE_META[r.type];
                    const am = ACTION_TYPE_META[r.actionType];
                    return (
                      <tr
                        key={r.id}
                        style={{ cursor: 'pointer', opacity: r.isActive ? 1 : 0.6 }}
                        onClick={() => {
                          setSelectedId(r.id);
                          setDrawerOpen(true);
                        }}
                      >
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span className="mono" style={{ fontWeight: 700, color: '#4f46e5' }}>{r.code}</span>
                            <span style={{ fontWeight: 600, color: '#0f172a' }}>{r.name}</span>
                          </div>
                        </td>
                        <td>
                          <span style={{ fontSize: 11.5, fontWeight: 600, padding: '2px 8px', borderRadius: 999, background: tm.bg, color: tm.color }}>
                            {tm.label}
                          </span>
                        </td>
                        <td style={{ fontSize: 12.5 }}>{RULE_GROUP_META[r.group].label}</td>
                        <td className="mono" style={{ fontWeight: 600 }}>{fmtMinsRange(r)}</td>
                        <td>
                          <span style={{ fontSize: 11.5, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: am.bg, color: am.color }}>
                            {fmtActionVal(r)}
                          </span>
                        </td>
                        <td className="mono" style={{ fontWeight: 700 }}>
                          {r.monthlyFreeQuota > 0 ? `${r.monthlyFreeQuota} lần` : '—'}
                        </td>
                        <td>
                          <span className={`badge ${r.isActive ? 'badge-success' : 'badge-warning'}`}>
                            {r.isActive ? 'Đang áp dụng' : 'Tạm ngưng'}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              openEditModal(r);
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
        </>
      )}

      {/* 5. VIEW 2 — GIẢ LẬP TÍNH PHẠT & TRỪ CÔNG */}
      {viewMode === 'simulator' && (
        <div className="grid-2" style={{ alignItems: 'start', gap: 16 }}>
          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title" style={{ margin: 0, fontSize: 15 }}>
                Thông số giả lập vi phạm
              </h3>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Khối áp dụng</label>
                  <select className="select" value={simGroup} onChange={(e) => setSimGroup(e.target.value as RuleGroup)}>
                    <option value="office">Văn phòng (dung sai 15p / quota 3)</option>
                    <option value="factory">Xưởng SX (dung sai 10p / quota 2)</option>
                    <option value="site">Công trình (dung sai 20p / quota 3)</option>
                  </select>
                </div>
                <div className="field">
                  <label>Loại sự cố</label>
                  <select className="select" value={simType} onChange={(e) => setSimType(e.target.value as RuleType)}>
                    <option value="late">Đi trễ</option>
                    <option value="early">Về sớm</option>
                    <option value="missing_punch">Quên chấm công</option>
                  </select>
                </div>
              </div>

              <div className="field" style={{ opacity: simType === 'missing_punch' ? 0.45 : 1 }}>
                <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Số phút vi phạm (1 – 180 phút)</span>
                  <strong className="mono" style={{ color: '#4f46e5' }}>{simMins} phút</strong>
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input
                    type="range"
                    min={1}
                    max={180}
                    disabled={simType === 'missing_punch'}
                    value={simMins}
                    onChange={(e) => setSimMins(Number(e.target.value))}
                    style={{ flex: 1, accentColor: '#4f46e5' }}
                  />
                  <input
                    className="input mono"
                    type="number"
                    min={1}
                    max={180}
                    disabled={simType === 'missing_punch'}
                    style={{ width: 72 }}
                    value={simMins}
                    onChange={(e) => setSimMins(Math.max(1, Math.min(180, Number(e.target.value) || 1)))}
                  />
                </div>
              </div>

              <div className="field">
                <label>Số lần vi phạm cùng loại trong tháng</label>
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={30}
                  value={simMonthlyCount}
                  onChange={(e) => setSimMonthlyCount(Math.max(1, Number(e.target.value) || 1))}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', padding: '10px 12px', borderRadius: 9, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                <input
                  type="checkbox"
                  checked={simHasLeave}
                  onChange={(e) => setSimHasLeave(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: '#4f46e5' }}
                />
                <span>Có đơn xin phép / xác nhận được Quản đốc hoặc Trưởng phòng duyệt</span>
              </label>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title" style={{ margin: 0, fontSize: 15 }}>
                Kết quả tính phạt &amp; trừ công
              </h3>
              <span className={`badge badge-${simResult.statusType}`}>{simResult.statusLabel}</span>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                <div style={{ padding: 12, borderRadius: 10, background: '#eef2ff', border: '1px solid #c7d2fe' }}>
                  <div style={{ fontSize: 11, color: '#3730a3', fontWeight: 600 }}>Mã quy tắc khớp</div>
                  <div className="mono" style={{ fontSize: 16, fontWeight: 800, color: '#312e81', marginTop: 4 }}>
                    {simResult.matchedCode}
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: '#fee2e2', border: '1px solid #fecaca' }}>
                  <div style={{ fontSize: 11, color: '#991b1b', fontWeight: 600 }}>Ngày công bị trừ</div>
                  <div className="mono" style={{ fontSize: 17, fontWeight: 800, color: '#7f1d1d', marginTop: 4 }}>
                    {simResult.deductDay} công
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: '#fef3c7', border: '1px solid #fde68a' }}>
                  <div style={{ fontSize: 11, color: '#92400e', fontWeight: 600 }}>Tiền phạt vi phạm</div>
                  <div className="mono" style={{ fontSize: 17, fontWeight: 800, color: '#78350f', marginTop: 4 }}>
                    {simResult.fineVnd.toLocaleString('vi-VN')} đ
                  </div>
                </div>
              </div>

              <table className="erp-table">
                <tbody>
                  <tr>
                    <td style={{ fontWeight: 600 }}>1. Kiểm tra Quota tháng</td>
                    <td style={{ textAlign: 'right' }}>{simResult.quotaDiag}</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>2. Đối chiếu Bậc thang</td>
                    <td style={{ textAlign: 'right' }}>{simResult.tierDiag}</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>3. Kết luận áp dụng bảng lương</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: '#4f46e5' }}>{simResult.payrollDiag}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. RIGHT DETAIL DRAWER */}
      {drawerOpen && selectedRule && (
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
                    {selectedRule.code}
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 999, background: RULE_TYPE_META[selectedRule.type].bg, color: RULE_TYPE_META[selectedRule.type].color }}>
                    {RULE_TYPE_META[selectedRule.type].label}
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>{selectedRule.name}</h3>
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
                  <td style={{ color: 'var(--text-secondary)' }}>Khoảng thời gian áp dụng</td>
                  <td className="mono" style={{ fontWeight: 700, textAlign: 'right' }}>{fmtMinsRange(selectedRule)}</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Khối áp dụng</td>
                  <td style={{ fontWeight: 600, textAlign: 'right' }}>{RULE_GROUP_META[selectedRule.group].label}</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Hình thức xử lý</td>
                  <td style={{ fontWeight: 700, textAlign: 'right', color: ACTION_TYPE_META[selectedRule.actionType].color }}>
                    {fmtActionVal(selectedRule)}
                  </td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Quota miễn / tháng</td>
                  <td className="mono" style={{ fontWeight: 700, textAlign: 'right' }}>
                    {selectedRule.monthlyFreeQuota > 0 ? `${selectedRule.monthlyFreeQuota} lần` : 'Không miễn'}
                  </td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Trạng thái</td>
                  <td style={{ textAlign: 'right' }}>
                    <span className={`badge ${selectedRule.isActive ? 'badge-success' : 'badge-warning'}`}>
                      {selectedRule.isActive ? 'Đang áp dụng' : 'Tạm ngưng'}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Ghi chú &amp; Điều kiện miễn trừ
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.5, color: '#334155', background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #f1f5f9' }}>
                {selectedRule.note || '—'}
              </div>
            </div>

            <div style={{ padding: 12, borderRadius: 10, background: '#eef2ff', border: '1px solid #c7d2fe', fontSize: 12.5, color: '#3730a3', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <Database size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Liên kết bảng `attendance_logs` (NocoBase):</strong> Quy tắc <code>{selectedRule.code}</code> được tự động đối chiếu khi chốt công hàng ngày từ dữ liệu quét máy chấm công.
              </div>
            </div>
          </div>

          <div style={{ padding: 14, borderTop: '1px solid var(--border-color)', background: '#f8fafc', display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => openEditModal(selectedRule)}>
              <Edit3 size={13} /> Chỉnh sửa
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              onClick={() => {
                setSimGroup(selectedRule.group === 'all' ? 'office' : selectedRule.group);
                setSimType(selectedRule.type);
                setSimMins(selectedRule.minMins > 0 ? Math.min(180, selectedRule.minMins + 5) : 20);
                setViewMode('simulator');
                setDrawerOpen(false);
              }}
            >
              <Calculator size={13} /> Thử tính phạt
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca' }}
              onClick={() => setDeleteTarget(selectedRule)}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      )}

      {/* 6. MODAL THÊM / SỬA QUY ĐỊNH */}
      {editModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 90, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 550, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {editModal.mode === 'create' ? 'Thêm Quy định đi trễ / về sớm' : `Chỉnh sửa: ${editModal.code}`}
              </h3>
              <button type="button" onClick={() => setEditModal(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
                <div className="field">
                  <label>Mã quy định *</label>
                  <input className="input mono" value={editModal.code} onChange={(e) => setEditModal({ ...editModal, code: e.target.value.toUpperCase() })} required placeholder="VD: LT-05" />
                </div>
                <div className="field">
                  <label>Tên quy định *</label>
                  <input className="input" value={editModal.name} onChange={(e) => setEditModal({ ...editModal, name: e.target.value })} required />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Loại vi phạm</label>
                  <select className="select" value={editModal.type} onChange={(e) => setEditModal({ ...editModal, type: e.target.value as RuleType })}>
                    <option value="late">Đi trễ</option>
                    <option value="early">Về sớm</option>
                    <option value="missing_punch">Quên chấm công</option>
                  </select>
                </div>
                <div className="field">
                  <label>Khối áp dụng</label>
                  <select className="select" value={editModal.group} onChange={(e) => setEditModal({ ...editModal, group: e.target.value as RuleGroup })}>
                    <option value="all">Toàn công ty</option>
                    <option value="office">Văn phòng</option>
                    <option value="factory">Xưởng SX</option>
                    <option value="site">Công trình</option>
                  </select>
                </div>
                <div className="field">
                  <label>Từ (phút)</label>
                  <input className="input" type="number" min={0} value={editModal.minMins} onChange={(e) => setEditModal({ ...editModal, minMins: Number(e.target.value) })} />
                </div>
                <div className="field">
                  <label>Đến (phút)</label>
                  <input className="input" type="number" min={0} value={editModal.maxMins} onChange={(e) => setEditModal({ ...editModal, maxMins: Number(e.target.value) })} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Hình thức xử lý</label>
                  <select className="select" value={editModal.actionType} onChange={(e) => setEditModal({ ...editModal, actionType: e.target.value as RuleActionType })}>
                    <option value="exempt">Miễn phạt</option>
                    <option value="fine">Phạt tiền (VNĐ)</option>
                    <option value="deduct_day">Trừ ngày công</option>
                  </select>
                </div>
                <div className="field">
                  <label>Giá trị xử lý</label>
                  <input className="input" type="number" step={0.5} min={0} value={editModal.actionVal} onChange={(e) => setEditModal({ ...editModal, actionVal: Number(e.target.value) })} />
                </div>
                <div className="field">
                  <label>Miễn / tháng (lần)</label>
                  <input className="input" type="number" min={0} value={editModal.monthlyFreeQuota} onChange={(e) => setEditModal({ ...editModal, monthlyFreeQuota: Number(e.target.value) })} />
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                <input type="checkbox" checked={editModal.isActive} onChange={(e) => setEditModal({ ...editModal, isActive: e.target.checked })} />
                <span>Kích hoạt quy định này</span>
              </label>

              <div className="field">
                <label>Quy định chi tiết &amp; Điều kiện miễn trừ</label>
                <textarea className="input" rows={3} style={{ height: 'auto', padding: 10 }} value={editModal.note} onChange={(e) => setEditModal({ ...editModal, note: e.target.value })} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Đang lưu...' : 'Lưu quy định'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XÓA */}
      {deleteTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 95, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 420, padding: 22, boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Xác nhận xóa quy định</h3>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 18px' }}>
              Bạn chắc chắn muốn xóa quy định <strong>{deleteTarget.code}</strong> ({deleteTarget.name})?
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

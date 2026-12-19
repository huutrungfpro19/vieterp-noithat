'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calculator,
  Check,
  Copy,
  DollarSign,
  Edit3,
  Eye,
  EyeOff,
  Minus,
  Plus,
  RotateCcw,
  Table2,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import type { HrSpecData } from './HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import { TRACK_META, type PositionTrack } from '@/lib/positionApiService';
import {
  computeStepSalary,
  CORP_INS_RATE,
  EMP_INS_RATE,
  salaryScaleApiService,
  STANDARD_WORK_DAYS,
  type SalaryScaleRecord,
} from '@/lib/salaryScaleApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

const STEP_LABELS = ['Bậc 1', 'Bậc 2', 'Bậc 3 (Chuẩn)', 'Bậc 4', 'Bậc 5 (Kịch)'];

function fmtMoney(valMillions: number, unit: 'month' | 'day', hidden: boolean): string {
  if (hidden) return '•••';
  if (unit === 'month') {
    return `${valMillions.toFixed(1)} Tr`;
  }
  const perDayK = Math.round((valMillions * 1000) / STANDARD_WORK_DAYS);
  return `${perDayK.toLocaleString('vi-VN')}k`;
}

function fmtVndMillions(valMillions: number, hidden: boolean): string {
  if (hidden) return '•••';
  const vnd = Math.round(valMillions * 1_000_000);
  return `${vnd.toLocaleString('vi-VN')} đ`;
}

export default function SalaryScalesMasterModule({ specData, onSuiteAction }: Props) {
  const scales = useMemo(() => salaryScaleApiService.list(specData), [specData]);
  const scaleMap = useMemo(() => new Map(scales.map((s) => [s.id, s])), [scales]);

  // Toolbar State
  const [viewMode, setViewMode] = useState<'matrix' | 'simulator'>('matrix');
  const [trackFilter, setTrackFilter] = useState<'all' | PositionTrack>('all');
  const [unitMode, setUnitMode] = useState<'month' | 'day'>('month');
  const [hideNumbers, setHideNumbers] = useState(false);
  const [inflationPct, setInflationPct] = useState(0); // -5% / +5% quick simulator

  // Drawer & Modals
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [editModal, setEditModal] = useState<{
    mode: 'create' | 'edit';
    scaleId?: string;
    code: string;
    track: PositionTrack;
    name: string;
    base1: number;
    stepPct: number;
    allowance: number;
    insBase: number;
    kpiPct: number;
    allowNote: string;
    positionsText: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<SalaryScaleRecord | null>(null);

  // Simulator State
  const [simScaleId, setSimScaleId] = useState<string>('');
  const [simStepIdx, setSimStepIdx] = useState<number>(2); // Default Bậc 3 (Chuẩn)
  const [simWorkDays, setSimWorkDays] = useState<number>(26);
  const [simOt150, setSimOt150] = useState<number>(0);
  const [simOt200, setSimOt200] = useState<number>(0);
  const [simKpiAchieved, setSimKpiAchieved] = useState<number>(100);

  useEffect(() => {
    if (!simScaleId && scales.length > 0) {
      setSimScaleId(scales[0].id);
    }
  }, [scales, simScaleId]);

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

  const inflationFactor = 1 + inflationPct / 100;

  // Filtered scales
  const filteredScales = useMemo(() => {
    if (trackFilter === 'all') return scales;
    return scales.filter((s) => s.track === trackFilter);
  }, [scales, trackFilter]);

  // KPIs
  const kpi = useMemo(() => {
    if (scales.length === 0) {
      return { count: 0, minB1: 0, maxB5: 0 };
    }
    const minB1 = Math.min(...scales.map((s) => computeStepSalary(s.base1, s.stepPct, 0, inflationFactor)));
    const maxB5 = Math.max(...scales.map((s) => computeStepSalary(s.base1, s.stepPct, 4, inflationFactor)));
    return { count: scales.length, minB1, maxB5 };
  }, [scales, inflationFactor]);

  // Simulator Calculation
  const simCalc = useMemo(() => {
    const sc = scaleMap.get(simScaleId) ?? scales[0];
    if (!sc) return null;
    const stepSalary = computeStepSalary(sc.base1, sc.stepPct, simStepIdx, inflationFactor);
    const dayRate = stepSalary / STANDARD_WORK_DAYS;
    const p1 = dayRate * simWorkDays;
    const allowance = sc.allowance * inflationFactor;
    const p2 = stepSalary * (sc.kpiPct / 100) * (simKpiAchieved / 100);
    const otPay = (simOt150 * 1.5 + simOt200 * 2.0) * (dayRate / 8);
    const gross = p1 + allowance + p2 + otPay;
    const empIns = sc.insBase * EMP_INS_RATE;
    const corpIns = sc.insBase * CORP_INS_RATE;
    const netBeforePit = gross - empIns;
    const totalCorpCost = gross + corpIns;

    return {
      sc,
      stepSalary,
      dayRate,
      p1,
      allowance,
      p2,
      otPay,
      gross,
      empIns,
      corpIns,
      netBeforePit,
      totalCorpCost,
    };
  }, [scaleMap, scales, simScaleId, simStepIdx, simWorkDays, simOt150, simOt200, simKpiAchieved, inflationFactor]);

  const [posPickerOpen, setPosPickerOpen] = useState(false);

  const openCreateModal = () => {
    setPosPickerOpen(false);
    setEditModal({
      mode: 'create',
      code: '',
      track: 'P',
      name: '',
      base1: 12,
      stepPct: 10,
      allowance: 1.5,
      insBase: 6.5,
      kpiPct: 20,
      allowNote: 'Phụ cấp ăn trưa & gửi xe',
      positionsText: '',
    });
  };

  const openEditModal = (sc: SalaryScaleRecord) => {
    setPosPickerOpen(false);
    setEditModal({
      mode: 'edit',
      scaleId: sc.id,
      code: sc.code,
      track: sc.track,
      name: sc.name,
      base1: sc.base1,
      stepPct: sc.stepPct,
      allowance: sc.allowance,
      insBase: sc.insBase,
      kpiPct: sc.kpiPct,
      allowNote: sc.allowNote,
      positionsText: sc.positions.join(', '),
    });
  };

  const handleSaveScale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    setBusy(true);
    try {
      const positions = editModal.positionsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (editModal.mode === 'create') {
        await salaryScaleApiService.create(
          {
            code: editModal.code,
            track: editModal.track,
            name: editModal.name,
            base1: editModal.base1,
            stepPct: editModal.stepPct,
            allowance: editModal.allowance,
            allowNote: editModal.allowNote,
            insBase: editModal.insBase,
            kpiPct: editModal.kpiPct,
            positions,
          },
          onSuiteAction,
        );
        showToast(`Đã thêm ngạch lương ${editModal.code} thành công.`, 'success');
      } else if (editModal.scaleId) {
        await salaryScaleApiService.update(
          editModal.scaleId,
          {
            code: editModal.code,
            track: editModal.track,
            name: editModal.name,
            base1: editModal.base1,
            stepPct: editModal.stepPct,
            allowance: editModal.allowance,
            allowNote: editModal.allowNote,
            insBase: editModal.insBase,
            kpiPct: editModal.kpiPct,
            positions,
          },
          onSuiteAction,
        );
        showToast(`Đã cập nhật ngạch lương ${editModal.code}.`, 'success');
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
      await salaryScaleApiService.destroy(deleteTarget.id, deleteTarget.code, onSuiteAction);
      if (selectedId === deleteTarget.id) {
        setSelectedId(null);
        setDrawerOpen(false);
      }
      showToast(`Đã xóa ngạch lương ${deleteTarget.code}.`, 'success');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(scales, null, 2));
      showToast('Đã copy JSON bảng salary_scales!', 'success');
    } catch {
      showToast('Không thể truy cập clipboard.', 'error');
    }
  };

  const selectedScale = selectedId ? scaleMap.get(selectedId) ?? null : null;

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
              <DollarSign size={19} />
            </div>
            <div>
              <h2 className="panel-title" style={{ margin: 0, fontSize: 14.5 }}>
                6.4 Danh mục Thang bảng lương
              </h2>
              <div style={{ display: 'flex', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1, flexWrap: 'wrap' }}>
                <span>
                  Ngạch lương chuẩn: <strong>{scales.length}</strong>
                </span>
                <span>•</span>
                <span>5 bậc / ngạch (B1 → B5)</span>
                <span>•</span>
                <span>Công chuẩn: {STANDARD_WORK_DAYS} ngày/tháng</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <select
              className="select"
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 115, padding: '0 8px' }}
              value={trackFilter}
              onChange={(e) => setTrackFilter(e.target.value as 'all' | PositionTrack)}
            >
              <option value="all">Ngạch: Tất cả (M/P/T)</option>
              <option value="M">M — Quản lý</option>
              <option value="P">P — Chuyên môn / VP</option>
              <option value="T">T — Kỹ thuật / Xưởng</option>
            </select>

            {/* Unit Toggle: Tháng <-> Ngày công */}
            <button
              type="button"
              onClick={() => setUnitMode((u) => (u === 'month' ? 'day' : 'month'))}
              className="btn btn-secondary btn-sm"
              style={{ height: 30, fontWeight: 600 }}
            >
              Đơn vị: {unitMode === 'month' ? 'Theo Tháng (Tr)' : 'Theo Ngày công (k)'}
            </button>

            {/* Security Toggle */}
            <button
              type="button"
              onClick={() => setHideNumbers((v) => !v)}
              className="btn btn-sm"
              style={{
                height: 30,
                background: hideNumbers ? '#fef3c7' : '#f1f5f9',
                color: hideNumbers ? '#92400e' : '#334155',
                border: hideNumbers ? '1px solid #fde68a' : '1px solid var(--border-color)',
                fontWeight: 600,
              }}
            >
              {hideNumbers ? <EyeOff size={14} /> : <Eye size={14} />}
              {hideNumbers ? 'Đang ẩn' : 'Hiện số'}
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
                <Table2 size={13} /> Bảng thang – bậc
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
                <Calculator size={13} /> Tính lương &amp; Offer
              </button>
            </div>

            <button type="button" className="btn btn-primary btn-sm" style={{ height: 30 }} onClick={openCreateModal}>
              <Plus size={14} /> Thêm ngạch lương
            </button>
          </div>
        </div>
      </div>

      {/* B. THANH 4 Ô KPI TỔNG QUAN */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Số ngạch lương áp dụng</div>
          <div className="kpi-value">{kpi.count} ngạch</div>
          <div className="kpi-sub">5 bậc (B1 → B5) • Liên kết ngạch M / P / T</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Biên độ toàn công ty</div>
          <div className="kpi-value" style={{ fontSize: 19, color: hideNumbers ? '#94a3b8' : '#4f46e5' }}>
            {hideNumbers
              ? 'Đã ẩn'
              : `${fmtMoney(kpi.minB1, unitMode, false)} → ${fmtMoney(kpi.maxB5, unitMode, false)}`}
          </div>
          <div className="kpi-sub">Từ Bậc 1 thấp nhất đến Bậc 5 cao nhất</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Định mức công chuẩn / BHXH</div>
          <div className="kpi-value" style={{ fontSize: 20 }}>{STANDARD_WORK_DAYS} công / tháng</div>
          <div className="kpi-sub">NLĐ 10.5% • Doanh nghiệp 21.5%</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Điều chỉnh trượt giá nhanh</span>
            {inflationPct !== 0 && (
              <button
                type="button"
                onClick={() => setInflationPct(0)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#4f46e5', fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}
              >
                <RotateCcw size={11} /> Reset
              </button>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setInflationPct((p) => p - 5)}
            >
              <Minus size={13} /> 5%
            </button>
            <span
              className="mono"
              style={{
                fontSize: 18,
                fontWeight: 800,
                minWidth: 58,
                textAlign: 'center',
                color: inflationPct > 0 ? '#059669' : inflationPct < 0 ? '#dc2626' : '#0f172a',
              }}
            >
              {inflationPct > 0 ? `+${inflationPct}%` : `${inflationPct}%`}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setInflationPct((p) => p + 5)}
            >
              <Plus size={13} /> 5%
            </button>
          </div>
          <div className="kpi-sub">Mô phỏng mặt bằng lương realtime</div>
        </div>
      </div>

      {/* C. CHẾ ĐỘ BẢNG THANG – BẬC (SCALE MATRIX VIEW) */}
      {viewMode === 'matrix' && (
        <div className="panel">
          <div className="panel-header">
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Hiển thị <strong>{filteredScales.length}</strong> ngạch lương (bấm vào dòng để xem bảng chi tiết Tháng &amp; Ngày công)
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
              <Copy size={13} /> Copy JSON (NocoBase)
            </button>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã ngạch</th>
                  <th>Nhóm chức vụ áp dụng</th>
                  <th>Bậc 1</th>
                  <th>Bậc 2</th>
                  <th style={{ background: '#eef2ff', color: '#3730a3' }}>Bậc 3 (Chuẩn)</th>
                  <th>Bậc 4</th>
                  <th>Bậc 5 (Kịch)</th>
                  <th>Phụ cấp</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredScales.map((sc) => {
                  const tm = TRACK_META[sc.track];
                  return (
                    <tr
                      key={sc.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        setSelectedId(sc.id);
                        setDrawerOpen(true);
                      }}
                    >
                      <td>
                        <span
                          className="mono"
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            padding: '4px 10px',
                            borderRadius: 999,
                            background: tm.bg,
                            color: tm.color,
                            border: `1px solid ${tm.border}`,
                          }}
                        >
                          {sc.code}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{sc.name}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                          Bước nhảy +{sc.stepPct}% • KPI {sc.kpiPct}% • Nền BHXH {hideNumbers ? '•••' : `${sc.insBase} Tr`}
                        </div>
                      </td>
                      {[0, 1, 2, 3, 4].map((idx) => {
                        const val = computeStepSalary(sc.base1, sc.stepPct, idx, inflationFactor);
                        const isStd = idx === 2;
                        return (
                          <td
                            key={idx}
                            className="mono"
                            style={{
                              fontWeight: isStd ? 800 : 600,
                              background: isStd ? '#f5f3ff' : undefined,
                              color: hideNumbers ? '#94a3b8' : isStd ? '#4f46e5' : '#0f172a',
                            }}
                          >
                            {fmtMoney(val, unitMode, hideNumbers)}
                          </td>
                        );
                      })}
                      <td className="mono" style={{ fontWeight: 700, color: hideNumbers ? '#94a3b8' : '#059669' }}>
                        {fmtMoney(sc.allowance * inflationFactor, unitMode, hideNumbers)}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            openEditModal(sc);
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

      {/* D. CHẾ ĐỘ TÍNH LƯƠNG & OFFER (SIMULATOR VIEW) */}
      {viewMode === 'simulator' && simCalc && (
        <div className="grid-2" style={{ alignItems: 'start', gap: 16 }}>
          {/* Cột trái: Thông số đầu vào */}
          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title" style={{ margin: 0, fontSize: 15 }}>
                Thông số tính lương &amp; Offer
              </h3>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label>Ngạch lương áp dụng</label>
                <select
                  className="select"
                  value={simCalc.sc.id}
                  onChange={(e) => setSimScaleId(e.target.value)}
                >
                  {scales.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Bậc lương (B1 → B5)</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                  {STEP_LABELS.map((lbl, idx) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setSimStepIdx(idx)}
                      style={{
                        padding: '7px 4px',
                        borderRadius: 8,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: simStepIdx === idx ? '2px solid #4f46e5' : '1px solid var(--border-color)',
                        background: simStepIdx === idx ? '#eef2ff' : '#ffffff',
                        color: simStepIdx === idx ? '#3730a3' : '#475569',
                      }}
                    >
                      B{idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Ngày công thực tế</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={31}
                    step={0.5}
                    value={simWorkDays}
                    onChange={(e) => setSimWorkDays(Number(e.target.value))}
                  />
                </div>
                <div className="field">
                  <label>OT ngày thường (150%)</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    step={1}
                    value={simOt150}
                    onChange={(e) => setSimOt150(Number(e.target.value))}
                  />
                </div>
                <div className="field">
                  <label>OT Chủ nhật (200%)</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    step={1}
                    value={simOt200}
                    onChange={(e) => setSimOt200(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="field">
                <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>% Hoàn thành KPI</span>
                  <strong style={{ color: '#4f46e5' }}>{simKpiAchieved}%</strong>
                </label>
                <input
                  type="range"
                  min={0}
                  max={150}
                  step={5}
                  value={simKpiAchieved}
                  onChange={(e) => setSimKpiAchieved(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#4f46e5' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
                  <span>0%</span>
                  <span>100% (Đạt chuẩn)</span>
                  <span>150% (Vượt mức)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Cột phải: Bảng tính chi tiết realtime */}
          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title" style={{ margin: 0, fontSize: 15 }}>
                Bảng tính thu nhập &amp; Chi phí dự kiến
              </h3>
              <span className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: '#4f46e5' }}>
                Đơn giá ngày: {hideNumbers ? '•••' : `${Math.round(simCalc.dayRate * 1000).toLocaleString('vi-VN')}k / ngày`}
              </span>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* 3 Thẻ tổng nổi bật */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                <div style={{ padding: 12, borderRadius: 10, background: '#eef2ff', border: '1px solid #c7d2fe' }}>
                  <div style={{ fontSize: 11, color: '#3730a3', fontWeight: 600 }}>Tổng thu nhập (Gross)</div>
                  <div className="mono" style={{ fontSize: 16, fontWeight: 800, color: '#312e81', marginTop: 4 }}>
                    {fmtVndMillions(simCalc.gross, hideNumbers)}
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0' }}>
                  <div style={{ fontSize: 11, color: '#065f46', fontWeight: 600 }}>Thực lãnh (Trước TNCN)</div>
                  <div className="mono" style={{ fontSize: 16, fontWeight: 800, color: '#064e3b', marginTop: 4 }}>
                    {fmtVndMillions(simCalc.netBeforePit, hideNumbers)}
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: '#fef3c7', border: '1px solid #fde68a' }}>
                  <div style={{ fontSize: 11, color: '#92400e', fontWeight: 600 }}>Tổng chi phí DN</div>
                  <div className="mono" style={{ fontSize: 16, fontWeight: 800, color: '#78350f', marginTop: 4 }}>
                    {fmtVndMillions(simCalc.totalCorpCost, hideNumbers)}
                  </div>
                </div>
              </div>

              {/* Bảng kê 6 dòng */}
              <div className="table-wrap">
                <table className="erp-table">
                  <tbody>
                    <tr>
                      <td>1. Lương chính theo ngày công (P1 = {simWorkDays} công)</td>
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                        {fmtVndMillions(simCalc.p1, hideNumbers)}
                      </td>
                    </tr>
                    <tr>
                      <td>2. Phụ cấp chuẩn theo ngạch ({simCalc.sc.code})</td>
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                        {fmtVndMillions(simCalc.allowance, hideNumbers)}
                      </td>
                    </tr>
                    <tr>
                      <td>3. Thưởng KPI / Hiệu suất ({simCalc.sc.kpiPct}% × {simKpiAchieved}%)</td>
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 700, color: '#059669' }}>
                        +{fmtVndMillions(simCalc.p2, hideNumbers)}
                      </td>
                    </tr>
                    <tr>
                      <td>4. Tiền tăng ca OT ({simOt150}h × 1.5 + {simOt200}h × 2.0)</td>
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 700, color: '#4f46e5' }}>
                        +{fmtVndMillions(simCalc.otPay, hideNumbers)}
                      </td>
                    </tr>
                    <tr>
                      <td>5. Khấu trừ BHXH, BHYT, BHTN — NLĐ đóng (-10.5% × {hideNumbers ? '•••' : `${simCalc.sc.insBase}Tr`})</td>
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 700, color: '#dc2626' }}>
                        -{fmtVndMillions(simCalc.empIns, hideNumbers)}
                      </td>
                    </tr>
                    <tr>
                      <td>6. BHXH, BHYT, BHTN — Doanh nghiệp đóng thêm (+21.5%)</td>
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 700, color: '#b45309' }}>
                        +{fmtVndMillions(simCalc.corpIns, hideNumbers)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SIDE DRAWER CHI TIẾT NGẠCH LƯƠNG */}
      {drawerOpen && selectedScale && (
        <div
          style={{
            position: 'fixed',
            top: 54,
            right: 0,
            bottom: 0,
            width: 430,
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
                      fontSize: 12,
                      fontWeight: 800,
                      padding: '2px 9px',
                      borderRadius: 999,
                      background: TRACK_META[selectedScale.track].bg,
                      color: TRACK_META[selectedScale.track].color,
                    }}
                  >
                    {selectedScale.code}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {TRACK_META[selectedScale.track].label}
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>{selectedScale.name}</h3>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>
          </div>

          <div style={{ padding: 18, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Bảng chi tiết 5 bậc: Tháng & Ngày công */}
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
                Chi tiết 5 bậc lương (Bước nhảy +{selectedScale.stepPct}%)
              </div>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Bậc</th>
                    <th>Lương Tháng</th>
                    <th>Đơn giá Ngày công</th>
                  </tr>
                </thead>
                <tbody>
                  {STEP_LABELS.map((lbl, idx) => {
                    const mVal = computeStepSalary(selectedScale.base1, selectedScale.stepPct, idx, inflationFactor);
                    return (
                      <tr key={lbl} style={{ background: idx === 2 ? '#f5f3ff' : undefined }}>
                        <td style={{ fontWeight: idx === 2 ? 700 : 500 }}>{lbl}</td>
                        <td className="mono" style={{ fontWeight: 700 }}>{fmtMoney(mVal, 'month', hideNumbers)}</td>
                        <td className="mono" style={{ fontWeight: 700, color: '#059669' }}>{fmtMoney(mVal, 'day', hideNumbers)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Box Phụ cấp, BHXH, KPI */}
            <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Phụ cấp chuẩn:</span>
                <strong className="mono">{fmtMoney(selectedScale.allowance * inflationFactor, 'month', hideNumbers)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Nền đóng BHXH:</span>
                <strong className="mono">{hideNumbers ? '•••' : `${selectedScale.insBase} Tr`}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Thưởng KPI mục tiêu:</span>
                <strong className="mono" style={{ color: '#4f46e5' }}>{selectedScale.kpiPct}%</strong>
              </div>
              <div style={{ fontSize: 12.5, color: '#334155', borderTop: '1px dashed #cbd5e1', paddingTop: 6 }}>
                <strong>Khoản phụ cấp:</strong> {selectedScale.allowNote || '—'}
              </div>
            </div>

            {/* Chức vụ đang áp dụng */}
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Chức vụ đang áp dụng ngạch {selectedScale.code}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selectedScale.positions.length > 0 ? (
                  selectedScale.positions.map((pos) => (
                    <span
                      key={pos}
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
                      {pos}
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Chưa gắn chức vụ cụ thể.</span>
                )}
              </div>
            </div>
          </div>

          {/* Drawer Footer */}
          <div style={{ padding: 14, borderTop: '1px solid var(--border-color)', background: '#f8fafc', display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => openEditModal(selectedScale)}>
              <Edit3 size={13} /> Chỉnh sửa ngạch
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              onClick={() => {
                setSimScaleId(selectedScale.id);
                setViewMode('simulator');
                setDrawerOpen(false);
              }}
            >
              <Calculator size={13} /> Tính Offer
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca' }}
              onClick={() => setDeleteTarget(selectedScale)}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      )}

      {/* MODAL THÊM / SỬA NGẠCH LƯƠNG */}
      {editModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 90, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {editModal.mode === 'create' ? 'Thêm Ngạch lương mới' : `Chỉnh sửa ngạch ${editModal.code}`}
              </h3>
              <button type="button" onClick={() => setEditModal(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveScale} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr', gap: 10 }}>
                <div className="field">
                  <label>Mã ngạch *</label>
                  <input
                    className="input mono"
                    value={editModal.code}
                    onChange={(e) => setEditModal({ ...editModal, code: e.target.value.toUpperCase() })}
                    required
                    placeholder="VD: P5"
                  />
                </div>
                <div className="field">
                  <label>Ngạch (Track)</label>
                  <select
                    className="select"
                    value={editModal.track}
                    onChange={(e) => setEditModal({ ...editModal, track: e.target.value as PositionTrack })}
                  >
                    <option value="M">M — Quản lý</option>
                    <option value="P">P — Chuyên môn/VP</option>
                    <option value="T">T — Kỹ thuật/Xưởng</option>
                  </select>
                </div>
                <div className="field">
                  <label>% Bước nhảy / bậc</label>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    max={50}
                    step={0.5}
                    value={editModal.stepPct}
                    onChange={(e) => setEditModal({ ...editModal, stepPct: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="field">
                <label>Tên nhóm chức vụ áp dụng *</label>
                <input
                  className="input"
                  value={editModal.name}
                  onChange={(e) => setEditModal({ ...editModal, name: e.target.value })}
                  required
                  placeholder="VD: Chuyên viên Thiết kế & Kỹ thuật"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                <div className="field">
                  <label>Bậc 1 (Tr)</label>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    step={0.5}
                    value={editModal.base1}
                    onChange={(e) => setEditModal({ ...editModal, base1: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Phụ cấp (Tr)</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    step={0.1}
                    value={editModal.allowance}
                    onChange={(e) => setEditModal({ ...editModal, allowance: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Nền BHXH (Tr)</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    step={0.5}
                    value={editModal.insBase}
                    onChange={(e) => setEditModal({ ...editModal, insBase: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>% KPI mục tiêu</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={100}
                    value={editModal.kpiPct}
                    onChange={(e) => setEditModal({ ...editModal, kpiPct: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="field">
                <label>Chi tiết khoản phụ cấp</label>
                <input
                  className="input"
                  value={editModal.allowNote}
                  onChange={(e) => setEditModal({ ...editModal, allowNote: e.target.value })}
                  placeholder="VD: Ăn trưa, xăng xe, độc hại xưởng..."
                />
              </div>

              <div className="field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label style={{ margin: 0 }}>Chức vụ áp dụng (Danh mục chức vụ)</label>
                  <button
                    type="button"
                    onClick={() => setPosPickerOpen((v) => !v)}
                    style={{
                      height: 24,
                      padding: '0 9px',
                      borderRadius: 6,
                      border: '1px solid #BFDBFE',
                      background: posPickerOpen ? '#2563EB' : '#EFF6FF',
                      color: posPickerOpen ? '#FFFFFF' : '#1D4ED8',
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {posPickerOpen ? 'Đóng danh sách' : `+ Chọn từ danh mục chức vụ (${specData.positions.length})`}
                  </button>
                </div>
                {posPickerOpen && (
                  <div
                    style={{
                      marginBottom: 8,
                      maxHeight: 190,
                      overflowY: 'auto',
                      borderRadius: 10,
                      border: '1px solid #CBD5E1',
                      background: '#FFFFFF',
                      boxShadow: '0 8px 20px rgba(15,23,42,0.1)',
                    }}
                  >
                    {specData.positions
                      .filter((p) => p.status !== 'inactive')
                      .map((p) => {
                        const selectedList = editModal.positionsText
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean);
                        const isSelected = selectedList.includes(p.position_name);
                        return (
                          <button
                            key={p.position_id}
                            type="button"
                            onClick={() => {
                              const nextList = isSelected
                                ? selectedList.filter((name) => name !== p.position_name)
                                : [...selectedList, p.position_name];
                              setEditModal({ ...editModal, positionsText: nextList.join(', ') });
                            }}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '7px 11px',
                              border: 'none',
                              borderBottom: '1px solid #F1F5F9',
                              background: isSelected ? '#EFF6FF' : '#FFFFFF',
                              cursor: 'pointer',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                              fontSize: 12.5,
                            }}
                          >
                            <span style={{ fontWeight: 600, color: isSelected ? '#1D4ED8' : '#0F172A' }}>
                              {isSelected ? '✓ ' : '+ '}
                              {p.position_name}
                            </span>
                            <span className="mono" style={{ fontSize: 11, color: '#64748B' }}>
                              {p.code || p.position_id} {p.track ? `• ${p.track}` : ''}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                )}
                <input
                  className="input"
                  value={editModal.positionsText}
                  onChange={(e) => setEditModal({ ...editModal, positionsText: e.target.value })}
                  placeholder="Chọn từ danh mục chức vụ phía trên hoặc nhập cách nhau bởi dấu phẩy..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Đang lưu...' : 'Lưu ngạch lương'}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <AlertTriangle size={20} color="#dc2626" />
              <h3 style={{ margin: 0, fontSize: 16 }}>Xác nhận xóa ngạch lương</h3>
            </div>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 18px' }}>
              Bạn chắc chắn muốn xóa ngạch lương <strong>{deleteTarget.code}</strong> ({deleteTarget.name})?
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

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Clock,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  calculateDeductByTiers,
  DEFAULT_LATE_EARLY_TIERS_2026,
  LateEarlyRuleApiService,
  type LateEarlyRuleRecord,
  type LateEarlyTier,
} from '@/lib/lateEarlyRuleApiService';

interface Props {
  specData: HrSpecData | null;
  onSuiteAction?: SuiteActionFn;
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

export default function LateEarlyRulesModule({ specData, onSuiteAction }: Props) {
  const [rules, setRules] = useState<LateEarlyRuleRecord[]>(() =>
    LateEarlyRuleApiService.list(specData),
  );
  const [selectedId, setSelectedId] = useState<string>(() => rules[0]?.id || 'LER-2026');
  const [draft, setDraft] = useState<LateEarlyRuleRecord>(() => rules[0]);
  const [isNewMode, setIsNewMode] = useState(false);

  const [simLate, setSimLate] = useState(10);
  const [simEarly, setSimEarly] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    const loaded = LateEarlyRuleApiService.list(specData);
    setRules(loaded);
    const match = loaded.find((r) => r.id === selectedId) || loaded[0];
    if (match && !isNewMode) {
      setSelectedId(match.id);
      setDraft(JSON.parse(JSON.stringify(match)));
    }
  }, [specData]); // eslint-disable-line react-hooks/exhaustive-deps

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const handleSelectRule = (rule: LateEarlyRuleRecord) => {
    setIsNewMode(false);
    setSelectedId(rule.id);
    setDraft(JSON.parse(JSON.stringify(rule)));
  };

  const handleNewRule = () => {
    const nextYear = String(new Date().getFullYear() + 1);
    setIsNewMode(true);
    setDraft({
      id: `LER-${Date.now().toString().slice(-6)}`,
      code: nextYear,
      name: 'Quy định đi trễ về sớm',
      name2: '',
      effectiveFrom: `${nextYear}-01-01`,
      effectiveTo: `${nextYear}-12-31`,
      description: `Quy định đi trễ về sớm áp dụng cho năm ${nextYear}`,
      orgUnit: draft?.orgUnit || 'A01: CÔNG TY TNHH SĨ TẤN',
      isActive: true,
      tiers: JSON.parse(JSON.stringify(DEFAULT_LATE_EARLY_TIERS_2026)),
    });
  };

  const updateTier = (idx: number, patch: Partial<LateEarlyTier>) => {
    setDraft((prev) => ({
      ...prev,
      tiers: prev.tiers.map((t, i) => (i === idx ? { ...t, ...patch } : t)),
    }));
  };

  const addTierRow = () => {
    const last = draft.tiers[draft.tiers.length - 1];
    const nextFrom = last ? last.toMin + 1 : 1;
    const nextTo = nextFrom + 14;
    setDraft((prev) => ({
      ...prev,
      tiers: [
        ...prev.tiers,
        { fromMin: nextFrom, toMin: nextTo, deductMin: nextTo, note: '' },
      ],
    }));
  };

  const removeTierRow = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      tiers: prev.tiers.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.code.trim() || !draft.name.trim() || !draft.effectiveFrom) {
      showToast('Vui lòng nhập đầy đủ Mã, Tên và Áp dụng từ ngày', 'error');
      return;
    }
    const cleanTiers = [...draft.tiers]
      .sort((a, b) => a.fromMin - b.fromMin)
      .map((t) => ({
        fromMin: Math.max(0, Number(t.fromMin) || 0),
        toMin: Math.max(0, Number(t.toMin) || 0),
        deductMin: Math.max(0, Number(t.deductMin) || 0),
        note: t.note || '',
      }));

    setSubmitting(true);
    try {
      const payload = {
        code: draft.code.trim(),
        name: draft.name.trim(),
        name2: draft.name2.trim(),
        effectiveFrom: draft.effectiveFrom,
        effectiveTo: draft.effectiveTo?.trim() ? draft.effectiveTo.trim() : null,
        description: draft.description.trim(),
        orgUnit: draft.orgUnit.trim(),
        isActive: draft.isActive,
        tiers: cleanTiers,
      };
      if (isNewMode) {
        const created = await LateEarlyRuleApiService.create(payload, onSuiteAction);
        setRules((prev) => [...prev, created]);
        setSelectedId(created.id);
        setDraft(created);
        setIsNewMode(false);
        showToast(`Đã tạo quy tắc ${created.code}`);
      } else {
        await LateEarlyRuleApiService.update(draft.id, payload, onSuiteAction);
        const updated: LateEarlyRuleRecord = { ...draft, ...payload };
        setRules((prev) => prev.map((r) => (r.id === draft.id ? updated : r)));
        setDraft(updated);
        showToast(`Đã lưu quy tắc ${updated.code} (áp dụng cho 3.4 Tổng hợp vào ra)`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu quy tắc', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (rule: LateEarlyRuleRecord) => {
    if (rules.length <= 1) {
      showToast('Cần giữ lại ít nhất 1 quy tắc đi trễ về sớm', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await LateEarlyRuleApiService.destroy(rule.id, onSuiteAction);
      const next = rules.filter((r) => r.id !== rule.id);
      setRules(next);
      if (next[0]) {
        setSelectedId(next[0].id);
        setDraft(JSON.parse(JSON.stringify(next[0])));
      }
      showToast(`Đã xóa quy tắc ${rule.code}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi xóa quy tắc', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const simResult = useMemo(() => {
    const lateDeduct = calculateDeductByTiers(simLate, draft);
    const earlyDeduct = calculateDeductByTiers(simEarly, draft);
    return {
      lateDeduct,
      earlyDeduct,
      totalDeduct: lateDeduct + earlyDeduct,
    };
  }, [simLate, simEarly, draft]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, position: 'relative' }}>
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
            background: toast.type === 'error' ? '#991B1B' : '#065F46',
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

      {/* Header */}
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
              background: '#FEF3C7',
              color: '#B45309',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Clock size={20} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
              3.15 Quy tắc đi trễ về sớm
            </h1>
            <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
              Khai báo bậc trừ công theo phút đi trễ / về sớm • Tự động áp dụng cho{' '}
              <b>3.4 Tổng hợp chấm công vào ra</b>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {rules.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => handleSelectRule(r)}
              className={
                !isNewMode && selectedId === r.id ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'
              }
            >
              Mã {r.code} {r.isActive ? '• Đang áp dụng' : ''}
            </button>
          ))}
          <button
            type="button"
            onClick={handleNewRule}
            className="btn btn-secondary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Plus size={14} /> Thêm quy định mới
          </button>
        </div>
      </div>

      {/* Main Form + Tiers Table */}
      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Header Metadata Card (matching screenshot fields 1-7) */}
        <div className="panel" style={{ padding: 18 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 14,
              paddingBottom: 10,
              borderBottom: '1px solid #E2E8F0',
            }}
          >
            <span style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A' }}>
              {isNewMode
                ? 'Tạo mới quy định đi trễ về sớm'
                : `Khai báo quy định đi trễ về sớm — Mã ${draft.code}`}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: draft.isActive ? '#059669' : '#64748B',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={draft.isActive}
                  onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })}
                />
                Đang áp dụng
              </label>
              {!isNewMode && rules.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDelete(draft)}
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
              )}
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Save size={14} /> Lưu quy định
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 12,
            }}
          >
            <div>
              <label style={labelStyle}>1. Mã *</label>
              <input
                type="text"
                required
                value={draft.code}
                onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                placeholder="VD: 2026"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>2. Tên *</label>
              <input
                type="text"
                required
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>3. Tên thứ 2</label>
              <input
                type="text"
                value={draft.name2}
                onChange={(e) => setDraft({ ...draft, name2: e.target.value })}
                placeholder="(Không bắt buộc)"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>4. Áp dụng từ ngày *</label>
              <input
                type="date"
                required
                value={draft.effectiveFrom}
                onChange={(e) => setDraft({ ...draft, effectiveFrom: e.target.value })}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>5. Ngày hết hạn</label>
              <input
                type="date"
                value={draft.effectiveTo || ''}
                onChange={(e) => setDraft({ ...draft, effectiveTo: e.target.value || null })}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>7. Đơn vị cơ sở</label>
              <input
                type="text"
                value={draft.orgUnit}
                onChange={(e) => setDraft({ ...draft, orgUnit: e.target.value })}
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <label style={labelStyle}>6. Diễn giải</label>
            <input
              type="text"
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              style={inputStyle}
            />
          </div>
        </div>

        {/* Tiers Table + Simulator */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 2.2fr) minmax(260px, 1fr)',
            gap: 14,
            alignItems: 'start',
          }}
        >
          <div className="panel" style={{ overflow: 'hidden' }}>
            <div
              className="panel-header"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 16px',
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
                Bảng bậc trừ công theo phút ({draft.tiers.length} bậc)
              </span>
              <button
                type="button"
                onClick={addTierRow}
                className="btn btn-secondary btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <Plus size={13} /> Thêm dòng
              </button>
            </div>

            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 52, textAlign: 'center' }}>#</th>
                    <th>Từ phút</th>
                    <th>Đến phút</th>
                    <th>Trừ công (phút)</th>
                    <th>Diễn giải</th>
                    <th style={{ width: 64, textAlign: 'center' }}>Xóa</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.tiers.map((tier, idx) => (
                    <tr key={idx}>
                      <td style={{ textAlign: 'center', color: '#64748B', fontWeight: 600 }}>
                        {idx + 1}
                      </td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          value={tier.fromMin}
                          onChange={(e) =>
                            updateTier(idx, { fromMin: Number(e.target.value) || 0 })
                          }
                          style={{ ...inputStyle, width: 90, textAlign: 'right' }}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          value={tier.toMin}
                          onChange={(e) =>
                            updateTier(idx, { toMin: Number(e.target.value) || 0 })
                          }
                          style={{ ...inputStyle, width: 90, textAlign: 'right' }}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          value={tier.deductMin}
                          onChange={(e) =>
                            updateTier(idx, { deductMin: Number(e.target.value) || 0 })
                          }
                          style={{
                            ...inputStyle,
                            width: 100,
                            textAlign: 'right',
                            fontWeight: 700,
                            color: tier.deductMin === 0 ? '#059669' : '#DC2626',
                          }}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={tier.note || ''}
                          onChange={(e) => updateTier(idx, { note: e.target.value })}
                          placeholder={
                            tier.deductMin === 0 ? 'Miễn trừ (ân hạn)' : `Block ${tier.deductMin}p`
                          }
                          style={inputStyle}
                        />
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => removeTierRow(idx)}
                          title="Xóa bậc"
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: '#BE123C',
                            padding: 4,
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Simulator Card */}
          <div className="panel" style={{ padding: 16 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13.5,
                fontWeight: 700,
                color: '#0F172A',
                marginBottom: 12,
              }}
            >
              <Calculator size={16} color="#4F46E5" />
              Kiểm tra nhanh quy tắc
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <label style={labelStyle}>Số phút đi trễ</label>
                <input
                  type="number"
                  min={0}
                  value={simLate}
                  onChange={(e) => setSimLate(Math.max(0, Number(e.target.value) || 0))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Số phút về sớm</label>
                <input
                  type="number"
                  min={0}
                  value={simEarly}
                  onChange={(e) => setSimEarly(Math.max(0, Number(e.target.value) || 0))}
                  style={inputStyle}
                />
              </div>
              <div
                style={{
                  marginTop: 6,
                  padding: 12,
                  borderRadius: 10,
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  fontSize: 12.5,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748B' }}>Trừ đi trễ:</span>
                  <strong style={{ color: simResult.lateDeduct === 0 ? '#059669' : '#DC2626' }}>
                    {simResult.lateDeduct} phút
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748B' }}>Trừ về sớm:</span>
                  <strong style={{ color: simResult.earlyDeduct === 0 ? '#059669' : '#DC2626' }}>
                    {simResult.earlyDeduct} phút
                  </strong>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingTop: 6,
                    borderTop: '1px dashed #CBD5E1',
                  }}
                >
                  <span style={{ fontWeight: 700, color: '#0F172A' }}>Tổng trừ công (3.4):</span>
                  <strong style={{ fontSize: 14, color: '#4F46E5' }}>
                    {simResult.totalDeduct} phút
                  </strong>
                </div>
              </div>
              <div style={{ fontSize: 11.5, color: '#64748B', lineHeight: 1.5 }}>
                • Đi trễ/về sớm từ <b>1–5 phút</b>: trừ <b>0 phút</b> (miễn trừ).
                <br />• Từ <b>6 phút</b> trở lên: làm tròn theo bậc <b>15 phút</b> (6–15p trừ 15p,
                16–30p trừ 30p...).
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

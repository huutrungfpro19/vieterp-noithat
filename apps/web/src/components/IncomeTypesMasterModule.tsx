'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Wallet,
  Search,
  X,
  Plus,
  Copy,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Calculator,
  Edit3,
  Trash2,
  Coins,
  Receipt,
  Percent,
  Layers,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  IncomeTypeApiService,
  IncomeTypeRecord,
  IncomeCategory,
  IncomeCalcMethod,
  IncomeTaxRule,
  INCOME_CATEGORY_META,
  INCOME_CALC_METHOD_META,
  INCOME_TAX_RULE_META,
  PAYSLIP_PROFILES,
  PayslipProfileKey,
  simulatePayslipStructure,
  MOCK_INCOME_TYPES,
  USE_MOCK_DATA,
} from '@/lib/incomeTypeApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

type ViewMode = 'table' | 'simulator';

export default function IncomeTypesMasterModule({ specData, onSuiteAction }: Props) {
  const api = useMemo(() => new IncomeTypeApiService({ specData, suiteAction: onSuiteAction }), [specData, onSuiteAction]);

  const [items, setItems] = useState<IncomeTypeRecord[]>(() => {
    const rows = specData?.incomeTypes || [];
    if (!USE_MOCK_DATA && rows.length > 0) {
      return rows.map((r) => ({
        id: r.in_id,
        code: r.code,
        name: r.name,
        category: (r.category as IncomeCategory) || 'allowance',
        calcMethod: (r.calc_method as IncomeCalcMethod) || 'fixed_month',
        refValue: r.ref_value || '',
        isBhxh: Boolean(r.is_bhxh),
        taxRule: (r.tax_rule as IncomeTaxRule) || 'taxable',
        note: r.note || '',
      }));
    }
    return [...MOCK_INCOME_TYPES];
  });

  useEffect(() => {
    let mounted = true;
    api.list().then((rows) => {
      if (mounted && rows.length > 0) setItems(rows);
    });
    return () => {
      mounted = false;
    };
  }, [api]);

  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | IncomeCategory>('all');
  const [taxFilter, setTaxFilter] = useState<'all' | IncomeTaxRule>('all');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedItem = useMemo(() => items.find((i) => i.id === selectedId) || null, [items, selectedId]);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<IncomeTypeRecord | null>(null);
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<IncomeCategory>('allowance');
  const [formCalcMethod, setFormCalcMethod] = useState<IncomeCalcMethod>('fixed_month');
  const [formRefValue, setFormRefValue] = useState('');
  const [formIsBhxh, setFormIsBhxh] = useState(false);
  const [formTaxRule, setFormTaxRule] = useState<IncomeTaxRule>('taxable');
  const [formNote, setFormNote] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<IncomeTypeRecord | null>(null);

  // Simulator state
  const [simProfile, setSimProfile] = useState<PayslipProfileKey>('office');
  const [simWorkdays, setSimWorkdays] = useState<number>(26);
  const [simOtHours, setSimOtHours] = useState<number>(8);
  const [simHasKp, setSimHasKp] = useState<boolean>(false);

  // Toast
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  // Derived stats
  const stats = useMemo(() => {
    const total = items.length;
    const baseCount = items.filter((i) => i.category === 'base').length;
    const allowCount = items.filter((i) => i.category === 'allowance').length;
    const otCount = items.filter((i) => i.category === 'overtime').length;
    const bonusCount = items.filter((i) => i.category === 'bonus').length;
    const bhxhItems = items.filter((i) => i.isBhxh);
    const taxExemptItems = items.filter((i) => i.taxRule === 'exempt' || i.taxRule === 'partial_ot');
    const variableItems = items.filter((i) => i.calcMethod === 'prorated' || i.calcMethod === 'per_hour');

    return {
      total,
      baseCount,
      allowCount,
      otCount,
      bonusCount,
      bhxhCount: bhxhItems.length,
      bhxhCodes: bhxhItems.map((i) => i.code).join(', ') || '—',
      taxExemptCount: taxExemptItems.length,
      exemptOnlyCount: items.filter((i) => i.taxRule === 'exempt').length,
      partialOtCount: items.filter((i) => i.taxRule === 'partial_ot').length,
      variableCount: variableItems.length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (taxFilter !== 'all' && item.taxRule !== taxFilter) return false;
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.refValue.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q)
      );
    });
  }, [items, searchTerm, categoryFilter, taxFilter]);

  const simResult = useMemo(
    () => simulatePayslipStructure(simProfile, simWorkdays, simOtHours, simHasKp),
    [simProfile, simWorkdays, simOtHours, simHasKp],
  );

  const openAddModal = () => {
    setEditingItem(null);
    setFormCode('');
    setFormName('');
    setFormCategory('allowance');
    setFormCalcMethod('fixed_month');
    setFormRefValue('');
    setFormIsBhxh(false);
    setFormTaxRule('taxable');
    setFormNote('');
    setModalOpen(true);
  };

  const openEditModal = (item: IncomeTypeRecord) => {
    setEditingItem(item);
    setFormCode(item.code);
    setFormName(item.name);
    setFormCategory(item.category);
    setFormCalcMethod(item.calcMethod);
    setFormRefValue(item.refValue);
    setFormIsBhxh(item.isBhxh);
    setFormTaxRule(item.taxRule);
    setFormNote(item.note);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = formCode.trim().toUpperCase();
    const name = formName.trim();
    if (!code || !name) {
      showToast('Vui lòng nhập đầy đủ Mã khoản và Tên loại thu nhập', 'error');
      return;
    }
    const duplicate = items.find((i) => i.code.toUpperCase() === code && i.id !== editingItem?.id);
    if (duplicate) {
      showToast(`Mã thu nhập "${code}" đã tồn tại`, 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        code,
        name,
        category: formCategory,
        calcMethod: formCalcMethod,
        refValue: formRefValue.trim() || 'Theo quy chế',
        isBhxh: formIsBhxh,
        taxRule: formTaxRule,
        note: formNote.trim(),
      };

      if (editingItem) {
        await api.update(editingItem.id, payload);
        setItems((prev) => prev.map((it) => (it.id === editingItem.id ? { ...it, ...payload } : it)));
        showToast(`Đã cập nhật khoản thu nhập ${code}`);
      } else {
        await api.create(payload);
        const newId = `IN-${String(items.length + 1).padStart(2, '0')}`;
        setItems((prev) => [...prev, { id: newId, ...payload }]);
        showToast(`Đã thêm khoản thu nhập ${code}`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu dữ liệu', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.remove(deleteTarget.id, deleteTarget.code);
      setItems((prev) => prev.filter((it) => it.id !== deleteTarget.id));
      if (selectedId === deleteTarget.id) setSelectedId(null);
      showToast(`Đã xóa khoản thu nhập ${deleteTarget.code}`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa khoản thu nhập', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(items, null, 2));
      showToast(`Đã copy JSON (${items.length} khoản thu nhập) vào clipboard`);
    } catch {
      showToast('Không thể truy cập clipboard', 'error');
    }
  };

  const fmtVnd = (n: number) => `${n.toLocaleString('vi-VN')} đ`;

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
            background: toast.type === 'error' ? '#991B1B' : '#065F46',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 500,
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.2)',
          }}
        >
          {toast.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Compact Top Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 12,
          padding: '10px 14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: '#ECFDF5',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Wallet size={17} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0F172A', lineHeight: 1.25 }}>
              6.14 Danh mục Loại thu nhập
            </div>
            <div style={{ fontSize: 12, color: '#64748B', marginTop: 1 }}>
              {stats.total} khoản thu nhập • {stats.bhxhCount} khoản đóng BHXH • {stats.taxExemptCount} khoản miễn/giảm thuế TNCN
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          {/* Search */}
          <div style={{ position: 'relative', width: 155, minWidth: 135 }}>
            <Search
              size={13}
              style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm mã, tên khoản..."
              className="input"
              style={{
                height: 30,
                paddingLeft: 27,
                paddingRight: searchTerm ? 24 : 8,
                fontSize: 12,
                borderRadius: 7,
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                title="Xóa tìm kiếm"
                style={{
                  position: 'absolute',
                  right: 6,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  padding: 2,
                  display: 'flex',
                }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Filter Category */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | IncomeCategory)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả nhóm</option>
            <option value="base">Lương chính & Khoán</option>
            <option value="allowance">Phụ cấp</option>
            <option value="overtime">Tăng ca OT</option>
            <option value="bonus">Thưởng & Hoa hồng</option>
          </select>

          {/* Filter Tax */}
          <select
            value={taxFilter}
            onChange={(e) => setTaxFilter(e.target.value as 'all' | IncomeTaxRule)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả chế độ thuế</option>
            <option value="taxable">Chịu thuế 100%</option>
            <option value="exempt">Miễn thuế TNCN</option>
            <option value="partial_ot">Miễn phần chênh OT</option>
          </select>

          {/* View Switcher */}
          <div
            style={{
              display: 'inline-flex',
              background: '#F1F5F9',
              padding: 2,
              borderRadius: 8,
              border: '1px solid #E2E8F0',
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('table')}
              style={{
                height: 26,
                padding: '0 10px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: viewMode === 'table' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'table' ? '#0F172A' : '#64748B',
                boxShadow: viewMode === 'table' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              <Layers size={13} />
              <span>Khoản thu nhập</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('simulator')}
              style={{
                height: 26,
                padding: '0 10px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: viewMode === 'simulator' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'simulator' ? '#0F172A' : '#64748B',
                boxShadow: viewMode === 'simulator' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              <Calculator size={13} />
              <span>Thử cơ cấu Phiếu lương</span>
            </button>
          </div>

          {/* Add Button */}
          <button
            type="button"
            onClick={openAddModal}
            style={{
              height: 30,
              padding: '0 11px',
              borderRadius: 7,
              border: 'none',
              background: '#059669',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Plus size={14} />
            <span>Thêm khoản</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '12px 14px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Tổng khoản thu nhập</span>
            <Coins size={15} color="#2563EB" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>{stats.total} khoản</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            Lương {stats.baseCount} • Phụ cấp {stats.allowCount} • OT {stats.otCount} • Thưởng {stats.bonusCount}
          </div>
        </div>

        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '12px 14px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Căn cứ đóng BHXH</span>
            <ShieldCheck size={15} color="#059669" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#059669', marginTop: 4 }}>{stats.bhxhCount} khoản</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            Mã tính nền: <strong style={{ color: '#0F172A' }}>{stats.bhxhCodes}</strong>
          </div>
        </div>

        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '12px 14px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Khoản miễn thuế TNCN</span>
            <Percent size={15} color="#D97706" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#B45309', marginTop: 4 }}>{stats.taxExemptCount} khoản</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            Miễn 100%: {stats.exemptOnlyCount} • Miễn chênh OT: {stats.partialOtCount}
          </div>
        </div>

        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '12px 14px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Biến động theo ngày công</span>
            <Receipt size={15} color="#7C3AED" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#6D28D9', marginTop: 4 }}>{stats.variableCount} khoản</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            Gồm tính theo công thực tế & theo giờ OT
          </div>
        </div>
      </div>

      {/* View 1: Table */}
      {viewMode === 'table' && (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '10px 14px',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              background: '#F8FAFC',
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>
              Bảng cấu thành thu nhập ({filteredItems.length}/{items.length} khoản)
            </div>
            <button
              type="button"
              onClick={handleCopyJson}
              style={{
                height: 28,
                padding: '0 10px',
                borderRadius: 6,
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                color: '#334155',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Copy size={13} />
              <span>Copy JSON (NocoBase)</span>
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569' }}>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Mã & Tên khoản</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Nhóm</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Cách tính</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Mức tham chiếu</th>
                  <th style={{ textAlign: 'center', padding: '9px 12px', fontWeight: 600 }}>Đóng BHXH</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Thuế TNCN</th>
                  <th style={{ textAlign: 'right', padding: '9px 12px', fontWeight: 600 }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const cat = INCOME_CATEGORY_META[item.category];
                  const calc = INCOME_CALC_METHOD_META[item.calcMethod];
                  const tax = INCOME_TAX_RULE_META[item.taxRule];
                  const isSelected = selectedId === item.id;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      style={{
                        borderBottom: '1px solid #F1F5F9',
                        cursor: 'pointer',
                        background: isSelected ? '#F0FDF4' : '#FFFFFF',
                      }}
                    >
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontSize: 11.5,
                              fontWeight: 700,
                              padding: '2px 7px',
                              borderRadius: 6,
                              background: '#F1F5F9',
                              color: '#0F172A',
                              border: '1px solid #E2E8F0',
                            }}
                          >
                            {item.code}
                          </span>
                          <div>
                            <div style={{ fontWeight: 600, color: '#0F172A' }}>{item.name}</div>
                            <div
                              style={{
                                fontSize: 11.5,
                                color: '#64748B',
                                maxWidth: 340,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {item.note}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11.5,
                            fontWeight: 600,
                            background: cat.bg,
                            color: cat.text,
                            border: `1px solid ${cat.border}`,
                          }}
                        >
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: cat.dot }} />
                          {cat.shortLabel}
                        </span>
                      </td>
                      <td style={{ padding: '9px 12px', color: '#334155', fontWeight: 500 }}>{calc.label}</td>
                      <td style={{ padding: '9px 12px', color: '#0F172A', fontWeight: 600 }}>{item.refValue}</td>
                      <td style={{ padding: '9px 12px', textAlign: 'center' }}>
                        {item.isBhxh ? (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 8px',
                              borderRadius: 999,
                              fontSize: 11.5,
                              fontWeight: 600,
                              background: '#ECFDF5',
                              color: '#047857',
                              border: '1px solid #A7F3D0',
                            }}
                          >
                            Có đóng
                          </span>
                        ) : (
                          <span style={{ fontSize: 12, color: '#94A3B8' }}>Không</span>
                        )}
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11.5,
                            fontWeight: 600,
                            background: tax.bg,
                            color: tax.text,
                            border: `1px solid ${tax.border}`,
                          }}
                        >
                          {tax.label}
                        </span>
                      </td>
                      <td style={{ padding: '9px 12px', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(item);
                          }}
                          style={{
                            height: 26,
                            padding: '0 9px',
                            borderRadius: 6,
                            border: '1px solid #CBD5E1',
                            background: '#FFFFFF',
                            color: '#334155',
                            fontSize: 11.5,
                            fontWeight: 500,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <Edit3 size={12} />
                          <span>Sửa</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ padding: 28, textAlign: 'center', color: '#64748B' }}>
                      Không tìm thấy khoản thu nhập nào khớp với bộ lọc hiện tại.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View 2: Payslip Structure Simulator */}
      {viewMode === 'simulator' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 360px) 1fr', gap: 14, alignItems: 'start' }}>
          {/* Left Controls */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: 12,
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Calculator size={16} color="#059669" />
              <span>Thông số giả lập Phiếu lương</span>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                Hồ sơ nhân sự mẫu
              </label>
              <select
                value={simProfile}
                onChange={(e) => setSimProfile(e.target.value as PayslipProfileKey)}
                className="input"
                style={{ fontSize: 12.5, height: 34 }}
              >
                {(Object.keys(PAYSLIP_PROFILES) as PayslipProfileKey[]).map((k) => (
                  <option key={k} value={k}>
                    {PAYSLIP_PROFILES[k].label}
                  </option>
                ))}
              </select>
              <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 4 }}>
                Chức danh: <strong>{simResult.profile.roleTitle}</strong>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                <span>Ngày công thực tế (/ 26 công)</span>
                <span style={{ color: '#059669' }}>{simWorkdays} công</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="range"
                  min={0}
                  max={28}
                  step={0.5}
                  value={simWorkdays}
                  onChange={(e) => setSimWorkdays(Number(e.target.value))}
                  style={{ flex: 1, accentColor: '#059669' }}
                />
                <input
                  type="number"
                  min={0}
                  max={31}
                  step={0.5}
                  value={simWorkdays}
                  onChange={(e) => setSimWorkdays(Number(e.target.value))}
                  className="input"
                  style={{ width: 64, height: 30, fontSize: 12, textAlign: 'center' }}
                />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                <span>Giờ tăng ca ngày thường (OT 150%)</span>
                <span style={{ color: '#D97706' }}>{simOtHours} giờ</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="range"
                  min={0}
                  max={60}
                  step={1}
                  value={simOtHours}
                  onChange={(e) => setSimOtHours(Number(e.target.value))}
                  style={{ flex: 1, accentColor: '#D97706' }}
                />
                <input
                  type="number"
                  min={0}
                  max={120}
                  step={1}
                  value={simOtHours}
                  onChange={(e) => setSimOtHours(Number(e.target.value))}
                  className="input"
                  style={{ width: 64, height: 30, fontSize: 12, textAlign: 'center' }}
                />
              </div>
              <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 4 }}>
                Đơn giá giờ chuẩn: <strong>{fmtVnd(simResult.hourlyRate)}/h</strong> (miễn thuế phần chênh +50%)
              </div>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                padding: '9px 10px',
                borderRadius: 8,
                background: simHasKp ? '#FEF2F2' : '#F8FAFC',
                border: `1px solid ${simHasKp ? '#FECACA' : '#E2E8F0'}`,
                cursor: 'pointer',
                fontSize: 12,
                color: simHasKp ? '#991B1B' : '#334155',
                fontWeight: 500,
              }}
            >
              <input
                type="checkbox"
                checked={simHasKp}
                onChange={(e) => setSimHasKp(e.target.checked)}
                style={{ marginTop: 2 }}
              />
              <span>Có ngày Nghỉ không phép (KP) — Cắt thưởng chuyên cần</span>
            </label>
          </div>

          {/* Right Results */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
              <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
                <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Tổng thu nhập (Gross)</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>
                  {fmtVnd(simResult.grossIncome)}
                </div>
                <div style={{ fontSize: 11.5, color: '#059669', marginTop: 2 }}>
                  Trong đó miễn thuế TNCN: {fmtVnd(simResult.exemptIncome)}
                </div>
              </div>

              <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
                <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Nền lương đóng BHXH</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#059669', marginTop: 4 }}>
                  {fmtVnd(simResult.bhxhBase)}
                </div>
                <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                  Cấu thành từ LCB + PC-CV
                </div>
              </div>

              <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
                <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Thu nhập chịu thuế TNCN</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#B45309', marginTop: 4 }}>
                  {fmtVnd(simResult.taxableIncome)}
                </div>
                <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                  Trước giảm trừ gia cảnh & BHXH
                </div>
              </div>
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, overflow: 'hidden' }}>
              <div style={{ padding: '10px 14px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', fontSize: 13, fontWeight: 600, color: '#0F172A' }}>
                Phân rã chi tiết phiếu lương ({simResult.lines.length} dòng)
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569' }}>
                      <th style={{ textAlign: 'left', padding: '8px 12px', fontWeight: 600 }}>Khoản thu nhập</th>
                      <th style={{ textAlign: 'left', padding: '8px 12px', fontWeight: 600 }}>Diễn giải</th>
                      <th style={{ textAlign: 'right', padding: '8px 12px', fontWeight: 600 }}>Số tiền</th>
                      <th style={{ textAlign: 'right', padding: '8px 12px', fontWeight: 600 }}>Chịu thuế TNCN</th>
                      <th style={{ textAlign: 'right', padding: '8px 12px', fontWeight: 600 }}>Miễn thuế</th>
                    </tr>
                  </thead>
                  <tbody>
                    {simResult.lines.map((line) => (
                      <tr key={line.code} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '8px 12px' }}>
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: 5,
                              background: '#F1F5F9',
                              color: '#0F172A',
                              marginRight: 7,
                            }}
                          >
                            {line.code}
                          </span>
                          <span style={{ fontWeight: 600, color: '#0F172A' }}>{line.name}</span>
                        </td>
                        <td style={{ padding: '8px 12px', color: '#64748B', fontSize: 12 }}>{line.note}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 700, color: '#0F172A' }}>
                          {fmtVnd(line.amount)}
                        </td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', color: line.taxablePart > 0 ? '#B91C1C' : '#94A3B8' }}>
                          {line.taxablePart > 0 ? fmtVnd(line.taxablePart) : '—'}
                        </td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', color: line.exemptPart > 0 ? '#047857' : '#94A3B8', fontWeight: line.exemptPart > 0 ? 600 : 400 }}>
                          {line.exemptPart > 0 ? fmtVnd(line.exemptPart) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Right Detail Drawer */}
      {selectedItem && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 900,
            background: 'rgba(15, 23, 42, 0.35)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 420,
              height: '100%',
              background: '#FFFFFF',
              boxShadow: '-10px 0 30px rgba(15,23,42,0.15)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
                  <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#F1F5F9', color: '#0F172A' }}>
                    {selectedItem.code}
                  </span>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 11.5,
                      fontWeight: 600,
                      background: INCOME_CATEGORY_META[selectedItem.category].bg,
                      color: INCOME_CATEGORY_META[selectedItem.category].text,
                    }}
                  >
                    {INCOME_CATEGORY_META[selectedItem.category].label}
                  </span>
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>{selectedItem.name}</div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 10 }}>
                  <div style={{ fontSize: 11.5, color: '#64748B' }}>Phương pháp tính</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginTop: 3 }}>
                    {INCOME_CALC_METHOD_META[selectedItem.calcMethod].label}
                  </div>
                </div>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 10 }}>
                  <div style={{ fontSize: 11.5, color: '#64748B' }}>Mức tham chiếu</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginTop: 3 }}>
                    {selectedItem.refValue || '—'}
                  </div>
                </div>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 10 }}>
                  <div style={{ fontSize: 11.5, color: '#64748B' }}>Đóng BHXH / BHYT / BHTN</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: selectedItem.isBhxh ? '#059669' : '#64748B', marginTop: 3 }}>
                    {selectedItem.isBhxh ? 'Có tính vào nền lương' : 'Không đóng BHXH'}
                  </div>
                </div>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 10 }}>
                  <div style={{ fontSize: 11.5, color: '#64748B' }}>Chế độ thuế TNCN</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: INCOME_TAX_RULE_META[selectedItem.taxRule].text, marginTop: 3 }}>
                    {INCOME_TAX_RULE_META[selectedItem.taxRule].label}
                  </div>
                </div>
              </div>

              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Công thức & Căn cứ áp dụng</div>
                <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
                  {selectedItem.note || 'Chưa có ghi chú chi tiết.'}
                </div>
              </div>
            </div>

            <div style={{ padding: '12px 16px', borderTop: '1px solid #E2E8F0', display: 'flex', gap: 8, justifyContent: 'space-between' }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedItem)}
                style={{
                  height: 34,
                  padding: '0 12px',
                  borderRadius: 8,
                  border: '1px solid #FECACA',
                  background: '#FEF2F2',
                  color: '#B91C1C',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Trash2 size={14} />
                <span>Xóa</span>
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => openEditModal(selectedItem)}
                  style={{
                    height: 34,
                    padding: '0 12px',
                    borderRadius: 8,
                    border: '1px solid #CBD5E1',
                    background: '#FFFFFF',
                    color: '#0F172A',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Edit3 size={14} />
                  <span>Chỉnh sửa</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null);
                    setViewMode('simulator');
                  }}
                  style={{
                    height: 34,
                    padding: '0 14px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#059669',
                    color: '#FFFFFF',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Calculator size={14} />
                  <span>Thử phiếu lương</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setModalOpen(false); }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
            style={{
              width: '100%',
              maxWidth: 520,
              background: '#FFFFFF',
              borderRadius: 14,
              overflow: 'hidden',
              boxShadow: '0 20px 45px rgba(15,23,42,0.2)',
            }}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                {editingItem ? `Chỉnh sửa khoản thu nhập (${editingItem.code})` : 'Thêm khoản thu nhập mới'}
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12, maxHeight: '75vh', overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                    Mã khoản *
                  </label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                    placeholder="VD: PC-AN"
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                    Tên loại thu nhập *
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="VD: Phụ cấp tiền ăn ca"
                    className="input"
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                    Nhóm thu nhập
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as IncomeCategory)}
                    className="input"
                  >
                    <option value="base">Lương chính & Khoán</option>
                    <option value="allowance">Phụ cấp</option>
                    <option value="overtime">Tăng ca OT</option>
                    <option value="bonus">Thưởng & Hoa hồng</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                    Phương pháp tính
                  </label>
                  <select
                    value={formCalcMethod}
                    onChange={(e) => setFormCalcMethod(e.target.value as IncomeCalcMethod)}
                    className="input"
                  >
                    <option value="prorated">Theo ngày công thực tế</option>
                    <option value="fixed_month">Cố định tháng</option>
                    <option value="per_hour">Theo giờ OT</option>
                    <option value="kpi_piece">Khoán SL / KPI</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                    Mức tham chiếu
                  </label>
                  <input
                    type="text"
                    value={formRefValue}
                    onChange={(e) => setFormRefValue(e.target.value)}
                    placeholder="VD: 35.000 đ/ca"
                    className="input"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                    Chế độ thuế TNCN
                  </label>
                  <select
                    value={formTaxRule}
                    onChange={(e) => setFormTaxRule(e.target.value as IncomeTaxRule)}
                    className="input"
                  >
                    <option value="taxable">Chịu thuế TNCN 100%</option>
                    <option value="exempt">Miễn thuế TNCN</option>
                    <option value="partial_ot">Miễn phần chênh OT</option>
                  </select>
                </div>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 11px',
                  borderRadius: 8,
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  cursor: 'pointer',
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: '#0F172A',
                }}
              >
                <input
                  type="checkbox"
                  checked={formIsBhxh}
                  onChange={(e) => setFormIsBhxh(e.target.checked)}
                />
                <span>Tính vào nền lương đóng BHXH / BHYT / BHTN (`isBhxh`)</span>
              </label>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                  Công thức & Căn cứ áp dụng
                </label>
                <textarea
                  rows={3}
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  placeholder="Mô tả quy tắc tính, điều kiện hưởng và chứng từ..."
                  className="input"
                  style={{ height: 'auto', padding: 9 }}
                />
              </div>
            </div>

            <div style={{ padding: '12px 18px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end', gap: 8, background: '#F8FAFC' }}>
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                style={{
                  height: 34,
                  padding: '0 14px',
                  borderRadius: 8,
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#334155',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                style={{
                  height: 34,
                  padding: '0 16px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#059669',
                  color: '#FFFFFF',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {saving ? 'Đang lưu...' : editingItem ? 'Lưu thay đổi' : 'Thêm khoản'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1100,
            background: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setDeleteTarget(null); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 400,
              background: '#FFFFFF',
              borderRadius: 14,
              padding: 18,
              boxShadow: '0 20px 45px rgba(15,23,42,0.2)',
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
              Xác nhận xóa khoản thu nhập
            </div>
            <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.5, marginBottom: 16 }}>
              Bạn có chắc muốn xóa khoản <strong>{deleteTarget.code} — {deleteTarget.name}</strong> khỏi danh mục không?
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                disabled={saving}
                onClick={() => setDeleteTarget(null)}
                style={{
                  height: 34,
                  padding: '0 14px',
                  borderRadius: 8,
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#334155',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmDelete}
                style={{
                  height: 34,
                  padding: '0 14px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#DC2626',
                  color: '#FFFFFF',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {saving ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

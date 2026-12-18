'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Check,
  CheckSquare,
  Copy,
  Edit3,
  FileText,
  LayoutGrid,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatDate } from '@erp/shared';
import type { HrSpecData } from './HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  CONTRACT_GROUP_META,
  contractTypeApiService,
  TAX_RULES,
  type ContractGroup,
  type ContractTypeRecord,
  type ExpiringContractItem,
  type TaxRule,
} from '@/lib/contractTypeApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

export default function ContractTypesMasterModule({ specData, onSuiteAction }: Props) {
  const contractTypes = useMemo(() => contractTypeApiService.list(specData), [specData]);
  const renewals = useMemo(() => contractTypeApiService.listRenewals(specData), [specData]);
  const ctMap = useMemo(() => new Map(contractTypes.map((c) => [c.id, c])), [contractTypes]);

  // View & Filter State
  const [viewMode, setViewMode] = useState<'grid' | 'renewals'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | ContractGroup>('all');

  // Drawer & Modals
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [editModal, setEditModal] = useState<{
    mode: 'create' | 'edit';
    ctId?: string;
    code: string;
    name: string;
    group: ContractGroup;
    duration: string;
    remindDays: number;
    salaryPct: number;
    hasBhxh: boolean;
    taxRule: TaxRule;
    annualLeave: boolean;
    maxRenew: number;
    nextType: string;
    docsText: string;
    note: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ContractTypeRecord | null>(null);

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

  // 4 KPIs
  const kpi = useMemo(() => {
    const totalActive = contractTypes.reduce((s, c) => s + c.activeCount, 0);
    const bhxhActive = contractTypes.filter((c) => c.hasBhxh).reduce((s, c) => s + c.activeCount, 0);
    const bhxhPct = totalActive > 0 ? Math.round((bhxhActive / totalActive) * 100) : 0;
    const outsourcedCount = contractTypes.filter((c) => c.group === 'outsourced').reduce((s, c) => s + c.activeCount, 0);

    return {
      templateCount: contractTypes.length,
      totalActive,
      bhxhActive,
      bhxhPct,
      renewalCount: renewals.length,
      outsourcedCount,
    };
  }, [contractTypes, renewals]);

  // Filtered Card Grid
  const filteredTypes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contractTypes.filter((ct) => {
      if (groupFilter !== 'all' && ct.group !== groupFilter) return false;
      if (q) {
        const hit =
          ct.code.toLowerCase().includes(q) ||
          ct.name.toLowerCase().includes(q) ||
          ct.note.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [contractTypes, groupFilter, searchQuery]);

  // Filtered Renewals
  const filteredRenewals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return renewals;
    return renewals.filter(
      (r) =>
        r.empName.toLowerCase().includes(q) ||
        r.deptName.toLowerCase().includes(q) ||
        r.contractTypeCode.toLowerCase().includes(q),
    );
  }, [renewals, searchQuery]);

  const openCreateModal = () => {
    setEditModal({
      mode: 'create',
      code: '',
      name: '',
      group: 'labor',
      duration: '12 tháng',
      remindDays: 30,
      salaryPct: 100,
      hasBhxh: true,
      taxRule: 'Biểu lũy tiến',
      annualLeave: true,
      maxRenew: 2,
      nextType: 'HDLD-KXD',
      docsText: 'CCCD gắn chip, Hồ sơ nhân sự gốc',
      note: '',
    });
  };

  const openEditModal = (ct: ContractTypeRecord) => {
    setEditModal({
      mode: 'edit',
      ctId: ct.id,
      code: ct.code,
      name: ct.name,
      group: ct.group,
      duration: ct.duration,
      remindDays: ct.remindDays,
      salaryPct: ct.salaryPct,
      hasBhxh: ct.hasBhxh,
      taxRule: ct.taxRule,
      annualLeave: ct.annualLeave,
      maxRenew: ct.maxRenew,
      nextType: ct.nextType,
      docsText: ct.docs.join(', '),
      note: ct.note,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    setBusy(true);
    try {
      const docs = editModal.docsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (editModal.mode === 'create') {
        await contractTypeApiService.create(
          {
            code: editModal.code,
            name: editModal.name,
            group: editModal.group,
            duration: editModal.duration,
            remindDays: editModal.remindDays,
            salaryPct: editModal.salaryPct,
            hasBhxh: editModal.hasBhxh,
            taxRule: editModal.taxRule,
            annualLeave: editModal.annualLeave,
            maxRenew: editModal.maxRenew,
            nextType: editModal.nextType,
            docs,
            note: editModal.note,
          },
          onSuiteAction,
        );
        showToast(`Đã thêm loại hợp đồng ${editModal.code}.`, 'success');
      } else if (editModal.ctId) {
        await contractTypeApiService.update(
          editModal.ctId,
          {
            code: editModal.code,
            name: editModal.name,
            group: editModal.group,
            duration: editModal.duration,
            remindDays: editModal.remindDays,
            salaryPct: editModal.salaryPct,
            hasBhxh: editModal.hasBhxh,
            taxRule: editModal.taxRule,
            annualLeave: editModal.annualLeave,
            maxRenew: editModal.maxRenew,
            nextType: editModal.nextType,
            docs,
            note: editModal.note,
          },
          onSuiteAction,
        );
        showToast(`Đã cập nhật quy tắc hợp đồng ${editModal.code}.`, 'success');
      }
      setEditModal(null);
    } finally {
      setBusy(false);
    }
  };

  const handleRenew = async (item: ExpiringContractItem) => {
    setBusy(true);
    try {
      await contractTypeApiService.renewContract(item, onSuiteAction);
      showToast(`Đã xử lý "${item.suggestedAction}" cho ${item.empName}!`, 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteTarget.activeCount > 0) return;
    setBusy(true);
    try {
      await contractTypeApiService.destroy(deleteTarget.id, deleteTarget.code, onSuiteAction);
      if (selectedId === deleteTarget.id) {
        setSelectedId(null);
        setDrawerOpen(false);
      }
      showToast(`Đã xóa loại hợp đồng ${deleteTarget.code}.`, 'success');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(contractTypes, null, 2));
      showToast('Đã copy JSON bảng contract_types!', 'success');
    } catch {
      showToast('Không thể truy cập clipboard.', 'error');
    }
  };

  const selectedCt = selectedId ? ctMap.get(selectedId) ?? null : null;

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
              <FileText size={19} />
            </div>
            <div>
              <h2 className="panel-title" style={{ margin: 0, fontSize: 14.5 }}>
                6.5 Danh mục Hợp đồng lao động
              </h2>
              <div style={{ display: 'flex', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1, flexWrap: 'wrap' }}>
                <span>
                  Loại HĐ chuẩn: <strong>{kpi.templateCount}</strong>
                </span>
                <span>•</span>
                <span>
                  Đang hiệu lực: <strong>{kpi.totalActive}</strong> hồ sơ
                </span>
                <span>•</span>
                <span style={{ color: kpi.renewalCount > 0 ? '#b45309' : undefined }}>
                  Sắp hết hạn: <strong>{kpi.renewalCount}</strong>
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: 155, minWidth: 135 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                className="input"
                style={{ paddingLeft: 28, height: 30, fontSize: 12 }}
                placeholder="Tìm mã, tên loại HĐ, ghi chú..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="select"
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 120, padding: '0 8px' }}
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value as 'all' | ContractGroup)}
            >
              <option value="all">Nhóm HĐ: Tất cả</option>
              <option value="labor">HĐLĐ Chính thức</option>
              <option value="probation">Thử việc / Học việc</option>
              <option value="outsourced">Khoán &amp; CTV</option>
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
                onClick={() => setViewMode('grid')}
                style={{
                  border: 'none',
                  padding: '5px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: viewMode === 'grid' ? '#4f46e5' : 'transparent',
                  color: viewMode === 'grid' ? '#fff' : '#475569',
                }}
              >
                <LayoutGrid size={13} /> Loại hợp đồng
              </button>
              <button
                type="button"
                onClick={() => setViewMode('renewals')}
                style={{
                  border: 'none',
                  padding: '5px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: viewMode === 'renewals' ? '#4f46e5' : 'transparent',
                  color: viewMode === 'renewals' ? '#fff' : '#475569',
                }}
              >
                <CalendarClock size={13} /> Sắp hết hạn ({kpi.renewalCount})
              </button>
            </div>

            <button type="button" className="btn btn-primary btn-sm" style={{ height: 30 }} onClick={openCreateModal}>
              <Plus size={14} /> Thêm loại HĐ
            </button>
          </div>
        </div>
      </div>

      {/* B. THANH 4 Ô KPI TỔNG QUAN */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Mẫu hợp đồng chuẩn</div>
          <div className="kpi-value">{kpi.templateCount} loại</div>
          <div className="kpi-sub">Chính thức • Thử việc • Khoán / CTV</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Hợp đồng đang hiệu lực</div>
          <div className="kpi-value">{kpi.totalActive} hồ sơ</div>
          <div className="kpi-sub">
            Đóng BHXH: <strong>{kpi.bhxhActive}</strong> hồ sơ ({kpi.bhxhPct}%)
          </div>
        </div>

        <button
          type="button"
          onClick={() => setViewMode('renewals')}
          className="kpi-card"
          style={{
            textAlign: 'left',
            cursor: 'pointer',
            border: viewMode === 'renewals' ? '2px solid #d97706' : undefined,
            background: viewMode === 'renewals' ? '#fffbeb' : undefined,
          }}
        >
          <div className="kpi-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Cần tái ký / Sắp hết hạn</span>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#b45309' }}>Xem ngay →</span>
          </div>
          <div className="kpi-value" style={{ color: '#d97706' }}>{kpi.renewalCount} nhân sự</div>
          <div className="kpi-sub">Trong ngưỡng cảnh báo tái ký (≤ 45 ngày)</div>
        </button>

        <div className="kpi-card">
          <div className="kpi-label">Nhân sự Khoán / CTV</div>
          <div className="kpi-value" style={{ color: '#7c3aed' }}>{kpi.outsourcedCount} hồ sơ</div>
          <div className="kpi-sub">Áp dụng thuế vãng lai 10% / Cam kết 08</div>
        </div>
      </div>

      {/* C. CHẾ ĐỘ LOẠI HỢP ĐỒNG (CARD GRID VIEW) */}
      {viewMode === 'grid' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Hiển thị <strong>{filteredTypes.length}</strong> loại hợp đồng chuẩn
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
              <Copy size={13} /> Copy JSON (NocoBase)
            </button>
          </div>

          <div className="grid-3" style={{ gap: 16 }}>
            {filteredTypes.map((ct) => {
              const gm = CONTRACT_GROUP_META[ct.group];
              return (
                <div
                  key={ct.id}
                  onClick={() => {
                    setSelectedId(ct.id);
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
                  {/* Top Group Color Bar */}
                  <div style={{ height: 5, background: gm.color }} />

                  <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                        <span
                          className="mono"
                          style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 6,
                            background: '#f1f5f9',
                            color: '#0f172a',
                          }}
                        >
                          {ct.code}
                        </span>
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
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>{ct.name}</div>
                    </div>

                    {/* Box 3 cột thông số nhanh */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: 8,
                        padding: '10px',
                        borderRadius: 9,
                        background: '#f8fafc',
                        border: '1px solid #f1f5f9',
                        textAlign: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Thời hạn</div>
                        <div style={{ fontWeight: 700, fontSize: 12, marginTop: 2 }}>{ct.duration}</div>
                      </div>
                      <div style={{ borderLeft: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0' }}>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Mức lương</div>
                        <div className="mono" style={{ fontWeight: 700, fontSize: 12.5, color: '#4f46e5', marginTop: 2 }}>
                          {ct.salaryPct}%
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>BHXH</div>
                        <div style={{ fontWeight: 700, fontSize: 12, color: ct.hasBhxh ? '#059669' : '#64748b', marginTop: 2 }}>
                          {ct.hasBhxh ? 'Có đóng' : 'Không'}
                        </div>
                      </div>
                    </div>

                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      {ct.note}
                    </div>
                  </div>

                  {/* Card Footer */}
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
                      Đang hiệu lực: <strong>{ct.activeCount}</strong> hồ sơ
                    </span>
                    <span style={{ color: '#4f46e5', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      Quy tắc &amp; Hồ sơ <ArrowRight size={12} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* D. CHẾ ĐỘ THEO DÕI SẮP HẾT HẠN (RENEWAL TRACKER TABLE) */}
      {viewMode === 'renewals' && (
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title" style={{ margin: 0, fontSize: 15 }}>
              Theo dõi Hợp đồng sắp hết hạn &amp; Tái ký ({filteredRenewals.length} hồ sơ)
            </h3>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nhân sự</th>
                  <th>Bộ phận</th>
                  <th>Loại hợp đồng hiện tại</th>
                  <th>Ngày hết hạn</th>
                  <th>Cảnh báo</th>
                  <th>Đề xuất xử lý</th>
                  <th>Hành động nhanh</th>
                </tr>
              </thead>
              <tbody>
                {filteredRenewals.map((r) => {
                  const isUrgent = r.daysLeft <= 10;
                  return (
                    <tr key={r.contractId}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{r.empName}</div>
                        <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {r.empId} • {r.contractId}
                        </div>
                      </td>
                      <td>{r.deptName}</td>
                      <td>
                        <span className="badge badge-info">{r.contractTypeLabel}</span>
                      </td>
                      <td className="mono">{formatDate(r.endDate)}</td>
                      <td>
                        <span
                          style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            padding: '3px 9px',
                            borderRadius: 999,
                            background: isUrgent ? '#fee2e2' : '#fef3c7',
                            color: isUrgent ? '#b91c1c' : '#92400e',
                          }}
                        >
                          {r.daysLeft <= 0 ? `Quá hạn ${Math.abs(r.daysLeft)} ngày` : `Còn ${r.daysLeft} ngày`}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600, color: '#0f172a' }}>{r.suggestedAction}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={busy}
                          onClick={() => handleRenew(r)}
                        >
                          {r.suggestedAction}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredRenewals.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      Không có hợp đồng nào sắp hết hạn cần tái ký.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* E. NGĂN CHI TIẾT TRƯỢT BÊN PHẢI (SIDE DRAWER) */}
      {drawerOpen && selectedCt && (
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <span className="mono" style={{ fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#e2e8f0' }}>
                    {selectedCt.code}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: CONTRACT_GROUP_META[selectedCt.group].bg,
                      color: CONTRACT_GROUP_META[selectedCt.group].badgeText,
                    }}
                  >
                    {CONTRACT_GROUP_META[selectedCt.group].label}
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>{selectedCt.name}</h3>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>
          </div>

          <div style={{ padding: 18, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Bảng quy tắc áp dụng */}
            <table className="erp-table">
              <tbody>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Thời hạn mặc định</td>
                  <td style={{ fontWeight: 700, textAlign: 'right' }}>{selectedCt.duration}</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Tỷ lệ lương hưởng</td>
                  <td className="mono" style={{ fontWeight: 700, color: '#4f46e5', textAlign: 'right' }}>{selectedCt.salaryPct}%</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Chế độ BHXH</td>
                  <td style={{ fontWeight: 700, color: selectedCt.hasBhxh ? '#059669' : '#64748b', textAlign: 'right' }}>
                    {selectedCt.hasBhxh ? 'Đóng BHXH bắt buộc' : 'Không đóng BHXH'}
                  </td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Quy tắc thuế TNCN</td>
                  <td style={{ fontWeight: 600, textAlign: 'right' }}>{selectedCt.taxRule}</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Tính phép năm (12 ngày)</td>
                  <td style={{ fontWeight: 600, textAlign: 'right' }}>{selectedCt.annualLeave ? 'Có hưởng phép năm' : 'Không'}</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Cảnh báo trước hết hạn</td>
                  <td style={{ fontWeight: 600, textAlign: 'right' }}>
                    {selectedCt.remindDays > 0 ? `${selectedCt.remindDays} ngày` : 'Không giới hạn'}
                  </td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Bước chuyển tiếp</td>
                  <td className="mono" style={{ fontWeight: 700, color: '#4f46e5', textAlign: 'right' }}>
                    {selectedCt.nextType || '—'}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Đối tượng & Lưu ý pháp lý */}
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Đối tượng &amp; Lưu ý pháp lý
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.5, color: '#334155', background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #f1f5f9' }}>
                {selectedCt.note || '—'}
              </div>
            </div>

            {/* Checklist hồ sơ bắt buộc */}
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Checklist hồ sơ bắt buộc khi ký
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {selectedCt.docs.map((doc) => (
                  <div key={doc} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#0f172a' }}>
                    <CheckSquare size={15} color="#059669" />
                    <span>{doc}</span>
                  </div>
                ))}
                {selectedCt.docs.length === 0 && (
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Chưa cấu hình checklist hồ sơ.</span>
                )}
              </div>
            </div>
          </div>

          <div style={{ padding: 14, borderTop: '1px solid var(--border-color)', background: '#f8fafc', display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => openEditModal(selectedCt)}>
              <Edit3 size={13} /> Chỉnh sửa quy tắc
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca' }}
              onClick={() => setDeleteTarget(selectedCt)}
            >
              <Trash2 size={13} /> Xóa
            </button>
          </div>
        </div>
      )}

      {/* MODAL THÊM / SỬA LOẠI HỢP ĐỒNG */}
      {editModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 90, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {editModal.mode === 'create' ? 'Thêm Loại hợp đồng mới' : `Chỉnh sửa: ${editModal.code}`}
              </h3>
              <button type="button" onClick={() => setEditModal(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
                <div className="field">
                  <label>Mã loại HĐ *</label>
                  <input
                    className="input mono"
                    value={editModal.code}
                    onChange={(e) => setEditModal({ ...editModal, code: e.target.value.toUpperCase() })}
                    required
                    placeholder="VD: HDLD-24M"
                  />
                </div>
                <div className="field">
                  <label>Tên loại hợp đồng *</label>
                  <input
                    className="input"
                    value={editModal.name}
                    onChange={(e) => setEditModal({ ...editModal, name: e.target.value })}
                    required
                    placeholder="VD: HĐLĐ Xác định thời hạn 24 tháng"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Nhóm hợp đồng</label>
                  <select
                    className="select"
                    value={editModal.group}
                    onChange={(e) => setEditModal({ ...editModal, group: e.target.value as ContractGroup })}
                  >
                    <option value="labor">HĐLĐ Chính thức</option>
                    <option value="probation">Thử việc / Học việc</option>
                    <option value="outsourced">Khoán &amp; CTV</option>
                  </select>
                </div>
                <div className="field">
                  <label>Thời hạn mặc định</label>
                  <input
                    className="input"
                    value={editModal.duration}
                    onChange={(e) => setEditModal({ ...editModal, duration: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Nhắc trước (ngày)</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    value={editModal.remindDays}
                    onChange={(e) => setEditModal({ ...editModal, remindDays: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>% Lương hưởng</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={100}
                    value={editModal.salaryPct}
                    onChange={(e) => setEditModal({ ...editModal, salaryPct: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Quy tắc thuế TNCN</label>
                  <select
                    className="select"
                    value={editModal.taxRule}
                    onChange={(e) => setEditModal({ ...editModal, taxRule: e.target.value as TaxRule })}
                  >
                    {TAX_RULES.map((tr) => (
                      <option key={tr} value={tr}>
                        {tr}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Đóng BHXH?</label>
                  <select
                    className="select"
                    value={editModal.hasBhxh ? 'yes' : 'no'}
                    onChange={(e) => setEditModal({ ...editModal, hasBhxh: e.target.value === 'yes' })}
                  >
                    <option value="yes">Có đóng BHXH</option>
                    <option value="no">Không đóng</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label>Checklist hồ sơ bắt buộc (cách nhau bởi dấu phẩy)</label>
                <input
                  className="input"
                  value={editModal.docsText}
                  onChange={(e) => setEditModal({ ...editModal, docsText: e.target.value })}
                />
              </div>

              <div className="field">
                <label>Đối tượng áp dụng &amp; Lưu ý pháp lý</label>
                <textarea
                  className="input"
                  rows={3}
                  style={{ height: 'auto', padding: 10 }}
                  value={editModal.note}
                  onChange={(e) => setEditModal({ ...editModal, note: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Đang lưu...' : 'Lưu quy tắc HĐ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XÓA AN TOÀN */}
      {deleteTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 95, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 440, padding: 22, boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <AlertTriangle size={20} color={deleteTarget.activeCount > 0 ? '#d97706' : '#dc2626'} />
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {deleteTarget.activeCount > 0 ? 'Không thể xóa loại hợp đồng đang sử dụng' : 'Xác nhận xóa loại hợp đồng'}
              </h3>
            </div>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 18px' }}>
              {deleteTarget.activeCount > 0
                ? `Loại hợp đồng "${deleteTarget.name}" (${deleteTarget.code}) hiện đang có ${deleteTarget.activeCount} hồ sơ hợp đồng hiệu lực. Vui lòng chuyển đổi hoặc thanh lý hết các hồ sơ này trước khi xóa.`
                : `Bạn chắc chắn muốn xóa loại hợp đồng "${deleteTarget.name}" (${deleteTarget.code})?`}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>
                Đóng
              </button>
              {deleteTarget.activeCount === 0 && (
                <button
                  type="button"
                  className="btn"
                  style={{ background: '#dc2626', color: '#fff' }}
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

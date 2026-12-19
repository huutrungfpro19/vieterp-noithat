'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Search,
  X,
  Plus,
  Copy,
  CheckCircle2,
  AlertTriangle,
  FileSignature,
  RefreshCw,
  Printer,
  Edit3,
  Trash2,
  Ban,
  Clock,
  TrendingUp,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  HrDecisionApiService,
  HrDecisionRecord,
  HrDecisionType,
  HrDecisionStatus,
  DECISION_TYPE_META,
  DECISION_STATUS_META,
  MOCK_HR_DECISIONS,
} from '@/lib/hrDecisionApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

type ViewMode = 'table' | 'pending_queue';

export default function HrDecisionsMasterModule({ specData, onSuiteAction }: Props) {
  const api = useMemo(() => new HrDecisionApiService({ specData, suiteAction: onSuiteAction }), [specData, onSuiteAction]);

  const [decisions, setDecisions] = useState<HrDecisionRecord[]>(() => [...MOCK_HR_DECISIONS]);
  useEffect(() => {
    let mounted = true;
    api.list().then((rows) => {
      if (mounted && rows.length > 0) setDecisions(rows);
    });
    return () => {
      mounted = false;
    };
  }, [api]);

  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | HrDecisionType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | HrDecisionStatus>('all');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedDecision = useMemo(
    () => decisions.find((d) => d.id === selectedId) || null,
    [decisions, selectedId],
  );

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDec, setEditingDec] = useState<HrDecisionRecord | null>(null);
  const [fDecNo, setFDecNo] = useState('');
  const [fType, setFType] = useState<HrDecisionType>('appointment');
  const [fEmpCode, setFEmpCode] = useState('NV001');
  const [fEmpName, setFEmpName] = useState('');
  const [fDept, setFDept] = useState('');
  const [fTitle, setFTitle] = useState('');
  const [fChangeSummary, setFChangeSummary] = useState('');
  const [fEffectiveDate, setFEffectiveDate] = useState('2026-12-15');
  const [fAmount, setFAmount] = useState<number>(0);
  const [fSyncTarget, setFSyncTarget] = useState('Hồ sơ NV • Phụ lục HĐ');
  const [fSigner, setFSigner] = useState('Ong Hữu Trung');
  const [fReason, setFReason] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<HrDecisionRecord | null>(null);

  // Toast
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  const pendingList = useMemo(() => decisions.filter((d) => d.status === 'pending'), [decisions]);

  const stats = useMemo(() => {
    const total = decisions.length;
    const pending = decisions.filter((d) => d.status === 'pending').length;
    const signed = decisions.filter((d) => d.status === 'signed').length;
    const applied = decisions.filter((d) => d.status === 'applied').length;
    const rewardSum = decisions
      .filter((d) => d.type === 'reward' && d.status !== 'cancelled')
      .reduce((s, d) => s + Math.max(0, Number(d.amount || 0)), 0);
    const disciplineSum = decisions
      .filter((d) => d.type === 'discipline' && d.status !== 'cancelled')
      .reduce((s, d) => s + Math.abs(Math.min(0, Number(d.amount || 0))), 0);

    return { total, pending, signed, applied, issued: signed + applied, rewardSum, disciplineSum };
  }, [decisions]);

  const employeeOptions = useMemo(() => {
    if (specData?.employees?.length) {
      return specData.employees.map((e) => {
        const deptName = specData.departments.find((d) => d.dept_id === e.dept_id)?.dept_name || e.dept_id;
        return { code: e.emp_id, name: e.full_name, dept: deptName };
      });
    }
    return decisions.map((d) => ({ code: d.empCode, name: d.empName, dept: d.dept }));
  }, [specData?.employees, specData?.departments, decisions]);

  const filteredDecisions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return decisions.filter((d) => {
      if (typeFilter !== 'all' && d.type !== typeFilter) return false;
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.decNo.toLowerCase().includes(q) ||
        d.empCode.toLowerCase().includes(q) ||
        d.empName.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q)
      );
    });
  }, [decisions, searchTerm, typeFilter, statusFilter]);

  const handleEmpChange = (code: string) => {
    setFEmpCode(code);
    const found = employeeOptions.find((e) => e.code === code);
    if (found) {
      setFEmpName(found.name);
      setFDept(found.dept);
    }
  };

  const openAddModal = () => {
    setEditingDec(null);
    const first = employeeOptions[0] || { code: 'NV001', name: 'Nguyễn Minh Quân', dept: 'Ban Giám Đốc' };
    setFDecNo(`QĐ-NS-2026/${String(decisions.length + 10).padStart(2, '0')}`);
    setFType('appointment');
    setFEmpCode(first.code);
    setFEmpName(first.name);
    setFDept(first.dept);
    setFTitle('');
    setFChangeSummary('');
    setFEffectiveDate('2026-12-15');
    setFAmount(0);
    setFSyncTarget('Hồ sơ NV • Phụ lục HĐ');
    setFSigner('Ong Hữu Trung');
    setFReason('');
    setModalOpen(true);
  };

  const openEditModal = (d: HrDecisionRecord) => {
    setEditingDec(d);
    setFDecNo(d.decNo);
    setFType(d.type);
    setFEmpCode(d.empCode);
    setFEmpName(d.empName);
    setFDept(d.dept);
    setFTitle(d.title);
    setFChangeSummary(d.changeSummary);
    setFEffectiveDate(d.effectiveDate);
    setFAmount(d.amount);
    setFSyncTarget(d.syncTarget);
    setFSigner(d.signer);
    setFReason(d.reason);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const decNo = fDecNo.trim().toUpperCase();
    if (!decNo || !fTitle.trim() || !fChangeSummary.trim()) {
      showToast('Vui lòng nhập đầy đủ Số QĐ, Tiêu đề và Tóm tắt thay đổi', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload: Omit<HrDecisionRecord, 'id'> = {
        decNo,
        type: fType,
        empCode: fEmpCode,
        empName: fEmpName.trim() || fEmpCode,
        dept: fDept.trim(),
        title: fTitle.trim(),
        changeSummary: fChangeSummary.trim(),
        effectiveDate: fEffectiveDate,
        amount: Number(fAmount) || 0,
        syncTarget: fSyncTarget.trim() || 'Hồ sơ NV',
        status: editingDec ? editingDec.status : 'pending',
        signer: fSigner.trim() || 'Ong Hữu Trung',
        reason: fReason.trim(),
      };

      if (editingDec) {
        await api.update(editingDec.id, payload);
        setDecisions((prev) => prev.map((it) => (it.id === editingDec.id ? { ...it, ...payload } : it)));
        showToast(`Đã cập nhật quyết định ${decNo}`);
      } else {
        await api.create(payload);
        const newId = `DC-${Date.now().toString().slice(-4)}`;
        setDecisions((prev) => [{ id: newId, ...payload }, ...prev]);
        showToast(`Đã lập quyết định ${decNo}`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu quyết định', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSign = async (d: HrDecisionRecord) => {
    setSaving(true);
    try {
      await api.approveAndSign(d.id, d.signer);
      setDecisions((prev) => prev.map((it) => (it.id === d.id ? { ...it, status: 'signed' } : it)));
      showToast(`Đã duyệt & ký ban hành ${d.decNo}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi duyệt ký', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (d: HrDecisionRecord) => {
    setSaving(true);
    try {
      await api.cancelDecision(d.id);
      setDecisions((prev) => prev.map((it) => (it.id === d.id ? { ...it, status: 'cancelled' } : it)));
      showToast(`Đã hủy quyết định ${d.decNo}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi hủy quyết định', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncErp = async (d: HrDecisionRecord) => {
    setSaving(true);
    try {
      await api.syncToErp(d);
      setDecisions((prev) => prev.map((it) => (it.id === d.id ? { ...it, status: 'applied' } : it)));
      showToast(`Đã đồng bộ ${d.decNo} sang ${d.syncTarget || 'ERP'}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi đồng bộ ERP', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.destroy(deleteTarget.id, deleteTarget.decNo);
      setDecisions((prev) => prev.filter((it) => it.id !== deleteTarget.id));
      if (selectedId === deleteTarget.id) setSelectedId(null);
      showToast(`Đã xóa quyết định ${deleteTarget.decNo}`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa quyết định', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filteredDecisions, null, 2));
      showToast(`Đã copy JSON (${filteredDecisions.length} quyết định)`);
    } catch {
      showToast('Không thể truy cập clipboard', 'error');
    }
  };

  const handlePrintPdf = () => {
    window.print();
    showToast('Đã mở hộp thoại In / Xuất PDF quyết định');
  };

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

      {/* Top Header */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: '#F5F3FF',
              color: '#7C3AED',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Award size={17} />
          </div>
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0F172A', lineHeight: 1.25 }}>
              2.3 Quản lý Quyết định Nhân sự
            </div>
            <div style={{ fontSize: 12, color: '#64748B', marginTop: 1 }}>
              {stats.total} quyết định • {stats.pending} chờ duyệt ký • {stats.issued} đã ban hành
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <div style={{ position: 'relative', width: 165, minWidth: 140 }}>
            <Search
              size={13}
              style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm số QĐ, NV, tiêu đề..."
              className="input"
              style={{ height: 30, paddingLeft: 27, paddingRight: searchTerm ? 24 : 8, fontSize: 12, borderRadius: 7 }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 2, display: 'flex' }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | HrDecisionType)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả loại QĐ</option>
            <option value="appointment">Bổ nhiệm / Điều chuyển</option>
            <option value="salary_adjust">Điều chỉnh lương</option>
            <option value="reward">Khen thưởng</option>
            <option value="discipline">Kỷ luật / Phạt</option>
            <option value="termination">Nghỉ việc / Thanh lý</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | HrDecisionStatus)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ duyệt ký</option>
            <option value="signed">Đã ký ban hành</option>
            <option value="applied">Đã đồng bộ ERP</option>
            <option value="cancelled">Đã hủy</option>
          </select>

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
                background: viewMode === 'table' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'table' ? '#0F172A' : '#64748B',
              }}
            >
              Sổ quyết định
            </button>
            <button
              type="button"
              onClick={() => setViewMode('pending_queue')}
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
                background: viewMode === 'pending_queue' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'pending_queue' ? '#0F172A' : '#64748B',
              }}
            >
              <span>Chờ duyệt ký</span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '0 6px',
                  borderRadius: 999,
                  background: stats.pending > 0 ? '#FEF3C7' : '#E2E8F0',
                  color: stats.pending > 0 ? '#B45309' : '#475569',
                }}
              >
                {stats.pending}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            style={{
              height: 30,
              padding: '0 12px',
              borderRadius: 7,
              border: 'none',
              background: '#7C3AED',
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
            <span>Lập quyết định</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Tổng quyết định nhân sự</span>
            <Award size={15} color="#7C3AED" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>{stats.total} quyết định</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            Chờ ký: {stats.pending} • Đã ký: {stats.signed} • Đồng bộ: {stats.applied}
          </div>
        </div>

        <div
          onClick={() => setViewMode('pending_queue')}
          style={{
            background: stats.pending > 0 ? '#FFFBEB' : '#FFFFFF',
            border: `1px solid ${stats.pending > 0 ? '#FDE68A' : '#E2E8F0'}`,
            borderRadius: 12,
            padding: '12px 14px',
            cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#B45309', fontWeight: 600 }}>Chờ Giám đốc duyệt ký</span>
            <Clock size={15} color="#D97706" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#B45309', marginTop: 4 }}>{stats.pending} hồ sơ</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Bấm để duyệt &amp; ký ban hành →</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Đã đồng bộ Hồ sơ &amp; Lương</span>
            <RefreshCw size={15} color="#059669" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#059669', marginTop: 4 }}>{stats.applied} quyết định</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Tự động cập nhật sang ERP</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Khen thưởng / Kỷ luật kỳ</span>
            <TrendingUp size={15} color="#2563EB" />
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>
            <span style={{ color: '#059669' }}>+{(stats.rewardSum / 1000000).toFixed(1)}tr</span>
            {' / '}
            <span style={{ color: '#DC2626' }}>-{Math.round(stats.disciplineSum / 1000)}k</span>
          </div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Không tính các quyết định đã hủy</div>
        </div>
      </div>

      {/* View 1: Decisions Table */}
      {viewMode === 'table' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, overflow: 'hidden' }}>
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
              Sổ theo dõi quyết định nhân sự ({filteredDecisions.length}/{decisions.length})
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
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Số QĐ &amp; Loại</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Nhân sự áp dụng</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Nội dung &amp; Thay đổi</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Hiệu lực</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Đồng bộ ERP</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filteredDecisions.map((d) => {
                  const tMeta = DECISION_TYPE_META[d.type];
                  const sMeta = DECISION_STATUS_META[d.status];
                  return (
                    <tr
                      key={d.id}
                      onClick={() => setSelectedId(d.id)}
                      style={{
                        borderBottom: '1px solid #F1F5F9',
                        cursor: 'pointer',
                        background: selectedId === d.id ? '#F5F3FF' : '#FFFFFF',
                      }}
                    >
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0F172A' }}>{d.decNo}</div>
                        <span
                          style={{
                            display: 'inline-block',
                            marginTop: 3,
                            padding: '1px 7px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                            background: tMeta.bg,
                            color: tMeta.text,
                            border: `1px solid ${tMeta.border}`,
                          }}
                        >
                          {tMeta.shortLabel}
                        </span>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>
                          {d.empName}{' '}
                          <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#64748B' }}>({d.empCode})</span>
                        </div>
                        <div style={{ fontSize: 11.5, color: '#64748B' }}>{d.dept}</div>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{d.title}</div>
                        <div style={{ fontSize: 11.5, color: d.type === 'discipline' ? '#B91C1C' : '#059669', fontWeight: 600 }}>
                          {d.changeSummary}
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px', fontWeight: 500, color: '#334155' }}>{d.effectiveDate}</td>
                      <td style={{ padding: '9px 12px', fontSize: 12, color: '#475569' }}>{d.syncTarget}</td>
                      <td style={{ padding: '9px 12px' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 9px',
                            borderRadius: 999,
                            fontSize: 11.5,
                            fontWeight: 600,
                            background: sMeta.bg,
                            color: sMeta.text,
                            border: `1px solid ${sMeta.border}`,
                          }}
                        >
                          {sMeta.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {filteredDecisions.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ padding: 28, textAlign: 'center', color: '#64748B' }}>
                      Không tìm thấy quyết định nào khớp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View 2: Pending Approval Queue */}
      {viewMode === 'pending_queue' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: 12 }}>
          {pendingList.map((d) => {
            const tMeta = DECISION_TYPE_META[d.type];
            return (
              <div
                key={d.id}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #FDE68A',
                  borderTop: '4px solid #F59E0B',
                  borderRadius: 12,
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontFamily: 'monospace', fontSize: 13.5, fontWeight: 700, color: '#0F172A' }}>
                      {d.decNo} • {d.empName} ({d.empCode})
                    </div>
                    <div style={{ fontSize: 12, color: '#64748B' }}>
                      {d.dept} • Hiệu lực: {d.effectiveDate}
                    </div>
                  </div>
                  <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: tMeta.bg, color: tMeta.text }}>
                    {tMeta.shortLabel}
                  </span>
                </div>

                <div style={{ background: '#F8FAFC', borderRadius: 8, padding: 10 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>{d.title}</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#059669', marginTop: 2 }}>{d.changeSummary}</div>
                  <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>{d.reason}</div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSign(d)}
                    style={{
                      height: 30,
                      padding: '0 11px',
                      borderRadius: 7,
                      border: 'none',
                      background: '#2563EB',
                      color: '#FFFFFF',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <FileSignature size={13} /> Duyệt &amp; Ký ngay
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleCancel(d)}
                    style={{
                      height: 30,
                      padding: '0 10px',
                      borderRadius: 7,
                      border: '1px solid #FECACA',
                      background: '#FEF2F2',
                      color: '#B91C1C',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <Ban size={13} /> Hủy
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedId(d.id)}
                    style={{
                      height: 30,
                      padding: '0 10px',
                      borderRadius: 7,
                      border: '1px solid #CBD5E1',
                      background: '#FFFFFF',
                      color: '#334155',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Xem văn bản
                  </button>
                </div>
              </div>
            );
          })}
          {pendingList.length === 0 && (
            <div style={{ gridColumn: '1 / -1', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 28, textAlign: 'center', color: '#059669', fontWeight: 600 }}>
              Tất cả quyết định đã được duyệt ký!
            </div>
          )}
        </div>
      )}

      {/* Right Detail Drawer — Administrative Document Preview */}
      {selectedDecision && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 900, background: 'rgba(15,23,42,0.35)', display: 'flex', justifyContent: 'flex-end' }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 470, height: '100%', background: '#FFFFFF', display: 'flex', flexDirection: 'column', boxShadow: '-10px 0 30px rgba(15,23,42,0.15)' }}
          >
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontFamily: 'monospace', fontSize: 12.5, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#F5F3FF', color: '#6D28D9' }}>
                  {selectedDecision.decNo}
                </span>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 600,
                    background: DECISION_STATUS_META[selectedDecision.status].bg,
                    color: DECISION_STATUS_META[selectedDecision.status].text,
                  }}
                >
                  {DECISION_STATUS_META[selectedDecision.status].label}
                </span>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
              {/* Official Document Preview */}
              <div style={{ border: '1px solid #CBD5E1', borderRadius: 10, padding: 16, background: '#FFFDF9' }}>
                <div style={{ textAlign: 'center', borderBottom: '1px dashed #CBD5E1', paddingBottom: 10, marginBottom: 12 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#0F172A', textTransform: 'uppercase' }}>
                    CÔNG TY TNHH XD NỘI THẤT SĨ TẤN
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Số: {selectedDecision.decNo}</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#0F172A', marginTop: 8 }}>QUYẾT ĐỊNH</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#334155', marginTop: 2 }}>{selectedDecision.title}</div>
                </div>

                <div style={{ fontSize: 12.5, color: '#334155', lineHeight: 1.6, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div>
                    <strong>Căn cứ:</strong> {selectedDecision.reason || 'Quy chế nhân sự & đề xuất của Trưởng bộ phận.'}
                  </div>
                  <div>
                    <strong>Điều 1.</strong> Áp dụng cho Ông/Bà: <strong>{selectedDecision.empName}</strong> (Mã NV:{' '}
                    <span style={{ fontFamily: 'monospace' }}>{selectedDecision.empCode}</span>) — Bộ phận:{' '}
                    <strong>{selectedDecision.dept}</strong>.
                  </div>
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: 9 }}>
                    <div style={{ fontSize: 11.5, color: '#64748B' }}>Nội dung thay đổi / Giá trị áp dụng:</div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: '#059669', marginTop: 2 }}>
                      {selectedDecision.changeSummary}
                    </div>
                  </div>
                  <div>
                    <strong>Điều 2.</strong> Quyết định có hiệu lực kể từ ngày <strong>{selectedDecision.effectiveDate}</strong>.
                    Phạm vi đồng bộ ERP: <strong>{selectedDecision.syncTarget}</strong>.
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10, textAlign: 'center' }}>
                    <div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase' }}>TM. BAN GIÁM ĐỐC</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginTop: 14 }}>
                        {selectedDecision.signer}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ padding: '12px 16px', borderTop: '1px solid #E2E8F0', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedDecision)}
                style={{ height: 34, padding: '0 11px', borderRadius: 8, border: '1px solid #FECACA', background: '#FEF2F2', color: '#B91C1C', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <Trash2 size={14} /> Xóa
              </button>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {selectedDecision.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEditModal(selectedDecision)}
                      style={{ height: 34, padding: '0 12px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <Edit3 size={13} /> Sửa
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSign(selectedDecision)}
                      style={{ height: 34, padding: '0 14px', borderRadius: 8, border: 'none', background: '#2563EB', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    >
                      <FileSignature size={14} /> Duyệt &amp; Ký
                    </button>
                  </>
                )}

                {selectedDecision.status === 'signed' && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrintPdf}
                      style={{ height: 34, padding: '0 11px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <Printer size={13} /> In / PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(selectedDecision)}
                      style={{ height: 34, padding: '0 11px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <Edit3 size={13} /> Sửa
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSyncErp(selectedDecision)}
                      style={{ height: 34, padding: '0 13px', borderRadius: 8, border: 'none', background: '#059669', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    >
                      <RefreshCw size={14} /> Đồng bộ ERP ngay
                    </button>
                  </>
                )}

                {selectedDecision.status === 'applied' && (
                  <>
                    <span style={{ height: 34, padding: '0 10px', borderRadius: 8, background: '#ECFDF5', color: '#047857', fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <CheckCircle2 size={14} /> Đã đồng bộ ERP
                    </span>
                    <button
                      type="button"
                      onClick={handlePrintPdf}
                      style={{ height: 34, padding: '0 12px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <Printer size={13} /> In / PDF
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setModalOpen(false); }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
            style={{ width: '100%', maxWidth: 580, background: '#FFFFFF', borderRadius: 14, overflow: 'hidden', boxShadow: '0 20px 45px rgba(15,23,42,0.2)' }}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                {editingDec ? `Cập nhật quyết định (${editingDec.decNo})` : 'Lập quyết định nhân sự mới'}
              </div>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 11, maxHeight: '75vh', overflowY: 'auto' }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Số quyết định *</label>
                <input type="text" value={fDecNo} onChange={(e) => setFDecNo(e.target.value.toUpperCase())} className="input" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Loại quyết định</label>
                <select value={fType} onChange={(e) => setFType(e.target.value as HrDecisionType)} className="input">
                  <option value="appointment">Bổ nhiệm / Điều chuyển</option>
                  <option value="salary_adjust">Điều chỉnh lương / Nâng bậc</option>
                  <option value="reward">Khen thưởng</option>
                  <option value="discipline">Kỷ luật / Phạt</option>
                  <option value="termination">Nghỉ việc / Thanh lý HĐ</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Nhân sự áp dụng</label>
                <select value={fEmpCode} onChange={(e) => handleEmpChange(e.target.value)} className="input">
                  {employeeOptions.map((emp) => (
                    <option key={emp.code} value={emp.code}>
                      {emp.code} — {emp.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ngày hiệu lực *</label>
                <input type="date" value={fEffectiveDate} onChange={(e) => setFEffectiveDate(e.target.value)} className="input" required />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Tiêu đề quyết định *</label>
                <input type="text" value={fTitle} onChange={(e) => setFTitle(e.target.value)} placeholder="VD: V/v Bổ nhiệm Trưởng nhóm..." className="input" required />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Tóm tắt thay đổi Trước → Sau / Giá trị *</label>
                <input type="text" value={fChangeSummary} onChange={(e) => setFChangeSummary(e.target.value)} placeholder="VD: 11.500.000 → 13.000.000 đ" className="input" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Tác động tài chính (VNĐ)</label>
                <input type="number" value={fAmount} onChange={(e) => setFAmount(Number(e.target.value))} className="input" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Module đồng bộ đích</label>
                <input type="text" value={fSyncTarget} onChange={(e) => setFSyncTarget(e.target.value)} className="input" />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Căn cứ &amp; Nội dung chi tiết</label>
                <textarea rows={3} value={fReason} onChange={(e) => setFReason(e.target.value)} className="input" style={{ height: 'auto', padding: 9 }} />
              </div>
            </div>

            <div style={{ padding: '12px 18px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end', gap: 8, background: '#F8FAFC' }}>
              <button type="button" disabled={saving} onClick={() => setModalOpen(false)} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Hủy
              </button>
              <button type="submit" disabled={saving} style={{ height: 34, padding: '0 16px', borderRadius: 8, border: 'none', background: '#7C3AED', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                {saving ? 'Đang lưu...' : 'Lưu quyết định'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Modal */}
      {deleteTarget && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setDeleteTarget(null); }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 400, background: '#FFFFFF', borderRadius: 14, padding: 18 }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Xác nhận xóa quyết định</div>
            <div style={{ fontSize: 13, color: '#475569', marginBottom: 16 }}>
              Bạn có chắc muốn xóa quyết định <strong>{deleteTarget.decNo}</strong> không?
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setDeleteTarget(null)} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Hủy
              </button>
              <button type="button" disabled={saving} onClick={handleConfirmDelete} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: 'none', background: '#DC2626', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

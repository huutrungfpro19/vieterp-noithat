'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Search,
  X,
  Plus,
  Copy,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FilePlus2,
  Edit3,
  Trash2,
  Calendar,
  ShieldCheck,
  Wallet,
  Paperclip,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  LaborContractApiService,
  LaborContractRecord,
  LaborContractStatus,
  CONTRACT_TYPE_OPTIONS,
  CONTRACT_STATUS_META,
  MOCK_LABOR_CONTRACTS,
  computeContractStatus,
  daysUntilContractEnd,
} from '@/lib/laborContractApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

type ViewMode = 'table' | 'renewal';

export default function LaborContractsMasterModule({ specData, onSuiteAction }: Props) {
  const api = useMemo(() => new LaborContractApiService({ specData, suiteAction: onSuiteAction }), [specData, onSuiteAction]);

  const [contracts, setContracts] = useState<LaborContractRecord[]>(() => [...MOCK_LABOR_CONTRACTS]);
  useEffect(() => {
    let mounted = true;
    api.list().then((rows) => {
      if (mounted && rows.length > 0) setContracts(rows);
    });
    return () => {
      mounted = false;
    };
  }, [api]);

  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | LaborContractStatus>('all');
  const [showSalary, setShowSalary] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedContract = useMemo(
    () => contracts.find((c) => c.id === selectedId) || null,
    [contracts, selectedId],
  );

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<LaborContractRecord | null>(null);
  const [fContractNo, setFContractNo] = useState('');
  const [fType, setFType] = useState<string>('HĐLĐ 12 tháng');
  const [fEmpCode, setFEmpCode] = useState('NV001');
  const [fStartDate, setFStartDate] = useState('2026-12-10');
  const [fEndDate, setFEndDate] = useState('2027-12-10');
  const [fSalary, setFSalary] = useState<number>(15000000);
  const [fBhxhSalary, setFBhxhSalary] = useState<number>(15000000);
  const [fIsDraft, setFIsDraft] = useState(false);
  const [fNote, setFNote] = useState('');
  const [saving, setSaving] = useState(false);

  // Appendix Modal
  const [appendixModalOpen, setAppendixModalOpen] = useState(false);
  const [appendixText, setAppendixText] = useState('');

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<LaborContractRecord | null>(null);

  // Toast
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  const renewalList = useMemo(
    () => contracts.filter((c) => c.status === 'expiring' || c.status === 'draft'),
    [contracts],
  );

  const stats = useMemo(() => {
    const total = contracts.length;
    const active = contracts.filter((c) => c.status === 'active').length;
    const expiring = contracts.filter((c) => c.status === 'expiring').length;
    const draft = contracts.filter((c) => c.status === 'draft').length;
    const totalSalaryFund = contracts
      .filter((c) => c.status === 'active' || c.status === 'expiring')
      .reduce((s, c) => s + Number(c.salary || 0), 0);
    const totalAppendixes = contracts.reduce((s, c) => s + c.appendixes.length, 0);
    return { total, active, expiring, draft, totalSalaryFund, totalAppendixes };
  }, [contracts]);

  const filteredContracts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return contracts.filter((c) => {
      if (typeFilter !== 'all' && c.type !== typeFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.contractNo.toLowerCase().includes(q) ||
        c.empCode.toLowerCase().includes(q) ||
        c.empName.toLowerCase().includes(q) ||
        c.position.toLowerCase().includes(q)
      );
    });
  }, [contracts, searchTerm, typeFilter, statusFilter]);

  const employeeOptions = useMemo(() => {
    if (specData?.employees?.length) {
      return specData.employees.map((e) => ({ code: e.emp_id, name: e.full_name }));
    }
    return contracts.map((c) => ({ code: c.empCode, name: c.empName }));
  }, [specData?.employees, contracts]);

  const openAddModal = () => {
    setEditingContract(null);
    setFContractNo(`HĐ-2026/${String(contracts.length + 1).padStart(3, '0')}`);
    setFType('HĐLĐ 12 tháng');
    setFEmpCode(employeeOptions[0]?.code || 'NV001');
    setFStartDate('2026-12-10');
    setFEndDate('2027-12-10');
    setFSalary(15000000);
    setFBhxhSalary(15000000);
    setFIsDraft(false);
    setFNote('');
    setModalOpen(true);
  };

  const openEditModal = (c: LaborContractRecord) => {
    setEditingContract(c);
    setFContractNo(c.contractNo);
    setFType(c.type);
    setFEmpCode(c.empCode);
    setFStartDate(c.startDate || '2026-01-01');
    setFEndDate(c.endDate || '');
    setFSalary(c.salary);
    setFBhxhSalary(c.bhxhSalary);
    setFIsDraft(c.status === 'draft');
    setFNote(c.note);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const contractNo = fContractNo.trim().toUpperCase();
    if (!contractNo) {
      showToast('Vui lòng nhập Số hợp đồng', 'error');
      return;
    }
    setSaving(true);
    try {
      const empObj = employeeOptions.find((x) => x.code === fEmpCode);
      const effectiveEnd = fType.includes('Không thời hạn') ? '' : fEndDate;
      const effectiveBhxh = fType.includes('Thử việc') || fType.includes('Khoán') ? 0 : Number(fBhxhSalary) || 0;
      const nextStatus = computeContractStatus(fIsDraft ? 'DRAFT' : 'ACTIVE', effectiveEnd);

      if (editingContract) {
        await api.update(editingContract.id, {
          contractNo,
          empCode: fEmpCode,
          type: fType,
          startDate: fStartDate,
          endDate: effectiveEnd,
          salary: Number(fSalary) || 0,
          bhxhSalary: effectiveBhxh,
          contractStatus: fIsDraft ? 'DRAFT' : 'ACTIVE',
          note: fNote.trim(),
        });
        setContracts((prev) =>
          prev.map((it) =>
            it.id === editingContract.id
              ? {
                  ...it,
                  contractNo,
                  empCode: fEmpCode,
                  empName: empObj?.name || it.empName,
                  type: fType,
                  startDate: fStartDate,
                  endDate: effectiveEnd,
                  salary: Number(fSalary) || 0,
                  bhxhSalary: effectiveBhxh,
                  status: nextStatus,
                  note: fNote.trim(),
                }
              : it,
          ),
        );
        showToast(`Đã cập nhật hợp đồng ${contractNo}`);
      } else {
        await api.create({
          contractNo,
          type: fType,
          empCode: fEmpCode,
          startDate: fStartDate,
          endDate: effectiveEnd,
          salary: Number(fSalary) || 0,
          bhxhSalary: effectiveBhxh,
          appendixes: [],
          note: fNote.trim(),
          isDraft: fIsDraft,
        });
        const newId = `HD-${Date.now().toString().slice(-6)}`;
        setContracts((prev) => [
          {
            id: newId,
            contractNo,
            type: fType,
            empCode: fEmpCode,
            empName: empObj?.name || fEmpCode,
            dept: 'Phòng ban',
            position: 'Nhân viên',
            startDate: fStartDate,
            endDate: effectiveEnd,
            salary: Number(fSalary) || 0,
            bhxhSalary: effectiveBhxh,
            status: nextStatus,
            appendixes: [],
            note: fNote.trim(),
          },
          ...prev,
        ]);
        showToast(`Đã tạo hợp đồng ${contractNo}`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu hợp đồng', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAppendix = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContract || !appendixText.trim()) return;
    const text = appendixText.trim();
    setSaving(true);
    try {
      await api.addAppendix(selectedContract.id, text);
      setContracts((prev) =>
        prev.map((c) => (c.id === selectedContract.id ? { ...c, appendixes: [...c.appendixes, text] } : c)),
      );
      showToast('Đã đính kèm phụ lục hợp đồng mới');
      setAppendixText('');
      setAppendixModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi thêm phụ lục', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmSigned = async (c: LaborContractRecord) => {
    setSaving(true);
    try {
      await api.update(c.id, { contractStatus: 'ACTIVE' });
      setContracts((prev) =>
        prev.map((it) =>
          it.id === c.id ? { ...it, status: computeContractStatus('ACTIVE', it.endDate) } : it,
        ),
      );
      showToast(`Đã xác nhận ký kết hợp đồng ${c.contractNo}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi xác nhận ký', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRenew12M = async (c: LaborContractRecord) => {
    setSaving(true);
    const start = '2026-12-10';
    const end = '2027-12-10';
    const newBhxh = c.bhxhSalary > 0 ? c.bhxhSalary : c.salary;
    try {
      await api.renewToOfficial(c.id, 'HĐLĐ 12 tháng', start, end, newBhxh);
      setContracts((prev) =>
        prev.map((it) =>
          it.id === c.id
            ? {
                ...it,
                type: 'HĐLĐ 12 tháng',
                startDate: start,
                endDate: end,
                bhxhSalary: newBhxh,
                status: 'active',
              }
            : it,
        ),
      );
      showToast(`Đã gia hạn / ký HĐLĐ 12 tháng cho ${c.empName}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi gia hạn hợp đồng', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.remove(deleteTarget.id, deleteTarget.contractNo);
      setContracts((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      if (selectedId === deleteTarget.id) setSelectedId(null);
      showToast(`Đã xóa hợp đồng ${deleteTarget.contractNo}`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa hợp đồng', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(contracts, null, 2));
      showToast(`Đã copy JSON (${contracts.length} hợp đồng)`);
    } catch {
      showToast('Không thể truy cập clipboard', 'error');
    }
  };

  const fmtMoney = (n: number) => (showSalary ? `${n.toLocaleString('vi-VN')} đ` : '••• ••• đ');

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
              background: '#ECFDF5',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FileText size={17} />
          </div>
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0F172A', lineHeight: 1.25 }}>
              2.2 Quản lý Hợp đồng Lao động
            </div>
            <div style={{ fontSize: 12, color: '#64748B', marginTop: 1 }}>
              {stats.total} hợp đồng • {stats.active} đang hiệu lực • {stats.expiring} sắp hết hạn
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
              placeholder="Tìm số HĐ, mã NV, tên..."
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
            onChange={(e) => setTypeFilter(e.target.value)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả loại HĐ</option>
            {CONTRACT_TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | LaborContractStatus)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hiệu lực</option>
            <option value="expiring">Sắp hết hạn</option>
            <option value="draft">Chờ ký</option>
            <option value="terminated">Đã thanh lý</option>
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
              Danh sách HĐ
            </button>
            <button
              type="button"
              onClick={() => setViewMode('renewal')}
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
                background: viewMode === 'renewal' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'renewal' ? '#0F172A' : '#64748B',
              }}
            >
              <span>Cần gia hạn</span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '0 6px',
                  borderRadius: 999,
                  background: renewalList.length > 0 ? '#FEF3C7' : '#E2E8F0',
                  color: renewalList.length > 0 ? '#B45309' : '#475569',
                }}
              >
                {renewalList.length}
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
            <span>Tạo hợp đồng</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Tổng hợp đồng lao động</span>
            <FileText size={15} color="#059669" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>{stats.total} hợp đồng</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            Hiệu lực: {stats.active} • Sắp hết: {stats.expiring} • Chờ ký: {stats.draft}
          </div>
        </div>

        <div
          onClick={() => setViewMode('renewal')}
          style={{
            background: stats.expiring > 0 ? '#FFFBEB' : '#FFFFFF',
            border: `1px solid ${stats.expiring > 0 ? '#FDE68A' : '#E2E8F0'}`,
            borderRadius: 12,
            padding: '12px 14px',
            cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#B45309', fontWeight: 600 }}>Sắp hết hạn (&lt;= 30 ngày)</span>
            <Clock size={15} color="#D97706" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#B45309', marginTop: 4 }}>{stats.expiring} hợp đồng</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Bấm để xem lộ trình gia hạn →</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Quỹ lương HĐ hiệu lực</span>
            <Wallet size={15} color="#2563EB" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>
            {fmtMoney(stats.totalSalaryFund)}
          </div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            {showSalary ? 'Tổng lương cơ bản HĐ đang chạy' : 'Đang ẩn để bảo mật lương'}
          </div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Chờ ký &amp; Phụ lục HĐ</span>
            <Paperclip size={15} color="#7C3AED" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#7C3AED', marginTop: 4 }}>
            {stats.draft} chờ ký • {stats.totalAppendixes} PL
          </div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Phụ lục điều chỉnh lương &amp; phụ cấp</div>
        </div>
      </div>

      {/* View 1: Contract Table */}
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
              Sổ theo dõi hợp đồng ({filteredContracts.length}/{contracts.length} hợp đồng)
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                id="toggleSalaryBtn"
                onClick={() => setShowSalary((s) => !s)}
                style={{
                  height: 28,
                  padding: '0 10px',
                  borderRadius: 6,
                  border: '1px solid #CBD5E1',
                  background: showSalary ? '#EFF6FF' : '#FFFFFF',
                  color: showSalary ? '#1D4ED8' : '#334155',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                {showSalary ? <EyeOff size={13} /> : <Eye size={13} />}
                <span>{showSalary ? 'Ẩn mức lương' : 'Hiện mức lương'}</span>
              </button>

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
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569' }}>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Số HĐ &amp; Loại HĐ</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Nhân viên &amp; Bộ phận</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Thời hạn hiệu lực</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Lương HĐ / Đóng BHXH</th>
                  <th style={{ textAlign: 'center', padding: '9px 12px', fontWeight: 600 }}>Phụ lục</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filteredContracts.map((c) => {
                  const stMeta = CONTRACT_STATUS_META[c.status];
                  const daysLeft = daysUntilContractEnd(c.endDate);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      style={{
                        borderBottom: '1px solid #F1F5F9',
                        cursor: 'pointer',
                        background: selectedId === c.id ? '#ECFDF5' : '#FFFFFF',
                      }}
                    >
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0F172A' }}>{c.contractNo}</div>
                        <div style={{ fontSize: 11.5, color: '#64748B' }}>{c.type}</div>
                      </td>

                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>
                          {c.empName} <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#64748B' }}>({c.empCode})</span>
                        </div>
                        <div style={{ fontSize: 11.5, color: '#64748B' }}>
                          {c.dept} • {c.position}
                        </div>
                      </td>

                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 500, color: '#0F172A' }}>
                          {c.startDate} → {c.endDate || 'Không thời hạn'}
                        </div>
                        {daysLeft !== null && daysLeft <= 30 && (
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#B45309', marginTop: 2 }}>
                            {daysLeft <= 0 ? 'Đã quá hạn' : `Còn ${daysLeft} ngày`}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>{fmtMoney(c.salary)}</div>
                        <div style={{ fontSize: 11.5, color: '#059669' }}>
                          BHXH: {c.bhxhSalary > 0 ? fmtMoney(c.bhxhSalary) : 'Không đóng'}
                        </div>
                      </td>

                      <td style={{ padding: '9px 12px', textAlign: 'center' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11.5,
                            fontWeight: 600,
                            background: c.appendixes.length > 0 ? '#F5F3FF' : '#F1F5F9',
                            color: c.appendixes.length > 0 ? '#6D28D9' : '#64748B',
                          }}
                        >
                          {c.appendixes.length} PL
                        </span>
                      </td>

                      <td style={{ padding: '9px 12px' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 9px',
                            borderRadius: 999,
                            fontSize: 11.5,
                            fontWeight: 600,
                            background: stMeta.bg,
                            color: stMeta.text,
                            border: `1px solid ${stMeta.border}`,
                          }}
                        >
                          {stMeta.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {filteredContracts.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ padding: 28, textAlign: 'center', color: '#64748B' }}>
                      Không tìm thấy hợp đồng nào khớp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View 2: Renewal & Signing Roadmap */}
      {viewMode === 'renewal' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 12 }}>
          {renewalList.map((c) => {
            const daysLeft = daysUntilContractEnd(c.endDate);
            const stMeta = CONTRACT_STATUS_META[c.status];
            return (
              <div
                key={c.id}
                style={{
                  background: '#FFFFFF',
                  border: `1px solid ${c.status === 'draft' ? '#BFDBFE' : '#FDE68A'}`,
                  borderTop: `4px solid ${c.status === 'draft' ? '#2563EB' : '#F59E0B'}`,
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
                      {c.contractNo} • {c.empName}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748B' }}>
                      {c.type} • {c.dept}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: stMeta.bg,
                      color: stMeta.text,
                    }}
                  >
                    {stMeta.label}
                  </span>
                </div>

                <div style={{ fontSize: 12.5, color: '#334155', background: '#F8FAFC', padding: '8px 10px', borderRadius: 8 }}>
                  <div>
                    Hiệu lực: <strong>{c.startDate}</strong> → <strong>{c.endDate || 'Vô thời hạn'}</strong>
                    {daysLeft !== null && daysLeft <= 30 && (
                      <span style={{ color: '#B45309', fontWeight: 700, marginLeft: 6 }}>(Còn {daysLeft} ngày)</span>
                    )}
                  </div>
                  {c.note && <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>{c.note}</div>}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                  {c.status === 'draft' && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleConfirmSigned(c)}
                      style={{
                        height: 29,
                        padding: '0 10px',
                        borderRadius: 7,
                        border: 'none',
                        background: '#2563EB',
                        color: '#FFFFFF',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Xác nhận đã ký
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleRenew12M(c)}
                    style={{
                      height: 29,
                      padding: '0 10px',
                      borderRadius: 7,
                      border: 'none',
                      background: '#059669',
                      color: '#FFFFFF',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Gia hạn / Ký HĐ 12T
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    style={{
                      height: 29,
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
                    Xem chi tiết
                  </button>
                </div>
              </div>
            );
          })}
          {renewalList.length === 0 && (
            <div style={{ gridColumn: '1 / -1', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 28, textAlign: 'center', color: '#059669', fontWeight: 600 }}>
              Không có hợp đồng nào sắp hết hạn hoặc chờ ký!
            </div>
          )}
        </div>
      )}

      {/* Right Detail Drawer */}
      {selectedContract && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 900, background: 'rgba(15,23,42,0.35)', display: 'flex', justifyContent: 'flex-end' }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 440, height: '100%', background: '#FFFFFF', display: 'flex', flexDirection: 'column', boxShadow: '-10px 0 30px rgba(15,23,42,0.15)' }}
          >
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <span style={{ fontFamily: 'monospace', fontSize: 12.5, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#ECFDF5', color: '#047857' }}>
                    {selectedContract.contractNo}
                  </span>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 600,
                      background: CONTRACT_STATUS_META[selectedContract.status].bg,
                      color: CONTRACT_STATUS_META[selectedContract.status].text,
                    }}
                  >
                    {CONTRACT_STATUS_META[selectedContract.status].label}
                  </span>
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', marginTop: 5 }}>
                  {selectedContract.empName} ({selectedContract.empCode})
                </div>
                <div style={{ fontSize: 12, color: '#64748B' }}>
                  {selectedContract.type} • {selectedContract.position}
                </div>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                  <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Calendar size={12} /> Hiệu lực từ – đến
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, marginTop: 3 }}>
                    {selectedContract.startDate} → {selectedContract.endDate || 'Vô thời hạn'}
                  </div>
                </div>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Bộ phận</div>
                  <div style={{ fontSize: 13, fontWeight: 700, marginTop: 3 }}>{selectedContract.dept}</div>
                </div>
                <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: 9, padding: 10 }}>
                  <div style={{ fontSize: 11, color: '#047857' }}>Lương cơ bản HĐ</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#047857', marginTop: 3 }}>
                    {fmtMoney(selectedContract.salary)}
                  </div>
                </div>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                  <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <ShieldCheck size={12} /> Nền đóng BHXH
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, marginTop: 3 }}>
                    {selectedContract.bhxhSalary > 0 ? fmtMoney(selectedContract.bhxhSalary) : 'Không đóng BHXH'}
                  </div>
                </div>
              </div>

              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 11 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Ghi chú &amp; Điều khoản bổ sung</div>
                <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.5 }}>{selectedContract.note || '—'}</div>
              </div>

              {/* Appendix Section */}
              <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 10, padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A' }}>
                    Phụ lục hợp đồng ({selectedContract.appendixes.length})
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAppendixText('');
                      setAppendixModalOpen(true);
                    }}
                    style={{
                      height: 26,
                      padding: '0 9px',
                      borderRadius: 6,
                      border: '1px solid #DDD6FE',
                      background: '#F5F3FF',
                      color: '#6D28D9',
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <FilePlus2 size={12} /> Thêm phụ lục
                  </button>
                </div>

                {selectedContract.appendixes.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {selectedContract.appendixes.map((pl, idx) => (
                      <div key={idx} style={{ fontSize: 12.5, padding: '7px 9px', borderRadius: 7, background: '#F8FAFC', border: '1px solid #E2E8F0', color: '#0F172A', fontWeight: 500 }}>
                        {pl}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: '#94A3B8' }}>Chưa có phụ lục đính kèm.</div>
                )}
              </div>
            </div>

            <div style={{ padding: '12px 16px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedContract)}
                style={{ height: 34, padding: '0 12px', borderRadius: 8, border: '1px solid #FECACA', background: '#FEF2F2', color: '#B91C1C', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Trash2 size={14} /> Xóa
              </button>
              <button
                type="button"
                onClick={() => openEditModal(selectedContract)}
                style={{ height: 34, padding: '0 14px', borderRadius: 8, border: 'none', background: '#059669', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Edit3 size={14} /> Chỉnh sửa HĐ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setModalOpen(false); }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
            style={{ width: '100%', maxWidth: 560, background: '#FFFFFF', borderRadius: 14, overflow: 'hidden', boxShadow: '0 20px 45px rgba(15,23,42,0.2)' }}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                {editingContract ? `Chỉnh sửa hợp đồng (${editingContract.contractNo})` : 'Tạo hợp đồng lao động mới'}
              </div>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 11, maxHeight: '75vh', overflowY: 'auto' }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Số hợp đồng *</label>
                <input type="text" value={fContractNo} onChange={(e) => setFContractNo(e.target.value.toUpperCase())} className="input" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Nhân viên</label>
                <select value={fEmpCode} onChange={(e) => setFEmpCode(e.target.value)} className="input">
                  {employeeOptions.map((emp) => (
                    <option key={emp.code} value={emp.code}>
                      {emp.code} — {emp.name}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Loại hợp đồng</label>
                <select value={fType} onChange={(e) => setFType(e.target.value)} className="input">
                  {CONTRACT_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ngày bắt đầu</label>
                <input type="date" value={fStartDate} onChange={(e) => setFStartDate(e.target.value)} className="input" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ngày hết hạn</label>
                <input
                  type="date"
                  value={fEndDate}
                  disabled={fType.includes('Không thời hạn')}
                  onChange={(e) => setFEndDate(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Lương cơ bản HĐ (VNĐ)</label>
                <input type="number" value={fSalary} onChange={(e) => setFSalary(Number(e.target.value))} className="input" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Nền đóng BHXH (VNĐ)</label>
                <input
                  type="number"
                  value={fType.includes('Thử việc') || fType.includes('Khoán') ? 0 : fBhxhSalary}
                  disabled={fType.includes('Thử việc') || fType.includes('Khoán')}
                  onChange={(e) => setFBhxhSalary(Number(e.target.value))}
                  className="input"
                />
              </div>
              <label style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: 12.5, cursor: 'pointer' }}>
                <input type="checkbox" checked={fIsDraft} onChange={(e) => setFIsDraft(e.target.checked)} />
                <span>Lưu ở trạng thái Chờ ký (`draft`)</span>
              </label>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ghi chú &amp; Điều khoản</label>
                <textarea rows={2} value={fNote} onChange={(e) => setFNote(e.target.value)} className="input" style={{ height: 'auto', padding: 9 }} />
              </div>
            </div>

            <div style={{ padding: '12px 18px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end', gap: 8, background: '#F8FAFC' }}>
              <button type="button" disabled={saving} onClick={() => setModalOpen(false)} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Hủy
              </button>
              <button type="submit" disabled={saving} style={{ height: 34, padding: '0 16px', borderRadius: 8, border: 'none', background: '#059669', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                {saving ? 'Đang lưu...' : 'Lưu hợp đồng'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Appendix Modal */}
      {appendixModalOpen && selectedContract && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setAppendixModalOpen(false); }}
        >
          <form onClick={(e) => e.stopPropagation()} onSubmit={handleAddAppendix} style={{ width: '100%', maxWidth: 420, background: '#FFFFFF', borderRadius: 14, padding: 18 }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Thêm phụ lục hợp đồng</div>
            <div style={{ fontSize: 12.5, color: '#64748B', marginBottom: 10 }}>
              Hợp đồng: <strong>{selectedContract.contractNo}</strong> — {selectedContract.empName}
            </div>
            <input
              type="text"
              value={appendixText}
              onChange={(e) => setAppendixText(e.target.value)}
              placeholder="VD: PL-02: Điều chỉnh lương tháng 01/2027"
              className="input"
              required
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
              <button type="button" onClick={() => setAppendixModalOpen(false)} style={{ height: 32, padding: '0 12px', borderRadius: 7, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12, cursor: 'pointer' }}>
                Hủy
              </button>
              <button type="submit" disabled={saving} style={{ height: 32, padding: '0 14px', borderRadius: 7, border: 'none', background: '#6D28D9', color: '#FFFFFF', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                Lưu phụ lục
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
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Xác nhận xóa hợp đồng</div>
            <div style={{ fontSize: 13, color: '#475569', marginBottom: 16 }}>
              Bạn có chắc muốn xóa hợp đồng <strong>{deleteTarget.contractNo}</strong> của <strong>{deleteTarget.empName}</strong> không?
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

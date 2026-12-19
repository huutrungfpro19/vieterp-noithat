'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CalendarCheck2,
  CalendarMinus,
  CheckCircle2,
  Clock,
  Copy,
  FileSpreadsheet,
  Info,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  calcLeaveDays,
  DURATION_LABELS,
  LEAVE_STATUS_META,
  type LeaveDurationType,
  LeaveRequestApiService,
  type LeaveRequestRecord,
} from '@/lib/leaveRequestApiService';

interface Props {
  specData: HrSpecData | null;
  onSuiteAction?: SuiteActionFn;
}

type ViewTab = 'requests' | 'balances';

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

export default function LeaveRequestsMasterModule({ specData, onSuiteAction }: Props) {
  const leaveTypes = useMemo(() => LeaveRequestApiService.getLeaveTypes(specData), [specData]);
  const [requests, setRequests] = useState<LeaveRequestRecord[]>(() =>
    LeaveRequestApiService.getLeaveRequests(undefined, specData),
  );

  useEffect(() => {
    setRequests(LeaveRequestApiService.getLeaveRequests(undefined, specData));
  }, [specData]);

  const balances = useMemo(
    () => LeaveRequestApiService.getEmployeesLeaveBalance(requests, leaveTypes, specData),
    [requests, leaveTypes, specData],
  );

  // Filters
  const [search, setSearch] = useState('');
  const [attFilter, setAttFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewTab, setViewTab] = useState<ViewTab>('requests');

  // Drawer
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedReq = useMemo(
    () => requests.find((r) => r.id === selectedId) || null,
    [requests, selectedId],
  );

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [cEmpCode, setCEmpCode] = useState('');
  const [cAttCode, setCAttCode] = useState('P');
  const [cStartDate, setCStartDate] = useState('2026-12-15');
  const [cEndDate, setCEndDate] = useState('2026-12-15');
  const [cDuration, setCDuration] = useState<LeaveDurationType>('full');
  const [cHandover, setCHandover] = useState('');
  const [cReason, setCReason] = useState('');

  // Reject Modal
  const [rejectTarget, setRejectTarget] = useState<LeaveRequestRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(
    null,
  );

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (attFilter !== 'all' && r.attCode !== attFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (q) {
        const hay = `${r.reqCode} ${r.empCode} ${r.empName} ${r.dept} ${r.reason}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [requests, attFilter, statusFilter, search]);

  const filteredBalances = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return balances;
    return balances.filter((b) =>
      `${b.empCode} ${b.fullName} ${b.dept}`.toLowerCase().includes(q),
    );
  }, [balances, search]);

  const stats = useMemo(() => {
    const total = requests.length;
    const totalDays = requests.reduce((s, r) => s + r.daysCount, 0);
    const pendingCount = requests.filter((r) => r.status === 'pending').length;
    const approvedP = requests.filter((r) => r.status === 'approved' && r.attCode === 'P');
    const approvedPDays = approvedP.reduce((s, r) => s + r.daysCount, 0);
    const bhxhUnpaid = requests.filter((r) => ['Ô', 'TS', 'KL'].includes(r.attCode)).length;
    return {
      total,
      totalDays,
      pendingCount,
      approvedPCount: approvedP.length,
      approvedPDays,
      bhxhUnpaid,
    };
  }, [requests]);

  const openCreateModal = () => {
    setCEmpCode(balances[0]?.empCode || 'NV001');
    setCAttCode(leaveTypes[0]?.code || 'P');
    const today = '2026-12-15';
    setCStartDate(today);
    setCEndDate(today);
    setCDuration('full');
    setCHandover('');
    setCReason('');
    setCreateOpen(true);
  };

  const computedDays = calcLeaveDays(cStartDate, cEndDate, cDuration);
  const selectedCreateType = leaveTypes.find((t) => t.code === cAttCode) || leaveTypes[0];
  const selectedCreateBalance = balances.find((b) => b.empCode === cEmpCode);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cEmpCode || !cStartDate || !cReason.trim()) {
      showToast('Vui lòng nhập đầy đủ Nhân viên, Ngày nghỉ và Lý do', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const empBal = balances.find((b) => b.empCode === cEmpCode);
      const reqCode = `NP-2026/${String(requests.length + 1).padStart(2, '0')}`;
      const created = await LeaveRequestApiService.createLeaveRequest(
        {
          reqCode,
          empCode: cEmpCode,
          empName: empBal?.fullName || cEmpCode,
          dept: empBal?.dept || '—',
          attCode: cAttCode,
          startDate: cStartDate,
          endDate: cDuration === 'full' ? cEndDate || cStartDate : cStartDate,
          durationType: cDuration,
          daysCount: computedDays,
          handoverTo: cHandover.trim(),
          reason: cReason.trim(),
        },
        onSuiteAction,
      );
      setRequests((prev) => [created, ...prev]);
      showToast(`Đã tạo đơn nghỉ phép ${reqCode}`);
      setCreateOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tạo đơn nghỉ phép', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (req: LeaveRequestRecord) => {
    const typeMeta = leaveTypes.find((t) => t.code === req.attCode);
    const deduct = Boolean(typeMeta?.deductAnnualLeave);
    setSubmitting(true);
    try {
      await LeaveRequestApiService.approveLeaveRequest(req, deduct, onSuiteAction);
      setRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: 'approved', rejectReason: '' } : r)),
      );
      showToast(`Đã duyệt đơn ${req.reqCode} & đồng bộ ký hiệu "${req.attCode}" sang bảng công`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi duyệt đơn', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openRejectModal = (req: LeaveRequestRecord) => {
    setRejectTarget(req);
    setRejectReason('');
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      showToast('Vui lòng nhập lý do từ chối bắt buộc', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await LeaveRequestApiService.rejectLeaveRequest(
        rejectTarget.id,
        rejectReason.trim(),
        onSuiteAction,
      );
      setRequests((prev) =>
        prev.map((r) =>
          r.id === rejectTarget.id
            ? { ...r, status: 'rejected', rejectReason: rejectReason.trim() }
            : r,
        ),
      );
      showToast(`Đã từ chối đơn ${rejectTarget.reqCode}`);
      setRejectTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi từ chối đơn', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReopen = async (req: LeaveRequestRecord) => {
    setSubmitting(true);
    try {
      await LeaveRequestApiService.reopenLeaveRequest(req.id, onSuiteAction);
      setRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: 'pending', rejectReason: '' } : r)),
      );
      showToast(`Đã mở lại trạng thái Chờ duyệt cho đơn ${req.reqCode}`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi mở lại đơn', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Mã đơn',
      'Mã NV',
      'Họ tên',
      'Bộ phận',
      'Loại nghỉ',
      'Từ ngày',
      'Đến ngày',
      'Số ngày',
      'Bàn giao',
      'Lý do',
      'Trạng thái',
    ];
    const rows = filteredRequests.map((r) => [
      r.reqCode,
      r.empCode,
      r.empName,
      r.dept,
      r.attCode,
      r.startDate,
      r.endDate,
      String(r.daysCount),
      r.handoverTo,
      r.reason,
      LEAVE_STATUS_META[r.status].label,
    ]);
    const csv =
      '\uFEFF' +
      [header, ...rows]
        .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `don_nghi_phep_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất CSV (${filteredRequests.length} đơn)`, 'info');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filteredRequests, null, 2));
      showToast(`Đã copy ${filteredRequests.length} đơn nghỉ phép (JSON chuẩn NocoBase)`, 'info');
    } catch {
      showToast('Không thể copy vào clipboard', 'error');
    }
  };

  const selectedTypeMeta = selectedReq
    ? leaveTypes.find((t) => t.code === selectedReq.attCode) || leaveTypes[0]
    : null;
  const selectedBalance = selectedReq
    ? balances.find((b) => b.empCode === selectedReq.empCode)
    : null;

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
            background:
              toast.type === 'error'
                ? '#991B1B'
                : toast.type === 'info'
                ? '#1E40AF'
                : '#065F46',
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

      {/* Header & Filters */}
      <div
        className="panel"
        style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: '#EEF2FF',
                color: '#4F46E5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <CalendarMinus size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
                3.5 Quản lý đơn nghỉ phép
              </h1>
              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
                Liên kết Danh mục Loại chấm công (<span className="mono">P, CH, Ô, TS, KL</span>) •
                Tự động trừ quỹ phép năm &amp; đồng bộ bảng công
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                display: 'inline-flex',
                background: '#F1F5F9',
                padding: 3,
                borderRadius: 8,
                border: '1px solid #E2E8F0',
              }}
            >
              <button
                type="button"
                onClick={() => setViewTab('requests')}
                style={{
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: viewTab === 'requests' ? '#FFFFFF' : 'transparent',
                  color: viewTab === 'requests' ? '#4F46E5' : '#475569',
                  boxShadow: viewTab === 'requests' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                Đơn nghỉ phép
              </button>
              <button
                type="button"
                onClick={() => setViewTab('balances')}
                style={{
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: viewTab === 'balances' ? '#FFFFFF' : 'transparent',
                  color: viewTab === 'balances' ? '#4F46E5' : '#475569',
                  boxShadow: viewTab === 'balances' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                Quỹ phép năm
              </button>
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className="btn btn-primary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Plus size={14} /> Tạo đơn nghỉ
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 210px', maxWidth: 270 }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94A3B8',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã đơn, mã NV, tên, lý do..."
              style={{ ...inputStyle, paddingLeft: 30, paddingRight: 26, background: '#F8FAFC' }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute',
                  right: 7,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#94A3B8',
                  display: 'flex',
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <select
            value={attFilter}
            onChange={(e) => setAttFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto' }}
          >
            <option value="all">Tất cả loại nghỉ (Danh mục)</option>
            {leaveTypes.map((t) => (
              <option key={t.code} value={t.code}>
                {t.code} — {t.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto' }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ duyệt</option>
            <option value="approved">Đã duyệt</option>
            <option value="rejected">Từ chối</option>
          </select>
        </div>
      </div>

      {/* KPI Strip (4 cards) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 12,
        }}
      >
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Tổng đơn nghỉ phép
            </span>
            <CalendarCheck2 size={16} color="#4F46E5" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#0F172A' }}>{stats.total}</span>
            <span style={{ fontSize: 12, color: '#64748B' }}>• {stats.totalDays} ngày</span>
          </div>
        </div>

        <div
          className="panel"
          onClick={() => {
            setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending');
            setViewTab('requests');
          }}
          style={{
            padding: '14px 16px',
            cursor: 'pointer',
            borderColor: statusFilter === 'pending' ? '#F59E0B' : undefined,
            background: statusFilter === 'pending' ? '#FFFBEB' : undefined,
          }}
          title="Bấm để lọc nhanh các đơn chờ duyệt"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#B45309', fontWeight: 600 }}>
              Đơn chờ duyệt (Lọc nhanh)
            </span>
            <Clock size={16} color="#D97706" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#D97706' }}>
              {stats.pendingCount}
            </span>
            <span style={{ fontSize: 12, color: '#B45309' }}>cần phê duyệt</span>
          </div>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Đã duyệt trừ phép năm (P)
            </span>
            <CheckCircle2 size={16} color="#059669" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#059669' }}>
              {stats.approvedPCount}
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>({stats.approvedPDays} ngày)</span>
          </div>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Nghỉ BHXH / Không lương
            </span>
            <ShieldCheck size={16} color="#0284C7" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#0284C7' }}>
              {stats.bhxhUnpaid}
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>đơn Ô, TS, KL</span>
          </div>
        </div>
      </div>

      {/* Tab 1: Leave Requests Table */}
      {viewTab === 'requests' && (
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
              Danh sách đơn xin nghỉ phép ({filteredRequests.length})
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={handleExportCsv}
                className="btn btn-secondary btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}
              >
                <FileSpreadsheet size={12} /> Xuất CSV
              </button>
              <button
                type="button"
                onClick={handleCopyJson}
                className="btn btn-secondary btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}
              >
                <Copy size={12} /> Copy JSON (NocoBase)
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Nhân viên &amp; Bộ phận</th>
                  <th>Loại nghỉ (Danh mục)</th>
                  <th>Thời gian nghỉ</th>
                  <th>Số ngày</th>
                  <th>Quỹ phép năm</th>
                  <th>Trạng thái &amp; Duyệt</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((req) => {
                  const typeMeta = leaveTypes.find((t) => t.code === req.attCode);
                  const bal = balances.find((b) => b.empCode === req.empCode);
                  const st = LEAVE_STATUS_META[req.status];
                  return (
                    <tr
                      key={req.id}
                      onClick={() => setSelectedId(req.id)}
                      style={{
                        cursor: 'pointer',
                        background: selectedId === req.id ? '#EEF2FF' : undefined,
                      }}
                    >
                      <td className="mono" style={{ fontWeight: 700, color: '#4F46E5' }}>
                        {req.reqCode}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{req.empName}</div>
                        <div style={{ fontSize: 11.5, color: '#64748B' }}>
                          <span className="mono">{req.empCode}</span> • {req.dept}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span
                            className="mono"
                            style={{
                              padding: '2px 7px',
                              borderRadius: 5,
                              background: '#EEF2FF',
                              color: '#4338CA',
                              fontWeight: 700,
                              fontSize: 11.5,
                            }}
                          >
                            {req.attCode}
                          </span>
                          <span style={{ fontSize: 12.5, color: '#1E293B', fontWeight: 500 }}>
                            {typeMeta?.name || req.attCode}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="mono" style={{ fontSize: 12, fontWeight: 600 }}>
                          {req.startDate === req.endDate
                            ? req.startDate
                            : `${req.startDate} → ${req.endDate}`}
                        </div>
                        <div style={{ fontSize: 11, color: '#64748B' }}>
                          {DURATION_LABELS[req.durationType]}
                        </div>
                      </td>
                      <td className="mono" style={{ fontWeight: 700 }}>
                        {req.daysCount} ngày
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {bal ? (
                          <span>
                            <strong style={{ color: '#059669' }}>{bal.remaining}</strong> /{' '}
                            {bal.stdLeave + bal.carryOver}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: 999,
                              fontSize: 11,
                              fontWeight: 600,
                              background: st.bg,
                              color: st.color,
                              border: `1px solid ${st.border}`,
                            }}
                          >
                            {st.label}
                          </span>
                          {req.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleApprove(req);
                                }}
                                style={{
                                  padding: '2px 8px',
                                  borderRadius: 5,
                                  border: 'none',
                                  background: '#059669',
                                  color: '#FFFFFF',
                                  fontSize: 11,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                Duyệt
                              </button>
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openRejectModal(req);
                                }}
                                style={{
                                  padding: '2px 8px',
                                  borderRadius: 5,
                                  border: '1px solid #FECACA',
                                  background: '#FEF2F2',
                                  color: '#B91C1C',
                                  fontSize: 11,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                Từ chối
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredRequests.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: '#94A3B8', padding: 28 }}>
                      Không có đơn nghỉ phép nào phù hợp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Annual Leave Balances */}
      {viewTab === 'balances' && (
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div className="panel-header" style={{ padding: '12px 16px' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Users size={15} color="#4F46E5" /> Quỹ phép năm nhân sự ({filteredBalances.length})
            </span>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã NV</th>
                  <th>Họ tên</th>
                  <th>Bộ phận</th>
                  <th>Phép chuẩn</th>
                  <th>Tồn năm trước</th>
                  <th>Đã nghỉ (Duyệt)</th>
                  <th>Đang chờ duyệt</th>
                  <th>Còn lại</th>
                </tr>
              </thead>
              <tbody>
                {filteredBalances.map((b) => (
                  <tr key={b.empCode}>
                    <td className="mono" style={{ fontWeight: 700, color: '#4F46E5' }}>
                      {b.empCode}
                    </td>
                    <td style={{ fontWeight: 600, color: '#0F172A' }}>{b.fullName}</td>
                    <td>{b.dept}</td>
                    <td className="mono">{b.stdLeave}</td>
                    <td className="mono">{b.carryOver}</td>
                    <td className="mono" style={{ color: '#0284C7', fontWeight: 600 }}>
                      {b.usedApproved}
                    </td>
                    <td className="mono" style={{ color: '#D97706', fontWeight: 600 }}>
                      {b.pendingDays}
                    </td>
                    <td className="mono" style={{ color: '#059669', fontWeight: 700 }}>
                      {b.remaining} ngày
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Right Detail Drawer */}
      {selectedReq && selectedTypeMeta && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 900,
            display: 'flex',
            justifyContent: 'flex-end',
            background: 'rgba(15, 23, 42, 0.35)',
          }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 470,
              height: '100%',
              background: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-10px 0 30px rgba(15, 23, 42, 0.15)',
            }}
          >
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: '#4F46E5' }}>
                    {selectedReq.reqCode}
                  </span>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 600,
                      background: LEAVE_STATUS_META[selectedReq.status].bg,
                      color: LEAVE_STATUS_META[selectedReq.status].color,
                    }}
                  >
                    {LEAVE_STATUS_META[selectedReq.status].label}
                  </span>
                </div>
                <h2 style={{ margin: '6px 0 2px', fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
                  {selectedReq.empName} ({selectedReq.empCode})
                </h2>
                <div style={{ fontSize: 12, color: '#64748B' }}>{selectedReq.dept}</div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              {/* Linked Attendance Type Rules */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid #C7D2FE',
                  background: '#EEF2FF',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: '#3730A3', marginBottom: 6 }}>
                  Liên kết Danh mục Loại chấm công ({selectedTypeMeta.code} — {selectedTypeMeta.name})
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr',
                    gap: 8,
                    fontSize: 11.5,
                    marginBottom: 8,
                  }}
                >
                  <div style={{ background: '#FFFFFF', padding: '6px 8px', borderRadius: 6 }}>
                    <div style={{ color: '#64748B' }}>% Lương</div>
                    <strong style={{ color: '#0F172A' }}>{selectedTypeMeta.payRatePct}%</strong>
                  </div>
                  <div style={{ background: '#FFFFFF', padding: '6px 8px', borderRadius: 6 }}>
                    <div style={{ color: '#64748B' }}>Trừ phép năm</div>
                    <strong style={{ color: '#0F172A' }}>
                      {selectedTypeMeta.deductAnnualLeave ? 'Có' : 'Không'}
                    </strong>
                  </div>
                  <div style={{ background: '#FFFFFF', padding: '6px 8px', borderRadius: 6 }}>
                    <div style={{ color: '#64748B' }}>Chuyên cần</div>
                    <strong style={{ color: '#0F172A' }}>
                      {selectedTypeMeta.keepDiligenceBonus ? 'Giữ' : 'Mất'}
                    </strong>
                  </div>
                </div>
                <div style={{ fontSize: 11.5, color: '#3730A3', lineHeight: 1.5 }}>
                  Quy định: {selectedTypeMeta.note}
                </div>
              </div>

              {/* Leave Info */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                  background: '#F8FAFC',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  fontSize: 12.5,
                }}
              >
                <div>
                  <strong>Thời gian nghỉ:</strong> {selectedReq.startDate} → {selectedReq.endDate} (
                  {selectedReq.daysCount} ngày • {DURATION_LABELS[selectedReq.durationType]})
                </div>
                <div>
                  <strong>Người nhận bàn giao:</strong> {selectedReq.handoverTo || 'Chưa chỉ định'}
                </div>
                <div>
                  <strong>Lý do:</strong> {selectedReq.reason}
                </div>
                {selectedBalance && (
                  <div>
                    <strong>Quỹ phép năm hiện tại:</strong> Còn{' '}
                    <span style={{ color: '#059669', fontWeight: 700 }}>
                      {selectedBalance.remaining}
                    </span>{' '}
                    / {selectedBalance.stdLeave + selectedBalance.carryOver} ngày
                  </div>
                )}
                {selectedReq.rejectReason && (
                  <div style={{ color: '#B91C1C', fontWeight: 600 }}>
                    Lý do từ chối: {selectedReq.rejectReason}
                  </div>
                )}
              </div>
            </div>

            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid #E2E8F0',
                background: '#F8FAFC',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', gap: 8 }}>
                {selectedReq.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleApprove(selectedReq)}
                      className="btn btn-teal btn-sm"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <CheckCircle2 size={13} /> Duyệt đơn &amp; Đồng bộ công
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => openRejectModal(selectedReq)}
                      className="btn btn-secondary btn-sm"
                      style={{
                        color: '#B91C1C',
                        background: '#FEF2F2',
                        borderColor: '#FECACA',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <Ban size={13} /> Từ chối
                    </button>
                  </>
                )}
                {selectedReq.status !== 'pending' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleReopen(selectedReq)}
                    className="btn btn-secondary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <RotateCcw size={13} /> Mở lại trạng thái Chờ duyệt
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="btn btn-secondary btn-sm"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Leave Request */}
      {createOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(15, 23, 42, 0.45)',
            padding: 16,
          }}
        >
          <form
            onSubmit={handleCreateSubmit}
            style={{
              width: '100%',
              maxWidth: 540,
              background: '#FFFFFF',
              borderRadius: 12,
              border: '1px solid #E2E8F0',
              overflow: 'hidden',
              boxShadow: '0 20px 40px rgba(15, 23, 42, 0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 18px',
                borderBottom: '1px solid #E2E8F0',
              }}
            >
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                Tạo đơn nghỉ phép mới
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Nhân viên *</label>
                  <select
                    value={cEmpCode}
                    onChange={(e) => setCEmpCode(e.target.value)}
                    style={inputStyle}
                  >
                    {balances.map((b) => (
                      <option key={b.empCode} value={b.empCode}>
                        {b.empCode} — {b.fullName} (Còn {b.remaining} phép)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Loại nghỉ (Từ Danh mục) *</label>
                  <select
                    value={cAttCode}
                    onChange={(e) => setCAttCode(e.target.value)}
                    style={inputStyle}
                  >
                    {leaveTypes.map((t) => (
                      <option key={t.code} value={t.code}>
                        {t.code} — {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Automatic Rule Box from Danh mục */}
              {selectedCreateType && (
                <div
                  style={{
                    padding: 10,
                    borderRadius: 8,
                    background: '#EEF2FF',
                    border: '1px solid #C7D2FE',
                    fontSize: 11.5,
                    color: '#3730A3',
                  }}
                >
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Info size={13} /> Quy định tự động ({selectedCreateType.code}): Hưởng{' '}
                    {selectedCreateType.payRatePct}% lương •{' '}
                    {selectedCreateType.deductAnnualLeave ? 'Trừ phép năm' : 'Không trừ phép năm'} •{' '}
                    {selectedCreateType.keepDiligenceBonus ? 'Giữ chuyên cần' : 'Mất chuyên cần'}
                  </div>
                  <div style={{ marginTop: 3 }}>{selectedCreateType.note}</div>
                  {selectedCreateBalance && (
                    <div style={{ marginTop: 3, fontWeight: 600 }}>
                      Quỹ phép hiện có của {selectedCreateBalance.fullName}:{' '}
                      {selectedCreateBalance.remaining} ngày
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Từ ngày *</label>
                  <input
                    type="date"
                    required
                    value={cStartDate}
                    onChange={(e) => setCStartDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Đến ngày *</label>
                  <input
                    type="date"
                    required
                    value={cDuration === 'full' ? cEndDate : cStartDate}
                    disabled={cDuration !== 'full'}
                    onChange={(e) => setCEndDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Thời lượng ({computedDays} ngày)</label>
                  <select
                    value={cDuration}
                    onChange={(e) => setCDuration(e.target.value as LeaveDurationType)}
                    style={inputStyle}
                  >
                    <option value="full">Cả ngày</option>
                    <option value="morning">Buổi sáng (0.5)</option>
                    <option value="afternoon">Buổi chiều (0.5)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Người nhận bàn giao</label>
                <input
                  type="text"
                  value={cHandover}
                  onChange={(e) => setCHandover(e.target.value)}
                  placeholder="VD: Nguyễn Thảo Vy (NV007)"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Lý do xin nghỉ *</label>
                <textarea
                  rows={2}
                  required
                  value={cReason}
                  onChange={(e) => setCReason(e.target.value)}
                  placeholder="Nhập lý do chi tiết..."
                  style={inputStyle}
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                padding: '12px 18px',
                borderTop: '1px solid #E2E8F0',
                background: '#F8FAFC',
              }}
            >
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="btn btn-secondary btn-sm"
              >
                Hủy
              </button>
              <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
                Gửi đơn nghỉ phép
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Reject Reason */}
      {rejectTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(15, 23, 42, 0.45)',
            padding: 16,
          }}
        >
          <form
            onSubmit={handleConfirmReject}
            style={{
              width: '100%',
              maxWidth: 420,
              background: '#FFFFFF',
              borderRadius: 12,
              border: '1px solid #E2E8F0',
              overflow: 'hidden',
              boxShadow: '0 20px 40px rgba(15, 23, 42, 0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 18px',
                borderBottom: '1px solid #E2E8F0',
              }}
            >
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                Từ chối đơn nghỉ ({rejectTarget.reqCode})
              </h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: 18 }}>
              <label style={labelStyle}>Lý do từ chối bắt buộc *</label>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Nhập lý do từ chối..."
                style={inputStyle}
              />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                padding: '12px 18px',
                borderTop: '1px solid #E2E8F0',
                background: '#F8FAFC',
              }}
            >
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="btn btn-secondary btn-sm"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-sm"
                style={{ background: '#DC2626', color: '#FFFFFF', borderColor: '#DC2626' }}
              >
                Xác nhận từ chối
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Coffee,
  Copy,
  FileSpreadsheet,
  Info,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  calcDiffMins,
  MID_SHIFT_MODE_META,
  MID_SHIFT_STATUS_META,
  MidShiftLeaveApiService,
  type MidShiftLeaveRecord,
  type MidShiftModeCode,
} from '@/lib/midShiftLeaveApiService';

interface Props {
  specData: HrSpecData | null;
  onSuiteAction?: SuiteActionFn;
}

type ViewTab = 'requests' | 'punches';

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

export default function MidShiftLeaveModule({ specData, onSuiteAction }: Props) {
  const initData = useMemo(() => MidShiftLeaveApiService.fetchInitData(specData), [specData]);
  const [requests, setRequests] = useState<MidShiftLeaveRecord[]>(initData.requests);

  useEffect(() => {
    setRequests(MidShiftLeaveApiService.fetchInitData(specData).requests);
  }, [specData]);

  // Filters
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('all');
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
  const [cDate, setCDate] = useState('2026-12-10');
  const [cMode, setCMode] = useState<MidShiftModeCode>('KL');
  const [cPlanOut, setCPlanOut] = useState('09:30');
  const [cPlanIn, setCPlanIn] = useState('10:30');
  const [cDevice, setCDevice] = useState('MC-VP-01');
  const [cReason, setCReason] = useState('');

  // Reject Modal
  const [rejectTarget, setRejectTarget] = useState<MidShiftLeaveRecord | null>(null);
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
      if (modeFilter !== 'all' && r.modeCode !== modeFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (q) {
        const hay = `${r.requestCode} ${r.empCode} ${r.empName} ${r.dept} ${r.reason}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [requests, modeFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const total = requests.length;
    const pendingCount = requests.filter((r) => r.status === 'pending').length;
    const totalPlanMins = requests.reduce((s, r) => s + r.planMins, 0);
    const deductKlMins = requests
      .filter((r) => r.status === 'approved' && r.modeCode === 'KL')
      .reduce((s, r) => s + (r.actualMins ?? r.planMins), 0);
    const warningCount = requests.filter(
      (r) =>
        (r.actualMins !== null && r.actualMins > r.planMins) ||
        (r.status === 'pending' && (!r.actualOut || !r.actualIn)),
    ).length;
    return { total, pendingCount, totalPlanMins, deductKlMins, warningCount };
  }, [requests]);

  const openCreateModal = () => {
    setCEmpCode(initData.employees[0]?.empCode || 'NV001');
    setCDate('2026-12-10');
    setCMode('KL');
    setCPlanOut('09:30');
    setCPlanIn('10:30');
    setCDevice(initData.devices[0]?.code || 'MC-VP-01');
    setCReason('');
    setCreateOpen(true);
  };

  const computedPlanMins = calcDiffMins(cPlanOut, cPlanIn);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!computedPlanMins || computedPlanMins <= 0) {
      showToast('Giờ xin vào lại phải lớn hơn giờ xin ra ngoài!', 'error');
      return;
    }
    if (!cReason.trim()) {
      showToast('Vui lòng nhập lý do ra ngoài / nghỉ giữa giờ', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const emp = initData.employees.find((x) => x.empCode === cEmpCode);
      const requestCode = `NGG-2026/${String(requests.length + 1).padStart(2, '0')}`;
      const created = await MidShiftLeaveApiService.create(
        {
          requestCode,
          empCode: cEmpCode,
          empName: emp?.fullName || cEmpCode,
          dept: emp?.dept || '—',
          shiftCode: emp?.shiftCode || 'CA_HC',
          leaveDate: cDate,
          modeCode: cMode,
          planOut: cPlanOut,
          planIn: cPlanIn,
          planMins: computedPlanMins,
          deviceCode: cDevice || null,
          reason: cReason.trim(),
        },
        onSuiteAction,
      );
      setRequests((prev) => [created, ...prev]);
      showToast(`Đã tạo đơn nghỉ giữa giờ ${requestCode}`);
      setCreateOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tạo đơn nghỉ giữa giờ', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (rec: MidShiftLeaveRecord) => {
    setSubmitting(true);
    try {
      await MidShiftLeaveApiService.approve(rec, onSuiteAction);
      const effectiveMins = rec.actualMins ?? rec.planMins;
      const note =
        rec.modeCode === 'KL'
          ? `Đã duyệt • Trừ ${effectiveMins} phút công`
          : rec.modeCode === 'P'
            ? `Đã duyệt • Trừ ${effectiveMins >= 180 ? 0.5 : 0.25} ngày phép năm`
            : 'Đã duyệt • Giữ nguyên 100% công';
      setRequests((prev) =>
        prev.map((r) => (r.id === rec.id ? { ...r, status: 'approved', note } : r)),
      );
      showToast(`Đã duyệt đơn ${rec.requestCode} & đồng bộ bảng công`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi duyệt đơn', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openRejectModal = (rec: MidShiftLeaveRecord) => {
    setRejectTarget(rec);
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
      await MidShiftLeaveApiService.reject(rejectTarget.id, rejectReason.trim(), onSuiteAction);
      setRequests((prev) =>
        prev.map((r) =>
          r.id === rejectTarget.id ? { ...r, status: 'rejected', note: rejectReason.trim() } : r,
        ),
      );
      showToast(`Đã từ chối đơn ${rejectTarget.requestCode}`);
      setRejectTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi từ chối đơn', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReopen = async (rec: MidShiftLeaveRecord) => {
    setSubmitting(true);
    try {
      await MidShiftLeaveApiService.reopen(rec.id, onSuiteAction);
      setRequests((prev) =>
        prev.map((r) =>
          r.id === rec.id ? { ...r, status: 'pending', note: 'Đưa về chờ kiểm tra lại' } : r,
        ),
      );
      showToast(`Đã mở lại trạng thái Chờ duyệt cho ${rec.requestCode}`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi mở lại đơn', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSyncPunches = async () => {
    setSubmitting(true);
    try {
      const next = await MidShiftLeaveApiService.syncActualPunches(
        requests,
        specData,
        onSuiteAction,
      );
      setRequests(next);
      showToast('Đã đối chiếu dữ liệu giờ quẹt thực tế từ máy chấm công', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi đối chiếu log máy CC', 'error');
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
      'Ngày',
      'Loại',
      'Giờ xin ra',
      'Giờ xin vào',
      'Phút xin',
      'Thực tế ra',
      'Thực tế vào',
      'Phút thực tế',
      'Máy CC',
      'Trạng thái',
      'Ghi chú',
    ];
    const rows = filteredRequests.map((r) => [
      r.requestCode,
      r.empCode,
      r.empName,
      r.dept,
      r.leaveDate,
      r.modeCode,
      r.planOut,
      r.planIn,
      String(r.planMins),
      r.actualOut || '—',
      r.actualIn || '—',
      r.actualMins !== null ? String(r.actualMins) : '—',
      r.deviceCode || '—',
      MID_SHIFT_STATUS_META[r.status].label,
      r.note,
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
    a.download = `don_nghi_giua_gio_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất CSV (${filteredRequests.length} đơn)`, 'info');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filteredRequests, null, 2));
      showToast(`Đã copy ${filteredRequests.length} đơn nghỉ giữa giờ (JSON chuẩn NocoBase)`, 'info');
    } catch {
      showToast('Không thể copy vào clipboard', 'error');
    }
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
                background: '#FEF3C7',
                color: '#D97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Coffee size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
                3.6 Quản lý đơn nghỉ giữa giờ
              </h1>
              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
                Xin ra ngoài giữa ca (<span className="mono">KL, CT, P</span>) • Đối chiếu log máy
                chấm công &amp; đồng bộ trừ công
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
                  color: viewTab === 'requests' ? '#D97706' : '#475569',
                  boxShadow: viewTab === 'requests' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                Danh sách đơn
              </button>
              <button
                type="button"
                onClick={() => setViewTab('punches')}
                style={{
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: viewTab === 'punches' ? '#FFFFFF' : 'transparent',
                  color: viewTab === 'punches' ? '#D97706' : '#475569',
                  boxShadow: viewTab === 'punches' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                Đối chiếu log máy CC
              </button>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleSyncPunches}
              className="btn btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <RefreshCw size={13} /> Đối chiếu log máy CC
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="btn btn-sm"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: '#D97706',
                color: '#FFFFFF',
                borderColor: '#D97706',
              }}
            >
              <Plus size={14} /> Tạo đơn nghỉ giữa giờ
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
              placeholder="Tìm mã đơn, mã NV, họ tên, lý do..."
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
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto' }}
          >
            <option value="all">Tất cả chế độ (KL, CT, P)</option>
            <option value="KL">KL — Việc riêng (Trừ phút công)</option>
            <option value="CT">CT — Công việc ngoài / Gặp khách</option>
            <option value="P">P — Trừ quỹ phép theo giờ</option>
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
              Tổng đơn nghỉ giữa giờ
            </span>
            <Coffee size={16} color="#D97706" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#0F172A' }}>{stats.total}</span>
            <span style={{ fontSize: 12, color: '#64748B' }}>đơn trong kỳ</span>
          </div>
        </div>

        <div
          className="panel"
          onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')}
          style={{
            padding: '14px 16px',
            cursor: 'pointer',
            borderColor: statusFilter === 'pending' ? '#D97706' : undefined,
            background: statusFilter === 'pending' ? '#FFFBEB' : undefined,
          }}
          title="Bấm để lọc nhanh đơn chờ duyệt"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#B45309', fontWeight: 600 }}>
              Chờ duyệt (Lọc nhanh)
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
              Tổng phút nghỉ / Trừ công
            </span>
            <CheckCircle2 size={16} color="#059669" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#0F172A' }}>
              {stats.totalPlanMins}p
            </span>
            <span style={{ fontSize: 12, color: '#BE123C', fontWeight: 600 }}>
              (Trừ {stats.deductKlMins}p KL)
            </span>
          </div>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#BE123C', fontWeight: 600 }}>
              Cảnh báo vượt giờ / Thiếu log
            </span>
            <AlertTriangle size={16} color="#E11D48" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#E11D48' }}>
              {stats.warningCount}
            </span>
            <span style={{ fontSize: 12, color: '#BE123C' }}>đơn cần kiểm tra</span>
          </div>
        </div>
      </div>

      {/* Tab 1: Mid-Shift Leave Requests */}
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
              Danh sách đơn nghỉ giữa giờ ({filteredRequests.length})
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
                  <th>Mã đơn &amp; Ngày</th>
                  <th>Nhân viên &amp; Ca</th>
                  <th>Loại chấm công</th>
                  <th>Giờ xin (Ra → Vào)</th>
                  <th>Thực tế máy CC</th>
                  <th>Số phút &amp; Chênh lệch</th>
                  <th>Trạng thái &amp; Duyệt</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((r) => {
                  const m = MID_SHIFT_MODE_META[r.modeCode];
                  const st = MID_SHIFT_STATUS_META[r.status];
                  const diff = r.actualMins !== null ? r.actualMins - r.planMins : null;
                  return (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedId(r.id)}
                      style={{
                        cursor: 'pointer',
                        background: selectedId === r.id ? '#FFFBEB' : undefined,
                      }}
                    >
                      <td>
                        <div className="mono" style={{ fontWeight: 700, color: '#D97706' }}>
                          {r.requestCode}
                        </div>
                        <div className="mono" style={{ fontSize: 11.5, color: '#64748B' }}>
                          {r.leaveDate}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{r.empName}</div>
                        <div style={{ fontSize: 11.5, color: '#64748B' }}>
                          <span className="mono">{r.empCode}</span> • {r.shiftCode}
                        </div>
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            background: m.bg,
                            color: m.color,
                            border: `1px solid ${m.border}`,
                          }}
                        >
                          {m.code} — {m.label}
                        </span>
                      </td>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {r.planOut} → {r.planIn}
                      </td>
                      <td>
                        {r.actualOut && r.actualIn ? (
                          <div>
                            <div className="mono" style={{ fontWeight: 600, color: '#0F172A' }}>
                              {r.actualOut} → {r.actualIn}
                            </div>
                            <div className="mono" style={{ fontSize: 11, color: '#64748B' }}>
                              {r.deviceCode || '—'}
                            </div>
                          </div>
                        ) : (
                          <span style={{ fontSize: 11.5, color: '#94A3B8' }}>Chưa có log</span>
                        )}
                      </td>
                      <td>
                        <div className="mono" style={{ fontWeight: 700 }}>
                          Xin: {r.planMins}p
                        </div>
                        {r.actualMins !== null && (
                          <div
                            className="mono"
                            style={{
                              fontSize: 11.5,
                              fontWeight: 700,
                              color: diff && diff > 0 ? '#DC2626' : '#059669',
                            }}
                          >
                            TT: {r.actualMins}p {diff && diff > 0 ? `(+${diff}p)` : ''}
                          </div>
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
                          {r.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleApprove(r);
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
                                  openRejectModal(r);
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
                      Không có đơn nghỉ giữa giờ nào phù hợp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Machine Punch Comparison */}
      {viewTab === 'punches' && (
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div className="panel-header" style={{ padding: '12px 16px' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
              Đối chiếu giờ xin ra ngoài với log máy chấm công ({filteredRequests.length})
            </span>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Nhân viên</th>
                  <th>Máy chấm công</th>
                  <th>Giờ xin (Ra → Vào)</th>
                  <th>Giờ máy CC (Ra → Vào)</th>
                  <th>Chênh lệch</th>
                  <th>Ghi chú / Cảnh báo</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((r) => {
                  const diff = r.actualMins !== null ? r.actualMins - r.planMins : null;
                  return (
                    <tr key={r.id} onClick={() => setSelectedId(r.id)} style={{ cursor: 'pointer' }}>
                      <td className="mono" style={{ fontWeight: 700, color: '#D97706' }}>
                        {r.requestCode}
                      </td>
                      <td style={{ fontWeight: 600 }}>{r.empName}</td>
                      <td className="mono">{r.deviceCode || '—'}</td>
                      <td className="mono">
                        {r.planOut} → {r.planIn} ({r.planMins}p)
                      </td>
                      <td className="mono">
                        {r.actualOut && r.actualIn
                          ? `${r.actualOut} → ${r.actualIn} (${r.actualMins}p)`
                          : 'Chưa có log'}
                      </td>
                      <td
                        className="mono"
                        style={{
                          fontWeight: 700,
                          color: diff && diff > 0 ? '#DC2626' : '#059669',
                        }}
                      >
                        {diff === null ? '—' : diff > 0 ? `+${diff}p vượt` : `${diff}p`}
                      </td>
                      <td style={{ fontSize: 12, color: '#475569' }}>{r.note || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Right Detail Drawer */}
      {selectedReq && (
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
                  <span className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: '#D97706' }}>
                    {selectedReq.requestCode}
                  </span>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 600,
                      background: MID_SHIFT_STATUS_META[selectedReq.status].bg,
                      color: MID_SHIFT_STATUS_META[selectedReq.status].color,
                    }}
                  >
                    {MID_SHIFT_STATUS_META[selectedReq.status].label}
                  </span>
                </div>
                <h2 style={{ margin: '6px 0 2px', fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
                  {selectedReq.empName} ({selectedReq.empCode})
                </h2>
                <div style={{ fontSize: 12, color: '#64748B' }}>
                  {selectedReq.dept} • {selectedReq.leaveDate} • {selectedReq.shiftCode}
                </div>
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
              {/* Linked Rule Box */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: `1px solid ${MID_SHIFT_MODE_META[selectedReq.modeCode].border}`,
                  background: MID_SHIFT_MODE_META[selectedReq.modeCode].bg,
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: MID_SHIFT_MODE_META[selectedReq.modeCode].color,
                    marginBottom: 4,
                  }}
                >
                  Chế độ áp dụng: {selectedReq.modeCode} —{' '}
                  {MID_SHIFT_MODE_META[selectedReq.modeCode].label}
                </div>
                <div style={{ fontSize: 11.5, color: '#334155', lineHeight: 1.5 }}>
                  {MID_SHIFT_MODE_META[selectedReq.modeCode].ruleText}
                </div>
              </div>

              {/* Plan vs Actual Box */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                  background: '#F8FAFC',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 10,
                  fontSize: 12.5,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Giờ xin ra → vào</div>
                  <div className="mono" style={{ fontWeight: 700, marginTop: 2 }}>
                    {selectedReq.planOut} → {selectedReq.planIn} ({selectedReq.planMins}p)
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Thực tế máy CC</div>
                  <div className="mono" style={{ fontWeight: 700, marginTop: 2 }}>
                    {selectedReq.actualOut && selectedReq.actualIn
                      ? `${selectedReq.actualOut} → ${selectedReq.actualIn} (${selectedReq.actualMins}p)`
                      : 'Chưa có log'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Thiết bị quẹt thẻ</div>
                  <div className="mono" style={{ fontWeight: 600, marginTop: 2 }}>
                    {selectedReq.deviceCode || 'Chưa xác định'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Lý do</div>
                  <div style={{ marginTop: 2, color: '#0F172A' }}>{selectedReq.reason}</div>
                </div>
              </div>

              {selectedReq.note && (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    border: '1px solid #FDE68A',
                    background: '#FFFBEB',
                    fontSize: 12,
                    color: '#92400E',
                  }}
                >
                  <strong>Ghi chú xử lý:</strong> {selectedReq.note}
                </div>
              )}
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
                      <CheckCircle2 size={13} /> Duyệt &amp; Đồng bộ bảng công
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
                    <RotateCcw size={13} /> Mở lại Chờ duyệt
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

      {/* Modal: Create Mid-Shift Leave */}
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
                Tạo đơn nghỉ giữa giờ mới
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
                    {initData.employees.map((emp) => (
                      <option key={emp.empCode} value={emp.empCode}>
                        {emp.empCode} — {emp.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Ngày nghỉ giữa giờ *</label>
                  <input
                    type="date"
                    required
                    value={cDate}
                    onChange={(e) => setCDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Loại chấm công áp dụng *</label>
                <select
                  value={cMode}
                  onChange={(e) => setCMode(e.target.value as MidShiftModeCode)}
                  style={inputStyle}
                >
                  <option value="KL">KL — Việc riêng (Trừ phút công)</option>
                  <option value="CT">CT — Công việc ngoài / Gặp khách</option>
                  <option value="P">P — Trừ quỹ phép theo giờ</option>
                </select>
              </div>

              <div
                style={{
                  padding: 10,
                  borderRadius: 8,
                  background: MID_SHIFT_MODE_META[cMode].bg,
                  border: `1px solid ${MID_SHIFT_MODE_META[cMode].border}`,
                  fontSize: 11.5,
                  color: MID_SHIFT_MODE_META[cMode].color,
                }}
              >
                <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Info size={13} /> {MID_SHIFT_MODE_META[cMode].label}
                </div>
                <div style={{ marginTop: 3, color: '#334155' }}>
                  {MID_SHIFT_MODE_META[cMode].ruleText}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Giờ xin ra ngoài *</label>
                  <input
                    type="time"
                    required
                    value={cPlanOut}
                    onChange={(e) => setCPlanOut(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Giờ xin vào lại *</label>
                  <input
                    type="time"
                    required
                    value={cPlanIn}
                    onChange={(e) => setCPlanIn(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Máy chấm công dự kiến</label>
                  <select
                    value={cDevice}
                    onChange={(e) => setCDevice(e.target.value)}
                    style={inputStyle}
                  >
                    {initData.devices.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ fontSize: 12, fontWeight: 600, color: '#D97706' }}>
                Thời gian xin nghỉ giữa giờ: {computedPlanMins ? `${computedPlanMins} phút` : 'Không hợp lệ (Giờ vào phải > Giờ ra)'}
              </div>

              <div>
                <label style={labelStyle}>Lý do ra ngoài / nghỉ giữa giờ *</label>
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
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-sm"
                style={{ background: '#D97706', color: '#FFFFFF', borderColor: '#D97706' }}
              >
                Gửi đơn nghỉ giữa giờ
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Reject */}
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
                Từ chối đơn ({rejectTarget.requestCode})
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

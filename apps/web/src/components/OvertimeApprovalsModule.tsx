'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  CheckSquare,
  Copy,
  FileSpreadsheet,
  RotateCcw,
  Search,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  OvertimeApprovalApiService,
  type OvertimeApprovalRecord,
  type OtPayMode,
} from '@/lib/overtimeApprovalApiService';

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

export default function OvertimeApprovalsModule({ specData, onSuiteAction }: Props) {
  const [items, setItems] = useState<OvertimeApprovalRecord[]>(() =>
    OvertimeApprovalApiService.list(specData),
  );
  useEffect(() => {
    setItems(OvertimeApprovalApiService.list(specData));
  }, [specData]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(
    null,
  );

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (q) {
        const hay = `${r.approvalCode} ${r.empCode} ${r.empName} ${r.otGroup}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, statusFilter, search]);

  const stats = useMemo(() => {
    const total = items.length;
    const pending = items.filter((i) => i.status === 'pending').length;
    const salaryHours = items
      .filter((i) => i.status === 'approved' && i.payMode === 'salary')
      .reduce((s, i) => s + i.approvedHours, 0);
    const compHours = items
      .filter((i) => i.status === 'approved' && i.payMode === 'comp')
      .reduce((s, i) => s + i.approvedHours, 0);
    return { total, pending, salaryHours, compHours };
  }, [items]);

  const handleApproveOne = async (rec: OvertimeApprovalRecord) => {
    setSubmitting(true);
    try {
      await OvertimeApprovalApiService.approve(rec, onSuiteAction);
      setItems((prev) =>
        prev.map((i) =>
          i.id === rec.id
            ? {
                ...i,
                status: 'approved',
                note:
                  rec.payMode === 'comp'
                    ? `Đã cộng +${rec.approvedHours}h vào quỹ nghỉ bù 3.11`
                    : `Đã đẩy ${rec.approvedHours}h vào ${rec.otGroup}`,
              }
            : i,
        ),
      );
      showToast(`Đã duyệt ${rec.approvalCode}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi duyệt', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBatchApprove = async () => {
    const targets = items.filter((i) => selectedIds.includes(i.id) && i.status === 'pending');
    if (targets.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 dòng Chờ duyệt để duyệt hàng loạt', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await OvertimeApprovalApiService.batchApprove(targets, onSuiteAction);
      setItems((prev) =>
        prev.map((i) =>
          selectedIds.includes(i.id) && i.status === 'pending'
            ? { ...i, status: 'approved', note: `Đã duyệt hàng loạt (${i.approvedHours}h)` }
            : i,
        ),
      );
      setSelectedIds([]);
      showToast(`Đã duyệt hàng loạt ${targets.length} phiếu tăng ca`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi duyệt hàng loạt', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (rec: OvertimeApprovalRecord) => {
    setSubmitting(true);
    try {
      await OvertimeApprovalApiService.reject(rec.id, 'Không duyệt giờ tăng ca', onSuiteAction);
      setItems((prev) => prev.map((i) => (i.id === rec.id ? { ...i, status: 'rejected' } : i)));
      showToast(`Đã từ chối ${rec.approvalCode}`, 'info');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReopen = async (rec: OvertimeApprovalRecord) => {
    setSubmitting(true);
    try {
      await OvertimeApprovalApiService.reopen(rec.id, onSuiteAction);
      setItems((prev) => prev.map((i) => (i.id === rec.id ? { ...i, status: 'pending' } : i)));
      showToast(`Đã mở lại ${rec.approvalCode}`, 'info');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['Mã duyệt', 'Mã NV', 'Họ tên', 'Ngày OT', 'Nhóm OT', 'Giờ KH', 'Giờ TT', 'Giờ duyệt', 'Hình thức', 'Trạng thái'];
    const rows = filtered.map((r) => [
      r.approvalCode, r.empCode, r.empName, r.otDate, r.otGroup, String(r.planHours), String(r.actualHours), String(r.approvedHours), r.payMode === 'comp' ? 'Nghỉ bù' : 'Tính lương OT', r.status,
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `duyet_tang_ca_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất CSV (${filtered.length} dòng)`, 'info');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filtered, null, 2));
      showToast(`Đã copy ${filtered.length} phiếu (JSON chuẩn NocoBase)`, 'info');
    } catch {
      showToast('Không thể copy vào clipboard', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, position: 'relative' }}>
      {toast && (
        <div style={{ position: 'fixed', bottom: 22, right: 22, zIndex: 1200, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 10, background: toast.type === 'error' ? '#991B1B' : toast.type === 'info' ? '#1E40AF' : '#065F46', color: '#FFF', fontSize: 13, fontWeight: 500, boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
          <CheckCircle2 size={16} />
          <span>{toast.msg}</span>
        </div>
      )}

      <div className="panel" style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: '#F5F3FF', color: '#7C3AED', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckSquare size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
                3.9 Duyệt tăng ca (`overtime_approvals`)
              </h1>
              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
                Chỉnh giờ duyệt trực tiếp • Đẩy sang Bảng công 3.4 (Tính lương) hoặc Cộng quỹ Nghỉ bù 3.11
              </div>
            </div>
          </div>

          <button type="button" disabled={submitting} onClick={handleBatchApprove} className="btn btn-primary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <CheckCircle2 size={14} /> Duyệt hàng loạt ({selectedIds.length})
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 260 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mã duyệt, NV, nhóm OT..." style={{ ...inputStyle, paddingLeft: 30, background: '#F8FAFC' }} />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ ...inputStyle, width: 'auto' }}>
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ duyệt</option>
            <option value="approved">Đã duyệt</option>
            <option value="rejected">Từ chối</option>
          </select>
        </div>
      </div>

      {/* 4 KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748B' }}>Tổng phiếu cần duyệt</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div className="panel" onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')} style={{ padding: '14px 16px', cursor: 'pointer' }}>
          <div style={{ fontSize: 12, color: '#B45309', fontWeight: 600 }}>Chờ duyệt (Lọc nhanh)</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#D97706' }}>{stats.pending}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>Giờ OT tính lương (3.4)</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#059669' }}>{stats.salaryHours}h</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#7C3AED', fontWeight: 600 }}>Giờ quy đổi Nghỉ bù (3.11)</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#7C3AED' }}>+{stats.compHours}h</div>
        </div>
      </div>

      <div className="panel" style={{ overflow: 'hidden' }}>
        <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px' }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>Danh sách duyệt giờ tăng ca ({filtered.length})</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={handleExportCsv} className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}><FileSpreadsheet size={12} /> Xuất CSV</button>
            <button type="button" onClick={handleCopyJson} className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}><Copy size={12} /> Copy JSON (NocoBase)</button>
          </div>
        </div>
        <div className="table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 34 }}><input type="checkbox" onChange={(e) => setSelectedIds(e.target.checked ? filtered.filter((x) => x.status === 'pending').map((x) => x.id) : [])} /></th>
                <th>Mã duyệt &amp; Ngày</th>
                <th>Nhân viên</th>
                <th>Nhóm OT</th>
                <th>KH / Thực tế</th>
                <th>Giờ duyệt</th>
                <th>Hình thức</th>
                <th>Trạng thái &amp; Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(r.id)}
                      onChange={(e) =>
                        setSelectedIds((prev) =>
                          e.target.checked ? [...prev, r.id] : prev.filter((id) => id !== r.id),
                        )
                      }
                    />
                  </td>
                  <td>
                    <div className="mono" style={{ fontWeight: 700, color: '#4F46E5' }}>{r.approvalCode}</div>
                    <div className="mono" style={{ fontSize: 11.5, color: '#64748B' }}>{r.otDate}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.empName}</div>
                    <div style={{ fontSize: 11.5, color: '#64748B' }}>{r.empCode}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.otGroup}</div>
                    <div className="mono" style={{ fontSize: 11, color: '#64748B' }}>{r.attCode}</div>
                  </td>
                  <td className="mono">{r.planHours}h / {r.actualHours}h</td>
                  <td>
                    <input
                      type="number"
                      step={0.25}
                      min={0}
                      disabled={r.status !== 'pending'}
                      value={r.approvedHours}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) => (x.id === r.id ? { ...x, approvedHours: Number(e.target.value) || 0 } : x)),
                        )
                      }
                      style={{ ...inputStyle, width: 72, textAlign: 'right', fontWeight: 700 }}
                    />
                  </td>
                  <td>
                    <select
                      disabled={r.status !== 'pending'}
                      value={r.payMode}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) => (x.id === r.id ? { ...x, payMode: e.target.value as OtPayMode } : x)),
                        )
                      }
                      style={{ ...inputStyle, width: 'auto' }}
                    >
                      <option value="salary">Tính lương OT</option>
                      <option value="comp">Quy đổi Nghỉ bù</option>
                    </select>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <span className={`badge ${r.status === 'approved' ? 'badge-success' : r.status === 'rejected' ? 'badge-danger' : 'badge-warning'}`}>
                        {r.status === 'approved' ? 'Đã duyệt' : r.status === 'rejected' ? 'Từ chối' : 'Chờ duyệt'}
                      </span>
                      {r.status === 'pending' ? (
                        <>
                          <button type="button" disabled={submitting} onClick={() => handleApproveOne(r)} style={{ padding: '2px 8px', borderRadius: 5, border: 'none', background: '#059669', color: '#FFF', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>Duyệt</button>
                          <button type="button" disabled={submitting} onClick={() => handleReject(r)} style={{ padding: '2px 8px', borderRadius: 5, border: '1px solid #FECACA', background: '#FEF2F2', color: '#B91C1C', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}><Ban size={10} /></button>
                        </>
                      ) : (
                        <button type="button" disabled={submitting} onClick={() => handleReopen(r)} className="btn btn-secondary btn-sm" style={{ padding: '2px 6px', fontSize: 11 }}><RotateCcw size={11} /> Mở lại</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

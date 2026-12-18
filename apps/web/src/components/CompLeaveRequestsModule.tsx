'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  Hourglass,
  Plus,
  Search,
  X,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  CompLeaveReqApiService,
  type CompLeaveReqRecord,
} from '@/lib/compLeaveReqApiService';
import { CompLeaveSummaryApiService } from '@/lib/compLeaveSummaryApiService';
import { calcHoursBetween } from '@/lib/overtimeRegApiService';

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

export default function CompLeaveRequestsModule({ specData, onSuiteAction }: Props) {
  const [items, setItems] = useState<CompLeaveReqRecord[]>(() =>
    CompLeaveReqApiService.list(specData),
  );
  useEffect(() => {
    setItems(CompLeaveReqApiService.list(specData));
  }, [specData]);

  const balances = useMemo(() => CompLeaveSummaryApiService.listBalances(specData), [specData]);
  const employees = useMemo(() => {
    const raw = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];
    return raw.map((e) => {
      const dept = depts.find((d) => String(d.dept_id) === String(e.dept_id || ''));
      return {
        empCode: String(e.emp_id || ''),
        fullName: String(e.full_name || ''),
        dept: String(dept?.dept_name || e.dept_id || ''),
      };
    });
  }, [specData]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [fEmpCode, setFEmpCode] = useState('');
  const [fDate, setFDate] = useState('2026-12-16');
  const [fStart, setFStart] = useState('13:30');
  const [fEnd, setFEnd] = useState('17:30');
  const [fReason, setFReason] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(
    null,
  );

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const getRemainForEmp = (empCode: string): number => {
    const b = balances.find((x) => x.empCode === empCode);
    return b ? b.remainHours : 0;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (q) {
        const hay = `${r.reqCode} ${r.empCode} ${r.empName} ${r.reason}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, statusFilter, search]);

  const stats = useMemo(() => {
    const total = items.length;
    const pending = items.filter((i) => i.status === 'pending').length;
    const approvedHours = items
      .filter((i) => i.status === 'approved')
      .reduce((s, i) => s + i.hours, 0);
    const exceedCount = items.filter(
      (i) => i.status === 'pending' && i.hours > getRemainForEmp(i.empCode),
    ).length;
    return { total, pending, approvedHours, exceedCount };
  }, [items, balances]);

  const previewHours = calcHoursBetween(fStart, fEnd);
  const previewRemain = getRemainForEmp(fEmpCode);
  const previewExceed = previewHours > previewRemain;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewHours || !fReason.trim()) {
      showToast('Vui lòng nhập giờ nghỉ hợp lệ và lý do', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const emp = employees.find((x) => x.empCode === fEmpCode);
      const reqCode = `DNB-2026/${String(items.length + 1).padStart(2, '0')}`;
      const created = await CompLeaveReqApiService.create(
        {
          reqCode,
          empCode: fEmpCode,
          empName: emp?.fullName || fEmpCode,
          dept: emp?.dept || '—',
          leaveDate: fDate,
          startTime: fStart,
          endTime: fEnd,
          hours: previewHours,
          reason: fReason.trim(),
        },
        onSuiteAction,
      );
      setItems((prev) => [created, ...prev]);
      showToast(`Đã tạo đơn nghỉ bù ${reqCode}`);
      setCreateOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tạo đơn', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (rec: CompLeaveReqRecord) => {
    const remain = getRemainForEmp(rec.empCode);
    if (rec.hours > remain) {
      showToast(`Vượt quỹ nghỉ bù! Quỹ còn ${remain}h < xin nghỉ ${rec.hours}h`, 'error');
      return;
    }
    setSubmitting(true);
    try {
      await CompLeaveReqApiService.approve(rec, onSuiteAction);
      setItems((prev) =>
        prev.map((i) =>
          i.id === rec.id ? { ...i, status: 'approved', note: `Đã trừ ${rec.hours}h quỹ nghỉ bù` } : i,
        ),
      );
      showToast(`Đã duyệt & trừ ${rec.hours}h quỹ nghỉ bù cho ${rec.empName}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi duyệt đơn', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (rec: CompLeaveReqRecord) => {
    setSubmitting(true);
    try {
      await CompLeaveReqApiService.reject(rec.id, 'Không duyệt đơn nghỉ bù', onSuiteAction);
      setItems((prev) => prev.map((i) => (i.id === rec.id ? { ...i, status: 'rejected' } : i)));
      showToast(`Đã từ chối ${rec.reqCode}`, 'info');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['Mã đơn', 'Mã NV', 'Họ tên', 'Ngày nghỉ', 'Giờ', 'Số giờ', 'Quỹ còn', 'Lý do', 'Trạng thái'];
    const rows = filtered.map((r) => [
      r.reqCode, r.empCode, r.empName, r.leaveDate, `${r.startTime}-${r.endTime}`, String(r.hours), String(getRemainForEmp(r.empCode)), r.reason, r.status,
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `don_nghi_bu_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất CSV (${filtered.length} đơn)`, 'info');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filtered, null, 2));
      showToast(`Đã copy ${filtered.length} đơn (JSON chuẩn NocoBase)`, 'info');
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
            <div style={{ width: 38, height: 38, borderRadius: 10, background: '#EEF2FF', color: '#4F46E5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Hourglass size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
                3.10 Đơn nghỉ bù (`compensatory_leave_requests`)
              </h1>
              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
                Đối chiếu tồn quỹ từ 3.11 Tổng hợp nghỉ bù • Tự động chặn duyệt nếu Vượt quỹ
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setFEmpCode(employees[0]?.empCode || 'NV003');
              setFReason('');
              setCreateOpen(true);
            }}
            className="btn btn-primary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Plus size={14} /> Tạo đơn nghỉ bù
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 260 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mã đơn, NV, lý do..." style={{ ...inputStyle, paddingLeft: 30, background: '#F8FAFC' }} />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ ...inputStyle, width: 'auto' }}>
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ duyệt</option>
            <option value="approved">Đã duyệt</option>
            <option value="rejected">Từ chối</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748B' }}>Tổng đơn nghỉ bù</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div className="panel" onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')} style={{ padding: '14px 16px', cursor: 'pointer' }}>
          <div style={{ fontSize: 12, color: '#B45309', fontWeight: 600 }}>Chờ duyệt (Lọc nhanh)</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#D97706' }}>{stats.pending}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>Giờ nghỉ bù đã duyệt</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#059669' }}>{stats.approvedHours}h</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#BE123C', fontWeight: 600 }}>Cảnh báo vượt quỹ</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#E11D48' }}>{stats.exceedCount}</div>
        </div>
      </div>

      <div className="panel" style={{ overflow: 'hidden' }}>
        <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px' }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>Danh sách đơn nghỉ bù ({filtered.length})</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={handleExportCsv} className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}><FileSpreadsheet size={12} /> Xuất CSV</button>
            <button type="button" onClick={handleCopyJson} className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}><Copy size={12} /> Copy JSON (NocoBase)</button>
          </div>
        </div>
        <div className="table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Mã đơn &amp; Ngày</th>
                <th>Nhân viên</th>
                <th>Giờ xin nghỉ</th>
                <th>Quỹ còn lại (3.11)</th>
                <th>Lý do</th>
                <th>Trạng thái &amp; Duyệt</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const remain = getRemainForEmp(r.empCode);
                const exceed = r.status === 'pending' && r.hours > remain;
                return (
                  <tr key={r.id}>
                    <td>
                      <div className="mono" style={{ fontWeight: 700, color: '#4F46E5' }}>{r.reqCode}</div>
                      <div className="mono" style={{ fontSize: 11.5, color: '#64748B' }}>{r.leaveDate}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.empName}</div>
                      <div style={{ fontSize: 11.5, color: '#64748B' }}>{r.empCode}</div>
                    </td>
                    <td className="mono" style={{ fontWeight: 700 }}>{r.startTime}–{r.endTime} ({r.hours}h)</td>
                    <td>
                      <span className="mono" style={{ fontWeight: 700, color: exceed ? '#DC2626' : '#059669' }}>{remain}h</span>
                      {exceed && (
                        <span style={{ marginLeft: 6, padding: '1px 6px', borderRadius: 5, background: '#FEF2F2', color: '#B91C1C', fontSize: 10.5, fontWeight: 700, border: '1px solid #FECACA' }}>
                          <AlertTriangle size={10} style={{ verticalAlign: 'middle' }} /> Vượt quỹ
                        </span>
                      )}
                    </td>
                    <td style={{ fontSize: 12 }}>{r.reason}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className={`badge ${r.status === 'approved' ? 'badge-success' : r.status === 'rejected' ? 'badge-danger' : 'badge-warning'}`}>
                          {r.status === 'approved' ? 'Đã duyệt' : r.status === 'rejected' ? 'Từ chối' : 'Chờ duyệt'}
                        </span>
                        {r.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              disabled={submitting || exceed}
                              onClick={() => handleApprove(r)}
                              style={{
                                padding: '2px 8px',
                                borderRadius: 5,
                                border: 'none',
                                background: exceed ? '#CBD5E1' : '#059669',
                                color: '#FFF',
                                fontSize: 11,
                                fontWeight: 600,
                                cursor: exceed ? 'not-allowed' : 'pointer',
                              }}
                              title={exceed ? 'Vượt quỹ nghỉ bù, không thể duyệt' : 'Duyệt & Trừ quỹ'}
                            >
                              Duyệt &amp; Trừ quỹ
                            </button>
                            <button type="button" disabled={submitting} onClick={() => handleReject(r)} style={{ padding: '2px 7px', borderRadius: 5, border: '1px solid #FECACA', background: '#FEF2F2', color: '#B91C1C', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}><Ban size={10} /></button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15,23,42,0.45)', padding: 16 }}>
          <form onSubmit={handleCreate} style={{ width: '100%', maxWidth: 460, background: '#FFF', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Tạo đơn nghỉ bù mới</h3>
              <button type="button" onClick={() => setCreateOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={16} /></button>
            </div>
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600 }}>Nhân viên *</label>
                <select value={fEmpCode} onChange={(e) => setFEmpCode(e.target.value)} style={inputStyle}>
                  {employees.map((e) => <option key={e.empCode} value={e.empCode}>{e.empCode} — {e.fullName} (Quỹ: {getRemainForEmp(e.empCode)}h)</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Ngày nghỉ</label><input type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} style={inputStyle} /></div>
                <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Từ giờ</label><input type="time" value={fStart} onChange={(e) => setFStart(e.target.value)} style={inputStyle} /></div>
                <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Đến giờ</label><input type="time" value={fEnd} onChange={(e) => setFEnd(e.target.value)} style={inputStyle} /></div>
              </div>
              <div style={{ padding: 8, borderRadius: 8, background: previewExceed ? '#FEF2F2' : '#ECFDF5', color: previewExceed ? '#B91C1C' : '#047857', fontSize: 12, fontWeight: 600 }}>
                Xin nghỉ: {previewHours}h • Quỹ còn: {previewRemain}h {previewExceed ? '— CẢNH BÁO VƯỢT QUỸ!' : '— Hợp lệ'}
              </div>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600 }}>Lý do *</label>
                <textarea rows={2} required value={fReason} onChange={(e) => setFReason(e.target.value)} style={inputStyle} />
              </div>
            </div>
            <div style={{ padding: '12px 18px', borderTop: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setCreateOpen(false)} className="btn btn-secondary btn-sm">Hủy</button>
              <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">Gửi đơn nghỉ bù</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

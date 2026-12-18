'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  Navigation,
  Plus,
  Search,
  X,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import { calcHoursBetween } from '@/lib/overtimeRegApiService';
import {
  TravelTimeApiService,
  type TravelTimeRecord,
} from '@/lib/travelTimeApiService';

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

export default function TravelTimeSummaryModule({ specData, onSuiteAction }: Props) {
  const [items, setItems] = useState<TravelTimeRecord[]>(() =>
    TravelTimeApiService.list(specData),
  );
  useEffect(() => {
    setItems(TravelTimeApiService.list(specData));
  }, [specData]);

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
  const [fDate, setFDate] = useState('2026-12-10');
  const [fRoute, setFRoute] = useState('');
  const [fStart, setFStart] = useState('06:30');
  const [fEnd, setFEnd] = useState('07:30');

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
        const hay = `${r.tripCode} ${r.empCode} ${r.empName} ${r.routeName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, statusFilter, search]);

  const stats = useMemo(() => {
    const total = items.length;
    const pending = items.filter((i) => i.status === 'pending').length;
    const approved = items.filter((i) => i.status === 'approved').length;
    const totalHours = items.reduce((s, i) => s + i.hours, 0);
    return { total, pending, approved, totalHours: Math.round(totalHours * 10) / 10 };
  }, [items]);

  const previewHours = calcHoursBetween(fStart, fEnd);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewHours || !fRoute.trim()) {
      showToast('Vui lòng nhập tuyến đường và khung giờ hợp lệ', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const emp = employees.find((x) => x.empCode === fEmpCode);
      const tripCode = `DD-2026/${String(items.length + 1).padStart(2, '0')}`;
      const created = await TravelTimeApiService.create(
        {
          tripCode,
          empCode: fEmpCode,
          empName: emp?.fullName || fEmpCode,
          dept: emp?.dept || '—',
          travelDate: fDate,
          routeName: fRoute.trim(),
          startTime: fStart,
          endTime: fEnd,
          hours: previewHours,
        },
        onSuiteAction,
      );
      setItems((prev) => [created, ...prev]);
      showToast(`Đã tạo phiếu đi đường ${tripCode}`);
      setCreateOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tạo phiếu', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveToTimesheet = async (rec: TravelTimeRecord) => {
    setSubmitting(true);
    try {
      await TravelTimeApiService.approveToTimesheet(rec, onSuiteAction);
      setItems((prev) =>
        prev.map((i) =>
          i.id === rec.id
            ? { ...i, status: 'approved', note: `Đã chốt ${rec.hours}h vào Tăng ca đi đường` }
            : i,
        ),
      );
      showToast(`Đã chốt ${rec.tripCode} (+${rec.hours}h) vào Tăng ca đi đường trên 3.4`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi chốt bảng công', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['Mã chuyến', 'Mã NV', 'Họ tên', 'Ngày', 'Tuyến đường / Công trình', 'Giờ', 'Số giờ', 'Trạng thái'];
    const rows = filtered.map((r) => [
      r.tripCode, r.empCode, r.empName, r.travelDate, r.routeName, `${r.startTime}-${r.endTime}`, String(r.hours), r.status,
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tong_hop_di_duong_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất CSV (${filtered.length} chuyến)`, 'info');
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
            <div style={{ width: 38, height: 38, borderRadius: 10, background: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Navigation size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
                3.12 Tổng hợp đi đường (`travel_time_summaries`)
              </h1>
              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
                Ghi nhận thời gian di chuyển công trình • Chốt bảng công đồng bộ cột Tăng ca đi đường (3.4)
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setFEmpCode(employees[0]?.empCode || 'NV006');
              setFRoute('');
              setCreateOpen(true);
            }}
            className="btn btn-primary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Plus size={14} /> Thêm phiếu đi đường
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 260 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mã chuyến, NV, tuyến đường..." style={{ ...inputStyle, paddingLeft: 30, background: '#F8FAFC' }} />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ ...inputStyle, width: 'auto' }}>
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ chốt</option>
            <option value="approved">Đã chốt bảng công</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748B' }}>Tổng phiếu đi đường</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div className="panel" onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')} style={{ padding: '14px 16px', cursor: 'pointer' }}>
          <div style={{ fontSize: 12, color: '#B45309', fontWeight: 600 }}>Chờ chốt bảng công</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#D97706' }}>{stats.pending}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>Đã chốt bảng công (3.4)</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#059669' }}>{stats.approved}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#2563EB', fontWeight: 600 }}>Tổng giờ đi đường</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#2563EB' }}>{stats.totalHours}h</div>
        </div>
      </div>

      <div className="panel" style={{ overflow: 'hidden' }}>
        <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px' }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>Danh sách tổng hợp đi đường ({filtered.length})</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={handleExportCsv} className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}><FileSpreadsheet size={12} /> Xuất CSV</button>
            <button type="button" onClick={handleCopyJson} className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}><Copy size={12} /> Copy JSON (NocoBase)</button>
          </div>
        </div>
        <div className="table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Mã chuyến &amp; Ngày</th>
                <th>Nhân viên</th>
                <th>Tuyến đường / Công trình</th>
                <th>Khung giờ</th>
                <th>Số giờ</th>
                <th>Trạng thái &amp; Chốt công</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className="mono" style={{ fontWeight: 700, color: '#2563EB' }}>{r.tripCode}</div>
                    <div className="mono" style={{ fontSize: 11.5, color: '#64748B' }}>{r.travelDate}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.empName}</div>
                    <div style={{ fontSize: 11.5, color: '#64748B' }}>{r.empCode} • {r.dept}</div>
                  </td>
                  <td style={{ fontWeight: 500 }}>{r.routeName}</td>
                  <td className="mono">{r.startTime} → {r.endTime}</td>
                  <td className="mono" style={{ fontWeight: 700 }}>{r.hours}h</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className={`badge ${r.status === 'approved' ? 'badge-success' : 'badge-warning'}`}>
                        {r.status === 'approved' ? 'Đã chốt bảng công' : 'Chờ chốt'}
                      </span>
                      {r.status === 'pending' && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleApproveToTimesheet(r)}
                          style={{ padding: '2px 8px', borderRadius: 5, border: 'none', background: '#059669', color: '#FFF', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
                        >
                          Chốt bảng công
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15,23,42,0.45)', padding: 16 }}>
          <form onSubmit={handleCreate} style={{ width: '100%', maxWidth: 460, background: '#FFF', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Thêm phiếu đi đường</h3>
              <button type="button" onClick={() => setCreateOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={16} /></button>
            </div>
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600 }}>Nhân viên *</label>
                <select value={fEmpCode} onChange={(e) => setFEmpCode(e.target.value)} style={inputStyle}>
                  {employees.map((e) => <option key={e.empCode} value={e.empCode}>{e.empCode} — {e.fullName}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600 }}>Tuyến đường / Công trình *</label>
                <input type="text" required value={fRoute} onChange={(e) => setFRoute(e.target.value)} style={inputStyle} placeholder="VD: Xưởng Củ Chi ↔ Công trình Q2" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Ngày</label><input type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} style={inputStyle} /></div>
                <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Từ giờ</label><input type="time" value={fStart} onChange={(e) => setFStart(e.target.value)} style={inputStyle} /></div>
                <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Đến giờ</label><input type="time" value={fEnd} onChange={(e) => setFEnd(e.target.value)} style={inputStyle} /></div>
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#2563EB' }}>Số giờ đi đường tự tính: {previewHours}h</div>
            </div>
            <div style={{ padding: '12px 18px', borderTop: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setCreateOpen(false)} className="btn btn-secondary btn-sm">Hủy</button>
              <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">Lưu phiếu</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

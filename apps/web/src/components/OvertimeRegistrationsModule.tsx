'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  Copy,
  FileSpreadsheet,
  Info,
  Plus,
  Search,
  X,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  calcHoursBetween,
  DAY_TYPE_RATE,
  OT_MODE_META,
  type OtDayType,
  type OtMode,
  OvertimeRegApiService,
  type OvertimeRegRecord,
  resolveTargetOtGroup,
} from '@/lib/overtimeRegApiService';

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

export default function OvertimeRegistrationsModule({ specData, onSuiteAction }: Props) {
  const [items, setItems] = useState<OvertimeRegRecord[]>(() =>
    OvertimeRegApiService.list(specData),
  );
  useEffect(() => {
    setItems(OvertimeRegApiService.list(specData));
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
  const [modeFilter, setModeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) || null,
    [items, selectedId],
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [fEmpCode, setFEmpCode] = useState('');
  const [fDate, setFDate] = useState('2026-12-12');
  const [fDayType, setFDayType] = useState<OtDayType>('NT');
  const [fMode, setFMode] = useState<OtMode>('TC1');
  const [fStart, setFStart] = useState('17:30');
  const [fEnd, setFEnd] = useState('20:30');
  const [fTask, setFTask] = useState('');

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
      if (modeFilter !== 'all' && r.otMode !== modeFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (q) {
        const hay = `${r.regCode} ${r.empCode} ${r.empName} ${r.task}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, modeFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const total = items.length;
    const pending = items.filter((i) => i.status === 'pending').length;
    const confirmed = items.filter((i) => i.status === 'confirmed').length;
    const totalHours = items
      .filter((i) => i.status !== 'cancelled')
      .reduce((s, i) => s + i.planHours, 0);
    return { total, pending, confirmed, totalHours: Math.round(totalHours * 10) / 10 };
  }, [items]);

  const planHoursPreview = calcHoursBetween(fStart, fEnd);
  const targetPreview = resolveTargetOtGroup(fMode, fDayType);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planHoursPreview || !fTask.trim()) {
      showToast('Vui lòng nhập giờ hợp lệ và nội dung công việc tăng ca', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const emp = employees.find((x) => x.empCode === fEmpCode);
      const regCode = `DKTC-2026/${String(items.length + 1).padStart(2, '0')}`;
      const created = await OvertimeRegApiService.create(
        {
          regCode,
          empCode: fEmpCode,
          empName: emp?.fullName || fEmpCode,
          dept: emp?.dept || '—',
          otDate: fDate,
          dayType: fDayType,
          otMode: fMode,
          startTime: fStart,
          endTime: fEnd,
          planHours: planHoursPreview,
          task: fTask.trim(),
        },
        onSuiteAction,
      );
      setItems((prev) => [created, ...prev]);
      showToast(`Đã tạo phiếu đăng ký ${regCode}`);
      setCreateOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tạo phiếu', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async (rec: OvertimeRegRecord) => {
    setSubmitting(true);
    try {
      await OvertimeRegApiService.confirmAndTransfer(rec, onSuiteAction);
      setItems((prev) =>
        prev.map((i) =>
          i.id === rec.id
            ? { ...i, status: 'confirmed', note: 'Đã tiếp nhận sang 3.8 Kết quả tăng ca' }
            : i,
        ),
      );
      showToast(`Đã tiếp nhận ${rec.regCode} sang 3.8 Kết quả tăng ca`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tiếp nhận', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (rec: OvertimeRegRecord) => {
    setSubmitting(true);
    try {
      await OvertimeRegApiService.cancel(rec.id, onSuiteAction);
      setItems((prev) =>
        prev.map((i) => (i.id === rec.id ? { ...i, status: 'cancelled' } : i)),
      );
      showToast(`Đã hủy phiếu ${rec.regCode}`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi hủy phiếu', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['Mã phiếu', 'Mã NV', 'Họ tên', 'Ngày OT', 'Loại ngày', 'Chế độ OT', 'Giờ', 'Số giờ', 'Công việc', 'Trạng thái'];
    const rows = filtered.map((r) => [
      r.regCode, r.empCode, r.empName, r.otDate, r.dayType, r.otMode, `${r.startTime}-${r.endTime}`, String(r.planHours), r.task, r.status,
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dang_ky_tang_ca_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất CSV (${filtered.length} phiếu)`, 'info');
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

      {/* Header */}
      <div className="panel" style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: '#EEF2FF', color: '#4F46E5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
                3.7 Đăng ký tăng ca (`overtime_registrations`)
              </h1>
              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
                Liên kết Loại ngày công (`NT 150%`, `CN 200%`, `NL 300%`) • Tiếp nhận chuyển sang 3.8 Kết quả tăng ca
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setFEmpCode(employees[0]?.empCode || 'NV001');
              setFTask('');
              setCreateOpen(true);
            }}
            className="btn btn-primary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Plus size={14} /> Đăng ký tăng ca mới
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 260 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mã phiếu, NV, công việc..." style={{ ...inputStyle, paddingLeft: 30, background: '#F8FAFC' }} />
          </div>
          <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value)} style={{ ...inputStyle, width: 'auto' }}>
            <option value="all">Tất cả chế độ OT</option>
            <option value="TC1">TC1 — Tăng ca 1</option>
            <option value="TC2">TC2 — Tăng ca 2</option>
            <option value="CT">CT — Tăng ca công trình</option>
            <option value="DD">DD — Tăng ca đi đường</option>
            <option value="NB">NB — Tăng ca nghỉ bù</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ ...inputStyle, width: 'auto' }}>
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ tiếp nhận</option>
            <option value="confirmed">Đã tiếp nhận (3.8)</option>
            <option value="cancelled">Đã hủy</option>
          </select>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748B' }}>Tổng phiếu đăng ký</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#0F172A' }}>{stats.total}</div>
        </div>
        <div className="panel" onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')} style={{ padding: '14px 16px', cursor: 'pointer' }}>
          <div style={{ fontSize: 12, color: '#B45309', fontWeight: 600 }}>Chờ tiếp nhận (Lọc nhanh)</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#D97706' }}>{stats.pending}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748B' }}>Đã chuyển 3.8 Kết quả</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#059669' }}>{stats.confirmed}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748B' }}>Tổng giờ OT kế hoạch</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#4F46E5' }}>{stats.totalHours}h</div>
        </div>
      </div>

      {/* Table */}
      <div className="panel" style={{ overflow: 'hidden' }}>
        <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px' }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>Danh sách phiếu đăng ký tăng ca ({filtered.length})</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={handleExportCsv} className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}>
              <FileSpreadsheet size={12} /> Xuất CSV
            </button>
            <button type="button" onClick={handleCopyJson} className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}>
              <Copy size={12} /> Copy JSON (NocoBase)
            </button>
          </div>
        </div>
        <div className="table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Mã phiếu</th>
                <th>Nhân viên</th>
                <th>Ngày &amp; Loại ngày</th>
                <th>Chế độ OT &amp; Khung giờ</th>
                <th>Số giờ KH</th>
                <th>Công việc tăng ca</th>
                <th>Trạng thái &amp; Tiếp nhận</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const target = resolveTargetOtGroup(r.otMode, r.dayType);
                return (
                  <tr key={r.id} onClick={() => setSelectedId(r.id)} style={{ cursor: 'pointer' }}>
                    <td className="mono" style={{ fontWeight: 700, color: '#4F46E5' }}>{r.regCode}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.empName}</div>
                      <div style={{ fontSize: 11.5, color: '#64748B' }}>{r.empCode} • {r.dept}</div>
                    </td>
                    <td>
                      <div className="mono">{r.otDate}</div>
                      <span className="badge badge-info">{r.dayType} ({DAY_TYPE_RATE[r.dayType].pct}%)</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{target.otGroup}</div>
                      <div className="mono" style={{ fontSize: 11.5, color: '#64748B' }}>{r.startTime} → {r.endTime}</div>
                    </td>
                    <td className="mono" style={{ fontWeight: 700 }}>{r.planHours}h</td>
                    <td style={{ maxWidth: 240, fontSize: 12 }}>{r.task}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className={`badge ${r.status === 'confirmed' ? 'badge-success' : r.status === 'cancelled' ? 'badge-danger' : 'badge-warning'}`}>
                          {r.status === 'confirmed' ? 'Đã tiếp nhận' : r.status === 'cancelled' ? 'Đã hủy' : 'Chờ tiếp nhận'}
                        </span>
                        {r.status === 'pending' && (
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={(e) => { e.stopPropagation(); handleConfirm(recOrSelf(r)); }}
                            style={{ padding: '2px 8px', borderRadius: 5, border: 'none', background: '#4F46E5', color: '#FFF', fontSize: 11, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                          >
                            Tiếp nhận <ArrowRight size={11} />
                          </button>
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

      {/* Detail Drawer */}
      {selectedItem && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 900, display: 'flex', justifyContent: 'flex-end', background: 'rgba(15,23,42,0.35)' }} onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 440, height: '100%', background: '#FFF', display: 'flex', flexDirection: 'column', boxShadow: '-10px 0 30px rgba(0,0,0,0.15)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: '#4F46E5' }}>{selectedItem.regCode}</div>
                <h2 style={{ margin: '4px 0', fontSize: 16, fontWeight: 700 }}>{selectedItem.empName}</h2>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
            </div>
            <div style={{ flex: 1, padding: 20, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
              <div><strong>Ngày OT:</strong> {selectedItem.otDate} ({DAY_TYPE_RATE[selectedItem.dayType].label})</div>
              <div><strong>Chế độ:</strong> {OT_MODE_META[selectedItem.otMode].label}</div>
              <div><strong>Khung giờ:</strong> {selectedItem.startTime} → {selectedItem.endTime} ({selectedItem.planHours}h)</div>
              <div><strong>Nội dung công việc:</strong> {selectedItem.task}</div>
              <div><strong>Ghi chú:</strong> {selectedItem.note || '—'}</div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between' }}>
              {selectedItem.status === 'pending' ? (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" onClick={() => handleConfirm(selectedItem)} className="btn btn-primary btn-sm">Tiếp nhận sang 3.8</button>
                  <button type="button" onClick={() => handleCancel(selectedItem)} className="btn btn-secondary btn-sm" style={{ color: '#B91C1C' }}><Ban size={13} /> Hủy</button>
                </div>
              ) : <span />}
              <button type="button" onClick={() => setSelectedId(null)} className="btn btn-secondary btn-sm">Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {createOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15,23,42,0.45)', padding: 16 }}>
          <form onSubmit={handleCreate} style={{ width: '100%', maxWidth: 520, background: '#FFF', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Đăng ký tăng ca mới</h3>
              <button type="button" onClick={() => setCreateOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={16} /></button>
            </div>
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Nhân viên *</label>
                  <select value={fEmpCode} onChange={(e) => setFEmpCode(e.target.value)} style={inputStyle}>
                    {employees.map((e) => <option key={e.empCode} value={e.empCode}>{e.empCode} — {e.fullName}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Ngày tăng ca *</label>
                  <input type="date" required value={fDate} onChange={(e) => setFDate(e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Loại ngày công</label>
                  <select value={fDayType} onChange={(e) => setFDayType(e.target.value as OtDayType)} style={inputStyle}>
                    <option value="NT">NT — Ngày thường (150%)</option>
                    <option value="CN">CN — Chủ nhật (200%)</option>
                    <option value="NL">NL — Ngày lễ / Tết (300%)</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Chế độ tăng ca</label>
                  <select value={fMode} onChange={(e) => setFMode(e.target.value as OtMode)} style={inputStyle}>
                    <option value="TC1">TC1 — Tăng ca 1</option>
                    <option value="TC2">TC2 — Tăng ca 2 (Đêm)</option>
                    <option value="CT">CT — Tăng ca công trình</option>
                    <option value="DD">DD — Tăng ca đi đường</option>
                    <option value="NB">NB — Tăng ca nghỉ bù</option>
                  </select>
                </div>
              </div>
              <div style={{ padding: 10, borderRadius: 8, background: '#EEF2FF', fontSize: 12, color: '#3730A3', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Info size={14} /> Gợi ý hệ số: <strong>{DAY_TYPE_RATE[fDayType].pct}% ({targetPreview.attCode})</strong> • Cột bảng công đích: <strong>{targetPreview.otGroup}</strong>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div><label style={labelStyle}>Bắt đầu</label><input type="time" value={fStart} onChange={(e) => setFStart(e.target.value)} style={inputStyle} /></div>
                <div><label style={labelStyle}>Kết thúc</label><input type="time" value={fEnd} onChange={(e) => setFEnd(e.target.value)} style={inputStyle} /></div>
                <div><label style={labelStyle}>Số giờ dự kiến</label><input type="text" readOnly value={`${planHoursPreview}h`} style={{ ...inputStyle, background: '#F1F5F9', fontWeight: 700 }} /></div>
              </div>
              <div>
                <label style={labelStyle}>Nội dung công việc *</label>
                <textarea rows={2} required value={fTask} onChange={(e) => setFTask(e.target.value)} style={inputStyle} placeholder="Mô tả công việc cần tăng ca..." />
              </div>
            </div>
            <div style={{ padding: '12px 18px', borderTop: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setCreateOpen(false)} className="btn btn-secondary btn-sm">Hủy</button>
              <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">Lưu đăng ký</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function recOrSelf<T>(x: T): T {
  return x;
}

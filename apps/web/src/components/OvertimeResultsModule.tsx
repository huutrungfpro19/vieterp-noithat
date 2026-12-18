'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Copy,
  Edit3,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Timer,
  X,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  OvertimeResultApiService,
  type OvertimeResultRecord,
} from '@/lib/overtimeResultApiService';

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

export default function OvertimeResultsModule({ specData, onSuiteAction }: Props) {
  const [items, setItems] = useState<OvertimeResultRecord[]>(() =>
    OvertimeResultApiService.list(specData),
  );
  useEffect(() => {
    setItems(OvertimeResultApiService.list(specData));
  }, [specData]);

  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [adjustTarget, setAdjustTarget] = useState<OvertimeResultRecord | null>(null);
  const [adjStart, setAdjStart] = useState('');
  const [adjEnd, setAdjEnd] = useState('');
  const [adjDev, setAdjDev] = useState('Sửa tay');
  const [adjNote, setAdjNote] = useState('');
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
      if (stateFilter !== 'all' && r.state !== stateFilter) return false;
      if (q) {
        const hay = `${r.resCode} ${r.empCode} ${r.empName} ${r.otGroup}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, stateFilter, search]);

  const stats = useMemo(() => {
    const total = items.length;
    const matched = items.filter((i) => i.state === 'matched').length;
    const diff = items.filter((i) => i.state === 'diff').length;
    const sent = items.filter((i) => i.state === 'sent').length;
    return { total, matched, diff, sent };
  }, [items]);

  const handleSyncLogs = async () => {
    setSubmitting(true);
    try {
      const next = await OvertimeResultApiService.syncFromMachineLogs(items, specData, onSuiteAction);
      setItems(next);
      showToast('Đã đối chiếu kết quả tăng ca với log Máy CC & Mobile App');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi đối chiếu', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openAdjust = (rec: OvertimeResultRecord) => {
    setAdjustTarget(rec);
    setAdjStart(rec.actualStart || rec.planStart);
    setAdjEnd(rec.actualEnd || rec.planEnd);
    setAdjDev(rec.deviceCode || 'Sửa tay');
    setAdjNote(rec.note || '');
  };

  const handleSaveAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSubmitting(true);
    try {
      const res = await OvertimeResultApiService.adjustActualTime(
        adjustTarget.id,
        {
          actualStart: adjStart,
          actualEnd: adjEnd,
          deviceCode: adjDev,
          note: adjNote,
          planHours: adjustTarget.planHours,
        },
        onSuiteAction,
      );
      setItems((prev) =>
        prev.map((i) =>
          i.id === adjustTarget.id
            ? {
                ...i,
                actualStart: adjStart,
                actualEnd: adjEnd,
                deviceCode: adjDev,
                note: adjNote,
                actualHours: res.actualHours,
                diffHours: res.diffHours,
                state: res.state,
              }
            : i,
        ),
      );
      showToast(`Đã hiệu chỉnh giờ thực tế cho ${adjustTarget.resCode}`);
      setAdjustTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi hiệu chỉnh', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendTo39 = async (rec: OvertimeResultRecord) => {
    setSubmitting(true);
    try {
      await OvertimeResultApiService.sendToApproval39(rec, onSuiteAction);
      setItems((prev) =>
        prev.map((i) =>
          i.id === rec.id ? { ...i, state: 'sent', note: 'Đã chuyển sang 3.9 Duyệt tăng ca' } : i,
        ),
      );
      showToast(`Đã chuyển ${rec.resCode} sang 3.9 Duyệt tăng ca`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi chuyển duyệt', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['Mã KQ', 'Mã NV', 'Họ tên', 'Ngày OT', 'Nhóm OT', 'Giờ KH', 'Giờ TT', 'Chênh lệch', 'Máy CC', 'Trạng thái'];
    const rows = filtered.map((r) => [
      r.resCode, r.empCode, r.empName, r.otDate, r.otGroup, `${r.planStart}-${r.planEnd}`, `${r.actualStart || '—'}-${r.actualEnd || '—'}`, `${r.diffHours}h`, r.deviceCode || '—', r.state,
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ket_qua_tang_ca_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất CSV (${filtered.length} dòng)`, 'info');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filtered, null, 2));
      showToast(`Đã copy ${filtered.length} bản ghi (JSON chuẩn NocoBase)`, 'info');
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
            <div style={{ width: 38, height: 38, borderRadius: 10, background: '#ECFDF5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Timer size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
                3.8 Kết quả tăng ca (`overtime_results`)
              </h1>
              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
                Đối chiếu phiếu 3.7 với Máy CC &amp; Mobile App • Hiệu chỉnh &amp; chuyển sang 3.9 Duyệt tăng ca
              </div>
            </div>
          </div>

          <button type="button" disabled={submitting} onClick={handleSyncLogs} className="btn btn-teal btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <RefreshCw size={13} /> Đối chiếu log Máy &amp; Mobile
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 260 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mã KQ, NV, nhóm OT..." style={{ ...inputStyle, paddingLeft: 30, background: '#F8FAFC' }} />
          </div>
          <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} style={{ ...inputStyle, width: 'auto' }}>
            <option value="all">Tất cả trạng thái</option>
            <option value="matched">Khớp log</option>
            <option value="diff">Chênh lệch / Thiếu log</option>
            <option value="sent">Đã chuyển 3.9</option>
          </select>
        </div>
      </div>

      {/* 4 KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748B' }}>Tổng kết quả tăng ca</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>Khớp giờ máy CC</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#059669' }}>{stats.matched}</div>
        </div>
        <div className="panel" onClick={() => setStateFilter(stateFilter === 'diff' ? 'all' : 'diff')} style={{ padding: '14px 16px', cursor: 'pointer' }}>
          <div style={{ fontSize: 12, color: '#BE123C', fontWeight: 600 }}>Chênh lệch &gt; 0.25h (Lọc nhanh)</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#E11D48' }}>{stats.diff}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#4F46E5', fontWeight: 600 }}>Đã chuyển sang 3.9</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#4F46E5' }}>{stats.sent}</div>
        </div>
      </div>

      <div className="panel" style={{ overflow: 'hidden' }}>
        <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px' }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>Bảng đối chiếu kết quả tăng ca ({filtered.length})</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={handleExportCsv} className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}><FileSpreadsheet size={12} /> Xuất CSV</button>
            <button type="button" onClick={handleCopyJson} className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}><Copy size={12} /> Copy JSON (NocoBase)</button>
          </div>
        </div>
        <div className="table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Mã KQ &amp; Ngày</th>
                <th>Nhân viên</th>
                <th>Nhóm OT &amp; Mã CC</th>
                <th>Giờ Kế hoạch</th>
                <th>Giờ Thực tế</th>
                <th>Chênh lệch</th>
                <th>Trạng thái &amp; Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className="mono" style={{ fontWeight: 700, color: '#4F46E5' }}>{r.resCode}</div>
                    <div className="mono" style={{ fontSize: 11.5, color: '#64748B' }}>{r.otDate}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.empName}</div>
                    <div style={{ fontSize: 11.5, color: '#64748B' }}>{r.empCode}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.otGroup}</div>
                    <span className="mono" style={{ fontSize: 11, color: '#4F46E5' }}>{r.attCode} • {r.deviceCode || 'Chưa có máy'}</span>
                  </td>
                  <td className="mono">{r.planStart}–{r.planEnd} ({r.planHours}h)</td>
                  <td className="mono">
                    {r.actualStart && r.actualEnd ? `${r.actualStart}–${r.actualEnd} (${r.actualHours}h)` : 'Thiếu log'}
                  </td>
                  <td className="mono" style={{ fontWeight: 700, color: Math.abs(r.diffHours) > 0.25 ? '#DC2626' : '#059669' }}>
                    {r.diffHours > 0 ? `+${r.diffHours}h` : `${r.diffHours}h`}
                    {Math.abs(r.diffHours) > 0.25 && <AlertTriangle size={12} style={{ marginLeft: 4, verticalAlign: 'middle' }} />}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span className={`badge ${r.state === 'sent' ? 'badge-success' : r.state === 'diff' ? 'badge-danger' : 'badge-info'}`}>
                        {r.state === 'sent' ? 'Đã chuyển 3.9' : r.state === 'diff' ? 'Chênh lệch' : 'Khớp log'}
                      </span>
                      {r.state !== 'sent' && (
                        <>
                          <button type="button" onClick={() => openAdjust(r)} className="btn btn-secondary btn-sm" style={{ padding: '2px 7px', fontSize: 11 }}>
                            <Edit3 size={11} /> Hiệu chỉnh
                          </button>
                          <button type="button" disabled={submitting} onClick={() => handleSendTo39(r)} style={{ padding: '3px 8px', borderRadius: 5, border: 'none', background: '#4F46E5', color: '#FFF', fontSize: 11, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            Chuyển 3.9 <ArrowRight size={11} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Modal */}
      {adjustTarget && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15,23,42,0.45)', padding: 16 }}>
          <form onSubmit={handleSaveAdjust} style={{ width: '100%', maxWidth: 440, background: '#FFF', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Hiệu chỉnh giờ thực tế ({adjustTarget.resCode})</h3>
              <button type="button" onClick={() => setAdjustTarget(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={16} /></button>
            </div>
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Thực tế vào</label><input type="time" value={adjStart} onChange={(e) => setAdjStart(e.target.value)} style={inputStyle} /></div>
                <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Thực tế ra</label><input type="time" value={adjEnd} onChange={(e) => setAdjEnd(e.target.value)} style={inputStyle} /></div>
              </div>
              <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Nguồn thiết bị / Bổ sung</label><input type="text" value={adjDev} onChange={(e) => setAdjDev(e.target.value)} style={inputStyle} /></div>
              <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Lý do bổ sung log</label><textarea rows={2} value={adjNote} onChange={(e) => setAdjNote(e.target.value)} style={inputStyle} /></div>
            </div>
            <div style={{ padding: '12px 18px', borderTop: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setAdjustTarget(null)} className="btn btn-secondary btn-sm">Hủy</button>
              <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">Lưu hiệu chỉnh</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

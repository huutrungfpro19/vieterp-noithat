'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  History,
  Layers,
  Search,
  X,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import {
  type CompLeaveBalanceRecord,
  CompLeaveSummaryApiService,
} from '@/lib/compLeaveSummaryApiService';

interface Props {
  specData: HrSpecData | null;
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

export default function CompLeaveSummaryModule({ specData }: Props) {
  const balances = useMemo(() => CompLeaveSummaryApiService.listBalances(specData), [specData]);
  const ledger = useMemo(() => CompLeaveSummaryApiService.listLedger(specData), [specData]);

  const [search, setSearch] = useState('');
  const [blockFilter, setBlockFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('2026-12');
  const [selectedEmp, setSelectedEmp] = useState<CompLeaveBalanceRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return balances.filter((b) => {
      if (blockFilter !== 'all' && b.block !== blockFilter) return false;
      if (monthFilter && b.periodMonth !== monthFilter) return false;
      if (q) {
        const hay = `${b.empCode} ${b.empName} ${b.dept}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [balances, blockFilter, monthFilter, search]);

  const stats = useMemo(() => {
    const totalEmp = filtered.length;
    const totalAccrued = filtered.reduce((s, b) => s + b.accruedHours, 0);
    const totalUsed = filtered.reduce((s, b) => s + b.usedHours, 0);
    const totalRemain = filtered.reduce((s, b) => s + b.remainHours, 0);
    return { totalEmp, totalAccrued, totalUsed, totalRemain };
  }, [filtered]);

  const empLedger = useMemo(() => {
    if (!selectedEmp) return [];
    return ledger.filter((l) => l.empCode === selectedEmp.empCode);
  }, [ledger, selectedEmp]);

  const handleExportCsv = () => {
    const header = ['Mã NV', 'Họ tên', 'Khối', 'Bộ phận', 'Tháng', 'Đầu kỳ (h)', 'Tăng mới (h)', 'Đã dùng (h)', 'Còn lại (h)', 'Quy đổi ngày'];
    const rows = filtered.map((b) => [
      b.empCode, b.empName, b.block, b.dept, b.periodMonth, String(b.openHours), String(b.accruedHours), String(b.usedHours), String(b.remainHours), (b.remainHours / 8).toFixed(2),
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tong_hop_nghi_bu_${monthFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất CSV (${filtered.length} nhân sự)`);
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filtered, null, 2));
      showToast(`Đã copy ${filtered.length} số dư nghỉ bù (JSON chuẩn NocoBase)`);
    } catch {
      showToast('Không thể copy vào clipboard');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, position: 'relative' }}>
      {toast && (
        <div style={{ position: 'fixed', bottom: 22, right: 22, zIndex: 1200, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 10, background: '#065F46', color: '#FFF', fontSize: 13, fontWeight: 500, boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      <div className="panel" style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: '#ECFDF5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Layers size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
                3.11 Tổng hợp nghỉ bù (`compensatory_leave_balances`)
              </h1>
              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
                Liên kết cộng quỹ từ 3.9 Duyệt tăng ca &amp; trừ quỹ từ 3.10 Đơn nghỉ bù • Bấm dòng để xem Lịch sử quỹ
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 260 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mã NV, họ tên, bộ phận..." style={{ ...inputStyle, paddingLeft: 30, background: '#F8FAFC' }} />
          </div>
          <select value={blockFilter} onChange={(e) => setBlockFilter(e.target.value)} style={{ ...inputStyle, width: 'auto' }}>
            <option value="all">Tất cả khối</option>
            <option value="Văn phòng">Khối Văn phòng</option>
            <option value="Sản xuất">Khối Sản xuất</option>
          </select>
          <input type="month" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} style={{ ...inputStyle, width: 155 }} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#64748B' }}>Nhân sự có quỹ nghỉ bù</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700 }}>{stats.totalEmp}</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>Phát sinh tăng (3.9)</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#059669' }}>+{stats.totalAccrued}h</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#D97706', fontWeight: 600 }}>Đã sử dụng (3.10)</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#D97706' }}>-{stats.totalUsed}h</div>
        </div>
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, color: '#4F46E5', fontWeight: 600 }}>Tổng quỹ còn lại</div>
          <div style={{ marginTop: 8, fontSize: 24, fontWeight: 700, color: '#4F46E5' }}>{stats.totalRemain}h ({(stats.totalRemain / 8).toFixed(1)} ngày)</div>
        </div>
      </div>

      <div className="panel" style={{ overflow: 'hidden' }}>
        <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px' }}>
          <span style={{ fontSize: 13, fontWeight: 700 }}>Bảng tổng hợp số dư quỹ nghỉ bù ({filtered.length})</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={handleExportCsv} className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}><FileSpreadsheet size={12} /> Xuất CSV</button>
            <button type="button" onClick={handleCopyJson} className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}><Copy size={12} /> Copy JSON (NocoBase)</button>
          </div>
        </div>
        <div className="table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nhân viên</th>
                <th>Khối &amp; Bộ phận</th>
                <th>Tồn đầu kỳ</th>
                <th>Tăng mới (+)</th>
                <th>Đã dùng (-)</th>
                <th>Còn lại (Giờ)</th>
                <th>Quy đổi ngày (÷8)</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => (
                <tr key={b.id} onClick={() => setSelectedEmp(b)} style={{ cursor: 'pointer' }}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{b.empName}</div>
                    <div className="mono" style={{ fontSize: 11.5, color: '#4F46E5' }}>{b.empCode}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{b.dept}</div>
                    <span className="badge badge-info">{b.block}</span>
                  </td>
                  <td className="mono">{b.openHours}h</td>
                  <td className="mono" style={{ color: '#059669', fontWeight: 700 }}>+{b.accruedHours}h</td>
                  <td className="mono" style={{ color: '#D97706', fontWeight: 700 }}>-{b.usedHours}h</td>
                  <td className="mono" style={{ color: '#4F46E5', fontWeight: 700 }}>{b.remainHours}h</td>
                  <td className="mono" style={{ fontWeight: 700 }}>{(b.remainHours / 8).toFixed(2)} ngày</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ledger Drawer */}
      {selectedEmp && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 900, display: 'flex', justifyContent: 'flex-end', background: 'rgba(15,23,42,0.35)' }} onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedEmp(null); }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 460, height: '100%', background: '#FFF', display: 'flex', flexDirection: 'column', boxShadow: '-10px 0 30px rgba(0,0,0,0.15)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#4F46E5', display: 'flex', alignItems: 'center', gap: 5 }}><History size={14} /> LỊCH SỬ QUỸ NGHỈ BÙ</div>
                <h2 style={{ margin: '4px 0', fontSize: 16, fontWeight: 700 }}>{selectedEmp.empName} ({selectedEmp.empCode})</h2>
                <div style={{ fontSize: 12, color: '#64748B' }}>Còn lại: <strong>{selectedEmp.remainHours}h</strong> ({(selectedEmp.remainHours / 8).toFixed(2)} ngày)</div>
              </div>
              <button type="button" onClick={() => setSelectedEmp(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {empLedger.map((l) => (
                <div key={l.id} style={{ padding: 12, borderRadius: 10, border: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: '#4F46E5' }}>{l.refCode} • {l.transDate}</div>
                    <div style={{ fontSize: 12, color: '#334155', marginTop: 2 }}>{l.description}</div>
                  </div>
                  <span className="mono" style={{ fontSize: 14, fontWeight: 700, color: l.transType === '+' ? '#059669' : '#DC2626' }}>
                    {l.transType}{l.hours}h
                  </span>
                </div>
              ))}
              {empLedger.length === 0 && <div style={{ textAlign: 'center', color: '#94A3B8', padding: 24 }}>Chưa có bút toán phát sinh trong kỳ.</div>}
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setSelectedEmp(null)} className="btn btn-secondary btn-sm">Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

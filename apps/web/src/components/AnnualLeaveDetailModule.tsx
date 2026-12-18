'use client';

import React, { useMemo, useState } from 'react';
import { Copy, Download, ListOrdered, Search } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { AnnualLeaveDetailRecord } from '@/lib/annualLeaveDetailApiService';

interface Props {
  specData: HrSpecData;
}

export default function AnnualLeaveDetailModule({ specData }: Props) {
  const [typeFilter, setTypeFilter] = useState<'ALL' | '+' | '-'>('ALL');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const empName = (code: string) => specData.employees.find((e) => e.emp_id === code)?.full_name ?? code;

  const rows = useMemo<AnnualLeaveDetailRecord[]>(() => {
    const raw = (specData.annualLeaveDetails ?? []) as unknown as AnnualLeaveDetailRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (typeFilter !== 'ALL' && r.trans_type !== typeFilter) return false;
      if (q && !`${r.ref_code} ${r.emp_code} ${empName(r.emp_code)} ${r.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.annualLeaveDetails, typeFilter, search, specData.employees]);

  const stats = useMemo(() => {
    const total = rows.length;
    const plusDays = rows.filter((r) => r.trans_type === '+').reduce((s, r) => s + Number(r.days || 0), 0);
    const minusDays = rows.filter((r) => r.trans_type === '-').reduce((s, r) => s + Number(r.days || 0), 0);
    return { total, plusDays, minusDays, net: plusDays - minusDays };
  }, [rows]);

  const exportCsv = () => {
    const header = 'NgayGiaoDich,MaChungTu,MaNV,HoTen,Loai,SoNgay,DienGiai\n';
    const body = rows
      .map((r) => `${r.trans_date},${r.ref_code},${r.emp_code},"${empName(r.emp_code)}",${r.trans_type},${r.days},"${r.description}"`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '4.4_chi_tiet_phep_nam.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Bảng chi tiết phép năm');
  };

  const copyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(rows, null, 2));
    showToast('Đã copy JSON (NocoBase) vào clipboard');
  };

  return (
    <div className="panel">
      {toast && (
        <div style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 9999, background: '#0f172a', color: '#fff', padding: '10px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600 }}>
          {toast}
        </div>
      )}

      <div className="panel-header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ListOrdered size={18} /> 4.4 Bảng chi tiết phép năm (`annual_leave_details`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Sổ chi tiết phát sinh cộng (+) cấp phép định kỳ và trừ (-) khi duyệt đơn P ở 3.5 / 3.6
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã chứng từ / NV..."
              style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | '+' | '-')}
            style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
          >
            <option value="ALL">Tất cả biến động</option>
            <option value="+">(+) Cộng phép</option>
            <option value="-">(-) Trừ phép</option>
          </select>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}>
            <Download size={14} /> Xuất CSV
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
            <Copy size={14} /> Copy JSON
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng bút toán phép</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Tổng cộng phép (+)</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>+{stats.plusDays.toFixed(1)} ngày</div>
        </div>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#991b1b' }}>Tổng trừ phép (-)</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#dc2626' }}>-{stats.minusDays.toFixed(1)} ngày</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Chênh lệch ròng</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.net >= 0 ? '+' : ''}{stats.net.toFixed(1)} ngày</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Ngày giao dịch</th>
              <th>Mã chứng từ</th>
              <th>Mã NV</th>
              <th>Họ và tên</th>
              <th>Loại biến động</th>
              <th>Số ngày</th>
              <th>Diễn giải</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.detail_id}>
                <td className="mono">{r.trans_date}</td>
                <td className="mono" style={{ fontWeight: 600 }}>{r.ref_code}</td>
                <td className="mono">{r.emp_code}</td>
                <td style={{ fontWeight: 600 }}>{empName(r.emp_code)}</td>
                <td>
                  <span className={`badge ${r.trans_type === '+' ? 'badge-success' : 'badge-danger'}`}>
                    {r.trans_type === '+' ? '+ Cộng phép' : '- Trừ phép'}
                  </span>
                </td>
                <td className="mono" style={{ fontWeight: 700, color: r.trans_type === '+' ? '#15803d' : '#dc2626' }}>
                  {r.trans_type}{r.days}
                </td>
                <td>{r.description}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                  Chưa có giao dịch chi tiết phép năm.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

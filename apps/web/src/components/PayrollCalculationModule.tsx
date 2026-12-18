'use client';

import React, { useMemo, useState } from 'react';
import { Calculator, Copy, Download, RefreshCw, Search, Send, X } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { PayrollCalcRecord } from '@/lib/payrollCalcApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

const fmt = (n: number) => `${Math.round(n).toLocaleString('vi-VN')} đ`;

export default function PayrollCalculationModule({ specData, onSuiteAction }: Props) {
  const [periodMonth, setPeriodMonth] = useState('2026-12');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<PayrollCalcRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const empName = (code: string) => specData.employees.find((e) => e.emp_id === code)?.full_name ?? code;

  const rows = useMemo<PayrollCalcRecord[]>(() => {
    const raw = (specData.payrollCalculations ?? []) as unknown as PayrollCalcRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (String(r.period_month ?? '2026-12') !== periodMonth) return false;
      if (q && !`${r.emp_code} ${empName(r.emp_code)}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.payrollCalculations, periodMonth, search, specData.employees]);

  const stats = useMemo(() => {
    const total = rows.length;
    const totalGross = rows.reduce((s, r) => s + Number(r.gross_salary || 0), 0);
    const totalBhxh = rows.reduce((s, r) => s + Number(r.bhxh_deduct || 0), 0);
    const totalNet = rows.reduce((s, r) => s + Number(r.net_salary || 0), 0);
    return { total, totalGross, totalBhxh, totalNet };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaNV,HoTen,KyLuong,CongChuan,CongTT,LuongCB,LuongCong,PhuCap,TienOT,Gross,BHXH,KhauTruTre,ThucLinhNet\n';
    const body = rows
      .map((r) => `${r.emp_code},"${empName(r.emp_code)}",${r.period_month},${r.std_days},${r.work_days},${r.base_salary},${r.work_salary},${r.allowance_total},${r.ot_pay},${r.gross_salary},${r.bhxh_deduct},${r.late_deduct},${r.net_salary}`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `4.6_bang_tinh_luong_${periodMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Bảng tính lương');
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
            <Calculator size={18} /> 4.6 Tính lương (`payroll_calculations`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Tính lương theo công thức chuẩn từ công khóa 4.2 &amp; đẩy kết quả sang 4.7 Phiếu lương • Bấm dòng để xem giải trình
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã NV / tên..."
              style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
            />
          </div>
          <input
            type="month"
            value={periodMonth}
            onChange={(e) => setPeriodMonth(e.target.value)}
            style={{ padding: '5px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
          />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onSuiteAction({ action: 'RECALC_PAYROLL_46', periodMonth }, `Đã tính lại bảng lương kỳ ${periodMonth}`)}
          >
            <RefreshCw size={14} /> Tính lại bảng lương
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onSuiteAction({ action: 'PUBLISH_PAYSLIPS_47', periodMonth }, `Đã đẩy phiếu lương kỳ ${periodMonth} sang 4.7`)}
          >
            <Send size={14} /> Xuất sang 4.7 Phiếu lương
          </button>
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
          <div style={{ fontSize: 12, color: '#64748b' }}>Số nhân sự tính lương</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Tổng quỹ Gross</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#1d4ed8' }}>{fmt(stats.totalGross)}</div>
        </div>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#991b1b' }}>Tổng BHXH (10.5%)</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#dc2626' }}>{fmt(stats.totalBhxh)}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Tổng thực lĩnh Net</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#15803d' }}>{fmt(stats.totalNet)}</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Mã NV</th>
              <th>Họ và tên</th>
              <th>Công (TT/Chuẩn)</th>
              <th>Lương cơ bản</th>
              <th>Lương theo công</th>
              <th>Phụ cấp</th>
              <th>Tiền OT</th>
              <th>Gross</th>
              <th>BHXH (10.5%)</th>
              <th>Phạt trễ</th>
              <th>Thực lĩnh Net</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.calc_id} onClick={() => setSelected(r)} style={{ cursor: 'pointer' }}>
                <td className="mono">{r.emp_code}</td>
                <td style={{ fontWeight: 600 }}>{empName(r.emp_code)}</td>
                <td className="mono">{r.work_days}/{r.std_days}</td>
                <td>{fmt(r.base_salary)}</td>
                <td>{fmt(r.work_salary)}</td>
                <td style={{ color: '#15803d' }}>+{fmt(r.allowance_total)}</td>
                <td style={{ color: '#15803d' }}>+{fmt(r.ot_pay)}</td>
                <td style={{ fontWeight: 600 }}>{fmt(r.gross_salary)}</td>
                <td style={{ color: '#dc2626' }}>-{fmt(r.bhxh_deduct)}</td>
                <td style={{ color: '#dc2626' }}>-{fmt(r.late_deduct)}</td>
                <td style={{ fontWeight: 700, color: 'var(--odoo-plum)' }}>{fmt(r.net_salary)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={11} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                  Chưa có dữ liệu tính lương kỳ {periodMonth}. Bấm &ldquo;Tính lại bảng lương&rdquo;.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 999, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: 420, maxWidth: '100%', background: '#fff', height: '100%', padding: 20, overflowY: 'auto', boxShadow: '-4px 0 20px rgba(0,0,0,0.15)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Giải trình lương: {empName(selected.emp_code)}</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelected(null)}><X size={14} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              <div><strong>Lương cơ bản:</strong> {fmt(selected.base_salary)}</div>
              <div><strong>Lương theo công ({selected.work_days}/{selected.std_days}):</strong> {fmt(selected.work_salary)}</div>
              <div><strong>Phụ cấp &amp; Cộng thưởng:</strong> +{fmt(selected.allowance_total)}</div>
              <div><strong>Đơn giá giờ chuẩn:</strong> {fmt(selected.breakdown_json?.hourRate ?? 0)}/giờ</div>
              <div><strong>Tiền OT 150%:</strong> {fmt(selected.breakdown_json?.ot150Pay ?? 0)}</div>
              <div><strong>Tiền OT 200%:</strong> {fmt(selected.breakdown_json?.ot200Pay ?? 0)}</div>
              <div><strong>Tiền OT 300%:</strong> {fmt(selected.breakdown_json?.ot300Pay ?? 0)}</div>
              <div><strong>Tiền đi đường (150%):</strong> {fmt(selected.breakdown_json?.travelPay ?? 0)}</div>
              <hr />
              <div><strong>Thu nhập Gross:</strong> {fmt(selected.gross_salary)}</div>
              <div><strong>Khấu trừ BHXH (10.5% nền {fmt(selected.bhxh_base)}):</strong> -{fmt(selected.bhxh_deduct)}</div>
              <div><strong>Khấu trừ đi trễ / khác:</strong> -{fmt(selected.late_deduct)}</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--odoo-plum)' }}>
                Thực lĩnh Net: {fmt(selected.net_salary)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

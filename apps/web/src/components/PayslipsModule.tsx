'use client';

import React, { useMemo, useState } from 'react';
import { Copy, Download, FileText, Printer, Search, Send } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { HrPayslipRecord } from '@/lib/payslipApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

const fmt = (n: number) => `${Math.round(n).toLocaleString('vi-VN')} đ`;

export default function PayslipsModule({ specData, onSuiteAction }: Props) {
  const [periodMonth, setPeriodMonth] = useState('2026-12');
  const [search, setSearch] = useState('');
  const [selectedCode, setSelectedCode] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const empInfo = (code: string) => specData.employees.find((e) => e.emp_id === code);
  const deptName = (id: string) => specData.departments.find((d) => d.dept_id === id)?.dept_name ?? id;

  const rows = useMemo<HrPayslipRecord[]>(() => {
    const raw = (specData.hrPayslips ?? []) as unknown as HrPayslipRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (String(r.period_month ?? '2026-12') !== periodMonth) return false;
      const emp = empInfo(r.emp_code);
      if (q && !`${r.payslip_code} ${r.emp_code} ${emp?.full_name ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.hrPayslips, periodMonth, search, specData.employees]);

  const activeSlip = useMemo(() => {
    return rows.find((r) => r.payslip_code === selectedCode) ?? rows[0] ?? null;
  }, [rows, selectedCode]);

  const exportCsv = () => {
    const header = 'MaPhieu,MaNV,HoTen,KyLuong,CongTT,LuongCB,LuongCong,PhuCap,TienOT,BHXH,KhauTru,ThucLinhNet,DaGui\n';
    const body = rows
      .map((r) => `${r.payslip_code},${r.emp_code},"${empInfo(r.emp_code)?.full_name ?? ''}",${r.period_month},${r.work_days},${r.base_salary},${r.work_salary},${r.allowance_total},${r.ot_pay},${r.bhxh_deduct},${r.late_deduct},${r.net_salary},${r.is_sent}`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `4.7_phieu_luong_${periodMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV danh sách phiếu lương');
  };

  const copyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(rows, null, 2));
    showToast('Đã copy JSON (NocoBase) vào clipboard');
  };

  return (
    <div className="panel">
      <style>{`@media print { .no-print { display: none !important; } .payslip-print-area { border: none !important; box-shadow: none !important; } }`}</style>
      {toast && (
        <div className="no-print" style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 9999, background: '#0f172a', color: '#fff', padding: '10px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600 }}>
          {toast}
        </div>
      )}

      <div className="panel-header no-print" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={18} /> 4.7 Phiếu lương (`payslips`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Layout 2 cột: Danh sách nhân viên &amp; Mẫu phiếu lương Công ty TNHH XD Nội thất Sĩ Tấn
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <input
            type="month"
            value={periodMonth}
            onChange={(e) => setPeriodMonth(e.target.value)}
            style={{ padding: '5px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onSuiteAction({ action: 'SEND_ALL_PAYSLIPS', periodMonth }, `Đã gửi toàn bộ phiếu lương kỳ ${periodMonth} qua Email/App`)}
          >
            <Send size={14} /> Gửi tất cả phiếu lương
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}>
            <Download size={14} /> Xuất CSV
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
            <Copy size={14} /> Copy JSON
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 340px) 1fr', gap: 16, padding: 16 }}>
        <div className="no-print" style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 12, background: '#f8fafc', maxHeight: 560, overflowY: 'auto' }}>
          <div style={{ position: 'relative', marginBottom: 10 }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm nhân viên..."
              style={{ width: '100%', padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13, background: '#fff' }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {rows.map((r) => {
              const emp = empInfo(r.emp_code);
              const isActive = activeSlip?.payslip_code === r.payslip_code;
              return (
                <button
                  key={r.payslip_code}
                  type="button"
                  onClick={() => setSelectedCode(r.payslip_code)}
                  style={{
                    textAlign: 'left',
                    padding: 10,
                    borderRadius: 8,
                    border: `1px solid ${isActive ? '#0f766e' : '#e2e8f0'}`,
                    background: isActive ? '#f0fdfa' : '#fff',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: 13 }}>{emp?.full_name ?? r.emp_code}</span>
                    <span className={`badge ${r.is_sent ? 'badge-success' : 'badge-warning'}`}>
                      {r.is_sent ? 'Đã gửi' : 'Chưa gửi'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 12, color: '#64748b' }}>
                    <span className="mono">{r.emp_code}</span>
                    <span style={{ fontWeight: 700, color: '#0f172a' }}>{fmt(r.net_salary)}</span>
                  </div>
                </button>
              );
            })}
            {rows.length === 0 && (
              <div style={{ textAlign: 'center', padding: 20, color: '#64748b', fontSize: 13 }}>
                Chưa có phiếu lương kỳ {periodMonth}.
              </div>
            )}
          </div>
        </div>

        <div className="payslip-print-area" style={{ border: '1px solid #cbd5e1', borderRadius: 10, padding: 20, background: '#fff' }}>
          {activeSlip ? (() => {
            const emp = empInfo(activeSlip.emp_code);
            return (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0f172a', paddingBottom: 12, marginBottom: 16 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 16, color: '#0f172a' }}>CÔNG TY TNHH XD NỘI THẤT SĨ TẤN (ERP-ST)</div>
                    <div style={{ fontSize: 12, color: '#475569' }}>PHIẾU LƯƠNG NHÂN VIÊN — KỲ {activeSlip.period_month}</div>
                  </div>
                  <div className="no-print" style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>
                      <Printer size={14} /> In / Xuất PDF
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onSuiteAction({ action: 'SEND_PAYSLIP', payslipCode: activeSlip.payslip_code }, `Đã gửi phiếu lương ${activeSlip.payslip_code}`)}
                    >
                      <Send size={14} /> Gửi phiếu này
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 13, marginBottom: 16, background: '#f8fafc', padding: 12, borderRadius: 8 }}>
                  <div><strong>Mã phiếu:</strong> <span className="mono">{activeSlip.payslip_code}</span></div>
                  <div><strong>Mã nhân viên:</strong> <span className="mono">{activeSlip.emp_code}</span></div>
                  <div><strong>Họ và tên:</strong> {emp?.full_name ?? activeSlip.emp_code}</div>
                  <div><strong>Bộ phận:</strong> {emp ? deptName(emp.dept_id) : '—'}</div>
                  <div><strong>Ngày công tính lương:</strong> {activeSlip.work_days} / {activeSlip.std_days} công</div>
                  <div><strong>Trạng thái gửi:</strong> {activeSlip.is_sent ? 'Đã gửi Email/App' : 'Chưa gửi'}</div>
                </div>

                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Khoản mục thu nhập / khấu trừ</th>
                      <th style={{ textAlign: 'right' }}>Số tiền (VNĐ)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td>1. Lương cơ bản tham chiếu</td><td style={{ textAlign: 'right' }}>{fmt(activeSlip.base_salary)}</td></tr>
                    <tr><td>2. Lương theo ngày công thực tế ({activeSlip.work_days}/{activeSlip.std_days})</td><td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(activeSlip.work_salary)}</td></tr>
                    <tr><td>3. Phụ cấp &amp; Thưởng tháng</td><td style={{ textAlign: 'right', color: '#15803d' }}>+{fmt(activeSlip.allowance_total)}</td></tr>
                    <tr><td>4. Tiền tăng ca (OT) &amp; Đi đường</td><td style={{ textAlign: 'right', color: '#15803d' }}>+{fmt(activeSlip.ot_pay)}</td></tr>
                    <tr><td>5. Khấu trừ BHXH / BHYT / BHTN (10.5%)</td><td style={{ textAlign: 'right', color: '#dc2626' }}>-{fmt(activeSlip.bhxh_deduct)}</td></tr>
                    <tr><td>6. Khấu trừ đi trễ / vi phạm</td><td style={{ textAlign: 'right', color: '#dc2626' }}>-{fmt(activeSlip.late_deduct)}</td></tr>
                    <tr style={{ background: '#f0fdfa' }}>
                      <td style={{ fontWeight: 800, fontSize: 15 }}>THỰC LĨNH (NET SALARY)</td>
                      <td style={{ textAlign: 'right', fontWeight: 800, fontSize: 16, color: '#0f766e' }}>{fmt(activeSlip.net_salary)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            );
          })() : (
            <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
              Chọn một nhân viên bên trái hoặc xuất phiếu lương từ mục 4.6 Tính lương.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

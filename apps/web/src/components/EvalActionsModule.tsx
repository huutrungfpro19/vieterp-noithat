'use client';

import React, { useMemo, useState } from 'react';
import { Copy, Download, Search, Send, Sparkles } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { EvalActionRecord } from '@/lib/evaluationApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

export default function EvalActionsModule({ specData, onSuiteAction }: Props) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const empName = (id: string) => specData.employees.find((e) => e.emp_id === id)?.full_name ?? id;

  const rows = useMemo(() => {
    const raw = (specData.evalActions ?? []) as unknown as EvalActionRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (q && !`${r.action_id} ${r.employee_id} ${empName(r.employee_id)} ${r.action_type}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.evalActions, statusFilter, search, specData.employees]);

  const stats = useMemo(() => {
    const total = rows.length;
    const synced = rows.filter((r) => r.status === 'synced').length;
    const proposed = rows.filter((r) => r.status === 'proposed').length;
    const totalBonus = rows.filter((r) => !Number.isNaN(Number(r.bonus_amount_or_coef))).reduce((s, r) => s + Number(r.bonus_amount_or_coef || 0), 0);
    return { total, synced, proposed, totalBonus };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaDeXuat,MaNV,HoTen,XepLoai,LoaiDeXuat,GiaTri,ModuleDich,TrangThai\n';
    const body = rows.map((r) => `${r.action_id},${r.employee_id},"${empName(r.employee_id)}",${r.final_grade},"${r.action_type}","${r.bonus_amount_or_coef}","${r.target_module}",${r.status}`).join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '8.6_de_xuat_sau_danh_gia.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Đề xuất sau đánh giá');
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
            <Sparkles size={18} /> 8.6 Đề xuất Sau đánh giá: Thưởng KPI, Nâng bậc &amp; Hợp đồng (`evaluation_actions`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Đồng bộ 1-click sang 4.6 Tính lương, 2.6 Khen thưởng, 02 Hợp đồng &amp; 7.3 Đào tạo lại
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm nhân viên / đề xuất..." style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }} />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}>
            <option value="ALL">Tất cả trạng thái</option>
            <option value="proposed">Chờ đồng bộ</option>
            <option value="synced">Đã đồng bộ</option>
          </select>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}><Download size={14} /> Xuất CSV</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}><Copy size={14} /> Copy JSON</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng đề xuất</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#854d0e' }}>Chờ đồng bộ</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#a16207' }}>{stats.proposed}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Đã đồng bộ ERP</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.synced}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Tổng quỹ thưởng KPI</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#1d4ed8' }}>{Math.round(stats.totalBonus).toLocaleString('vi-VN')} đ</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Mã ĐX</th>
              <th>Nhân viên</th>
              <th>Xếp loại</th>
              <th>Loại đề xuất</th>
              <th>Giá trị / Hệ số</th>
              <th>Module đích</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.action_id}>
                <td className="mono" style={{ fontWeight: 600 }}>{r.action_id}</td>
                <td style={{ fontWeight: 600 }}>{empName(r.employee_id)}</td>
                <td><span className="badge badge-info">Hạng {r.final_grade}</span></td>
                <td style={{ fontWeight: 600 }}>{r.action_type}</td>
                <td className="mono">{!Number.isNaN(Number(r.bonus_amount_or_coef)) ? `${Number(r.bonus_amount_or_coef).toLocaleString('vi-VN')} đ` : r.bonus_amount_or_coef}</td>
                <td><span className="badge badge-info">{r.target_module}</span></td>
                <td>
                  <span className={`badge ${r.status === 'synced' ? 'badge-success' : 'badge-warning'}`}>
                    {r.status === 'synced' ? 'Đã đồng bộ' : 'Chờ đồng bộ'}
                  </span>
                </td>
                <td>
                  {r.status === 'proposed' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onSuiteAction({ action: 'SYNC_EVAL_ACTION_86', actionId: r.action_id, actionType: r.action_type, employeeId: r.employee_id, bonusAmountOrCoef: r.bonus_amount_or_coef }, `Đã đồng bộ ${r.action_type} cho ${empName(r.employee_id)}`)}
                    >
                      <Send size={13} /> Đồng bộ ngay
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

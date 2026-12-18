'use client';

import React, { useMemo, useState } from 'react';
import { Copy, Download, FileSignature, Plus, Search, Send, UserMinus, X } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { TrainingCommitmentRecord } from '@/lib/trainingApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

const fmt = (n: number) => `${Math.round(n).toLocaleString('vi-VN')} đ`;

export default function TrainingCommitmentsModule({ specData, onSuiteAction }: Props) {
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    employeeId: 'NV004',
    courseName: 'Đào tạo CNC nâng cao',
    trainingCost: 10000000,
    totalMonths: 12,
    elapsedMonths: 0,
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const empName = (id: string) => specData.employees.find((e) => e.emp_id === id)?.full_name ?? id;

  const rows = useMemo(() => {
    const raw = (specData.trainingCommitments ?? []) as unknown as TrainingCommitmentRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => !q || `${r.doc_no} ${r.employee_id} ${empName(r.employee_id)} ${r.course_name}`.toLowerCase().includes(q));
  }, [specData.trainingCommitments, search, specData.employees]);

  const stats = useMemo(() => {
    const total = rows.length;
    const active = rows.filter((r) => r.status === 'active').length;
    const resignedDue = rows.filter((r) => r.status === 'resigned_due').length;
    const totalReimburse = rows.filter((r) => r.status === 'resigned_due').reduce((s, r) => s + Number(r.reimbursement_amount || 0), 0);
    return { total, active, resignedDue, totalReimburse };
  }, [rows]);

  const exportCsv = () => {
    const header = 'SoCamKet,MaNV,HoTen,KhoaHoc,ChiPhiDaoTao,SoThangCamKet,DaPhucVu,TienBoiHoan,TrangThai\n';
    const body = rows
      .map((r) => `${r.doc_no},${r.employee_id},"${empName(r.employee_id)}","${r.course_name}",${r.training_cost},${r.total_months},${r.elapsed_months},${r.reimbursement_amount},${r.status}`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '7.7_cam_ket_boi_hoan.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Cam kết đào tạo');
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
            <FileSignature size={18} /> 7.7 Theo dõi Cam kết đào tạo &amp; Bồi hoàn (`training_commitments`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Tính khấu hao chi phí đào tạo &amp; chuyển khoản khấu trừ bồi hoàn sang 4.6 Tính lương khi nghỉ việc trước hạn
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm số CK / nhân viên..." style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }} />
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Thêm cam kết
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}><Download size={14} /> Xuất CSV</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}><Copy size={14} /> Copy JSON</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng cam kết</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Đang hiệu lực</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.active}</div>
        </div>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#991b1b' }}>Nghỉ việc cần bồi hoàn</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#dc2626' }}>{stats.resignedDue}</div>
        </div>
        <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#854d0e' }}>Tổng phải thu hồi</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#a16207' }}>{fmt(stats.totalReimburse)}</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Số cam kết</th>
              <th>Nhân viên</th>
              <th>Khóa học</th>
              <th>Chi phí đào tạo</th>
              <th>Tiến độ (Tháng)</th>
              <th>Tiền bồi hoàn còn lại</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.doc_no}>
                <td className="mono" style={{ fontWeight: 600 }}>{r.doc_no}</td>
                <td style={{ fontWeight: 600 }}>{empName(r.employee_id)}</td>
                <td>{r.course_name}</td>
                <td>{fmt(r.training_cost)}</td>
                <td className="mono">{r.elapsed_months} / {r.total_months} tháng</td>
                <td style={{ fontWeight: 700, color: r.reimbursement_amount > 0 ? '#dc2626' : '#15803d' }}>
                  {fmt(r.reimbursement_amount)}
                </td>
                <td>
                  <span className={`badge ${r.status === 'completed' || r.status === 'deducted' ? 'badge-success' : r.status === 'resigned_due' ? 'badge-danger' : 'badge-info'}`}>
                    {r.status === 'active' ? 'Đang cam kết' : r.status === 'completed' ? 'Hoàn thành' : r.status === 'resigned_due' ? 'Chờ bồi hoàn' : 'Đã chuyển 4.6'}
                  </span>
                </td>
                <td>
                  <div className="toolbar">
                    {r.status === 'active' && (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSuiteAction({ action: 'REPORT_RESIGNED_COMMITMENT', docNo: r.doc_no }, `Đã đánh dấu ${r.doc_no} chờ bồi hoàn`)}>
                        <UserMinus size={13} /> Báo thôi việc
                      </button>
                    )}
                    {r.status === 'resigned_due' && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => onSuiteAction({ action: 'DEDUCT_COMMITMENT_TO_46', docNo: r.doc_no, employeeId: r.employee_id, amount: r.reimbursement_amount }, `Đã chuyển khấu trừ ${fmt(r.reimbursement_amount)} sang 4.6 Tính lương`)}>
                        <Send size={13} /> Chuyển 4.6
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <form
            style={{ width: 440, maxWidth: '95%', background: '#fff', borderRadius: 10, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
            onSubmit={async (e) => {
              e.preventDefault();
              await onSuiteAction({ action: 'CREATE_TRAINING_COMMITMENT', ...form }, 'Đã tạo cam kết đào tạo');
              setShowModal(false);
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Thêm Cam kết Đào tạo</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}><X size={14} /></button>
            </div>
            <input required placeholder="Mã NV" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input required placeholder="Tên khóa học" value={form.courseName} onChange={(e) => setForm({ ...form, courseName: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              <input type="number" placeholder="Chi phí" value={form.trainingCost} onChange={(e) => setForm({ ...form, trainingCost: Number(e.target.value) })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
              <input type="number" placeholder="Số tháng" value={form.totalMonths} onChange={(e) => setForm({ ...form, totalMonths: Number(e.target.value) })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
              <input type="number" placeholder="Đã phục vụ" value={form.elapsedMonths} onChange={(e) => setForm({ ...form, elapsedMonths: Number(e.target.value) })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
              <button type="submit" className="btn btn-primary">Lưu cam kết</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

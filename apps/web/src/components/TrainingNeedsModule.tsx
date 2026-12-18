'use client';

import React, { useMemo, useState } from 'react';
import { Check, ClipboardList, Copy, Download, Plus, Search, X } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { TrainingNeedRecord } from '@/lib/trainingApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

export default function TrainingNeedsModule({ specData, onSuiteAction }: Props) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'pending' | 'approved' | 'rejected'>('ALL');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    department: 'Xưởng Sản xuất',
    proposerId: 'NV004',
    courseCode: 'KH-ATLD-01',
    traineeCount: 2,
    reason: '',
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const rows = useMemo(() => {
    const raw = (specData.trainingNeeds ?? []) as unknown as TrainingNeedRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (q && !`${r.request_code} ${r.department} ${r.course_code} ${r.reason}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.trainingNeeds, statusFilter, search]);

  const stats = useMemo(() => {
    const total = rows.length;
    const pending = rows.filter((r) => r.status === 'pending').length;
    const approved = rows.filter((r) => r.status === 'approved').length;
    const trainees = rows.reduce((s, r) => s + Number(r.trainee_count || 0), 0);
    return { total, pending, approved, trainees };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaPhieu,BoPhan,NguoiDeXuat,MaKhoaHoc,SoHocVien,LyDo,TrangThai\n';
    const body = rows
      .map((r) => `${r.request_code},"${r.department}",${r.proposer_id},${r.course_code},${r.trainee_count},"${r.reason}",${r.status}`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '7.3_nhu_cau_dao_tao.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Đề xuất nhu cầu đào tạo');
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
            <ClipboardList size={18} /> 7.3 Đề xuất &amp; Nhu cầu đào tạo (`training_needs`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Tiếp nhận đề xuất từ xưởng/phòng ban &amp; duyệt mở lớp đào tạo sang 7.4
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mã phiếu / khóa..." style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }} />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'pending' | 'approved' | 'rejected')} style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}>
            <option value="ALL">Tất cả trạng thái</option>
            <option value="pending">Chờ duyệt</option>
            <option value="approved">Đã duyệt</option>
            <option value="rejected">Từ chối</option>
          </select>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Tạo đề xuất
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}><Download size={14} /> Xuất CSV</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}><Copy size={14} /> Copy JSON</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng phiếu đề xuất</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#854d0e' }}>Đang chờ duyệt</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#a16207' }}>{stats.pending}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Đã duyệt mở lớp</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.approved}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Tổng học viên đề xuất</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.trainees}</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Mã phiếu</th>
              <th>Bộ phận</th>
              <th>Người đề xuất</th>
              <th>Khóa học</th>
              <th>Số HV</th>
              <th>Lý do</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.request_code}>
                <td className="mono" style={{ fontWeight: 600 }}>{r.request_code}</td>
                <td>{r.department}</td>
                <td className="mono">{r.proposer_id}</td>
                <td><span className="badge badge-info">{r.course_code}</span></td>
                <td className="mono">{r.trainee_count}</td>
                <td>{r.reason}</td>
                <td>
                  <span className={`badge ${r.status === 'approved' ? 'badge-success' : r.status === 'rejected' ? 'badge-danger' : 'badge-warning'}`}>
                    {r.status === 'approved' ? 'Đã duyệt' : r.status === 'rejected' ? 'Từ chối' : 'Chờ duyệt'}
                  </span>
                </td>
                <td>
                  {r.status === 'pending' && (
                    <div className="toolbar">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onSuiteAction({ action: 'APPROVE_TRAINING_NEED', requestCode: r.request_code, courseCode: r.course_code, status: 'approved', autoCreateClass: true }, `Đã duyệt ${r.request_code} & mở lớp mới ở 7.4`)}
                      >
                        <Check size={13} /> Duyệt &amp; Mở lớp 7.4
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onSuiteAction({ action: 'APPROVE_TRAINING_NEED', requestCode: r.request_code, status: 'rejected' }, `Đã từ chối ${r.request_code}`)}
                      >
                        Từ chối
                      </button>
                    </div>
                  )}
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
              await onSuiteAction({ action: 'CREATE_TRAINING_NEED', ...form }, 'Đã tạo đề xuất đào tạo');
              setShowModal(false);
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Tạo Đề xuất Đào tạo</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}><X size={14} /></button>
            </div>
            <input required placeholder="Bộ phận" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input required placeholder="Mã khóa học (VD: KH-ATLD-01)" value={form.courseCode} onChange={(e) => setForm({ ...form, courseCode: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input type="number" min={1} placeholder="Số lượng học viên" value={form.traineeCount} onChange={(e) => setForm({ ...form, traineeCount: Number(e.target.value) })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <textarea required placeholder="Lý do đề xuất..." value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
              <button type="submit" className="btn btn-primary">Gửi đề xuất</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

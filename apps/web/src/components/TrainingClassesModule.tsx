'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, Copy, Download, Play, Plus, Search, X } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { TrainingClassRecord } from '@/lib/trainingApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

const fmt = (n: number) => `${Math.round(n).toLocaleString('vi-VN')} đ`;

export default function TrainingClassesModule({ specData, onSuiteAction }: Props) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'planned' | 'ongoing' | 'done'>('ALL');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    courseCode: 'KH-ATLD-01',
    startDate: new Date().toISOString().slice(0, 10),
    timeRange: '08:00 - 17:00',
    location: 'Xưởng Sản xuất Củ Chi',
    trainerName: 'Giảng viên Nội bộ',
    budget: 2000000,
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const rows = useMemo(() => {
    const raw = (specData.trainingClasses ?? []) as unknown as TrainingClassRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (q && !`${r.class_code} ${r.course_code} ${r.location} ${r.trainer_name}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.trainingClasses, statusFilter, search]);

  const stats = useMemo(() => {
    const total = rows.length;
    const ongoing = rows.filter((r) => r.status === 'ongoing').length;
    const done = rows.filter((r) => r.status === 'done').length;
    const totalBudget = rows.reduce((s, r) => s + Number(r.budget || 0), 0);
    return { total, ongoing, done, totalBudget };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaLop,MaKhoaHoc,MaDeXuat,NgayKhaiGiang,KhungGio,DiaDiem,GiangVien,SoHocVien,NganSach,TrangThai\n';
    const body = rows
      .map((r) => `${r.class_code},${r.course_code},${r.need_id},${r.start_date},"${r.time_range}","${r.location}","${r.trainer_name}",${(r.trainee_ids || []).length},${r.budget},${r.status}`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '7.4_ke_hoach_lop_dao_tao.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Kế hoạch lớp đào tạo');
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
            <Calendar size={18} /> 7.4 Kế hoạch &amp; Lớp đào tạo (`training_classes`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Quản lý lịch khai giảng, giảng viên, danh sách học viên &amp; ngân sách lớp học
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mã lớp / giảng viên..." style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }} />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'planned' | 'ongoing' | 'done')} style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}>
            <option value="ALL">Tất cả trạng thái</option>
            <option value="planned">Đã lên lịch</option>
            <option value="ongoing">Đang diễn ra</option>
            <option value="done">Đã hoàn thành</option>
          </select>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Mở lớp mới
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}><Download size={14} /> Xuất CSV</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}><Copy size={14} /> Copy JSON</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng số lớp</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Đang diễn ra</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.ongoing}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Đã hoàn thành</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.done}</div>
        </div>
        <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#854d0e' }}>Tổng ngân sách</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#a16207' }}>{fmt(stats.totalBudget)}</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Mã lớp</th>
              <th>Khóa học</th>
              <th>Ngày học &amp; Giờ</th>
              <th>Địa điểm</th>
              <th>Giảng viên</th>
              <th>Học viên</th>
              <th>Ngân sách</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.class_code}>
                <td className="mono" style={{ fontWeight: 600 }}>{r.class_code}</td>
                <td><span className="badge badge-info">{r.course_code}</span></td>
                <td className="mono">{r.start_date} • {r.time_range}</td>
                <td>{r.location}</td>
                <td>{r.trainer_name}</td>
                <td className="mono">{(r.trainee_ids || []).length} HV</td>
                <td>{fmt(r.budget)}</td>
                <td>
                  <span className={`badge ${r.status === 'done' ? 'badge-success' : r.status === 'ongoing' ? 'badge-info' : 'badge-warning'}`}>
                    {r.status === 'done' ? 'Hoàn thành' : r.status === 'ongoing' ? 'Đang học' : 'Kế hoạch'}
                  </span>
                </td>
                <td>
                  {r.status === 'planned' && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => onSuiteAction({ action: 'UPDATE_CLASS_STATUS', classCode: r.class_code, status: 'ongoing' }, `Lớp ${r.class_code} đã bắt đầu`)}>
                      <Play size={13} /> Bắt đầu
                    </button>
                  )}
                  {r.status === 'ongoing' && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSuiteAction({ action: 'UPDATE_CLASS_STATUS', classCode: r.class_code, status: 'done' }, `Lớp ${r.class_code} đã hoàn thành`)}>
                      Hoàn thành
                    </button>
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
              await onSuiteAction({ action: 'CREATE_TRAINING_CLASS', ...form }, 'Đã mở lớp đào tạo mới');
              setShowModal(false);
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Mở Lớp Đào tạo Mới</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}><X size={14} /></button>
            </div>
            <input required placeholder="Mã khóa học" value={form.courseCode} onChange={(e) => setForm({ ...form, courseCode: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input required placeholder="Địa điểm" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input required placeholder="Giảng viên" value={form.trainerName} onChange={(e) => setForm({ ...form, trainerName: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input type="number" placeholder="Ngân sách (VNĐ)" value={form.budget} onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
              <button type="submit" className="btn btn-primary">Lưu lớp học</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

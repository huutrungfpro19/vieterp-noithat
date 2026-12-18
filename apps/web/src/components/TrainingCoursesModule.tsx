'use client';

import React, { useMemo, useState } from 'react';
import { BookOpen, Copy, Download, ExternalLink, Plus, Search, Trash2, X } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { TrainingCourseRecord } from '@/lib/trainingApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

const fmt = (n: number) => `${Math.round(n).toLocaleString('vi-VN')} đ`;

export default function TrainingCoursesModule({ specData, onSuiteAction }: Props) {
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    courseCode: '',
    courseName: '',
    groupName: 'Kỹ thuật & Tay nghề',
    deliveryType: 'Nội bộ',
    durationHours: 8,
    estimatedCost: 0,
    validityMonths: 0,
    materialUrl: '',
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const rows = useMemo(() => {
    const raw = (specData.trainingCourses ?? []) as unknown as TrainingCourseRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (groupFilter !== 'ALL' && r.group_name !== groupFilter) return false;
      if (q && !`${r.course_code} ${r.course_name} ${r.delivery_type}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.trainingCourses, groupFilter, search]);

  const stats = useMemo(() => {
    const total = rows.length;
    const mandatory = rows.filter((r) => r.group_name === 'ATLĐ & PCCC').length;
    const totalHours = rows.reduce((s, r) => s + Number(r.duration_hours || 0), 0);
    const avgCost = total ? Math.round(rows.reduce((s, r) => s + Number(r.estimated_cost || 0), 0) / total) : 0;
    return { total, mandatory, totalHours, avgCost };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaKhoaHoc,TenKhoaHoc,Nhom,HinhThuc,ThoiLuongGio,ChiPhiDuKien,HieuLucThang,TaiLieu\n';
    const body = rows
      .map((r) => `${r.course_code},"${r.course_name}","${r.group_name}","${r.delivery_type}",${r.duration_hours},${r.estimated_cost},${r.validity_months},"${r.material_url}"`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '7.1_danh_muc_khoa_hoc.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Danh mục khóa học');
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
            <BookOpen size={18} /> 7.1 Danh mục Khóa học &amp; Tài liệu (`training_courses`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Chuẩn hóa khóa học Hội nhập, ATLĐ &amp; PCCC, Kỹ thuật xưởng CNC/Sơn/Shopdrawing &amp; Quản lý
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã / tên khóa học..."
              style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
            />
          </div>
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
          >
            <option value="ALL">Tất cả nhóm khóa học</option>
            <option value="Hội nhập">Hội nhập</option>
            <option value="ATLĐ & PCCC">ATLĐ &amp; PCCC</option>
            <option value="Kỹ thuật & Tay nghề">Kỹ thuật &amp; Tay nghề</option>
            <option value="Kỹ năng & Quản lý">Kỹ năng &amp; Quản lý</option>
          </select>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Thêm khóa học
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
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng khóa học</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#991b1b' }}>Bắt buộc ATLĐ &amp; PCCC</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#dc2626' }}>{stats.mandatory}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Tổng thời lượng</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.totalHours}h</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Chi phí TB / khóa</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#15803d' }}>{fmt(stats.avgCost)}</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Mã khóa</th>
              <th>Tên khóa học</th>
              <th>Nhóm</th>
              <th>Hình thức</th>
              <th>Thời lượng</th>
              <th>Chi phí dự kiến</th>
              <th>Hiệu lực</th>
              <th>Tài liệu</th>
              <th>Xóa</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.course_code}>
                <td className="mono" style={{ fontWeight: 600 }}>{r.course_code}</td>
                <td style={{ fontWeight: 600 }}>{r.course_name}</td>
                <td><span className="badge badge-info">{r.group_name}</span></td>
                <td>{r.delivery_type}</td>
                <td className="mono">{r.duration_hours}h</td>
                <td>{fmt(r.estimated_cost)}</td>
                <td className="mono">{r.validity_months === 0 ? 'Vô thời hạn' : `${r.validity_months} tháng`}</td>
                <td>
                  {r.material_url ? (
                    <a href={r.material_url} target="_blank" rel="noreferrer" style={{ color: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                      Tài liệu <ExternalLink size={12} />
                    </a>
                  ) : '—'}
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onSuiteAction({ action: 'DELETE_TRAINING_COURSE', courseCode: r.course_code }, `Đã xóa khóa ${r.course_code}`)}
                  >
                    <Trash2 size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <form
            style={{ width: 460, maxWidth: '95%', background: '#fff', borderRadius: 10, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
            onSubmit={async (e) => {
              e.preventDefault();
              await onSuiteAction({ action: 'CREATE_TRAINING_COURSE', ...form }, 'Đã thêm khóa học mới');
              setShowModal(false);
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Thêm Khóa học Mới</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}><X size={14} /></button>
            </div>
            <input required placeholder="Mã khóa (VD: KH-CNC-03)" value={form.courseCode} onChange={(e) => setForm({ ...form, courseCode: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input required placeholder="Tên khóa học" value={form.courseName} onChange={(e) => setForm({ ...form, courseName: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <select value={form.groupName} onChange={(e) => setForm({ ...form, groupName: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }}>
                <option value="Hội nhập">Hội nhập</option>
                <option value="ATLĐ & PCCC">ATLĐ &amp; PCCC</option>
                <option value="Kỹ thuật & Tay nghề">Kỹ thuật &amp; Tay nghề</option>
                <option value="Kỹ năng & Quản lý">Kỹ năng &amp; Quản lý</option>
              </select>
              <select value={form.deliveryType} onChange={(e) => setForm({ ...form, deliveryType: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }}>
                <option value="Nội bộ">Nội bộ</option>
                <option value="Kèm cặp tại xưởng">Kèm cặp tại xưởng</option>
                <option value="Thuê ngoài">Thuê ngoài</option>
              </select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              <input type="number" placeholder="Số giờ" value={form.durationHours} onChange={(e) => setForm({ ...form, durationHours: Number(e.target.value) })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
              <input type="number" placeholder="Chi phí" value={form.estimatedCost} onChange={(e) => setForm({ ...form, estimatedCost: Number(e.target.value) })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
              <input type="number" placeholder="Hiệu lực (tháng)" value={form.validityMonths} onChange={(e) => setForm({ ...form, validityMonths: Number(e.target.value) })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
              <button type="submit" className="btn btn-primary">Lưu khóa học</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

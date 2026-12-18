'use client';

import React, { useMemo, useState } from 'react';
import { Copy, Download, ListChecks, Plus, Search, X } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { EvalCriteriaRecord } from '@/lib/evaluationApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

export default function EvalCriteriaModule({ specData, onSuiteAction }: Props) {
  const [blockFilter, setBlockFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    criteriaCode: '',
    criteriaName: '',
    targetBlock: 'Sản xuất / Xưởng / Lắp đặt',
    weightPercent: 20,
    description: '',
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const rows = useMemo(() => {
    const raw = (specData.evalCriteria ?? []) as unknown as EvalCriteriaRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (blockFilter !== 'ALL' && r.target_block !== blockFilter) return false;
      if (q && !`${r.criteria_code} ${r.criteria_name} ${r.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.evalCriteria, blockFilter, search]);

  const stats = useMemo(() => {
    const all = (specData.evalCriteria ?? []) as unknown as EvalCriteriaRecord[];
    const sxWeight = all.filter((r) => r.is_active && r.target_block === 'Sản xuất / Xưởng / Lắp đặt').reduce((s, r) => s + Number(r.weight_percent || 0), 0);
    const vpWeight = all.filter((r) => r.is_active && r.target_block === 'Văn phòng / Kỹ thuật / Kinh doanh').reduce((s, r) => s + Number(r.weight_percent || 0), 0);
    const activeCount = all.filter((r) => r.is_active).length;
    return { total: all.length, activeCount, sxWeight, vpWeight };
  }, [specData.evalCriteria]);

  const exportCsv = () => {
    const header = 'MaTieuChi,TenTieuChi,KhoiApDung,TrongSo,ThangDiem,TrangThai\n';
    const body = rows.map((r) => `${r.criteria_code},"${r.criteria_name}","${r.target_block}",${r.weight_percent},"${r.grading_scale}",${r.is_active}`).join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '8.1_bo_tieu_chi_danh_gia.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Bộ tiêu chí đánh giá');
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
            <ListChecks size={18} /> 8.1 Bộ tiêu chí &amp; Thang điểm đánh giá (`evaluation_criteria`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Chuẩn hóa bộ tiêu chí theo 2 khối (Xưởng/Lắp đặt &amp; Văn phòng/Kỹ thuật), tổng trọng số mỗi khối = 100%
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mã / tên tiêu chí..." style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }} />
          </div>
          <select value={blockFilter} onChange={(e) => setBlockFilter(e.target.value)} style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}>
            <option value="ALL">Tất cả khối</option>
            <option value="Sản xuất / Xưởng / Lắp đặt">Sản xuất / Xưởng / Lắp đặt</option>
            <option value="Văn phòng / Kỹ thuật / Kinh doanh">Văn phòng / Kỹ thuật / Kinh doanh</option>
          </select>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Thêm tiêu chí
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}><Download size={14} /> Xuất CSV</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}><Copy size={14} /> Copy JSON</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng tiêu chí</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Đang áp dụng</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.activeCount}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Trọng số Khối Xưởng</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.sxWeight}%</div>
        </div>
        <div style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#5b21b6' }}>Trọng số Khối VP/KT</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#6d28d9' }}>{stats.vpWeight}%</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Mã tiêu chí</th>
              <th>Tên tiêu chí</th>
              <th>Khối áp dụng</th>
              <th>Trọng số</th>
              <th>Thang điểm</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.criteria_code}>
                <td className="mono" style={{ fontWeight: 600 }}>{r.criteria_code}</td>
                <td>
                  <div style={{ fontWeight: 600 }}>{r.criteria_name}</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>{r.description}</div>
                </td>
                <td><span className="badge badge-info">{r.target_block}</span></td>
                <td className="mono" style={{ fontWeight: 700 }}>{r.weight_percent}%</td>
                <td style={{ fontSize: 12 }}>{r.grading_scale}</td>
                <td>
                  <span className={`badge ${r.is_active ? 'badge-success' : 'badge-warning'}`}>
                    {r.is_active ? 'Đang dùng' : 'Tạm ngưng'}
                  </span>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onSuiteAction({ action: 'TOGGLE_EVAL_CRITERIA', criteriaCode: r.criteria_code, isActive: !r.is_active }, `Đã cập nhật trạng thái ${r.criteria_code}`)}
                  >
                    {r.is_active ? 'Tạm ngưng' : 'Kích hoạt'}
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
            style={{ width: 440, maxWidth: '95%', background: '#fff', borderRadius: 10, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
            onSubmit={async (e) => {
              e.preventDefault();
              await onSuiteAction({ action: 'CREATE_EVAL_CRITERIA', ...form }, 'Đã thêm tiêu chí đánh giá');
              setShowModal(false);
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Thêm Tiêu chí Đánh giá</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}><X size={14} /></button>
            </div>
            <input required placeholder="Mã tiêu chí (VD: TC-SX-05)" value={form.criteriaCode} onChange={(e) => setForm({ ...form, criteriaCode: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input required placeholder="Tên tiêu chí" value={form.criteriaName} onChange={(e) => setForm({ ...form, criteriaName: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <select value={form.targetBlock} onChange={(e) => setForm({ ...form, targetBlock: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }}>
              <option value="Sản xuất / Xưởng / Lắp đặt">Sản xuất / Xưởng / Lắp đặt</option>
              <option value="Văn phòng / Kỹ thuật / Kinh doanh">Văn phòng / Kỹ thuật / Kinh doanh</option>
            </select>
            <input type="number" min={5} max={100} placeholder="Trọng số (%)" value={form.weightPercent} onChange={(e) => setForm({ ...form, weightPercent: Number(e.target.value) })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <textarea placeholder="Mô tả chi tiết..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
              <button type="submit" className="btn btn-primary">Lưu tiêu chí</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

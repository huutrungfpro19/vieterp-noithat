'use client';

import React, { useMemo, useState } from 'react';
import { CalendarClock, Copy, Download, Play, Plus, Search, X } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { EvalCycleRecord } from '@/lib/evaluationApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

export default function EvalCyclesModule({ specData, onSuiteAction }: Props) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    cycleCode: '',
    cycleName: '',
    cycleType: 'Tháng/Quý',
    targetBlock: 'Toàn công ty',
    selfDeadline: '2026-12-25',
    managerDeadline: '2026-12-30',
    participantCount: 7,
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const rows = useMemo(() => {
    const raw = (specData.evalCycles ?? []) as unknown as EvalCycleRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (q && !`${r.cycle_code} ${r.cycle_name} ${r.cycle_type}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.evalCycles, statusFilter, search]);

  const stats = useMemo(() => {
    const total = rows.length;
    const open = rows.filter((r) => r.status === 'open').length;
    const calibrating = rows.filter((r) => r.status === 'calibrating').length;
    const participants = rows.reduce((s, r) => s + Number(r.participant_count || 0), 0);
    return { total, open, calibrating, participants };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaKy,TenKy,LoaiKy,KhoiApDung,HanTuDG,HanQL,SoNhanSu,TrangThai\n';
    const body = rows.map((r) => `${r.cycle_code},"${r.cycle_name}","${r.cycle_type}","${r.target_block}",${r.self_deadline},${r.manager_deadline},${r.participant_count},${r.status}`).join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '8.2_ky_danh_gia.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Kỳ đánh giá');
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
            <CalendarClock size={18} /> 8.2 Kỳ đánh giá &amp; Phân bổ đối tượng (`evaluation_cycles`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Mở kỳ đánh giá Thử việc, Quý, Cuối năm / Nâng bậc thợ và gán bộ tiêu chí từ 8.1
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mã kỳ / tên kỳ..." style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }} />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}>
            <option value="ALL">Tất cả trạng thái</option>
            <option value="draft">Nháp</option>
            <option value="open">Đang mở</option>
            <option value="calibrating">Đang hiệu chỉnh</option>
            <option value="closed">Đã đóng</option>
          </select>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Tạo kỳ đánh giá
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}><Download size={14} /> Xuất CSV</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}><Copy size={14} /> Copy JSON</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, padding: '0 16px 14px' }}>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Tổng kỳ đánh giá</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#166534' }}>Đang mở tự ĐG</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#15803d' }}>{stats.open}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Đang hiệu chỉnh 8.5</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.calibrating}</div>
        </div>
        <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#854d0e' }}>Tổng đối tượng tham gia</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#a16207' }}>{stats.participants} NV</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Mã kỳ</th>
              <th>Tên kỳ đánh giá</th>
              <th>Loại kỳ</th>
              <th>Khối áp dụng</th>
              <th>Hạn Tự ĐG / QL</th>
              <th>Số NV</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.cycle_code}>
                <td className="mono" style={{ fontWeight: 600 }}>{r.cycle_code}</td>
                <td style={{ fontWeight: 600 }}>{r.cycle_name}</td>
                <td><span className="badge badge-info">{r.cycle_type}</span></td>
                <td>{r.target_block}</td>
                <td className="mono">{r.self_deadline} → {r.manager_deadline}</td>
                <td className="mono">{r.participant_count}</td>
                <td>
                  <span className={`badge ${r.status === 'closed' ? 'badge-success' : r.status === 'open' ? 'badge-info' : 'badge-warning'}`}>
                    {r.status}
                  </span>
                </td>
                <td>
                  {r.status === 'draft' && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => onSuiteAction({ action: 'UPDATE_EVAL_CYCLE_STATUS', cycleCode: r.cycle_code, status: 'open' }, `Đã mở kỳ ${r.cycle_code}`)}>
                      <Play size={13} /> Mở kỳ
                    </button>
                  )}
                  {r.status === 'open' && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSuiteAction({ action: 'UPDATE_EVAL_CYCLE_STATUS', cycleCode: r.cycle_code, status: 'calibrating' }, `Chuyển ${r.cycle_code} sang Hiệu chỉnh`)}>
                      Chuyển hiệu chỉnh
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
              await onSuiteAction({ action: 'CREATE_EVAL_CYCLE', ...form }, 'Đã tạo kỳ đánh giá mới');
              setShowModal(false);
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Tạo Kỳ Đánh giá Mới</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}><X size={14} /></button>
            </div>
            <input required placeholder="Mã kỳ (VD: DG-Q1-2027)" value={form.cycleCode} onChange={(e) => setForm({ ...form, cycleCode: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input required placeholder="Tên kỳ đánh giá" value={form.cycleName} onChange={(e) => setForm({ ...form, cycleName: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <select value={form.cycleType} onChange={(e) => setForm({ ...form, cycleType: e.target.value })} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6 }}>
              <option value="Thử việc">Thử việc</option>
              <option value="Tháng/Quý">Tháng/Quý</option>
              <option value="Cuối năm / Tái ký HĐ">Cuối năm / Tái ký HĐ</option>
              <option value="Nâng bậc thợ">Nâng bậc thợ</option>
            </select>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
              <button type="submit" className="btn btn-primary">Lưu kỳ đánh giá</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

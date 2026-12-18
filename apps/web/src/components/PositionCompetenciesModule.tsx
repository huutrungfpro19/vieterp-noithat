'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRightCircle, Copy, Download, Layers, Search } from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { PositionCompetencyRecord } from '@/lib/trainingApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
}

export default function PositionCompetenciesModule({ specData, onSuiteAction }: Props) {
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const rows = useMemo(() => {
    const raw = (specData.positionCompetencies ?? []) as unknown as PositionCompetencyRecord[];
    const q = search.trim().toLowerCase();
    return raw.filter((r) => {
      if (deptFilter !== 'ALL' && r.department_group !== deptFilter) return false;
      if (q && !`${r.position_id} ${r.position_name} ${r.department_group}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [specData.positionCompetencies, deptFilter, search]);

  const stats = useMemo(() => {
    const total = rows.length;
    const withGap = rows.filter((r) => Number(r.gap_employee_count) > 0).length;
    const totalGap = rows.reduce((s, r) => s + Number(r.gap_employee_count || 0), 0);
    const totalReqs = rows.reduce((s, r) => s + (Array.isArray(r.required_course_codes) ? r.required_course_codes.length : 0), 0);
    return { total, withGap, totalGap, totalReqs };
  }, [rows]);

  const exportCsv = () => {
    const header = 'MaViTri,TenViTri,KhoiBoPhan,KhoaHocBatBuoc,DieuKienNangBac,SoNVThieuChuan\n';
    const body = rows
      .map((r) => `${r.position_id},"${r.position_name}","${r.department_group}","${(r.required_course_codes || []).join('; ')}","${r.upgrade_condition}",${r.gap_employee_count}`)
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '7.2_ma_tran_nang_luc.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất CSV Ma trận năng lực');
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
            <Layers size={18} /> 7.2 Ma trận Năng lực &amp; Chứng chỉ theo Vị trí (`position_competencies`)
          </h2>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            Chuẩn năng lực bắt buộc theo vị trí công việc • Đẩy nhanh nhu cầu đào tạo bù chuẩn sang 7.3
          </div>
        </div>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 9, color: '#64748b' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm vị trí..."
              style={{ padding: '6px 10px 6px 28px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
            />
          </div>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
          >
            <option value="ALL">Tất cả khối</option>
            <option value="Xưởng Sản xuất">Xưởng Sản xuất</option>
            <option value="Phòng Kỹ thuật">Phòng Kỹ thuật</option>
            <option value="Thi công Công trình">Thi công Công trình</option>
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
          <div style={{ fontSize: 12, color: '#64748b' }}>Vị trí chuẩn hóa</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{stats.total}</div>
        </div>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#991b1b' }}>Vị trí còn thiếu chuẩn</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#dc2626' }}>{stats.withGap}</div>
        </div>
        <div style={{ background: '#fefce8', border: '1px solid #fef08a', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#854d0e' }}>Tổng NV cần đào tạo bù</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#a16207' }}>{stats.totalGap}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#1e40af' }}>Tổng khóa bắt buộc</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#1d4ed8' }}>{stats.totalReqs}</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="erp-table">
          <thead>
            <tr>
              <th>Vị trí</th>
              <th>Khối / Bộ phận</th>
              <th>Khóa học &amp; Chứng chỉ bắt buộc</th>
              <th>Điều kiện nâng bậc</th>
              <th>NV thiếu chuẩn</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.comp_id}>
                <td style={{ fontWeight: 600 }}>{r.position_name} <div className="mono" style={{ fontSize: 11, color: '#64748b' }}>{r.position_id}</div></td>
                <td>{r.department_group}</td>
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {(r.required_course_codes || []).map((c) => (
                      <span key={c} className="badge badge-info">{c}</span>
                    ))}
                  </div>
                </td>
                <td style={{ fontSize: 12 }}>{r.upgrade_condition}</td>
                <td>
                  <span className={`badge ${r.gap_employee_count > 0 ? 'badge-danger' : 'badge-success'}`}>
                    {r.gap_employee_count > 0 ? `Thiếu ${r.gap_employee_count} NV` : 'Đạt 100%'}
                  </span>
                </td>
                <td>
                  {r.gap_employee_count > 0 && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        onSuiteAction(
                          {
                            action: 'PUSH_NEED_FROM_COMPETENCY',
                            department: r.department_group,
                            courseCode: r.required_course_codes?.[0] ?? 'KH-ATLD-01',
                            traineeCount: r.gap_employee_count,
                            positionName: r.position_name,
                          },
                          `Đã đẩy nhu cầu đào tạo vị trí ${r.position_name} sang 7.3`,
                        )
                      }
                    >
                      <ArrowRightCircle size={13} /> Đẩy nhu cầu 7.3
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

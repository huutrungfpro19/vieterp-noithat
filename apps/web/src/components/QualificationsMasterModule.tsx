'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CalendarCheck,
  Check,
  Copy,
  Edit3,
  GraduationCap,
  Plus,
  Search,
  ShieldAlert,
  Table2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { formatDate } from '@erp/shared';
import type { HrSpecData } from './HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  QUAL_CATEGORY_META,
  qualificationApiService,
  type QualCategory,
  type QualComplianceRecord,
  type QualificationRecord,
} from '@/lib/qualificationApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

export default function QualificationsMasterModule({ specData, onSuiteAction }: Props) {
  const qualifications = useMemo(() => qualificationApiService.list(specData), [specData]);
  const complianceList = useMemo(() => qualificationApiService.listCompliance(specData), [specData]);
  const qualMap = useMemo(() => new Map(qualifications.map((q) => [q.id, q])), [qualifications]);

  // View & Filter State
  const [viewMode, setViewMode] = useState<'table' | 'compliance'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | QualCategory>('all');

  // Drawer & Modals
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [editModal, setEditModal] = useState<{
    mode: 'create' | 'edit';
    qualId?: string;
    code: string;
    name: string;
    category: QualCategory;
    rank: number;
    validity: string;
    allowanceK: number;
    criteria: string;
    requiredForText: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<QualificationRecord | null>(null);

  // Toast
  const [toast, setToast] = useState<{ id: number; message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // 4 KPIs
  const kpi = useMemo(() => {
    const eduCount = qualifications.filter((q) => q.category === 'education').length;
    const craftCount = qualifications.filter((q) => q.category === 'craft').length;
    const certCount = qualifications.filter((q) => q.category === 'certificate').length;

    const highCraftHolders = qualifications
      .filter((q) => q.category === 'craft' && q.rank >= 4)
      .reduce((s, q) => s + q.count, 0);

    const withAllowance = qualifications.filter((q) => q.allowanceK > 0).length;
    const expiringCount = complianceList.filter((c) => c.status === 'EXPIRING').length;

    return {
      total: qualifications.length,
      eduCount,
      craftCount,
      certCount,
      highCraftHolders,
      withAllowance,
      expiringCount,
    };
  }, [qualifications, complianceList]);

  // Filtered Table
  const filteredQuals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return qualifications.filter((item) => {
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (q) {
        const hit =
          item.code.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.criteria.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [qualifications, catFilter, searchQuery]);

  // Filtered Compliance
  const filteredCompliance = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return complianceList;
    return complianceList.filter(
      (c) =>
        c.empName.toLowerCase().includes(q) ||
        c.deptName.toLowerCase().includes(q) ||
        c.qualCode.toLowerCase().includes(q) ||
        c.qualName.toLowerCase().includes(q),
    );
  }, [complianceList, searchQuery]);

  const openCreateModal = () => {
    setEditModal({
      mode: 'create',
      code: '',
      name: '',
      category: 'craft',
      rank: 3,
      validity: 'Xét lại 12T',
      allowanceK: 500,
      criteria: '',
      requiredForText: '',
    });
  };

  const openEditModal = (q: QualificationRecord) => {
    setEditModal({
      mode: 'edit',
      qualId: q.id,
      code: q.code,
      name: q.name,
      category: q.category,
      rank: q.rank,
      validity: q.validity,
      allowanceK: q.allowanceK,
      criteria: q.criteria,
      requiredForText: q.requiredFor.join(', '),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    setBusy(true);
    try {
      const requiredFor = editModal.requiredForText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (editModal.mode === 'create') {
        await qualificationApiService.create(
          {
            code: editModal.code,
            name: editModal.name,
            category: editModal.category,
            rank: editModal.rank,
            validity: editModal.validity,
            allowanceK: editModal.allowanceK,
            criteria: editModal.criteria,
            requiredFor,
          },
          onSuiteAction,
        );
        showToast(`Đã thêm chuẩn trình độ ${editModal.code}.`, 'success');
      } else if (editModal.qualId) {
        await qualificationApiService.update(
          editModal.qualId,
          {
            code: editModal.code,
            name: editModal.name,
            category: editModal.category,
            rank: editModal.rank,
            validity: editModal.validity,
            allowanceK: editModal.allowanceK,
            criteria: editModal.criteria,
            requiredFor,
          },
          onSuiteAction,
        );
        showToast(`Đã cập nhật ${editModal.code}.`, 'success');
      }
      setEditModal(null);
    } finally {
      setBusy(false);
    }
  };

  const handleScheduleRenewal = async (item: QualComplianceRecord) => {
    setBusy(true);
    try {
      await qualificationApiService.scheduleRenewal(item.id, item.empName, item.qualCode, onSuiteAction);
      showToast(`Đã xếp lịch thi lại / gia hạn ${item.qualCode} cho ${item.empName}!`, 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteTarget.count > 0) return;
    setBusy(true);
    try {
      await qualificationApiService.destroy(deleteTarget.id, deleteTarget.code, onSuiteAction);
      if (selectedId === deleteTarget.id) {
        setSelectedId(null);
        setDrawerOpen(false);
      }
      showToast(`Đã xóa chuẩn trình độ ${deleteTarget.code}.`, 'success');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(qualifications, null, 2));
      showToast('Đã copy JSON bảng qualifications!', 'success');
    } catch {
      showToast('Không thể truy cập clipboard.', 'error');
    }
  };

  const selectedQual = selectedId ? qualMap.get(selectedId) ?? null : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* A. THANH CÔNG CỤ TRÊN CÙNG */}
      <div className="panel">
        <div className="panel-header" style={{ flexWrap: 'wrap', gap: 8, padding: '10px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <GraduationCap size={19} />
            </div>
            <div>
              <h2 className="panel-title" style={{ margin: 0, fontSize: 14.5 }}>
                6.6 Danh mục Trình độ &amp; Tay nghề
              </h2>
              <div style={{ display: 'flex', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1, flexWrap: 'wrap' }}>
                <span>
                  Chuẩn trình độ / chứng chỉ: <strong>{kpi.total}</strong>
                </span>
                <span>•</span>
                <span style={{ color: kpi.expiringCount > 0 ? '#b45309' : undefined }}>
                  Chứng chỉ sắp hết hạn: <strong>{kpi.expiringCount}</strong>
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: 155, minWidth: 135 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                className="input"
                style={{ paddingLeft: 28, height: 30, fontSize: 12 }}
                placeholder="Tìm mã, tên trình độ, tiêu chuẩn..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="select"
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 120, padding: '0 8px' }}
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as 'all' | QualCategory)}
            >
              <option value="all">Phân nhóm: Tất cả</option>
              <option value="education">Học vấn / Bằng cấp</option>
              <option value="craft">Bậc tay nghề Xưởng</option>
              <option value="certificate">Chứng chỉ / An toàn / PM</option>
            </select>

            <div
              style={{
                display: 'inline-flex',
                border: '1px solid var(--border-color)',
                borderRadius: 8,
                overflow: 'hidden',
                background: '#f8fafc',
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode('table')}
                style={{
                  border: 'none',
                  padding: '5px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: viewMode === 'table' ? '#4f46e5' : 'transparent',
                  color: viewMode === 'table' ? '#fff' : '#475569',
                }}
              >
                <Table2 size={13} /> Danh mục chuẩn
              </button>
              <button
                type="button"
                onClick={() => setViewMode('compliance')}
                style={{
                  border: 'none',
                  padding: '5px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: viewMode === 'compliance' ? '#4f46e5' : 'transparent',
                  color: viewMode === 'compliance' ? '#fff' : '#475569',
                }}
              >
                <ShieldAlert size={13} /> Hạn chứng chỉ ({kpi.expiringCount})
              </button>
            </div>

            <button type="button" className="btn btn-primary btn-sm" style={{ height: 30 }} onClick={openCreateModal}>
              <Plus size={14} /> Thêm trình độ
            </button>
          </div>
        </div>
      </div>

      {/* B. THANH 4 Ô KPI TỔNG QUAN */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Chuẩn trình độ &amp; tay nghề</div>
          <div className="kpi-value">{kpi.total}</div>
          <div className="kpi-sub">
            Học vấn: <strong>{kpi.eduCount}</strong> • Tay nghề: <strong>{kpi.craftCount}</strong> • Chứng chỉ:{' '}
            <strong>{kpi.certCount}</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Thợ xưởng đạt tay nghề cao</div>
          <div className="kpi-value" style={{ color: '#d97706' }}>{kpi.highCraftHolders} NV</div>
          <div className="kpi-sub">Đạt bậc tay nghề ≥ 4 (Thợ chính / Nghệ nhân)</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Trình độ có phụ cấp kỹ năng</div>
          <div className="kpi-value" style={{ color: '#059669' }}>
            {kpi.withAllowance} <span style={{ fontSize: 15, fontWeight: 500, color: 'var(--text-muted)' }}>/ {kpi.total}</span>
          </div>
          <div className="kpi-sub">Làm căn cứ cộng phụ cấp vào bảng lương</div>
        </div>

        <button
          type="button"
          onClick={() => setViewMode('compliance')}
          className="kpi-card"
          style={{
            textAlign: 'left',
            cursor: 'pointer',
            border: viewMode === 'compliance' ? '2px solid #dc2626' : undefined,
            background: viewMode === 'compliance' ? '#fef2f2' : undefined,
          }}
        >
          <div className="kpi-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Chứng chỉ ATLĐ / PCCC sắp hết hạn</span>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#dc2626' }}>Xem ngay →</span>
          </div>
          <div className="kpi-value" style={{ color: '#dc2626' }}>{kpi.expiringCount} hồ sơ</div>
          <div className="kpi-sub">Cần xếp lịch tập huấn / thi lại</div>
        </button>
      </div>

      {/* C. CHẾ ĐỘ DANH MỤC CHUẨN (TABLE VIEW) */}
      {viewMode === 'table' && (
        <div className="panel">
          <div className="panel-header">
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Hiển thị <strong>{filteredQuals.length}</strong> / {qualifications.length} chuẩn trình độ &amp; chứng chỉ
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
              <Copy size={13} /> Copy JSON (NocoBase)
            </button>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Tên trình độ / Chứng chỉ</th>
                  <th>Phân nhóm</th>
                  <th>Hiệu lực</th>
                  <th>Phụ cấp tay nghề</th>
                  <th>Nhân sự đạt</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredQuals.map((q) => {
                  const cm = QUAL_CATEGORY_META[q.category];
                  return (
                    <tr
                      key={q.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        setSelectedId(q.id);
                        setDrawerOpen(true);
                      }}
                    >
                      <td className="mono" style={{ fontWeight: 700 }}>{q.code}</td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{q.name}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>{q.criteria}</div>
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: 11.5,
                            fontWeight: 600,
                            padding: '3px 9px',
                            borderRadius: 999,
                            background: cm.bg,
                            color: cm.color,
                            border: `1px solid ${cm.border}`,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {cm.shortLabel}
                        </span>
                      </td>
                      <td>{q.validity}</td>
                      <td className="mono" style={{ fontWeight: 700, color: q.allowanceK > 0 ? '#059669' : '#94a3b8' }}>
                        {q.allowanceK > 0 ? `+${q.allowanceK.toLocaleString('vi-VN')}k` : '—'}
                      </td>
                      <td>
                        <span className="badge badge-info">
                          <Users size={11} style={{ marginRight: 4 }} /> {q.count}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            openEditModal(q);
                          }}
                        >
                          <Edit3 size={12} /> Sửa
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredQuals.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      Không có chuẩn trình độ nào khớp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* D. CHẾ ĐỘ HẠN CHỨNG CHỈ (COMPLIANCE TRACKER) */}
      {viewMode === 'compliance' && (
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title" style={{ margin: 0, fontSize: 15 }}>
              Theo dõi Gia hạn Chứng chỉ ATLĐ / PCCC / Hành nghề ({filteredCompliance.length})
            </h3>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nhân sự</th>
                  <th>Bộ phận</th>
                  <th>Chứng chỉ bắt buộc</th>
                  <th>Ngày hết hạn</th>
                  <th>Tình trạng</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {filteredCompliance.map((c) => {
                  const isScheduled = c.status === 'SCHEDULED';
                  const isUrgent = !isScheduled && c.daysLeft <= 12;
                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{c.empName}</div>
                        <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{c.empId}</div>
                      </td>
                      <td>{c.deptName}</td>
                      <td>
                        <span className="mono" style={{ fontWeight: 700, color: '#4f46e5', marginRight: 6 }}>{c.qualCode}</span>
                        <span>{c.qualName}</span>
                      </td>
                      <td className="mono">{formatDate(c.expiryDate)}</td>
                      <td>
                        {isScheduled ? (
                          <span className="badge badge-success">Đã xếp lịch thi lại</span>
                        ) : (
                          <span
                            style={{
                              fontSize: 11.5,
                              fontWeight: 700,
                              padding: '3px 9px',
                              borderRadius: 999,
                              background: isUrgent ? '#fee2e2' : '#fef3c7',
                              color: isUrgent ? '#b91c1c' : '#92400e',
                            }}
                          >
                            {c.daysLeft <= 0 ? `Quá hạn ${Math.abs(c.daysLeft)} ngày` : `Còn ${c.daysLeft} ngày`}
                          </span>
                        )}
                      </td>
                      <td>
                        {isScheduled ? (
                          <span style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>✓ Đã lên lịch</span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busy}
                            onClick={() => handleScheduleRenewal(c)}
                          >
                            <CalendarCheck size={13} /> Xếp lịch gia hạn
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* E. NGĂN CHI TIẾT TRƯỢT BÊN PHẢI (SIDE DRAWER) */}
      {drawerOpen && selectedQual && (
        <div
          style={{
            position: 'fixed',
            top: 54,
            right: 0,
            bottom: 0,
            width: 420,
            maxWidth: '94vw',
            background: '#ffffff',
            borderLeft: '1px solid var(--border-color)',
            boxShadow: '-10px 0 30px rgba(15, 23, 42, 0.12)',
            zIndex: 75,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ padding: 18, borderBottom: '1px solid var(--border-color)', background: '#f8fafc' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <span className="mono" style={{ fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#e2e8f0' }}>
                    {selectedQual.code}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: QUAL_CATEGORY_META[selectedQual.category].bg,
                      color: QUAL_CATEGORY_META[selectedQual.category].color,
                    }}
                  >
                    {QUAL_CATEGORY_META[selectedQual.category].label}
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>{selectedQual.name}</h3>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>
          </div>

          <div style={{ padding: 18, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              <div style={{ padding: 10, borderRadius: 9, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Hiệu lực</div>
                <div style={{ fontWeight: 700, fontSize: 13, marginTop: 2 }}>{selectedQual.validity}</div>
              </div>
              <div style={{ padding: 10, borderRadius: 9, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Phụ cấp / tháng</div>
                <div className="mono" style={{ fontWeight: 700, fontSize: 13, color: '#059669', marginTop: 2 }}>
                  {selectedQual.allowanceK > 0 ? `+${(selectedQual.allowanceK * 1000).toLocaleString('vi-VN')} đ` : 'Không'}
                </div>
              </div>
              <div style={{ padding: 10, borderRadius: 9, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Nhân sự đạt</div>
                <div style={{ fontWeight: 700, fontSize: 13, color: '#4f46e5', marginTop: 2 }}>{selectedQual.count} người</div>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Tiêu chuẩn đánh giá &amp; Điều kiện
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.5, color: '#334155', background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #f1f5f9' }}>
                {selectedQual.criteria || '—'}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Chức vụ yêu cầu bắt buộc
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selectedQual.requiredFor.length > 0 ? (
                  selectedQual.requiredFor.map((pos) => (
                    <span
                      key={pos}
                      style={{
                        fontSize: 12,
                        padding: '4px 10px',
                        borderRadius: 999,
                        background: '#eef2ff',
                        color: '#3730a3',
                        fontWeight: 600,
                      }}
                    >
                      <Award size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                      {pos}
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Không bắt buộc theo chức vụ.</span>
                )}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Nhân sự tiêu biểu đang đạt
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selectedQual.holders.length > 0 ? (
                  selectedQual.holders.map((h) => (
                    <span key={h} className="demo-chip" style={{ cursor: 'default' }}>
                      {h}
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Chưa ghi nhận nhân sự đạt chuẩn này.</span>
                )}
              </div>
            </div>
          </div>

          <div style={{ padding: 14, borderTop: '1px solid var(--border-color)', background: '#f8fafc', display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => openEditModal(selectedQual)}>
              <Edit3 size={13} /> Chỉnh sửa
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca' }}
              onClick={() => setDeleteTarget(selectedQual)}
            >
              <Trash2 size={13} /> Xóa
            </button>
          </div>
        </div>
      )}

      {/* MODAL THÊM / SỬA TRÌNH ĐỘ */}
      {editModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 90, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 540, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {editModal.mode === 'create' ? 'Thêm Chuẩn trình độ / Chứng chỉ mới' : `Chỉnh sửa: ${editModal.code}`}
              </h3>
              <button type="button" onClick={() => setEditModal(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
                <div className="field">
                  <label>Mã chuẩn *</label>
                  <input
                    className="input mono"
                    value={editModal.code}
                    onChange={(e) => setEditModal({ ...editModal, code: e.target.value.toUpperCase() })}
                    required
                    placeholder="VD: TN-B5"
                  />
                </div>
                <div className="field">
                  <label>Tên trình độ / Chứng chỉ *</label>
                  <input
                    className="input"
                    value={editModal.name}
                    onChange={(e) => setEditModal({ ...editModal, name: e.target.value })}
                    required
                    placeholder="VD: Tay nghề Thợ Sơn PU Bậc 5"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Phân nhóm</label>
                  <select
                    className="select"
                    value={editModal.category}
                    onChange={(e) => setEditModal({ ...editModal, category: e.target.value as QualCategory })}
                  >
                    <option value="education">Học vấn / Bằng cấp</option>
                    <option value="craft">Bậc tay nghề Xưởng</option>
                    <option value="certificate">Chứng chỉ / An toàn / PM</option>
                  </select>
                </div>
                <div className="field">
                  <label>Thời hạn hiệu lực</label>
                  <input
                    className="input"
                    value={editModal.validity}
                    onChange={(e) => setEditModal({ ...editModal, validity: e.target.value })}
                    placeholder="Vĩnh viễn / 12 tháng"
                  />
                </div>
                <div className="field">
                  <label>Phụ cấp (nghìn đ)</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    step={50}
                    value={editModal.allowanceK}
                    onChange={(e) => setEditModal({ ...editModal, allowanceK: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="field">
                <label>Tiêu chuẩn đánh giá &amp; Điều kiện xét đạt</label>
                <textarea
                  className="input"
                  rows={3}
                  style={{ height: 'auto', padding: 10 }}
                  value={editModal.criteria}
                  onChange={(e) => setEditModal({ ...editModal, criteria: e.target.value })}
                />
              </div>

              <div className="field">
                <label>Chức vụ bắt buộc phải có (cách nhau bởi dấu phẩy)</label>
                <input
                  className="input"
                  value={editModal.requiredForText}
                  onChange={(e) => setEditModal({ ...editModal, requiredForText: e.target.value })}
                  placeholder="VD: Quản đốc Xưởng, Giám sát Công trình"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Đang lưu...' : 'Lưu trình độ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XÓA AN TOÀN */}
      {deleteTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 95, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 440, padding: 22, boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <AlertTriangle size={20} color={deleteTarget.count > 0 ? '#d97706' : '#dc2626'} />
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {deleteTarget.count > 0 ? 'Không thể xóa chuẩn đang có nhân sự đạt' : 'Xác nhận xóa chuẩn trình độ'}
              </h3>
            </div>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 18px' }}>
              {deleteTarget.count > 0
                ? `Mã "${deleteTarget.code}" (${deleteTarget.name}) hiện đang gắn với ${deleteTarget.count} nhân sự. Vui lòng cập nhật lại hồ sơ nhân sự trước khi xóa.`
                : `Bạn chắc chắn muốn xóa chuẩn "${deleteTarget.name}" (${deleteTarget.code})?`}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>
                Đóng
              </button>
              {deleteTarget.count === 0 && (
                <button
                  type="button"
                  className="btn"
                  style={{ background: '#dc2626', color: '#fff' }}
                  disabled={busy}
                  onClick={handleConfirmDelete}
                >
                  Xác nhận xóa
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            right: 20,
            bottom: 20,
            zIndex: 100,
            background: toast.type === 'error' ? '#dc2626' : toast.type === 'info' ? '#0f172a' : '#059669',
            color: '#ffffff',
            padding: '10px 16px',
            borderRadius: 10,
            boxShadow: '0 10px 25px rgba(15, 23, 42, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <Check size={15} />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

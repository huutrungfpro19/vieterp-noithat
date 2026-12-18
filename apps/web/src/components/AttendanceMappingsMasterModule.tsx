'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  Copy,
  Edit3,
  Fingerprint,
  Link2,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Server,
  Unlock,
  X,
  XCircle,
} from 'lucide-react';
import type { HrSpecData } from './HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  attendanceMappingApiService,
  DEVICE_META,
  METHOD_OPTIONS,
  SHIFT_OPTIONS,
  type AttDeviceKey,
  type AttendanceMappingRecord,
  type AttMapStatus,
  type AttMethod,
} from '@/lib/attendanceMappingApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

export default function AttendanceMappingsMasterModule({ specData, onSuiteAction }: Props) {
  const mappings = useMemo(() => attendanceMappingApiService.list(specData), [specData]);
  const rawLogs = useMemo(() => attendanceMappingApiService.listRawLogs(mappings), [mappings]);
  const mapById = useMemo(() => new Map(mappings.map((m) => [m.id, m])), [mappings]);

  // View & Filter State
  const [viewMode, setViewMode] = useState<'mappings' | 'logs'>('mappings');
  const [searchQuery, setSearchQuery] = useState('');
  const [deviceFilter, setDeviceFilter] = useState<'all' | AttDeviceKey>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AttMapStatus>('all');
  const [lastSyncTime, setLastSyncTime] = useState('09/12/2026 08:15:00');

  // Drawer & Modal State
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [editModal, setEditModal] = useState<{
    mode: 'create' | 'edit';
    mapId?: string;
    attCode: string;
    device: AttDeviceKey;
    method: AttMethod;
    empId: string;
    shift: string;
  } | null>(null);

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
    const total = mappings.length;
    const mapped = mappings.filter((m) => m.status === 'mapped').length;
    const unmapped = mappings.filter((m) => m.status === 'unmapped').length;
    const mappedPct = total > 0 ? Math.round((mapped / total) * 100) : 0;
    return { total, mapped, unmapped, mappedPct };
  }, [mappings]);

  // Filtered mappings
  const filteredMappings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mappings.filter((m) => {
      if (deviceFilter !== 'all' && m.device !== deviceFilter) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (q) {
        const hit =
          m.att_code.toLowerCase().includes(q) ||
          (m.emp_id || '').toLowerCase().includes(q) ||
          (m.empName || '').toLowerCase().includes(q) ||
          (m.deptName || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [mappings, deviceFilter, statusFilter, searchQuery]);

  // Filtered raw logs
  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rawLogs.filter((l) => {
      if (deviceFilter !== 'all' && l.device !== deviceFilter) return false;
      if (q) {
        const hit =
          l.att_code.toLowerCase().includes(q) ||
          (l.matchedMapping?.empName || '').toLowerCase().includes(q) ||
          (l.matchedMapping?.emp_id || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [rawLogs, deviceFilter, searchQuery]);

  const openCreateModal = (prefill?: { attCode?: string; device?: AttDeviceKey; method?: AttMethod }) => {
    const dev = prefill?.device ?? 'MCC-VP';
    setEditModal({
      mode: 'create',
      attCode: prefill?.attCode ?? '',
      device: dev,
      method: prefill?.method ?? (dev === 'MCC-X1' ? 'Khuôn mặt' : dev === 'APP-GPS' ? 'GPS Check-in' : 'Vân tay'),
      empId: specData.employees[0]?.emp_id ?? 'NV001',
      shift: dev === 'MCC-X1' ? SHIFT_OPTIONS[1] : dev === 'APP-GPS' ? SHIFT_OPTIONS[2] : SHIFT_OPTIONS[0],
    });
  };

  const openEditModal = (m: AttendanceMappingRecord) => {
    setEditModal({
      mode: 'edit',
      mapId: m.id,
      attCode: m.att_code,
      device: m.device,
      method: m.method,
      empId: m.emp_id || specData.employees[0]?.emp_id || 'NV001',
      shift: m.shift,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    setBusy(true);
    try {
      // Check if an unmapped record already exists with same att_code + device when creating from Raw Log
      const existingUnmapped =
        editModal.mode === 'create'
          ? mappings.find(
              (m) => m.att_code === editModal.attCode && m.device === editModal.device && m.status === 'unmapped',
            )
          : null;

      if (editModal.mode === 'edit' && editModal.mapId) {
        await attendanceMappingApiService.update(
          editModal.mapId,
          {
            attCode: editModal.attCode,
            device: editModal.device,
            method: editModal.method,
            empId: editModal.empId || null,
            shift: editModal.shift,
            status: editModal.empId ? 'mapped' : 'unmapped',
          },
          onSuiteAction,
        );
        showToast(`Đã nối mã ${editModal.attCode} vào nhân viên ${editModal.empId}!`, 'success');
      } else if (existingUnmapped) {
        await attendanceMappingApiService.update(
          existingUnmapped.id,
          {
            method: editModal.method,
            empId: editModal.empId || null,
            shift: editModal.shift,
            status: editModal.empId ? 'mapped' : 'unmapped',
          },
          onSuiteAction,
        );
        showToast(`Đã nối mã lạ ${editModal.attCode} vào nhân viên ${editModal.empId}!`, 'success');
      } else {
        await attendanceMappingApiService.create(
          {
            attCode: editModal.attCode,
            device: editModal.device,
            method: editModal.method,
            empId: editModal.empId || null,
            shift: editModal.shift,
            status: editModal.empId ? 'mapped' : 'unmapped',
          },
          onSuiteAction,
        );
        showToast(`Đã tạo liên kết mã ${editModal.attCode} → ${editModal.empId}.`, 'success');
      }
      setEditModal(null);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleLock = async (m: AttendanceMappingRecord) => {
    const nextStatus: AttMapStatus = m.status === 'disabled' ? (m.emp_id ? 'mapped' : 'unmapped') : 'disabled';
    setBusy(true);
    try {
      await attendanceMappingApiService.update(
        m.id,
        { status: nextStatus },
        onSuiteAction,
        nextStatus === 'disabled' ? `Đã khóa mã chấm công ${m.att_code}.` : `Đã mở lại mã chấm công ${m.att_code}.`,
      );
      showToast(nextStatus === 'disabled' ? `Đã khóa mã ${m.att_code}.` : `Đã mở lại mã ${m.att_code}.`, 'info');
    } finally {
      setBusy(false);
    }
  };

  const handleSimulateSync = () => {
    const now = new Date().toLocaleString('vi-VN');
    setLastSyncTime(now);
    showToast(`Đã đồng bộ dữ liệu mới nhất từ 3 thiết bị chấm công lúc ${now}.`, 'success');
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(mappings, null, 2));
      showToast('Đã copy JSON bảng attendance_mappings!', 'success');
    } catch {
      showToast('Không thể truy cập clipboard.', 'error');
    }
  };

  const selectedMap = selectedId ? mapById.get(selectedId) ?? null : null;
  const siblingMappings = useMemo(() => {
    if (!selectedMap || !selectedMap.emp_id) return [];
    return mappings.filter((m) => m.emp_id === selectedMap.emp_id && m.id !== selectedMap.id);
  }, [selectedMap, mappings]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* A. COMPACT HEADER TOOLBAR */}
      <div className="panel">
        <div className="panel-header" style={{ flexWrap: 'wrap', gap: 8, padding: '10px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <Fingerprint size={17} />
            </div>
            <div>
              <h2 className="panel-title" style={{ margin: 0, fontSize: 14.5 }}>
                6.8 Danh mục NV chấm công
              </h2>
              <div style={{ display: 'flex', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1, flexWrap: 'wrap' }}>
                <span>
                  Tổng mã máy: <strong>{kpi.total}</strong>
                </span>
                <span>•</span>
                <span style={{ color: '#059669' }}>
                  Đã nối NV: <strong>{kpi.mapped}</strong>
                </span>
                <span>•</span>
                <span style={{ color: kpi.unmapped > 0 ? '#dc2626' : undefined }}>
                  Mã lạ chờ ghép: <strong>{kpi.unmapped}</strong>
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: 155, minWidth: 135 }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                className="input"
                style={{ paddingLeft: 28, height: 30, fontSize: 12 }}
                placeholder="Tìm mã CC, mã NV, tên..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="select"
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 115, padding: '0 8px' }}
              value={deviceFilter}
              onChange={(e) => setDeviceFilter(e.target.value as 'all' | AttDeviceKey)}
            >
              <option value="all">Thiết bị: Tất cả</option>
              <option value="MCC-VP">MCC-VP (Văn phòng)</option>
              <option value="MCC-X1">MCC-X1 (Xưởng 1)</option>
              <option value="APP-GPS">APP-GPS (Công trình)</option>
            </select>

            <select
              className="select"
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 115, padding: '0 8px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | AttMapStatus)}
            >
              <option value="all">Trạng thái: Tất cả</option>
              <option value="mapped">Đã nối mã NV</option>
              <option value="unmapped">Mã lạ chưa nối</option>
              <option value="disabled">Đã khóa</option>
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
                onClick={() => setViewMode('mappings')}
                style={{
                  border: 'none',
                  padding: '5px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: viewMode === 'mappings' ? '#4f46e5' : 'transparent',
                  color: viewMode === 'mappings' ? '#fff' : '#475569',
                }}
              >
                <Link2 size={13} /> Bảng nối mã
              </button>
              <button
                type="button"
                onClick={() => setViewMode('logs')}
                style={{
                  border: 'none',
                  padding: '5px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: viewMode === 'logs' ? '#4f46e5' : 'transparent',
                  color: viewMode === 'logs' ? '#fff' : '#475569',
                }}
              >
                <Server size={13} /> Dữ liệu máy đẩy về
              </button>
            </div>

            <button type="button" className="btn btn-primary btn-sm" style={{ height: 30 }} onClick={() => openCreateModal()}>
              <Plus size={13} /> Nối mã mới
            </button>
          </div>
        </div>
      </div>

      {/* B. THANH 4 Ô KPI TỔNG QUAN */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Tổng mã máy chấm công</div>
          <div className="kpi-value">{kpi.total} mã</div>
          <div className="kpi-sub">Từ MCC-VP, MCC-X1 &amp; App GPS</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Đã nối với Mã nhân viên</div>
          <div className="kpi-value" style={{ color: '#059669' }}>
            {kpi.mapped} <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-muted)' }}>({kpi.mappedPct}%)</span>
          </div>
          <div className="kpi-sub">Tỷ lệ nhận diện tự động khi kéo công</div>
        </div>

        <button
          type="button"
          onClick={() => {
            setViewMode('mappings');
            setStatusFilter((s) => (s === 'unmapped' ? 'all' : 'unmapped'));
          }}
          className="kpi-card"
          style={{
            textAlign: 'left',
            cursor: 'pointer',
            border: statusFilter === 'unmapped' ? '2px solid #dc2626' : undefined,
            background: statusFilter === 'unmapped' ? '#fef2f2' : undefined,
          }}
        >
          <div className="kpi-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Mã lạ chưa nối NV</span>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#dc2626' }}>
              {statusFilter === 'unmapped' ? 'Đang lọc ✓' : 'Bấm để lọc'}
            </span>
          </div>
          <div className="kpi-value" style={{ color: '#dc2626' }}>{kpi.unmapped} mã</div>
          <div className="kpi-sub">Cần ghép với hồ sơ nhân viên ERP</div>
        </button>

        <div className="kpi-card">
          <div className="kpi-label">Lần đồng bộ máy gần nhất</div>
          <div className="mono" style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a', marginTop: 4 }}>
            {lastSyncTime}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ marginTop: 8, height: 28, fontSize: 11.5 }}
            onClick={handleSimulateSync}
          >
            <RefreshCw size={12} /> Giả lập kéo dữ liệu từ máy
          </button>
        </div>
      </div>

      {/* C. CHẾ ĐỘ BẢNG NỐI MÃ (MAPPING TABLE) */}
      {viewMode === 'mappings' && (
        <div className="panel">
          <div className="panel-header">
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Hiển thị <strong>{filteredMappings.length}</strong> / {mappings.length} mã chấm công
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
              <Copy size={13} /> Copy JSON (NocoBase)
            </button>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã chấm công (Máy sinh)</th>
                  <th>Thiết bị / Phương thức</th>
                  <th style={{ textAlign: 'center' }}>Liên kết</th>
                  <th>Mã NV &amp; Họ tên trên ERP</th>
                  <th>Ca làm áp dụng</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredMappings.map((m) => {
                  const dm = DEVICE_META[m.device];
                  const isUnmapped = m.status === 'unmapped';
                  const isDisabled = m.status === 'disabled';
                  return (
                    <tr
                      key={m.id}
                      style={{ cursor: 'pointer', opacity: isDisabled ? 0.6 : 1, background: isUnmapped ? '#fff5f5' : undefined }}
                      onClick={() => {
                        setSelectedId(m.id);
                        setDrawerOpen(true);
                      }}
                    >
                      <td>
                        <span
                          className="mono"
                          style={{
                            fontWeight: 800,
                            fontSize: 13,
                            padding: '3px 9px',
                            borderRadius: 6,
                            background: isUnmapped ? '#fee2e2' : '#f1f5f9',
                            color: isUnmapped ? '#b91c1c' : '#0f172a',
                          }}
                        >
                          {m.att_code}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '2px 7px',
                              borderRadius: 999,
                              background: dm.bg,
                              color: dm.color,
                            }}
                          >
                            {dm.shortLabel}
                          </span>
                          <span style={{ fontSize: 12.5, fontWeight: 600 }}>{m.method}</span>
                        </div>
                        <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                          Quét cuối: {m.lastPunch}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {isUnmapped ? (
                          <XCircle size={16} color="#dc2626" />
                        ) : (
                          <ArrowLeftRight size={16} color={isDisabled ? '#94a3b8' : '#059669'} />
                        )}
                      </td>
                      <td>
                        {isUnmapped || !m.emp_id ? (
                          <span style={{ color: '#dc2626', fontWeight: 700, fontSize: 12.5 }}>
                            ⚠ Mã lạ — Chưa nối nhân viên
                          </span>
                        ) : (
                          <div>
                            <div style={{ fontWeight: 600 }}>
                              <span className="mono" style={{ color: '#4f46e5', marginRight: 6 }}>{m.emp_id}</span>
                              {m.empName}
                            </div>
                            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{m.deptName}</div>
                          </div>
                        )}
                      </td>
                      <td style={{ fontSize: 12.5 }}>{m.shift}</td>
                      <td>
                        <span
                          className={`badge ${
                            m.status === 'mapped' ? 'badge-success' : m.status === 'unmapped' ? 'badge-danger' : 'badge-warning'
                          }`}
                        >
                          {m.status === 'mapped' ? 'Đã nối NV' : m.status === 'unmapped' ? 'Chưa nối' : 'Đã khóa'}
                        </span>
                      </td>
                      <td>
                        {isUnmapped ? (
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{ background: '#dc2626', color: '#fff', fontWeight: 600 }}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              openEditModal(m);
                            }}
                          >
                            Nối vào NV
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              openEditModal(m);
                            }}
                          >
                            <Edit3 size={12} /> Sửa
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredMappings.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      Không có bản ghi ánh xạ nào khớp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* D. CHẾ ĐỘ DỮ LIỆU MÁY ĐẨY VỀ (RAW PUNCH LOGS) */}
      {viewMode === 'logs' && (
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title" style={{ margin: 0, fontSize: 15 }}>
              Nhật ký dữ liệu thô máy chấm công đẩy về ({filteredLogs.length} lượt quét)
            </h3>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Thời gian quét</th>
                  <th>Máy chấm công</th>
                  <th>Mã CC (Thô)</th>
                  <th>Loại</th>
                  <th>Nhân viên nhận diện trên ERP</th>
                  <th>Xử lý</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => {
                  const dm = DEVICE_META[log.device];
                  const matched = log.matchedMapping;
                  const recognized = matched && matched.status === 'mapped' && matched.emp_id;
                  return (
                    <tr key={log.id} style={{ background: !recognized ? '#fff5f5' : undefined }}>
                      <td className="mono">{log.punchTime}</td>
                      <td>
                        <span style={{ fontSize: 11.5, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: dm.bg, color: dm.color }}>
                          {dm.shortLabel}
                        </span>
                      </td>
                      <td className="mono" style={{ fontWeight: 800, color: recognized ? '#0f172a' : '#dc2626' }}>
                        {log.att_code}
                      </td>
                      <td>{log.punchType}</td>
                      <td>
                        {recognized ? (
                          <span style={{ fontWeight: 600, color: '#065f46' }}>
                            <span className="mono" style={{ marginRight: 6 }}>{matched.emp_id}</span>
                            {matched.empName}
                          </span>
                        ) : (
                          <span style={{ color: '#dc2626', fontWeight: 700, fontSize: 12.5 }}>
                            ⚠ Chưa nhận diện được NV
                          </span>
                        )}
                      </td>
                      <td>
                        {recognized ? (
                          <span className="badge badge-success">Khớp tự động</span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{ background: '#dc2626', color: '#fff', fontWeight: 600 }}
                            onClick={() => openCreateModal({ attCode: log.att_code, device: log.device })}
                          >
                            Nối mã ngay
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
      {drawerOpen && selectedMap && (
        <div
          style={{
            position: 'fixed',
            top: 54,
            right: 0,
            bottom: 0,
            width: 410,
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
                  <span className="mono" style={{ fontSize: 12.5, fontWeight: 800, padding: '2px 8px', borderRadius: 6, background: '#e2e8f0' }}>
                    {selectedMap.att_code}
                  </span>
                  <span
                    className={`badge ${
                      selectedMap.status === 'mapped' ? 'badge-success' : selectedMap.status === 'unmapped' ? 'badge-danger' : 'badge-warning'
                    }`}
                  >
                    {selectedMap.status === 'mapped' ? 'Đã nối NV' : selectedMap.status === 'unmapped' ? 'Mã lạ chưa nối' : 'Đã khóa'}
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>
                  {selectedMap.empName ? selectedMap.empName : 'Chưa gán nhân viên ERP'}
                </h3>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                  {DEVICE_META[selectedMap.device].label} • {selectedMap.method}
                </div>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>
          </div>

          <div style={{ padding: 18, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <table className="erp-table">
              <tbody>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Mã máy chấm công</td>
                  <td className="mono" style={{ fontWeight: 700, textAlign: 'right' }}>{selectedMap.att_code}</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Mã NV ERP</td>
                  <td className="mono" style={{ fontWeight: 700, color: '#4f46e5', textAlign: 'right' }}>
                    {selectedMap.emp_id || '—'}
                  </td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Bộ phận</td>
                  <td style={{ fontWeight: 600, textAlign: 'right' }}>{selectedMap.deptName || '—'}</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Ca làm áp dụng</td>
                  <td style={{ fontWeight: 600, textAlign: 'right' }}>{selectedMap.shift}</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Lần quét gần nhất</td>
                  <td className="mono" style={{ textAlign: 'right' }}>{selectedMap.lastPunch}</td>
                </tr>
              </tbody>
            </table>

            {selectedMap.emp_id && (
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                  Mã chấm công khác của cùng nhân viên ({siblingMappings.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {siblingMappings.map((sib) => (
                    <div
                      key={sib.id}
                      style={{
                        padding: '8px 11px',
                        borderRadius: 8,
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <span className="mono" style={{ fontWeight: 700, marginRight: 8 }}>{sib.att_code}</span>
                        <span style={{ fontSize: 12.5 }}>{sib.device}</span>
                      </div>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{sib.method}</span>
                    </div>
                  ))}
                  {siblingMappings.length === 0 && (
                    <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Nhân viên này chỉ có 1 mã chấm công.</span>
                  )}
                </div>
              </div>
            )}
          </div>

          <div style={{ padding: 14, borderTop: '1px solid var(--border-color)', background: '#f8fafc', display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => openEditModal(selectedMap)}>
              <Link2 size={13} /> {selectedMap.emp_id ? 'Đổi liên kết' : 'Nối vào nhân viên'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={busy}
              onClick={() => handleToggleLock(selectedMap)}
            >
              {selectedMap.status === 'disabled' ? <Unlock size={13} /> : <Lock size={13} />}
              {selectedMap.status === 'disabled' ? 'Mở lại' : 'Khóa mã'}
            </button>
          </div>
        </div>
      )}

      {/* MODAL NỐI MÃ CHẤM CÔNG */}
      {editModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 90, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {editModal.mode === 'create' ? 'Nối mã chấm công mới' : `Cập nhật mã chấm công: ${editModal.attCode}`}
              </h3>
              <button type="button" onClick={() => setEditModal(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 10 }}>
                <div className="field">
                  <label>Mã chấm công (Máy sinh) *</label>
                  <input
                    className="input mono"
                    value={editModal.attCode}
                    onChange={(e) => setEditModal({ ...editModal, attCode: e.target.value })}
                    required
                    placeholder="VD: 1048"
                  />
                </div>
                <div className="field">
                  <label>Thiết bị nguồn</label>
                  <select
                    className="select"
                    value={editModal.device}
                    onChange={(e) => setEditModal({ ...editModal, device: e.target.value as AttDeviceKey })}
                  >
                    <option value="MCC-VP">MCC-VP — Máy Vân tay Văn phòng</option>
                    <option value="MCC-X1">MCC-X1 — Máy Khuôn mặt Xưởng 1</option>
                    <option value="APP-GPS">APP-GPS — App GPS Công trình</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label>Nhân viên ERP được nối *</label>
                <select
                  className="select"
                  value={editModal.empId}
                  onChange={(e) => setEditModal({ ...editModal, empId: e.target.value })}
                  required
                >
                  {specData.employees.map((e) => (
                    <option key={e.emp_id} value={e.emp_id}>
                      {e.emp_id} — {e.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 10 }}>
                <div className="field">
                  <label>Phương thức nhận diện</label>
                  <select
                    className="select"
                    value={editModal.method}
                    onChange={(e) => setEditModal({ ...editModal, method: e.target.value as AttMethod })}
                  >
                    {METHOD_OPTIONS.map((mt) => (
                      <option key={mt} value={mt}>
                        {mt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Ca làm việc áp dụng</label>
                  <select
                    className="select"
                    value={editModal.shift}
                    onChange={(e) => setEditModal({ ...editModal, shift: e.target.value })}
                  >
                    {SHIFT_OPTIONS.map((sh) => (
                      <option key={sh} value={sh}>
                        {sh}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Đang lưu...' : 'Lưu & Nối mã'}
                </button>
              </div>
            </form>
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

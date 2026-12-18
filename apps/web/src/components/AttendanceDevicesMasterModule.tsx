'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  Cpu,
  Download,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  Server,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import type { HrSpecData } from './HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  AttendanceDeviceApiService,
  CONN_TYPE_META,
  DEVICE_GROUP_META,
  DEVICE_STATUS_META,
  generateDeviceLogStream,
  type AttendanceDeviceRecord,
  type DeviceConnType,
  type DeviceGroup,
  type DeviceStatus,
} from '@/lib/attendanceDeviceApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

export default function AttendanceDevicesMasterModule({ specData, onSuiteAction }: Props) {
  const devices = useMemo(() => AttendanceDeviceApiService.list(specData), [specData]);
  const devMap = useMemo(() => new Map(devices.map((d) => [d.id, d])), [devices]);

  // Header & View State
  const [viewMode, setViewMode] = useState<'devices' | 'logs'>('devices');
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | DeviceGroup>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | DeviceStatus>('all');

  // Drawer & Modals
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [editModal, setEditModal] = useState<{
    mode: 'create' | 'edit';
    deviceId?: string;
    code: string;
    name: string;
    group: DeviceGroup;
    connType: DeviceConnType;
    endpoint: string;
    sn: string;
    model: string;
    authMethods: string;
    debounceMins: number;
    status: DeviceStatus;
    note: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<AttendanceDeviceRecord | null>(null);

  // Log Sync Simulator State
  const [logDeviceId, setLogDeviceId] = useState<string>('');
  useEffect(() => {
    if (!logDeviceId && devices.length > 0) {
      setLogDeviceId(devices[0].id);
    }
  }, [devices, logDeviceId]);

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

  // KPIs
  const kpi = useMemo(() => {
    const online = devices.filter((d) => d.status === 'online').length;
    const maintenance = devices.filter((d) => d.status === 'maintenance').length;
    const offline = devices.filter((d) => d.status === 'offline').length;
    const totalUsers = devices.reduce((s, d) => s + d.userCount, 0);
    const totalLogs = devices.reduce((s, d) => s + d.logsToday, 0);
    return {
      total: devices.length,
      online,
      maintenance,
      offline,
      totalUsers,
      totalLogs,
    };
  }, [devices]);

  // Filtered devices
  const filteredDevices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return devices.filter((d) => {
      if (groupFilter !== 'all' && d.group !== groupFilter) return false;
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (q) {
        const hit =
          d.code.toLowerCase().includes(q) ||
          d.name.toLowerCase().includes(q) ||
          d.endpoint.toLowerCase().includes(q) ||
          d.model.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [devices, groupFilter, statusFilter, searchQuery]);

  const activeLogDevice = devMap.get(logDeviceId) ?? devices[0] ?? null;
  const logStream = useMemo(
    () => (activeLogDevice ? generateDeviceLogStream(activeLogDevice, specData) : []),
    [activeLogDevice, specData],
  );

  const openCreateModal = () => {
    setEditModal({
      mode: 'create',
      code: '',
      name: '',
      group: 'factory',
      connType: 'lan_ip',
      endpoint: '192.168.1.205:4370',
      sn: '',
      model: 'ZKTeco SpeedFace V5L',
      authMethods: 'FaceID + Vân tay',
      debounceMins: 5,
      status: 'online',
      note: '',
    });
  };

  const openEditModal = (d: AttendanceDeviceRecord) => {
    setEditModal({
      mode: 'edit',
      deviceId: d.id,
      code: d.code,
      name: d.name,
      group: d.group,
      connType: d.connType,
      endpoint: d.endpoint,
      sn: d.sn,
      model: d.model,
      authMethods: d.authMethods,
      debounceMins: d.debounceMins,
      status: d.status,
      note: d.note,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    setBusy(true);
    try {
      if (editModal.mode === 'create') {
        await AttendanceDeviceApiService.create(
          {
            code: editModal.code,
            name: editModal.name,
            group: editModal.group,
            connType: editModal.connType,
            endpoint: editModal.endpoint,
            sn: editModal.sn,
            model: editModal.model,
            authMethods: editModal.authMethods,
            debounceMins: editModal.debounceMins,
            status: editModal.status,
            note: editModal.note,
          },
          onSuiteAction,
        );
        showToast(`Đã thêm thiết bị ${editModal.code} thành công.`, 'success');
      } else if (editModal.deviceId) {
        await AttendanceDeviceApiService.update(
          editModal.deviceId,
          {
            code: editModal.code,
            name: editModal.name,
            group: editModal.group,
            connType: editModal.connType,
            endpoint: editModal.endpoint,
            sn: editModal.sn,
            model: editModal.model,
            authMethods: editModal.authMethods,
            debounceMins: editModal.debounceMins,
            status: editModal.status,
            note: editModal.note,
          },
          onSuiteAction,
        );
        showToast(`Đã cập nhật thiết bị ${editModal.code}.`, 'success');
      }
      setEditModal(null);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await AttendanceDeviceApiService.remove(deleteTarget.id, deleteTarget.code, onSuiteAction);
      if (selectedId === deleteTarget.id) {
        setSelectedId(null);
        setDrawerOpen(false);
      }
      showToast(`Đã xóa thiết bị ${deleteTarget.code}.`, 'success');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const handleSync = async (deviceId: string | null) => {
    setBusy(true);
    try {
      await AttendanceDeviceApiService.pullLogs(deviceId, onSuiteAction);
      showToast(deviceId ? `Đã đồng bộ log từ thiết bị ${deviceId}!` : 'Đã đồng bộ tất cả thiết bị đang Online!', 'success');
    } finally {
      setBusy(false);
    }
  };

  const handlePing = async (d: AttendanceDeviceRecord) => {
    setBusy(true);
    try {
      const ms = await AttendanceDeviceApiService.testPing(d, onSuiteAction);
      showToast(
        d.status === 'offline' ? `Không thể kết nối tới ${d.code} (Offline).` : `Ping ${d.endpoint}: ${ms}ms (Kết nối ổn định).`,
        d.status === 'offline' ? 'error' : 'success',
      );
    } finally {
      setBusy(false);
    }
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(devices, null, 2));
      showToast('Đã copy JSON bảng attendance_devices!', 'success');
    } catch {
      showToast('Không thể truy cập clipboard.', 'error');
    }
  };

  const selectedDevice = selectedId ? devMap.get(selectedId) ?? null : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* 1. COMPACT TOP HEADER */}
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
              <Cpu size={17} />
            </div>
            <div>
              <h2 className="panel-title" style={{ margin: 0, fontSize: 14.5 }}>
                6.11 Danh mục Máy chấm công
              </h2>
              <div style={{ display: 'flex', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1, flexWrap: 'wrap' }}>
                <span>
                  Tổng thiết bị: <strong>{kpi.total}</strong>
                </span>
                <span>•</span>
                <span style={{ color: '#059669' }}>
                  Đang Online: <strong>{kpi.online}</strong>
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: 155, minWidth: 135 }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                className="input"
                style={{ paddingLeft: 28, paddingRight: searchQuery ? 24 : 8, height: 30, fontSize: 12 }}
                placeholder="Tìm mã, tên, IP, model..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'transparent', cursor: 'pointer', color: '#94a3b8', padding: 2 }}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <select
              className="select"
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 115, padding: '0 8px' }}
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value as 'all' | DeviceGroup)}
            >
              <option value="all">Khu vực: Tất cả</option>
              <option value="office">Văn phòng</option>
              <option value="factory">Xưởng sản xuất</option>
              <option value="site">Công trình GPS</option>
            </select>

            <select
              className="select"
              style={{ height: 30, fontSize: 12, width: 'auto', minWidth: 115, padding: '0 8px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | DeviceStatus)}
            >
              <option value="all">Trạng thái: Tất cả</option>
              <option value="online">Online</option>
              <option value="maintenance">Bảo trì</option>
              <option value="offline">Offline</option>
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
                onClick={() => setViewMode('devices')}
                style={{
                  border: 'none',
                  padding: '5px 9px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  background: viewMode === 'devices' ? '#4f46e5' : 'transparent',
                  color: viewMode === 'devices' ? '#fff' : '#475569',
                }}
              >
                <Cpu size={13} /> Thiết bị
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
                <Activity size={13} /> Giả lập đồng bộ Log
              </button>
            </div>

            <button type="button" className="btn btn-primary btn-sm" style={{ height: 30 }} onClick={openCreateModal}>
              <Plus size={13} /> Thêm máy
            </button>
          </div>
        </div>
      </div>

      {/* 2. KPI STRIP (4 CARDS) */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Thiết bị chấm công</div>
          <div className="kpi-value">{kpi.total} máy</div>
          <div className="kpi-sub">
            Online: <strong style={{ color: '#059669' }}>{kpi.online}</strong> • Bảo trì:{' '}
            <strong style={{ color: '#d97706' }}>{kpi.maintenance}</strong> • Offline:{' '}
            <strong style={{ color: '#dc2626' }}>{kpi.offline}</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Nhân sự nạp trên máy</div>
          <div className="kpi-value" style={{ color: '#4f46e5' }}>{kpi.totalUsers} mã</div>
          <div className="kpi-sub">Sinh mã `att_code` nối hồ sơ ERP</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Log quét thẻ hôm nay</div>
          <div className="kpi-value" style={{ color: '#059669' }}>{kpi.totalLogs} lượt</div>
          <div className="kpi-sub">Đã lọc quẹt đúp &lt; 5 phút</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Chu kỳ kéo dữ liệu</div>
          <div className="kpi-value" style={{ fontSize: 20 }}>15 phút / lần</div>
          <div className="kpi-sub">Đồng bộ tự động qua Agent (trung-pc)</div>
        </div>
      </div>

      {/* 3. VIEW 1 — DANH SÁCH THIẾT BỊ */}
      {viewMode === 'devices' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Hiển thị <strong>{filteredDevices.length}</strong> / {devices.length} thiết bị chấm công
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={copyJson}>
                <Copy size={13} /> Copy JSON (NocoBase)
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => handleSync(null)}>
                <RefreshCw size={13} /> Đồng bộ tất cả
              </button>
            </div>
          </div>

          <div className="grid-2" style={{ gap: 16 }}>
            {filteredDevices.map((d) => {
              const sm = DEVICE_STATUS_META[d.status];
              const gm = DEVICE_GROUP_META[d.group];
              return (
                <div
                  key={d.id}
                  onClick={() => {
                    setSelectedId(d.id);
                    setDrawerOpen(true);
                  }}
                  style={{
                    background: '#ffffff',
                    border: '1px solid var(--border-color)',
                    borderRadius: 12,
                    overflow: 'hidden',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  {/* Top status bar */}
                  <div style={{ height: 5, background: sm.color }} />

                  <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                          <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#f1f5f9' }}>
                            {d.code}
                          </span>
                          <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 999, background: gm.bg, color: gm.color }}>
                            {gm.label}
                          </span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>{d.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                          {d.model} • {d.authMethods}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          padding: '3px 9px',
                          borderRadius: 999,
                          background: sm.bg,
                          color: sm.badgeText,
                          flexShrink: 0,
                        }}
                      >
                        ● {sm.label}
                      </span>
                    </div>

                    {/* 3-column metrics */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1.6fr 0.7fr 0.7fr',
                        gap: 8,
                        padding: '10px',
                        borderRadius: 9,
                        background: '#f8fafc',
                        border: '1px solid #f1f5f9',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Kết nối ({CONN_TYPE_META[d.connType]})</div>
                        <div className="mono" style={{ fontWeight: 700, fontSize: 12, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {d.endpoint}
                        </div>
                      </div>
                      <div style={{ borderLeft: '1px solid #e2e8f0', paddingLeft: 8 }}>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>NV trên máy</div>
                        <div className="mono" style={{ fontWeight: 700, fontSize: 12.5, color: '#4f46e5', marginTop: 2 }}>{d.userCount}</div>
                      </div>
                      <div style={{ borderLeft: '1px solid #e2e8f0', paddingLeft: 8 }}>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Log hôm nay</div>
                        <div className="mono" style={{ fontWeight: 700, fontSize: 12.5, color: '#059669', marginTop: 2 }}>{d.logsToday}</div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. VIEW 2 — GIẢ LẬP ĐỒNG BỘ LOG */}
      {viewMode === 'logs' && activeLogDevice && (
        <div className="grid-2" style={{ alignItems: 'start', gap: 16 }}>
          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title" style={{ margin: 0, fontSize: 15 }}>
                Thiết bị nguồn &amp; Kết nối Agent
              </h3>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label>Chọn thiết bị chấm công</label>
                <select className="select" value={activeLogDevice.id} onChange={(e) => setLogDeviceId(e.target.value)}>
                  {devices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code} — {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <table className="erp-table">
                <tbody>
                  <tr>
                    <td style={{ color: 'var(--text-secondary)' }}>Endpoint / Giao thức</td>
                    <td className="mono" style={{ fontWeight: 700, textAlign: 'right' }}>{activeLogDevice.endpoint}</td>
                  </tr>
                  <tr>
                    <td style={{ color: 'var(--text-secondary)' }}>Độ trễ kết nối (Ping)</td>
                    <td className="mono" style={{ fontWeight: 700, color: '#059669', textAlign: 'right' }}>
                      {activeLogDevice.status === 'offline' ? 'Timeout' : `${activeLogDevice.pingMs} ms`}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ color: 'var(--text-secondary)' }}>Bộ lọc quẹt đúp (Debounce)</td>
                    <td className="mono" style={{ fontWeight: 700, textAlign: 'right' }}>{activeLogDevice.debounceMins} phút</td>
                  </tr>
                  <tr>
                    <td style={{ color: 'var(--text-secondary)' }}>Đồng bộ gần nhất</td>
                    <td className="mono" style={{ textAlign: 'right' }}>{activeLogDevice.lastSync}</td>
                  </tr>
                </tbody>
              </table>

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} disabled={busy} onClick={() => handlePing(activeLogDevice)}>
                  <Wifi size={13} /> Test Ping
                </button>
                <button type="button" className="btn btn-primary btn-sm" style={{ flex: 1 }} disabled={busy} onClick={() => handleSync(activeLogDevice.id)}>
                  <Download size={13} /> Kéo Log mới
                </button>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title" style={{ margin: 0, fontSize: 15 }}>
                Luồng dữ liệu quét thẻ (`attendance_logs`)
              </h3>
              <span className="badge badge-info">{logStream.length} bản ghi</span>
            </div>
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Giờ quét</th>
                    <th>Mã máy</th>
                    <th>Nhân sự ERP nối</th>
                    <th>Xác thực</th>
                    <th>Xử lý lọc</th>
                  </tr>
                </thead>
                <tbody>
                  {logStream.map((row) => (
                    <tr
                      key={row.id}
                      style={{
                        background:
                          row.filterStatus === 'unmapped' ? '#fff5f5' : row.filterStatus === 'duplicate' ? '#fffbeb' : undefined,
                      }}
                    >
                      <td className="mono">{row.punchTime}</td>
                      <td className="mono" style={{ fontWeight: 700 }}>{row.attCode}</td>
                      <td>
                        {row.empLabel ? (
                          <span style={{ fontWeight: 600 }}>{row.empLabel}</span>
                        ) : (
                          <span style={{ color: '#dc2626', fontWeight: 700, fontSize: 12 }}>⚠ Chưa nối mã ERP</span>
                        )}
                      </td>
                      <td style={{ fontSize: 12 }}>{row.authMethod}</td>
                      <td>
                        <span
                          className={`badge ${
                            row.filterStatus === 'valid'
                              ? 'badge-success'
                              : row.filterStatus === 'duplicate'
                                ? 'badge-warning'
                                : 'badge-danger'
                          }`}
                        >
                          {row.filterReason}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. RIGHT DETAIL DRAWER */}
      {drawerOpen && selectedDevice && (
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
                  <span className="mono" style={{ fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#e2e8f0' }}>
                    {selectedDevice.code}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: DEVICE_STATUS_META[selectedDevice.status].bg,
                      color: DEVICE_STATUS_META[selectedDevice.status].badgeText,
                    }}
                  >
                    ● {DEVICE_STATUS_META[selectedDevice.status].label}
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>{selectedDevice.name}</h3>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>{selectedDevice.model}</div>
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
                  <td style={{ color: 'var(--text-secondary)' }}>Giao thức kết nối</td>
                  <td style={{ fontWeight: 600, textAlign: 'right' }}>{CONN_TYPE_META[selectedDevice.connType]}</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Endpoint / IP:Port</td>
                  <td className="mono" style={{ fontWeight: 700, textAlign: 'right' }}>{selectedDevice.endpoint}</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Serial Number (SN)</td>
                  <td className="mono" style={{ textAlign: 'right' }}>{selectedDevice.sn || '—'}</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Phương thức xác thực</td>
                  <td style={{ fontWeight: 600, textAlign: 'right' }}>{selectedDevice.authMethods}</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Lọc quẹt đúp (Debounce)</td>
                  <td className="mono" style={{ fontWeight: 700, textAlign: 'right' }}>{selectedDevice.debounceMins} phút</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Số NV đã nạp</td>
                  <td className="mono" style={{ fontWeight: 700, color: '#4f46e5', textAlign: 'right' }}>{selectedDevice.userCount} NV</td>
                </tr>
                <tr>
                  <td style={{ color: 'var(--text-secondary)' }}>Lần đồng bộ gần nhất</td>
                  <td className="mono" style={{ textAlign: 'right' }}>{selectedDevice.lastSync}</td>
                </tr>
              </tbody>
            </table>

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Ghi chú vận hành &amp; đồng bộ
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.5, color: '#334155', background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #f1f5f9' }}>
                {selectedDevice.note || '—'}
              </div>
            </div>
          </div>

          <div style={{ padding: 14, borderTop: '1px solid var(--border-color)', background: '#f8fafc', display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => handleSync(selectedDevice.id)}>
              <RefreshCw size={13} /> Đồng bộ ngay
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditModal(selectedDevice)}>
              <Edit3 size={13} /> Sửa
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              onClick={() => {
                setLogDeviceId(selectedDevice.id);
                setViewMode('logs');
                setDrawerOpen(false);
              }}
            >
              <Server size={13} /> Xem Log
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca' }}
              onClick={() => setDeleteTarget(selectedDevice)}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      )}

      {/* 6. MODAL THÊM / SỬA MÁY */}
      {editModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 90, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 550, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {editModal.mode === 'create' ? 'Thêm Máy chấm công mới' : `Chỉnh sửa: ${editModal.code}`}
              </h3>
              <button type="button" onClick={() => setEditModal(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
                <div className="field">
                  <label>Mã thiết bị *</label>
                  <input className="input mono" value={editModal.code} onChange={(e) => setEditModal({ ...editModal, code: e.target.value.toUpperCase() })} required placeholder="VD: MC-X3-01" />
                </div>
                <div className="field">
                  <label>Tên thiết bị / Vị trí lắp đặt *</label>
                  <input className="input" value={editModal.name} onChange={(e) => setEditModal({ ...editModal, name: e.target.value })} required />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Khu vực</label>
                  <select className="select" value={editModal.group} onChange={(e) => setEditModal({ ...editModal, group: e.target.value as DeviceGroup })}>
                    <option value="office">Văn phòng</option>
                    <option value="factory">Xưởng sản xuất</option>
                    <option value="site">Công trình GPS</option>
                  </select>
                </div>
                <div className="field">
                  <label>Giao thức</label>
                  <select className="select" value={editModal.connType} onChange={(e) => setEditModal({ ...editModal, connType: e.target.value as DeviceConnType })}>
                    <option value="lan_ip">TCP/IP LAN</option>
                    <option value="cloud_api">Cloud API</option>
                    <option value="gps_app">Mobile GPS</option>
                  </select>
                </div>
                <div className="field">
                  <label>Trạng thái</label>
                  <select className="select" value={editModal.status} onChange={(e) => setEditModal({ ...editModal, status: e.target.value as DeviceStatus })}>
                    <option value="online">Online</option>
                    <option value="maintenance">Bảo trì</option>
                    <option value="offline">Offline</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Endpoint (IP:Port hoặc URL) *</label>
                  <input className="input mono" value={editModal.endpoint} onChange={(e) => setEditModal({ ...editModal, endpoint: e.target.value })} required />
                </div>
                <div className="field">
                  <label>Serial Number (SN)</label>
                  <input className="input mono" value={editModal.sn} onChange={(e) => setEditModal({ ...editModal, sn: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 0.8fr', gap: 10 }}>
                <div className="field">
                  <label>Model máy</label>
                  <input className="input" value={editModal.model} onChange={(e) => setEditModal({ ...editModal, model: e.target.value })} />
                </div>
                <div className="field">
                  <label>Xác thực</label>
                  <input className="input" value={editModal.authMethods} onChange={(e) => setEditModal({ ...editModal, authMethods: e.target.value })} />
                </div>
                <div className="field">
                  <label>Quẹt đúp (phút)</label>
                  <input className="input" type="number" min={1} value={editModal.debounceMins} onChange={(e) => setEditModal({ ...editModal, debounceMins: Number(e.target.value) })} />
                </div>
              </div>

              <div className="field">
                <label>Ghi chú vận hành &amp; đồng bộ</label>
                <textarea className="input" rows={3} style={{ height: 'auto', padding: 10 }} value={editModal.note} onChange={(e) => setEditModal({ ...editModal, note: e.target.value })} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Đang lưu...' : 'Lưu thiết bị'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA */}
      {deleteTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', zIndex: 95, display: 'grid', placeItems: 'center', padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 14, width: '100%', maxWidth: 420, padding: 22, boxShadow: '0 20px 50px rgba(15,23,42,0.25)' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Xác nhận xóa thiết bị</h3>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 18px' }}>
              Bạn chắc chắn muốn xóa máy chấm công <strong>{deleteTarget.code}</strong> ({deleteTarget.name})?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>
                Hủy
              </button>
              <button type="button" className="btn" style={{ background: '#dc2626', color: '#fff' }} disabled={busy} onClick={handleConfirmDelete}>
                Xác nhận xóa
              </button>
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

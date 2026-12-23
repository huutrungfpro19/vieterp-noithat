'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  MapPin,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Smartphone,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  aggregateMobileDailySummary,
  MOBILE_STATUS_META,
  MobileAttendanceApiService,
  type MobileAttendanceLocationRecord,
  type MobileAttendanceLogRecord,
  type MobileDailySummaryRow,
  SECURITY_META,
} from '@/lib/mobileAttendanceApiService';

const LocationMapPicker = dynamic(() => import('./LocationMapPicker'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        height: 240,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#F1F5F9',
        borderRadius: 9,
        border: '1px solid #E2E8F0',
        fontSize: 12,
        color: '#64748B',
      }}
    >
      Đang tải bản đồ...
    </div>
  ),
});

interface Props {
  specData: HrSpecData | null;
  onSuiteAction?: SuiteActionFn;
}

type ViewTab = 'summary' | 'logs';

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '7px 10px',
  borderRadius: 8,
  border: '1px solid #CBD5E1',
  fontSize: 12.5,
  color: '#0F172A',
  background: '#FFFFFF',
  outline: 'none',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11.5,
  fontWeight: 600,
  color: '#475569',
  marginBottom: 4,
};

export default function MobileAttendanceModule({ specData, onSuiteAction }: Props) {
  const [logs, setLogs] = useState<MobileAttendanceLogRecord[]>(() =>
    MobileAttendanceApiService.getMobileLogs(undefined, specData),
  );
  const [locations, setLocations] = useState<MobileAttendanceLocationRecord[]>(() =>
    MobileAttendanceApiService.getLocations(specData),
  );

  useEffect(() => {
    setLogs(MobileAttendanceApiService.getMobileLogs(undefined, specData));
    setLocations(MobileAttendanceApiService.getLocations(specData));
  }, [specData]);

  // Location Config Dropbox
  const [locationDropboxOpen, setLocationDropboxOpen] = useState(false);
  const [locationView, setLocationView] = useState<'list' | 'form'>('list');
  const [editingLocId, setEditingLocId] = useState<string | null>(null);
  const [locSiteCode, setLocSiteCode] = useState('');
  const [locSiteName, setLocSiteName] = useState('');
  const [locAddress, setLocAddress] = useState('');
  const [locLat, setLocLat] = useState<number>(10.80312);
  const [locLng, setLocLng] = useState<number>(106.73345);
  const [locRadiusM, setLocRadiusM] = useState<number>(150);
  const [locIsActive, setLocIsActive] = useState<boolean>(true);
  const [locNote, setLocNote] = useState('');
  const dropboxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!locationDropboxOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropboxRef.current && !dropboxRef.current.contains(e.target as Node)) {
        setLocationDropboxOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [locationDropboxOpen]);

  // Filters
  const [search, setSearch] = useState('');
  const [siteFilter, setSiteFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [fromDate, setFromDate] = useState('2026-12-01');
  const [toDate, setToDate] = useState('2026-12-31');
  const [viewTab, setViewTab] = useState<ViewTab>('summary');

  // Drawer
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const selectedLog = useMemo(
    () => logs.find((l) => l.id === selectedLogId) || null,
    [logs, selectedLogId],
  );

  // Reject Modal
  const [rejectTarget, setRejectTarget] = useState<MobileAttendanceLogRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(
    null,
  );

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const activeLocationsCount = useMemo(
    () => locations.filter((l) => l.isActive).length,
    [locations],
  );

  const openCreateLocationForm = () => {
    setEditingLocId(null);
    setLocSiteCode(`CT-${Date.now().toString().slice(-4)}`);
    setLocSiteName('');
    setLocAddress('');
    setLocLat(10.80312);
    setLocLng(106.73345);
    setLocRadiusM(150);
    setLocIsActive(true);
    setLocNote('');
    setLocationView('form');
  };

  const openEditLocationForm = (loc: MobileAttendanceLocationRecord) => {
    setEditingLocId(loc.id);
    setLocSiteCode(loc.siteCode);
    setLocSiteName(loc.siteName);
    setLocAddress(loc.address);
    setLocLat(loc.gpsLat);
    setLocLng(loc.gpsLng);
    setLocRadiusM(loc.allowedRadiusM);
    setLocIsActive(loc.isActive);
    setLocNote(loc.note);
    setLocationView('form');
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locSiteCode.trim() || !locSiteName.trim()) {
      showToast('Vui lòng nhập mã vị trí và tên công trình/vị trí', 'error');
      return;
    }
    setSubmitting(true);
    try {
      if (editingLocId) {
        await MobileAttendanceApiService.updateLocation(
          editingLocId,
          {
            siteCode: locSiteCode.trim().toUpperCase(),
            siteName: locSiteName.trim(),
            address: locAddress.trim(),
            gpsLat: locLat,
            gpsLng: locLng,
            allowedRadiusM: locRadiusM,
            isActive: locIsActive,
            note: locNote.trim(),
          },
          onSuiteAction,
        );
        setLocations((prev) =>
          prev.map((l) =>
            l.id === editingLocId
              ? {
                  ...l,
                  siteCode: locSiteCode.trim().toUpperCase(),
                  siteName: locSiteName.trim(),
                  address: locAddress.trim(),
                  gpsLat: locLat,
                  gpsLng: locLng,
                  allowedRadiusM: locRadiusM,
                  isActive: locIsActive,
                  note: locNote.trim(),
                }
              : l,
          ),
        );
        showToast(`Đã cập nhật vị trí ${locSiteName.trim()}`);
      } else {
        const created = await MobileAttendanceApiService.createLocation(
          {
            siteCode: locSiteCode.trim().toUpperCase(),
            siteName: locSiteName.trim(),
            address: locAddress.trim(),
            gpsLat: locLat,
            gpsLng: locLng,
            allowedRadiusM: locRadiusM,
            isActive: locIsActive,
            note: locNote.trim(),
          },
          onSuiteAction,
        );
        setLocations((prev) => [created, ...prev]);
        showToast(`Đã tạo mới vị trí chấm công ${created.siteName}`);
      }
      setLocationView('list');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu vị trí chấm công', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLocation = async (loc: MobileAttendanceLocationRecord) => {
    const nextActive = !loc.isActive;
    setSubmitting(true);
    try {
      await MobileAttendanceApiService.toggleLocationActive(loc.id, nextActive, onSuiteAction);
      setLocations((prev) =>
        prev.map((l) => (l.id === loc.id ? { ...l, isActive: nextActive } : l)),
      );
      showToast(
        nextActive
          ? `Đã bật hiệu lực vị trí "${loc.siteName}"`
          : `Đã ngưng hiệu lực vị trí "${loc.siteName}" — chấm công tại đây sẽ không được ghi nhận`,
        nextActive ? 'success' : 'info',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật hiệu lực', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLocation = async (loc: MobileAttendanceLocationRecord) => {
    setSubmitting(true);
    try {
      await MobileAttendanceApiService.deleteLocation(loc.id, onSuiteAction);
      setLocations((prev) => prev.filter((l) => l.id !== loc.id));
      showToast(`Đã xóa vị trí "${loc.siteName}"`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi xóa vị trí', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const siteOptions = useMemo(() => {
    const map = new Map<string, string>();
    locations.forEach((loc) => {
      if (loc.siteCode) map.set(loc.siteCode, loc.siteName || loc.siteCode);
    });
    logs.forEach((l) => {
      if (l.siteCode) map.set(l.siteCode, l.siteName || l.siteCode);
    });
    return Array.from(map.entries()).map(([code, name]) => ({ code, name }));
  }, [logs, locations]);

  const dateSiteFilteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((item) => {
      if (fromDate && item.date < fromDate) return false;
      if (toDate && item.date > toDate) return false;
      if (siteFilter !== 'all' && item.siteCode !== siteFilter) return false;
      if (q) {
        const hay =
          `${item.empCode} ${item.fullName} ${item.siteName} ${item.siteCode} ${item.employeeNote}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, fromDate, toDate, siteFilter, search]);

  const filteredLogs = useMemo(() => {
    if (statusFilter === 'all') return dateSiteFilteredLogs;
    return dateSiteFilteredLogs.filter((l) => l.status === statusFilter);
  }, [dateSiteFilteredLogs, statusFilter]);

  const summaryRows = useMemo(
    () => aggregateMobileDailySummary(dateSiteFilteredLogs),
    [dateSiteFilteredLogs],
  );

  // KPIs
  const stats = useMemo(() => {
    const allSummary = aggregateMobileDailySummary(logs);
    const totalConvertedDays = allSummary.reduce((acc, r) => acc + r.convertedWorkday, 0);
    const approvedCount = logs.filter((l) => l.status === 'approved').length;
    const pendingCount = logs.filter((l) => l.status === 'pending').length;
    const uniqueEmps = new Set(logs.map((l) => l.empCode)).size;
    return {
      totalConvertedDays,
      approvedCount,
      pendingCount,
      uniqueEmps,
    };
  }, [logs]);

  const handleSyncWebhook = async () => {
    setSubmitting(true);
    try {
      const batch = await MobileAttendanceApiService.syncFromMobileWebhook(
        specData,
        onSuiteAction,
        locations,
      );
      setLogs((prev) => [...batch, ...prev]);
      showToast(`Đã nhận ${batch.length} bản ghi mới từ Mobile App (APP-GPS-01)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi đồng bộ Mobile App', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (log: MobileAttendanceLogRecord) => {
    setSubmitting(true);
    try {
      await MobileAttendanceApiService.approveLog(log.id, 'Đã duyệt tính công', onSuiteAction);
      setLogs((prev) =>
        prev.map((l) =>
          l.id === log.id
            ? { ...l, status: 'approved', reviewerNote: 'Đã duyệt tính công' }
            : l,
        ),
      );
      showToast(`Đã duyệt bản ghi ${log.id} (${log.fullName})`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi duyệt bản ghi', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openRejectModal = (log: MobileAttendanceLogRecord) => {
    setRejectTarget(log);
    setRejectReason('');
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      showToast('Vui lòng nhập lý do từ chối bắt buộc', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await MobileAttendanceApiService.rejectLog(
        rejectTarget.id,
        rejectReason.trim(),
        onSuiteAction,
      );
      setLogs((prev) =>
        prev.map((l) =>
          l.id === rejectTarget.id
            ? { ...l, status: 'rejected', reviewerNote: rejectReason.trim() }
            : l,
        ),
      );
      showToast(`Đã từ chối bản ghi ${rejectTarget.id}`);
      setRejectTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi từ chối bản ghi', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPending = async (log: MobileAttendanceLogRecord) => {
    setSubmitting(true);
    try {
      await MobileAttendanceApiService.resetToPending(log.id, onSuiteAction);
      setLogs((prev) =>
        prev.map((l) =>
          l.id === log.id
            ? { ...l, status: 'pending', reviewerNote: 'Đưa về chờ kiểm tra lại' }
            : l,
        ),
      );
      showToast(`Đã đưa bản ghi ${log.id} về Chờ duyệt lại`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật trạng thái', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePushSummary = async () => {
    setSubmitting(true);
    try {
      await MobileAttendanceApiService.pushSummaryToTimesheet(summaryRows, onSuiteAction);
      showToast(`Đã đẩy ${summaryRows.length} dòng công quy đổi sang Bảng chấm công`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi đẩy bảng công', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Ngày',
      'Mã NV',
      'Họ và tên',
      'Bộ phận',
      'Công trình',
      'Giờ vào',
      'Giờ ra',
      'Tổng giờ',
      'Công quy đổi',
      'Trạng thái',
    ];
    const rows = summaryRows.map((r) => [
      r.date,
      r.empCode,
      r.fullName,
      r.dept,
      r.siteName,
      r.firstIn || '—',
      r.lastOut || '—',
      String(r.totalHours),
      String(r.convertedWorkday),
      r.summaryStatusLabel,
    ]);
    const csv =
      '\uFEFF' +
      [header, ...rows].map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cong_mobile_app_${fromDate}_${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất CSV Công Mobile (${summaryRows.length} dòng)`, 'info');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(viewTab === 'summary' ? summaryRows : filteredLogs, null, 2),
      );
      showToast('Đã copy JSON chuẩn NocoBase vào clipboard', 'info');
    } catch {
      showToast('Không thể copy vào clipboard', 'error');
    }
  };

  const handleRowClickSummary = (row: MobileDailySummaryRow) => {
    const target = row.allLogs.find((l) => l.status === 'pending') || row.allLogs[0];
    if (target) setSelectedLogId(target.id);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, position: 'relative' }}>
      {/* Toast */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 22,
            right: 22,
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 10,
            background:
              toast.type === 'error'
                ? '#991B1B'
                : toast.type === 'info'
                ? '#1E40AF'
                : '#065F46',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 500,
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
          }}
        >
          <CheckCircle2 size={16} />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header & Filters */}
      <div
        className="panel"
        style={{
          padding: '14px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          overflow: 'visible',
          position: 'relative',
          zIndex: locationDropboxOpen ? 40 : undefined,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: '#EEF2FF',
                color: '#4F46E5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Smartphone size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
                3.3 Tổng hợp công từ Mobile App
              </h1>
              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
                Tiếp nhận, kiểm duyệt GPS/FaceID và tổng hợp ngày công từ dữ liệu Mobile App gửi
                về
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            {/* Cấu hình vị trí Button & Dropbox */}
            <div ref={dropboxRef} style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => {
                  setLocationDropboxOpen((prev) => !prev);
                  if (!locationDropboxOpen) setLocationView('list');
                }}
                className="btn btn-secondary btn-sm"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: locationDropboxOpen ? '#EEF2FF' : '#FFFFFF',
                  borderColor: locationDropboxOpen ? '#6366F1' : '#CBD5E1',
                  color: locationDropboxOpen ? '#4338CA' : '#1E293B',
                  fontWeight: 600,
                }}
              >
                <MapPin size={14} color={activeLocationsCount > 0 ? '#4F46E5' : '#DC2626'} />
                <span>Cấu hình vị trí</span>
                <span
                  style={{
                    padding: '1px 6px',
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 700,
                    background: activeLocationsCount > 0 ? '#DCFCE7' : '#FEE2E2',
                    color: activeLocationsCount > 0 ? '#15803D' : '#B91C1C',
                  }}
                >
                  {activeLocationsCount}
                </span>
                <ChevronDown size={13} />
              </button>

              {locationDropboxOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    right: 0,
                    width: 'min(580px, 92vw)',
                    maxHeight: '82vh',
                    background: '#FFFFFF',
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 20px 45px rgba(15, 23, 42, 0.22)',
                    zIndex: 850,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                  }}
                >
                  {/* Dropbox Header */}
                  <div
                    style={{
                      padding: '12px 16px',
                      borderBottom: '1px solid #E2E8F0',
                      background: '#F8FAFC',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A' }}>
                        {locationView === 'list'
                          ? 'Danh sách tọa độ chấm công hợp lệ'
                          : editingLocId
                            ? 'Cập nhật tọa độ chấm công'
                            : 'Tạo mới tọa độ chấm công'}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 1 }}>
                        Chỉ vị trí <strong>Đang còn hiệu lực</strong> mới được ghi nhận vào chấm công
                        Mobile 3.3
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {locationView === 'list' ? (
                        <button
                          type="button"
                          onClick={openCreateLocationForm}
                          className="btn btn-primary btn-sm"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11.5,
                            padding: '5px 10px',
                          }}
                        >
                          <Plus size={13} /> Tạo mới tọa độ
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setLocationView('list')}
                          className="btn btn-secondary btn-sm"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11.5,
                            padding: '5px 10px',
                          }}
                        >
                          <ArrowLeft size={13} /> Danh sách
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setLocationDropboxOpen(false)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#64748B',
                          padding: 4,
                          display: 'flex',
                        }}
                        title="Đóng"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Dropbox Body */}
                  <div style={{ padding: 14, overflowY: 'auto', flex: 1 }}>
                    {locationView === 'list' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: 11.5,
                            color: '#475569',
                            padding: '6px 10px',
                            borderRadius: 8,
                            background: activeLocationsCount > 0 ? '#F0FDF4' : '#FEF2F2',
                            border: `1px solid ${activeLocationsCount > 0 ? '#BBF7D0' : '#FECACA'}`,
                          }}
                        >
                          <span>
                            Đang hiệu lực:{' '}
                            <strong style={{ color: activeLocationsCount > 0 ? '#15803D' : '#B91C1C' }}>
                              {activeLocationsCount}
                            </strong>{' '}
                            / {locations.length} vị trí
                          </span>
                          {activeLocationsCount === 0 && (
                            <span style={{ color: '#B91C1C', fontWeight: 600 }}>
                              Chấm công mới sẽ bị chặn!
                            </span>
                          )}
                        </div>

                        {locations.length === 0 ? (
                          <div
                            style={{
                              textAlign: 'center',
                              padding: '28px 16px',
                              color: '#64748B',
                              fontSize: 12.5,
                              border: '1px dashed #CBD5E1',
                              borderRadius: 10,
                            }}
                          >
                            Chưa có tọa độ chấm công nào. Nhấn <strong>+ Tạo mới tọa độ</strong> để
                            đánh dấu vị trí trên bản đồ.
                          </div>
                        ) : (
                          locations.map((loc) => (
                            <div
                              key={loc.id}
                              style={{
                                padding: '10px 12px',
                                borderRadius: 10,
                                border: `1px solid ${loc.isActive ? '#CBD5E1' : '#E2E8F0'}`,
                                background: loc.isActive ? '#FFFFFF' : '#F8FAFC',
                                opacity: loc.isActive ? 1 : 0.78,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 8,
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'flex-start',
                                  gap: 8,
                                }}
                              >
                                <div style={{ minWidth: 0 }}>
                                  <div
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 6,
                                      flexWrap: 'wrap',
                                    }}
                                  >
                                    <span
                                      style={{
                                        fontSize: 13,
                                        fontWeight: 700,
                                        color: '#0F172A',
                                      }}
                                    >
                                      {loc.siteName}
                                    </span>
                                    <span
                                      className="mono"
                                      style={{
                                        fontSize: 11,
                                        padding: '1px 6px',
                                        borderRadius: 5,
                                        background: '#EEF2FF',
                                        color: '#4338CA',
                                        fontWeight: 600,
                                      }}
                                    >
                                      {loc.siteCode}
                                    </span>
                                  </div>
                                  {loc.address && (
                                    <div
                                      style={{
                                        fontSize: 11.5,
                                        color: '#475569',
                                        marginTop: 2,
                                      }}
                                    >
                                      {loc.address}
                                    </div>
                                  )}
                                  <div
                                    className="mono"
                                    style={{
                                      fontSize: 11,
                                      color: '#64748B',
                                      marginTop: 4,
                                      display: 'flex',
                                      flexWrap: 'wrap',
                                      gap: 10,
                                    }}
                                  >
                                    <span>
                                      GPS: {loc.gpsLat.toFixed(6)}, {loc.gpsLng.toFixed(6)}
                                    </span>
                                    <span>Bán kính: {loc.allowedRadiusM}m</span>
                                  </div>
                                </div>

                                <span
                                  style={{
                                    padding: '2px 8px',
                                    borderRadius: 999,
                                    fontSize: 11,
                                    fontWeight: 600,
                                    whiteSpace: 'nowrap',
                                    background: loc.isActive ? '#ECFDF5' : '#F1F5F9',
                                    color: loc.isActive ? '#047857' : '#64748B',
                                    border: `1px solid ${loc.isActive ? '#A7F3D0' : '#CBD5E1'}`,
                                  }}
                                >
                                  {loc.isActive ? 'Đang hiệu lực' : 'Ngưng hiệu lực'}
                                </span>
                              </div>

                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  borderTop: '1px solid #F1F5F9',
                                  paddingTop: 7,
                                  gap: 6,
                                }}
                              >
                                <button
                                  type="button"
                                  disabled={submitting}
                                  onClick={() => handleToggleLocation(loc)}
                                  style={{
                                    padding: '4px 9px',
                                    borderRadius: 6,
                                    border: `1px solid ${loc.isActive ? '#FECACA' : '#A7F3D0'}`,
                                    background: loc.isActive ? '#FEF2F2' : '#ECFDF5',
                                    color: loc.isActive ? '#B91C1C' : '#047857',
                                    fontSize: 11,
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                  }}
                                >
                                  <Power size={11} />
                                  {loc.isActive ? 'Ngưng hiệu lực' : 'Kích hoạt lại'}
                                </button>

                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <a
                                    href={`https://www.google.com/maps?q=${loc.gpsLat},${loc.gpsLng}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                      padding: '4px 8px',
                                      borderRadius: 6,
                                      border: '1px solid #E2E8F0',
                                      background: '#FFFFFF',
                                      color: '#2563EB',
                                      fontSize: 11,
                                      fontWeight: 600,
                                      textDecoration: 'none',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 3,
                                    }}
                                  >
                                    <ExternalLink size={11} /> Maps
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => openEditLocationForm(loc)}
                                    style={{
                                      padding: '4px 8px',
                                      borderRadius: 6,
                                      border: '1px solid #E2E8F0',
                                      background: '#FFFFFF',
                                      color: '#334155',
                                      fontSize: 11,
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 3,
                                    }}
                                  >
                                    <Edit3 size={11} /> Sửa
                                  </button>
                                  <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={() => handleDeleteLocation(loc)}
                                    style={{
                                      padding: '4px 7px',
                                      borderRadius: 6,
                                      border: '1px solid #FEE2E2',
                                      background: '#FEF2F2',
                                      color: '#DC2626',
                                      fontSize: 11,
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                    }}
                                    title="Xóa vị trí"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    ) : (
                      <form
                        onSubmit={handleSaveLocation}
                        style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                      >
                        {/* Interactive Map View */}
                        <div>
                          <label style={labelStyle}>
                            Đánh dấu vị trí trực tiếp trên bản đồ *
                          </label>
                          <LocationMapPicker
                            lat={locLat}
                            lng={locLng}
                            radiusM={locRadiusM}
                            height={240}
                            onChange={(nextLat, nextLng, resolvedAddress) => {
                              setLocLat(nextLat);
                              setLocLng(nextLng);
                              if (resolvedAddress && !locAddress.trim()) {
                                setLocAddress(resolvedAddress);
                              }
                            }}
                          />
                        </div>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 2fr',
                            gap: 8,
                          }}
                        >
                          <div>
                            <label style={labelStyle}>Mã vị trí *</label>
                            <input
                              type="text"
                              required
                              value={locSiteCode}
                              onChange={(e) => setLocSiteCode(e.target.value)}
                              placeholder="VD: CT-THU-DUC"
                              style={inputStyle}
                            />
                          </div>
                          <div>
                            <label style={labelStyle}>Tên công trình / vị trí *</label>
                            <input
                              type="text"
                              required
                              value={locSiteName}
                              onChange={(e) => setLocSiteName(e.target.value)}
                              placeholder="VD: Biệt thự Thảo Điền - Thủ Đức"
                              style={inputStyle}
                            />
                          </div>
                        </div>

                        <div>
                          <label style={labelStyle}>Địa chỉ</label>
                          <input
                            type="text"
                            value={locAddress}
                            onChange={(e) => setLocAddress(e.target.value)}
                            placeholder="Số nhà, đường, phường/xã, quận/huyện..."
                            style={inputStyle}
                          />
                        </div>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr 1fr',
                            gap: 8,
                          }}
                        >
                          <div>
                            <label style={labelStyle}>Vĩ độ (Lat)</label>
                            <input
                              type="number"
                              step="0.000001"
                              value={locLat}
                              onChange={(e) => setLocLat(Number(e.target.value) || 0)}
                              style={inputStyle}
                            />
                          </div>
                          <div>
                            <label style={labelStyle}>Kinh độ (Lng)</label>
                            <input
                              type="number"
                              step="0.000001"
                              value={locLng}
                              onChange={(e) => setLocLng(Number(e.target.value) || 0)}
                              style={inputStyle}
                            />
                          </div>
                          <div>
                            <label style={labelStyle}>Bán kính (mét)</label>
                            <input
                              type="number"
                              min={10}
                              max={5000}
                              step={10}
                              value={locRadiusM}
                              onChange={(e) =>
                                setLocRadiusM(Math.max(10, Number(e.target.value) || 150))
                              }
                              style={inputStyle}
                            />
                          </div>
                        </div>

                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: 12,
                            fontWeight: 600,
                            color: '#0F172A',
                            padding: '8px 10px',
                            borderRadius: 8,
                            background: locIsActive ? '#ECFDF5' : '#F8FAFC',
                            border: `1px solid ${locIsActive ? '#A7F3D0' : '#E2E8F0'}`,
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={locIsActive}
                            onChange={(e) => setLocIsActive(e.target.checked)}
                          />
                          <span>
                            Đang còn hiệu lực (cho phép ghi nhận chấm công Mobile 3.3 tại vị trí này)
                          </span>
                        </label>

                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'flex-end',
                            gap: 8,
                            paddingTop: 6,
                            borderTop: '1px solid #E2E8F0',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setLocationView('list')}
                            className="btn btn-secondary btn-sm"
                          >
                            Hủy
                          </button>
                          <button
                            type="submit"
                            disabled={submitting}
                            className="btn btn-primary btn-sm"
                          >
                            {editingLocId ? 'Lưu thay đổi' : 'Lưu tọa độ mới'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div
              style={{
                display: 'inline-flex',
                background: '#F1F5F9',
                padding: 3,
                borderRadius: 8,
                border: '1px solid #E2E8F0',
              }}
            >
              <button
                type="button"
                onClick={() => setViewTab('summary')}
                style={{
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: viewTab === 'summary' ? '#FFFFFF' : 'transparent',
                  color: viewTab === 'summary' ? '#4F46E5' : '#475569',
                  boxShadow: viewTab === 'summary' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                Bảng tổng hợp công
              </button>
              <button
                type="button"
                onClick={() => setViewTab('logs')}
                style={{
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: viewTab === 'logs' ? '#FFFFFF' : 'transparent',
                  color: viewTab === 'logs' ? '#4F46E5' : '#475569',
                  boxShadow: viewTab === 'logs' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                Dữ liệu App gửi về
              </button>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleSyncWebhook}
              className="btn btn-primary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <RefreshCw size={13} /> Nhận dữ liệu mới từ App
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 210px', maxWidth: 260 }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94A3B8',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã NV, họ tên, công trình..."
              style={{ ...inputStyle, paddingLeft: 30, paddingRight: 26, background: '#F8FAFC' }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute',
                  right: 7,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#94A3B8',
                  display: 'flex',
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <select
            value={siteFilter}
            onChange={(e) => setSiteFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto' }}
          >
            <option value="all">Tất cả công trình</option>
            {siteOptions.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto' }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="approved">Đã duyệt hợp lệ</option>
            <option value="pending">Chờ duyệt / Cảnh báo</option>
            <option value="rejected">Đã từ chối</option>
          </select>
        </div>
      </div>

      {/* KPI Strip (4 cards) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 12,
        }}
      >
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Tổng ngày công quy đổi
            </span>
            <Clock size={16} color="#4F46E5" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#4F46E5' }}>
              {stats.totalConvertedDays.toFixed(1)}
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>công chuẩn</span>
          </div>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Bản ghi App đã duyệt
            </span>
            <CheckCircle2 size={16} color="#059669" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#059669' }}>
              {stats.approvedCount}
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>lượt hợp lệ</span>
          </div>
        </div>

        <div
          className="panel"
          onClick={() => {
            setStatusFilter('pending');
            setViewTab('logs');
          }}
          style={{
            padding: '14px 16px',
            cursor: 'pointer',
            borderColor: statusFilter === 'pending' ? '#F59E0B' : undefined,
            background: statusFilter === 'pending' ? '#FFFBEB' : undefined,
          }}
          title="Bấm để lọc nhanh các bản ghi chờ duyệt và chuyển sang tab Dữ liệu App gửi về"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#B45309', fontWeight: 600 }}>
              Cảnh báo chờ duyệt (Lọc nhanh)
            </span>
            <ShieldAlert size={16} color="#D97706" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#D97706' }}>
              {stats.pendingCount}
            </span>
            <span style={{ fontSize: 12, color: '#B45309' }}>lượt cần kiểm duyệt</span>
          </div>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Nhân sự có dữ liệu Mobile
            </span>
            <Users size={16} color="#0284C7" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#0284C7' }}>
              {stats.uniqueEmps}
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>nhân sự công trình</span>
          </div>
        </div>
      </div>

      {/* Sync Source & Utilities Bar */}
      <div
        className="panel"
        style={{
          padding: '10px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '3px 10px',
              borderRadius: 999,
              background: '#EEF2FF',
              color: '#4338CA',
              fontSize: 11.5,
              fontWeight: 600,
            }}
          >
            <Smartphone size={13} /> Nguồn: APP-GPS-01 (Webhook / REST API)
          </span>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#64748B' }}>Từ:</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              style={{ ...inputStyle, width: 138 }}
            />
            <span style={{ fontSize: 12, color: '#64748B' }}>Đến:</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              style={{ ...inputStyle, width: 138 }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            disabled={submitting}
            onClick={handlePushSummary}
            className="btn btn-teal btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}
          >
            <Send size={12} /> Đẩy sang Bảng công
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="btn btn-secondary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}
          >
            <FileSpreadsheet size={12} /> Xuất CSV Công
          </button>
          <button
            type="button"
            onClick={handleCopyJson}
            className="btn btn-secondary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}
          >
            <Copy size={12} /> Copy JSON (NocoBase)
          </button>
        </div>
      </div>

      {/* Tab 1: Daily Workday Summary */}
      {viewTab === 'summary' && (
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div className="panel-header" style={{ padding: '12px 16px' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
              Bảng tổng hợp công quy đổi từ Mobile App ({summaryRows.length})
            </span>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Ngày</th>
                  <th>Nhân viên &amp; Bộ phận</th>
                  <th>Công trình</th>
                  <th>Giờ vào (In)</th>
                  <th>Giờ ra (Out)</th>
                  <th>Tổng giờ</th>
                  <th>Công quy đổi</th>
                  <th>Trạng thái chốt</th>
                </tr>
              </thead>
              <tbody>
                {summaryRows.map((row) => (
                  <tr
                    key={row.key}
                    onClick={() => handleRowClickSummary(row)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td className="mono">{row.date}</td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0F172A' }}>{row.fullName}</div>
                      <div style={{ fontSize: 11.5, color: '#64748B' }}>
                        <span className="mono">{row.empCode}</span> • {row.dept}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500, color: '#1E293B' }}>{row.siteName}</div>
                      <div className="mono" style={{ fontSize: 11, color: '#64748B' }}>
                        {row.siteCode}
                      </div>
                    </td>
                    <td className="mono" style={{ fontWeight: 700, color: '#059669' }}>
                      {row.firstIn || '—'}
                    </td>
                    <td className="mono" style={{ fontWeight: 700, color: '#2563EB' }}>
                      {row.lastOut || '—'}
                    </td>
                    <td className="mono">
                      {row.totalHours > 0 ? `${row.totalHours}h` : '—'}
                    </td>
                    <td>
                      <span
                        className="mono"
                        style={{
                          padding: '2px 8px',
                          borderRadius: 6,
                          fontWeight: 700,
                          fontSize: 12,
                          background:
                            row.convertedWorkday === 1
                              ? '#ECFDF5'
                              : row.convertedWorkday === 0.5
                              ? '#EFF6FF'
                              : '#FEF2F2',
                          color:
                            row.convertedWorkday === 1
                              ? '#047857'
                              : row.convertedWorkday === 0.5
                              ? '#1D4ED8'
                              : '#B91C1C',
                        }}
                      >
                        {row.convertedWorkday.toFixed(1)} công
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                        <span
                          className={`badge ${
                            row.summaryStatusLabel === 'Đủ công'
                              ? 'badge-success'
                              : row.summaryStatusLabel === 'Đã tổng hợp'
                              ? 'badge-info'
                              : 'badge-danger'
                          }`}
                        >
                          {row.summaryStatusLabel}
                        </span>
                        {row.pendingCount > 0 && (
                          <span
                            style={{
                              padding: '2px 7px',
                              borderRadius: 999,
                              fontSize: 10.5,
                              fontWeight: 600,
                              background: '#FFFBEB',
                              color: '#B45309',
                              border: '1px solid #FDE68A',
                            }}
                          >
                            {row.pendingCount} lượt chờ duyệt
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {summaryRows.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', color: '#94A3B8', padding: 28 }}>
                      Không có dữ liệu tổng hợp công phù hợp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Raw Mobile App Logs */}
      {viewTab === 'logs' && (
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div className="panel-header" style={{ padding: '12px 16px' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
              Dữ liệu Mobile App gửi về (`mobile_attendance_logs`) ({filteredLogs.length})
            </span>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Thời gian &amp; Loại</th>
                  <th>Nhân viên</th>
                  <th>Công trình &amp; Khoảng cách GPS</th>
                  <th>Selfie / FaceID</th>
                  <th>Thiết bị / Bảo mật</th>
                  <th>Trạng thái &amp; Duyệt</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => {
                  const outOfRadius = log.distanceM > log.allowedRadiusM;
                  const sec = SECURITY_META[log.deviceSecurity];
                  const st = MOBILE_STATUS_META[log.status];
                  return (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLogId(log.id)}
                      style={{
                        cursor: 'pointer',
                        background: selectedLogId === log.id ? '#EEF2FF' : undefined,
                      }}
                    >
                      <td>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>
                          {log.date} • {log.time}
                        </div>
                        <span
                          style={{
                            display: 'inline-block',
                            marginTop: 4,
                            padding: '1px 7px',
                            borderRadius: 5,
                            fontSize: 10.5,
                            fontWeight: 600,
                            background: log.punchType === 'check_in' ? '#ECFDF5' : '#EFF6FF',
                            color: log.punchType === 'check_in' ? '#047857' : '#1D4ED8',
                          }}
                        >
                          {log.punchType === 'check_in' ? 'Check-in' : 'Check-out'}
                        </span>
                      </td>

                      <td>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{log.fullName}</div>
                        <div style={{ fontSize: 11.5, color: '#64748B' }}>
                          <span className="mono">{log.empCode}</span> • {log.dept}
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 500, color: '#1E293B' }}>{log.siteName}</div>
                        <div
                          style={{
                            marginTop: 3,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11.5,
                            fontWeight: outOfRadius ? 700 : 500,
                            color: outOfRadius ? '#DC2626' : '#059669',
                          }}
                        >
                          <MapPin size={12} />
                          <span>
                            {log.distanceM}m / {log.allowedRadiusM}m
                            {outOfRadius ? ' (Vượt bán kính!)' : ''}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span
                          className="mono"
                          style={{
                            fontWeight: 700,
                            color: log.faceMatchPct >= 85 ? '#059669' : '#D97706',
                          }}
                        >
                          {log.faceMatchPct}% khớp
                        </span>
                      </td>

                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                            background: sec.bg,
                            color: sec.color,
                            border: `1px solid ${sec.border}`,
                          }}
                        >
                          {sec.label}
                        </span>
                        <div className="mono" style={{ fontSize: 10.5, color: '#64748B', marginTop: 3 }}>
                          {log.deviceId}
                        </div>
                      </td>

                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                          <span
                            style={{
                              display: 'inline-block',
                              width: 'fit-content',
                              padding: '2px 8px',
                              borderRadius: 999,
                              fontSize: 11,
                              fontWeight: 600,
                              background: st.bg,
                              color: st.color,
                              border: `1px solid ${st.border}`,
                            }}
                          >
                            {st.label}
                          </span>
                          {log.status === 'pending' && (
                            <div style={{ display: 'flex', gap: 5 }}>
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleApprove(log);
                                }}
                                style={{
                                  padding: '2px 8px',
                                  borderRadius: 5,
                                  border: 'none',
                                  background: '#059669',
                                  color: '#FFFFFF',
                                  fontSize: 11,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                Duyệt
                              </button>
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openRejectModal(log);
                                }}
                                style={{
                                  padding: '2px 8px',
                                  borderRadius: 5,
                                  border: '1px solid #FECACA',
                                  background: '#FEF2F2',
                                  color: '#B91C1C',
                                  fontSize: 11,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                Từ chối
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: '#94A3B8', padding: 28 }}>
                      Không có bản ghi Mobile App nào phù hợp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Right Detail Drawer */}
      {selectedLog && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 900,
            display: 'flex',
            justifyContent: 'flex-end',
            background: 'rgba(15, 23, 42, 0.35)',
          }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedLogId(null); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 460,
              height: '100%',
              background: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-10px 0 30px rgba(15, 23, 42, 0.15)',
            }}
          >
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
              }}
            >
              <div>
                <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: '#4F46E5' }}>
                  {selectedLog.id} •{' '}
                  {selectedLog.punchType === 'check_in' ? 'CHECK-IN' : 'CHECK-OUT'}
                </div>
                <h2 style={{ margin: '4px 0 2px', fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
                  {selectedLog.fullName} ({selectedLog.empCode})
                </h2>
                <div style={{ fontSize: 12, color: '#64748B' }}>
                  {selectedLog.date} • {selectedLog.time} — {selectedLog.siteName}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLogId(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                  background: '#F8FAFC',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 10,
                  fontSize: 12.5,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Tọa độ GPS gửi về</div>
                  <div className="mono" style={{ fontWeight: 700, marginTop: 2 }}>
                    {selectedLog.gpsLat}, {selectedLog.gpsLng}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Khoảng cách tới tâm CT</div>
                  <div
                    style={{
                      fontWeight: 700,
                      marginTop: 2,
                      color:
                        selectedLog.distanceM > selectedLog.allowedRadiusM
                          ? '#DC2626'
                          : '#059669',
                    }}
                  >
                    {selectedLog.distanceM}m (Cho phép {selectedLog.allowedRadiusM}m)
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Khớp khuôn mặt (FaceID)</div>
                  <div style={{ fontWeight: 700, marginTop: 2 }}>{selectedLog.faceMatchPct}%</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Mã thiết bị &amp; Bảo mật</div>
                  <div style={{ fontWeight: 700, marginTop: 2 }}>
                    {selectedLog.deviceId} ({SECURITY_META[selectedLog.deviceSecurity].label})
                  </div>
                </div>
              </div>

              <div
                style={{
                  padding: 12,
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                  background: '#FFFFFF',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: '#1E293B', marginBottom: 4 }}>
                  Ghi chú nhân viên
                </div>
                <div style={{ fontSize: 12.5, color: '#334155' }}>
                  {selectedLog.employeeNote || 'Không có ghi chú.'}
                </div>
              </div>

              <div
                style={{
                  padding: 12,
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                  background: '#FFFFFF',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: '#1E293B', marginBottom: 4 }}>
                  Trạng thái &amp; Lịch sử duyệt
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 600,
                      background: MOBILE_STATUS_META[selectedLog.status].bg,
                      color: MOBILE_STATUS_META[selectedLog.status].color,
                    }}
                  >
                    {MOBILE_STATUS_META[selectedLog.status].label}
                  </span>
                </div>
                <div style={{ fontSize: 12.5, color: '#475569' }}>
                  Ghi chú kiểm duyệt: {selectedLog.reviewerNote || 'Chưa có.'}
                </div>
              </div>
            </div>

            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid #E2E8F0',
                background: '#F8FAFC',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', gap: 8 }}>
                {selectedLog.status !== 'approved' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleApprove(selectedLog)}
                    className="btn btn-teal btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <CheckCircle2 size={13} /> Duyệt tính công
                  </button>
                )}
                {selectedLog.status !== 'rejected' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => openRejectModal(selectedLog)}
                    className="btn btn-secondary btn-sm"
                    style={{
                      color: '#B91C1C',
                      background: '#FEF2F2',
                      borderColor: '#FECACA',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <Ban size={13} /> Từ chối
                  </button>
                )}
                {selectedLog.status !== 'pending' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleResetPending(selectedLog)}
                    className="btn btn-secondary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <RotateCcw size={13} /> Đưa về Chờ duyệt lại
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedLogId(null)}
                className="btn btn-secondary btn-sm"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Reject Mobile Log */}
      {rejectTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(15, 23, 42, 0.45)',
            padding: 16,
          }}
        >
          <form
            onSubmit={handleConfirmReject}
            style={{
              width: '100%',
              maxWidth: 420,
              background: '#FFFFFF',
              borderRadius: 12,
              border: '1px solid #E2E8F0',
              overflow: 'hidden',
              boxShadow: '0 20px 40px rgba(15, 23, 42, 0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 18px',
                borderBottom: '1px solid #E2E8F0',
              }}
            >
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                Từ chối bản ghi Mobile ({rejectTarget.id})
              </h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: 18 }}>
              <div style={{ fontSize: 12.5, color: '#475569', marginBottom: 10 }}>
                Nhân viên: <strong>{rejectTarget.fullName}</strong> • {rejectTarget.date}{' '}
                {rejectTarget.time}
              </div>
              <label style={labelStyle}>Lý do từ chối bắt buộc *</label>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="VD: Vượt bán kính GPS công trình không có xác nhận chỉ huy trưởng..."
                style={inputStyle}
              />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                padding: '12px 18px',
                borderTop: '1px solid #E2E8F0',
                background: '#F8FAFC',
              }}
            >
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="btn btn-secondary btn-sm"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-sm"
                style={{ background: '#DC2626', color: '#FFFFFF', borderColor: '#DC2626' }}
              >
                Xác nhận từ chối
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

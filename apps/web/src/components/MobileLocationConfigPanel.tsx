'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  ExternalLink,
  MapPin,
  Plus,
  Power,
  Trash2,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  MobileAttendanceApiService,
  type MobileAttendanceLocationRecord,
} from '@/lib/mobileAttendanceApiService';

const LocationMapPicker = dynamic(() => import('./LocationMapPicker'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        height: 320,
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

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px',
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

export default function MobileLocationConfigPanel({ specData, onSuiteAction }: Props) {
  const [locations, setLocations] = useState<MobileAttendanceLocationRecord[]>(() =>
    MobileAttendanceApiService.getLocations(specData),
  );

  useEffect(() => {
    setLocations(MobileAttendanceApiService.getLocations(specData));
  }, [specData]);

  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [editingLocId, setEditingLocId] = useState<string | null>(null);
  const [locSiteCode, setLocSiteCode] = useState('');
  const [locSiteName, setLocSiteName] = useState('');
  const [locAddress, setLocAddress] = useState('');
  const [locLat, setLocLat] = useState<number>(10.80312);
  const [locLng, setLocLng] = useState<number>(106.73345);
  const [locRadiusM, setLocRadiusM] = useState<number>(150);
  const [locIsActive, setLocIsActive] = useState<boolean>(true);
  const [locNote, setLocNote] = useState('');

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
    setViewMode('form');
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
    setViewMode('form');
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
      setViewMode('list');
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, position: 'relative' }}>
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

      <div className="panel">
        <div className="panel-header" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 9,
                background: '#EEF2FF',
                color: '#4F46E5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <MapPin size={18} />
            </div>
            <div>
              <h2 className="panel-title" style={{ margin: 0 }}>
                6. Cấu hình vị trí chấm công
              </h2>
              <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                Quản lý danh sách tọa độ chấm công hợp lệ — chỉ những vị trí{' '}
                <strong>Đang còn hiệu lực</strong> mới được ghi nhận vào chấm công Mobile 3.3
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {viewMode === 'list' ? (
              <button
                type="button"
                onClick={openCreateLocationForm}
                className="btn btn-primary btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Plus size={14} /> Tạo mới tọa độ chấm công
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="btn btn-secondary btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <ArrowLeft size={14} /> Quay lại danh sách
              </button>
            )}
          </div>
        </div>

        <div className="panel-body">
          {viewMode === 'list' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 12.5,
                  color: '#475569',
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: activeLocationsCount > 0 ? '#F0FDF4' : '#FEF2F2',
                  border: `1px solid ${activeLocationsCount > 0 ? '#BBF7D0' : '#FECACA'}`,
                }}
              >
                <span>
                  Đang còn hiệu lực:{' '}
                  <strong style={{ color: activeLocationsCount > 0 ? '#15803D' : '#B91C1C' }}>
                    {activeLocationsCount}
                  </strong>{' '}
                  / {locations.length} vị trí chấm công
                </span>
                {activeLocationsCount === 0 && (
                  <span style={{ color: '#B91C1C', fontWeight: 600 }}>
                    Hiện không có vị trí nào hiệu lực — chấm công Mobile 3.3 mới sẽ bị chặn!
                  </span>
                )}
              </div>

              {locations.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '36px 16px',
                    color: '#64748B',
                    fontSize: 13,
                    border: '1px dashed #CBD5E1',
                    borderRadius: 10,
                  }}
                >
                  Chưa có tọa độ chấm công nào. Nhấn <strong>+ Tạo mới tọa độ chấm công</strong> để
                  đánh dấu vị trí trên bản đồ.
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                    gap: 12,
                  }}
                >
                  {locations.map((loc) => (
                    <div
                      key={loc.id}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 10,
                        border: `1px solid ${loc.isActive ? '#CBD5E1' : '#E2E8F0'}`,
                        background: loc.isActive ? '#FFFFFF' : '#F8FAFC',
                        opacity: loc.isActive ? 1 : 0.78,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: 8,
                          }}
                        >
                          <div>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                flexWrap: 'wrap',
                              }}
                            >
                              <span style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>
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
                              <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
                                {loc.address}
                              </div>
                            )}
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
                          className="mono"
                          style={{
                            fontSize: 11.5,
                            color: '#64748B',
                            marginTop: 8,
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 12,
                          }}
                        >
                          <span>
                            GPS: {loc.gpsLat.toFixed(6)}, {loc.gpsLng.toFixed(6)}
                          </span>
                          <span>Bán kính: {loc.allowedRadiusM}m</span>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          borderTop: '1px solid #F1F5F9',
                          paddingTop: 8,
                          gap: 6,
                        }}
                      >
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleToggleLocation(loc)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 6,
                            border: `1px solid ${loc.isActive ? '#FECACA' : '#A7F3D0'}`,
                            background: loc.isActive ? '#FEF2F2' : '#ECFDF5',
                            color: loc.isActive ? '#B91C1C' : '#047857',
                            fontSize: 11.5,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <Power size={12} />
                          {loc.isActive ? 'Ngưng hiệu lực' : 'Kích hoạt lại'}
                        </button>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <a
                            href={`https://www.google.com/maps?q=${loc.gpsLat},${loc.gpsLng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              padding: '5px 8px',
                              borderRadius: 6,
                              border: '1px solid #E2E8F0',
                              background: '#FFFFFF',
                              color: '#2563EB',
                              fontSize: 11.5,
                              fontWeight: 600,
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <ExternalLink size={12} /> Maps
                          </a>
                          <button
                            type="button"
                            onClick={() => openEditLocationForm(loc)}
                            style={{
                              padding: '5px 8px',
                              borderRadius: 6,
                              border: '1px solid #E2E8F0',
                              background: '#FFFFFF',
                              color: '#334155',
                              fontSize: 11.5,
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <Edit3 size={12} /> Sửa
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleDeleteLocation(loc)}
                            style={{
                              padding: '5px 8px',
                              borderRadius: 6,
                              border: '1px solid #FEE2E2',
                              background: '#FEF2F2',
                              color: '#DC2626',
                              fontSize: 11.5,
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
                  ))}
                </div>
              )}
            </div>
          ) : (
            <form
              onSubmit={handleSaveLocation}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div>
                <label style={labelStyle}>
                  Đánh dấu vị trí trực tiếp trên bản đồ / Google Maps *
                </label>
                <LocationMapPicker
                  lat={locLat}
                  lng={locLng}
                  radiusM={locRadiusM}
                  height={320}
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
                  gap: 10,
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
                  gap: 10,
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
                    onChange={(e) => setLocRadiusM(Math.max(10, Number(e.target.value) || 150))}
                    style={inputStyle}
                  />
                </div>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: '#0F172A',
                  padding: '10px 12px',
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
                  paddingTop: 8,
                  borderTop: '1px solid #E2E8F0',
                }}
              >
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className="btn btn-secondary btn-sm"
                >
                  Hủy
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
                  {editingLocId ? 'Lưu thay đổi' : 'Lưu tọa độ mới'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

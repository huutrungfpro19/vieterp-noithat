'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileSpreadsheet,
  Link2,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  Terminal,
  Upload,
  Wifi,
  Wrench,
  X,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  aggregateInOutByDay,
  applyDebounceFilter,
  AttendanceLogApiService,
  type AttendanceLogRecord,
  type DeviceMappingItem,
  makeDualKey,
  resolveDualKeyMapping,
} from '@/lib/attendanceLogApiService';

interface Props {
  specData: HrSpecData | null;
  onSuiteAction?: SuiteActionFn;
}

type ViewTab = 'raw' | 'inout';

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

export default function AttendanceMachineLogsModule({ specData, onSuiteAction }: Props) {
  const devices = useMemo(() => AttendanceLogApiService.getDevices(specData), [specData]);
  const [mappings, setMappings] = useState<DeviceMappingItem[]>(() =>
    AttendanceLogApiService.getDeviceMappings(specData),
  );
  const [logs, setLogs] = useState<AttendanceLogRecord[]>(() =>
    AttendanceLogApiService.getLogs(undefined, specData),
  );

  useEffect(() => {
    setMappings(AttendanceLogApiService.getDeviceMappings(specData));
    setLogs(AttendanceLogApiService.getLogs(undefined, specData));
  }, [specData]);

  const employees = useMemo(() => {
    const raw = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];
    return raw.map((e) => {
      const dept = depts.find((d) => String(d.dept_id) === String(e.dept_id || ''));
      return {
        empCode: String(e.emp_id || ''),
        fullName: String(e.full_name || ''),
        dept: String(dept?.dept_name || e.dept_id || ''),
      };
    });
  }, [specData]);

  // Filters
  const [search, setSearch] = useState('');
  const [deviceFilter, setDeviceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all'); // all | matched | unmapped | duplicate
  const [fromDate, setFromDate] = useState('2026-12-01');
  const [toDate, setToDate] = useState('2026-12-31');
  const [viewTab, setViewTab] = useState<ViewTab>('raw');

  // Drawer
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const selectedLog = useMemo(
    () => logs.find((l) => l.id === selectedLogId) || null,
    [logs, selectedLogId],
  );

  // Pull Modal
  const [pullModalOpen, setPullModalOpen] = useState(false);
  const [pullDeviceCodes, setPullDeviceCodes] = useState<string[]>(() =>
    devices.filter((d) => d.status === 'online').map((d) => d.code),
  );
  const [pullFromDate, setPullFromDate] = useState('2026-12-10');
  const [pullToDate, setPullToDate] = useState('2026-12-10');
  const [pullApplyDebounce, setPullApplyDebounce] = useState(true);
  const [pullApplyDualKey, setPullApplyDualKey] = useState(true);
  const [pullConsole, setPullConsole] = useState<string[]>([]);
  const [pulling, setPulling] = useState(false);

  // Mapping Modal
  const [mapTarget, setMapTarget] = useState<{ deviceCode: string; attCode: string } | null>(null);
  const [mapEmpCode, setMapEmpCode] = useState('');

  // File Import Ref
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(
    null,
  );

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  // Filtered logs
  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((item) => {
      if (fromDate && item.date < fromDate) return false;
      if (toDate && item.date > toDate) return false;
      if (deviceFilter !== 'all' && item.deviceCode !== deviceFilter) return false;
      if (statusFilter === 'matched' && (!item.empCode || item.isDuplicate)) return false;
      if (statusFilter === 'unmapped' && (item.empCode || item.isDuplicate)) return false;
      if (statusFilter === 'duplicate' && !item.isDuplicate) return false;
      if (q) {
        const hay =
          `${item.empCode || ''} ${item.fullName || ''} ${item.attCode} ${item.deviceCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, fromDate, toDate, deviceFilter, statusFilter, search]);

  const dailySummaries = useMemo(() => {
    const q = search.trim().toLowerCase();
    const all = aggregateInOutByDay(
      logs.filter((l) => {
        if (fromDate && l.date < fromDate) return false;
        if (toDate && l.date > toDate) return false;
        if (deviceFilter !== 'all' && l.deviceCode !== deviceFilter) return false;
        return true;
      }),
    );
    if (!q) return all;
    return all.filter((s) =>
      `${s.empCode} ${s.fullName} ${s.dept} ${s.inDevice} ${s.outDevice || ''}`
        .toLowerCase()
        .includes(q),
    );
  }, [logs, fromDate, toDate, deviceFilter, search]);

  // KPIs
  const stats = useMemo(() => {
    const onlineDevices = devices.filter((d) => d.status === 'online').length;
    const totalLogs = logs.length;
    const dupLogs = logs.filter((l) => l.isDuplicate).length;
    const validLogs = totalLogs - dupLogs;
    const matchedLogs = logs.filter((l) => !l.isDuplicate && Boolean(l.empCode)).length;
    const unmappedLogs = logs.filter((l) => !l.isDuplicate && !l.empCode).length;
    return {
      onlineDevices,
      totalDevices: devices.length,
      totalLogs,
      validLogs,
      dupLogs,
      matchedLogs,
      unmappedLogs,
    };
  }, [devices, logs]);

  const handleRematchAll = () => {
    setLogs((prev) =>
      prev.map((l) => {
        const m = resolveDualKeyMapping(l.deviceCode, l.attCode, mappings);
        if (m) {
          return { ...l, empCode: m.empCode, fullName: m.fullName, dept: m.dept };
        }
        return l;
      }),
    );
    showToast('Đã đối chiếu lại toàn bộ log theo khóa kép (deviceCode::attCode)', 'info');
  };

  const openMapModal = (deviceCode: string, attCode: string, currentEmp?: string | null) => {
    setMapTarget({ deviceCode, attCode });
    setMapEmpCode(currentEmp || employees[0]?.empCode || '');
  };

  const handleSaveMapping = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapTarget || !mapEmpCode) return;
    setSubmitting(true);
    try {
      await AttendanceLogApiService.saveDeviceMapping(
        {
          deviceCode: mapTarget.deviceCode,
          attCode: mapTarget.attCode,
          empCode: mapEmpCode,
        },
        onSuiteAction,
      );
      const empObj = employees.find((x) => x.empCode === mapEmpCode);
      const dualKey = makeDualKey(mapTarget.deviceCode, mapTarget.attCode);
      const newMap: DeviceMappingItem = {
        mapId: `MAP-${Date.now().toString().slice(-5)}`,
        deviceCode: mapTarget.deviceCode,
        attCode: mapTarget.attCode,
        dualKey,
        empCode: mapEmpCode,
        fullName: empObj?.fullName || mapEmpCode,
        dept: empObj?.dept || '—',
        status: 'mapped',
      };
      setMappings((prev) => [newMap, ...prev.filter((m) => m.dualKey !== dualKey)]);
      setLogs((prev) =>
        prev.map((l) =>
          l.dualKey === dualKey
            ? {
                ...l,
                empCode: newMap.empCode,
                fullName: newMap.fullName,
                dept: newMap.dept,
              }
            : l,
        ),
      );
      showToast(`Đã gán khóa kép ${dualKey} → ${newMap.fullName} (${mapEmpCode})`);
      setMapTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi gán mã nhân viên', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleDuplicate = async (log: AttendanceLogRecord) => {
    const nextVal = !log.isDuplicate;
    setSubmitting(true);
    try {
      await AttendanceLogApiService.toggleDuplicate(log.id, nextVal, onSuiteAction);
      setLogs((prev) => prev.map((l) => (l.id === log.id ? { ...l, isDuplicate: nextVal } : l)));
      showToast(nextVal ? 'Đã đánh dấu quẹt đúp' : 'Đã khôi phục log hợp lệ');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật quẹt đúp', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRunPull = async () => {
    if (pullDeviceCodes.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 máy chấm công', 'error');
      return;
    }
    setPulling(true);
    const consoleLines: string[] = [
      `[AGENT trung-pc] Bắt đầu kéo dữ liệu từ ${pullDeviceCodes.length} thiết bị (${pullFromDate} → ${pullToDate})...`,
    ];
    setPullConsole([...consoleLines]);

    const pulledRaw: AttendanceLogRecord[] = [];
    const baseTs = Date.now();

    pullDeviceCodes.forEach((code, idx) => {
      const dev = devices.find((d) => d.code === code);
      consoleLines.push(
        `[CONNECT] ${code} (${dev?.endpoint || 'LAN'}) • Debounce=${dev?.debounceMins ?? 5}p... OK`,
      );

      // Generate sample pulled punches for selected device
      const sampleAtts =
        code === 'MC-VP-01'
          ? ['0001', '0002', '0001']
          : code === 'MC-X1-01'
            ? ['1004', '1048']
            : code === 'MC-X2-01'
              ? ['0001']
              : ['3006'];

      sampleAtts.forEach((attCode, j) => {
        const minsOffset = j === 2 ? 1 : j * 12; // j=2 triggers debounce < 5m
        const checkIso = `${pullToDate}T08:${String(10 + minsOffset).padStart(2, '0')}:00+07:00`;
        const dualKey = makeDualKey(code, attCode);
        const mapped = pullApplyDualKey
          ? resolveDualKeyMapping(code, attCode, mappings)
          : null;

        pulledRaw.push({
          id: `PULL-${baseTs.toString().slice(-5)}-${idx}${j}`,
          deviceCode: code,
          attCode,
          dualKey,
          empCode: mapped?.empCode || null,
          fullName: mapped?.fullName || null,
          dept: mapped?.dept || null,
          checkTime: checkIso,
          date: pullToDate,
          time: `08:${String(10 + minsOffset).padStart(2, '0')}:00`,
          authMethod: dev?.connType === 'gps_app' ? 'GPS + Selfie' : 'FaceID',
          isDuplicate: false,
          rawPayload: { pulledBy: 'trung-pc', endpoint: dev?.endpoint },
        });
      });

      consoleLines.push(`[FETCH] ${code}: Đã tải ${sampleAtts.length} lượt quét thô.`);
    });

    const finalPulled = pullApplyDebounce
      ? applyDebounceFilter(pulledRaw, devices)
      : pulledRaw;
    const dupCount = finalPulled.filter((x) => x.isDuplicate).length;
    consoleLines.push(
      `[FILTER] Áp dụng debounce & khóa kép: ${finalPulled.length - dupCount} hợp lệ, ${dupCount} quẹt đúp.`,
    );
    setPullConsole([...consoleLines]);

    try {
      await AttendanceLogApiService.pullFromDevices(
        {
          deviceCodes: pullDeviceCodes,
          fromDate: pullFromDate,
          toDate: pullToDate,
          records: finalPulled,
        },
        onSuiteAction,
      );
      setLogs((prev) => [...finalPulled, ...prev]);
      consoleLines.push('[DONE] Đồng bộ vào hệ thống ERP-ST thành công!');
      setPullConsole([...consoleLines]);
      showToast(`Đã kéo ${finalPulled.length} lượt quét từ ${pullDeviceCodes.length} máy chấm công`);
    } catch (err) {
      consoleLines.push(`[ERROR] ${err instanceof Error ? err.message : 'Lỗi đồng bộ'}`);
      setPullConsole([...consoleLines]);
      showToast('Lỗi kéo dữ liệu từ máy chấm công', 'error');
    } finally {
      setPulling(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && !l.toLowerCase().startsWith('att_code'));

      const parsed: AttendanceLogRecord[] = [];
      lines.forEach((line, i) => {
        // Support CSV (deviceCode,attCode,checkTime) or ZKTeco .dat (attCode\tYYYY-MM-DD HH:mm:ss\t...)
        const parts = line.includes('\t') ? line.split('\t') : line.split(',');
        if (parts.length < 2) return;
        let deviceCode = 'MC-X1-01';
        let attCode = '';
        let timeStr = '';

        if (parts[0].trim().startsWith('MC-') || parts[0].trim().startsWith('APP-')) {
          deviceCode = parts[0].trim();
          attCode = (parts[1] || '').trim();
          timeStr = (parts[2] || '').trim();
        } else {
          attCode = parts[0].trim();
          timeStr = (parts[1] || '').trim();
          if (parts[2] && (parts[2].includes('MC-') || parts[2].includes('APP-'))) {
            deviceCode = parts[2].trim();
          }
        }
        if (!attCode || !timeStr) return;
        const iso = timeStr.includes('T') ? timeStr : `${timeStr.replace(' ', 'T')}+07:00`;
        const dualKey = makeDualKey(deviceCode, attCode);
        const mapped = resolveDualKeyMapping(deviceCode, attCode, mappings);
        parsed.push({
          id: `IMP-${Date.now().toString().slice(-5)}-${i}`,
          deviceCode,
          attCode,
          dualKey,
          empCode: mapped?.empCode || null,
          fullName: mapped?.fullName || null,
          dept: mapped?.dept || null,
          checkTime: iso,
          date: iso.slice(0, 10),
          time: iso.slice(11, 19) || '08:00:00',
          authMethod: `Import (${file.name})`,
          isDuplicate: false,
          rawPayload: { fileName: file.name, rawLine: line },
        });
      });

      if (parsed.length === 0) {
        showToast('Không đọc được dòng dữ liệu hợp lệ từ file .DAT/.CSV', 'error');
        return;
      }

      const filtered = applyDebounceFilter(parsed, devices);
      await AttendanceLogApiService.importLogs(filtered, onSuiteAction);
      setLogs((prev) => [...filtered, ...prev]);
      showToast(`Đã import ${filtered.length} dòng từ "${file.name}"`);
    } catch {
      showToast('Lỗi đọc file .DAT/.CSV', 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filteredLogs, null, 2));
      showToast(`Đã copy ${filteredLogs.length} log quét thô (JSON chuẩn NocoBase)`, 'info');
    } catch {
      showToast('Không thể copy vào clipboard', 'error');
    }
  };

  const handleExportInOutCsv = () => {
    const header = [
      'Ngày',
      'Mã NV',
      'Họ và tên',
      'Bộ phận',
      'Giờ vào',
      'Máy vào',
      'Giờ ra',
      'Máy ra',
      'Số lượt',
      'Tổng giờ',
      'Trạng thái',
    ];
    const rows = dailySummaries.map((s) => [
      s.date,
      s.empCode,
      s.fullName,
      s.dept,
      s.firstIn,
      s.inDevice,
      s.lastOut || '—',
      s.outDevice || '—',
      String(s.punchCount),
      String(s.totalHours),
      s.status === 'complete' ? 'Đủ In/Out' : 'Thiếu giờ ra',
    ]);
    const csv =
      '\uFEFF' +
      [header, ...rows].map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tong_hop_vao_ra_${fromDate}_${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất CSV Giờ Vào/Ra (${dailySummaries.length} dòng)`, 'info');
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
              <Server size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
                3.2 Lấy thời gian chấm công từ máy chấm công
              </h1>
              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
                Đối chiếu khóa kép <span className="mono">(device_code::att_code)</span> • Chống
                quẹt đúp theo <span className="mono">debounce_mins</span> từng thiết bị
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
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
                onClick={() => setViewTab('raw')}
                style={{
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: viewTab === 'raw' ? '#FFFFFF' : 'transparent',
                  color: viewTab === 'raw' ? '#4F46E5' : '#475569',
                  boxShadow: viewTab === 'raw' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                Log quét thô
              </button>
              <button
                type="button"
                onClick={() => setViewTab('inout')}
                style={{
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: viewTab === 'inout' ? '#FFFFFF' : 'transparent',
                  color: viewTab === 'inout' ? '#4F46E5' : '#475569',
                  boxShadow: viewTab === 'inout' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                Giờ Vào / Ra
              </button>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Upload size={13} /> Import .DAT/.CSV
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".dat,.csv,.txt"
              onChange={handleImportFile}
              style={{ display: 'none' }}
            />

            <button
              type="button"
              onClick={() => {
                setPullConsole([]);
                setPullModalOpen(true);
              }}
              className="btn btn-primary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Download size={13} /> Kéo dữ liệu từ máy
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
              placeholder="Tìm mã NV, tên, mã CC, mã máy..."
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
            value={deviceFilter}
            onChange={(e) => setDeviceFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto' }}
          >
            <option value="all">Tất cả máy chấm công</option>
            {devices.map((d) => (
              <option key={d.code} value={d.code}>
                {d.code} — {d.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto' }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="matched">Đã khớp mã NV</option>
            <option value="unmapped">Mã lạ chưa khớp</option>
            <option value="duplicate">Quẹt đúp (Bị lọc)</option>
          </select>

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
              Máy chấm công kết nối
            </span>
            <Wifi size={16} color="#059669" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#059669' }}>
              {stats.onlineDevices}/{stats.totalDevices}
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>máy Online</span>
          </div>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Lượt quét đã kéo
            </span>
            <Clock size={16} color="#4F46E5" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#0F172A' }}>
              {stats.totalLogs}
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>
              {stats.validLogs} hợp lệ • {stats.dupLogs} quẹt đúp
            </span>
          </div>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Đã khớp đúng Mã NV (Khóa kép)
            </span>
            <Link2 size={16} color="#0284C7" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#0284C7' }}>
              {stats.matchedLogs}
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>lượt hợp lệ đã gán</span>
          </div>
        </div>

        <div
          className="panel"
          onClick={() => {
            setStatusFilter(statusFilter === 'unmapped' ? 'all' : 'unmapped');
            setViewTab('raw');
          }}
          style={{
            padding: '14px 16px',
            cursor: 'pointer',
            borderColor: statusFilter === 'unmapped' ? '#F43F5E' : undefined,
            background: statusFilter === 'unmapped' ? '#FFF1F2' : undefined,
          }}
          title="Bấm để lọc nhanh các dòng Mã lạ chưa khớp NV"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#BE123C', fontWeight: 600 }}>
              Mã lạ chưa khớp NV (Lọc nhanh)
            </span>
            <ShieldAlert size={16} color="#E11D48" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#E11D48' }}>
              {stats.unmappedLogs}
            </span>
            <span style={{ fontSize: 12, color: '#BE123C' }}>cần gán mã NV</span>
          </div>
        </div>
      </div>

      {/* Quick Device Bar (attendance_devices) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 10,
        }}
      >
        {devices.map((dev) => {
          const active = deviceFilter === dev.code;
          const devLogCount = logs.filter((l) => l.deviceCode === dev.code).length;
          return (
            <div
              key={dev.code}
              onClick={() => setDeviceFilter(active ? 'all' : dev.code)}
              className="panel"
              style={{
                padding: '10px 14px',
                cursor: 'pointer',
                borderColor: active ? '#4F46E5' : undefined,
                background: active ? '#EEF2FF' : undefined,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: '#4F46E5' }}>
                  {dev.code}
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '1px 7px',
                    borderRadius: 999,
                    fontSize: 10.5,
                    fontWeight: 600,
                    background: dev.status === 'online' ? '#ECFDF5' : '#FFFBEB',
                    color: dev.status === 'online' ? '#047857' : '#B45309',
                  }}
                >
                  {dev.status === 'online' ? <Wifi size={10} /> : <Wrench size={10} />}
                  {dev.status === 'online' ? 'Online' : 'Bảo trì'}
                </span>
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#0F172A', marginTop: 4 }}>
                {dev.name}
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: '#64748B',
                  marginTop: 4,
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span className="mono">{dev.endpoint}</span>
                <span>
                  {devLogCount} log • {dev.debounceMins}p
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tab 1: Raw Logs */}
      {viewTab === 'raw' && (
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div
            className="panel-header"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              padding: '12px 16px',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
              Nhật ký quét thô từ máy chấm công ({filteredLogs.length})
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={handleRematchAll}
                className="btn btn-secondary btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}
              >
                <RefreshCw size={12} /> Đối chiếu lại Mã NV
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

          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Ngày &amp; Giờ quét</th>
                  <th>Máy chấm công</th>
                  <th>Mã CC trên máy</th>
                  <th>Nhân viên ERP (Khóa kép)</th>
                  <th>Phương thức</th>
                  <th>Trạng thái lọc</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setSelectedLogId(log.id)}
                    style={{
                      cursor: 'pointer',
                      background:
                        selectedLogId === log.id
                          ? '#EEF2FF'
                          : log.isDuplicate
                          ? '#F8FAFC'
                          : undefined,
                      opacity: log.isDuplicate ? 0.72 : 1,
                    }}
                  >
                    <td>
                      <div style={{ fontWeight: 600, color: '#0F172A' }}>{log.time}</div>
                      <div className="mono" style={{ fontSize: 11.5, color: '#64748B' }}>
                        {log.date}
                      </div>
                    </td>
                    <td>
                      <span className="mono" style={{ fontWeight: 700, color: '#4F46E5' }}>
                        {log.deviceCode}
                      </span>
                    </td>
                    <td>
                      <span
                        className="mono"
                        style={{
                          padding: '2px 7px',
                          borderRadius: 5,
                          background: '#F1F5F9',
                          fontWeight: 700,
                        }}
                      >
                        {log.attCode}
                      </span>
                    </td>
                    <td>
                      {log.empCode ? (
                        <div>
                          <div style={{ fontWeight: 600, color: '#0F172A' }}>
                            {log.fullName || log.empCode}
                          </div>
                          <div style={{ fontSize: 11.5, color: '#64748B' }}>
                            <span className="mono">{log.empCode}</span> • {log.dept || '—'}
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '2px 8px',
                              borderRadius: 999,
                              fontSize: 11,
                              fontWeight: 600,
                              background: '#FEF2F2',
                              color: '#B91C1C',
                              border: '1px solid #FECACA',
                            }}
                          >
                            <AlertTriangle size={11} /> Chưa nối Mã NV
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openMapModal(log.deviceCode, log.attCode);
                            }}
                            style={{
                              padding: '2px 8px',
                              borderRadius: 6,
                              border: 'none',
                              background: '#4F46E5',
                              color: '#FFFFFF',
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Gán mã NV
                          </button>
                        </div>
                      )}
                    </td>
                    <td style={{ fontSize: 12.5, color: '#334155' }}>{log.authMethod}</td>
                    <td>
                      {log.isDuplicate ? (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                            background: '#FFFBEB',
                            color: '#B45309',
                            border: '1px solid #FDE68A',
                          }}
                        >
                          Quẹt đúp (Đã lọc)
                        </span>
                      ) : (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                            background: '#ECFDF5',
                            color: '#047857',
                            border: '1px solid #A7F3D0',
                          }}
                        >
                          Hợp lệ
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: '#94A3B8', padding: 28 }}>
                      Không có log quét nào phù hợp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Daily In/Out Summary */}
      {viewTab === 'inout' && (
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div
            className="panel-header"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 16px',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
              Tổng hợp Giờ Vào / Ra theo ngày ({dailySummaries.length})
            </span>
            <button
              type="button"
              onClick={handleExportInOutCsv}
              className="btn btn-primary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}
            >
              <FileSpreadsheet size={13} /> Xuất CSV Vào/Ra
            </button>
          </div>

          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Ngày</th>
                  <th>Nhân viên ERP</th>
                  <th>Giờ vào (First-In)</th>
                  <th>Giờ ra (Last-Out)</th>
                  <th>Số lượt</th>
                  <th>Tổng giờ hiện diện</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {dailySummaries.map((s) => (
                  <tr key={s.key}>
                    <td className="mono">{s.date}</td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0F172A' }}>{s.fullName}</div>
                      <div style={{ fontSize: 11.5, color: '#64748B' }}>
                        <span className="mono">{s.empCode}</span> • {s.dept}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#059669' }}>{s.firstIn}</div>
                      <div className="mono" style={{ fontSize: 11, color: '#64748B' }}>
                        {s.inDevice}
                      </div>
                    </td>
                    <td>
                      {s.lastOut ? (
                        <div>
                          <div style={{ fontWeight: 700, color: '#2563EB' }}>{s.lastOut}</div>
                          <div className="mono" style={{ fontSize: 11, color: '#64748B' }}>
                            {s.outDevice}
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: '#DC2626', fontSize: 12, fontWeight: 600 }}>
                          Thiếu giờ ra
                        </span>
                      )}
                    </td>
                    <td className="mono">{s.punchCount} lượt</td>
                    <td className="mono" style={{ fontWeight: 700 }}>
                      {s.totalHours > 0 ? `${s.totalHours}h` : '—'}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          s.status === 'complete' ? 'badge-success' : 'badge-warning'
                        }`}
                      >
                        {s.status === 'complete' ? 'Đủ In/Out' : 'Thiếu giờ ra'}
                      </span>
                    </td>
                  </tr>
                ))}
                {dailySummaries.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: '#94A3B8', padding: 28 }}>
                      Chưa có dữ liệu tổng hợp Giờ Vào/Ra phù hợp.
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
                  {selectedLog.id}
                </div>
                <h2 style={{ margin: '4px 0 2px', fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
                  {selectedLog.date} • {selectedLog.time}
                </h2>
                <div style={{ fontSize: 12, color: '#64748B' }}>
                  Máy: {selectedLog.deviceCode} • Phương thức: {selectedLog.authMethod}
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
                gap: 16,
              }}
            >
              {/* Dual-Key Trace Box */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid #C7D2FE',
                  background: '#EEF2FF',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: '#3730A3', marginBottom: 6 }}>
                  Trace tra cứu Khóa kép (deviceCode::attCode)
                </div>
                <div
                  className="mono"
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: '#FFFFFF',
                    border: '1px solid #C7D2FE',
                    fontSize: 12.5,
                    color: '#0F172A',
                  }}
                >
                  KEY: &quot;{selectedLog.dualKey}&quot; →{' '}
                  <strong>
                    {selectedLog.empCode
                      ? `${selectedLog.empCode} (${selectedLog.fullName || ''})`
                      : 'CHƯA KHỚP MÃ NV'}
                  </strong>
                </div>
                <div style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    onClick={() =>
                      openMapModal(selectedLog.deviceCode, selectedLog.attCode, selectedLog.empCode)
                    }
                    className="btn btn-primary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  >
                    <Link2 size={13} /> Gán / Đổi liên kết Mã NV
                  </button>
                </div>
              </div>

              {/* Raw Machine Payload */}
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#1E293B', marginBottom: 6 }}>
                  Dữ liệu gốc từ máy chấm công
                </div>
                <pre
                  className="mono"
                  style={{
                    margin: 0,
                    padding: 12,
                    borderRadius: 8,
                    background: '#0F172A',
                    color: '#E2E8F0',
                    fontSize: 11.5,
                    overflowX: 'auto',
                  }}
                >
                  {JSON.stringify(
                    {
                      logId: selectedLog.id,
                      deviceCode: selectedLog.deviceCode,
                      attCode: selectedLog.attCode,
                      checkTime: selectedLog.checkTime,
                      authMethod: selectedLog.authMethod,
                      isDuplicate: selectedLog.isDuplicate,
                      rawPayload: selectedLog.rawPayload,
                    },
                    null,
                    2,
                  )}
                </pre>
              </div>
            </div>

            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid #E2E8F0',
                background: '#F8FAFC',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleToggleDuplicate(selectedLog)}
                className="btn btn-secondary btn-sm"
              >
                {selectedLog.isDuplicate ? 'Khôi phục log hợp lệ' : 'Đánh dấu quẹt đúp'}
              </button>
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

      {/* Modal: Pull Logs from Devices */}
      {pullModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(15, 23, 42, 0.45)',
            padding: 16,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 580,
              background: '#FFFFFF',
              borderRadius: 12,
              border: '1px solid #E2E8F0',
              boxShadow: '0 20px 40px rgba(15, 23, 42, 0.2)',
              overflow: 'hidden',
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
                Kéo dữ liệu từ máy chấm công (Agent trung-pc)
              </h3>
              <button
                type="button"
                onClick={() => setPullModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={labelStyle}>Chọn thiết bị trong Danh mục máy chấm công</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {devices.map((dev) => {
                    const checked = pullDeviceCodes.includes(dev.code);
                    return (
                      <label
                        key={dev.code}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: `1px solid ${checked ? '#4F46E5' : '#E2E8F0'}`,
                          background: checked ? '#EEF2FF' : '#FFFFFF',
                          cursor: 'pointer',
                          fontSize: 12,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setPullDeviceCodes((prev) => [...prev, dev.code]);
                            } else {
                              setPullDeviceCodes((prev) => prev.filter((x) => x !== dev.code));
                            }
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{dev.code}</div>
                          <div style={{ fontSize: 11, color: '#64748B' }}>
                            {dev.endpoint} • {dev.debounceMins}p
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Từ ngày</label>
                  <input
                    type="date"
                    value={pullFromDate}
                    onChange={(e) => setPullFromDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Đến ngày</label>
                  <input
                    type="date"
                    value={pullToDate}
                    onChange={(e) => setPullToDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                  <input
                    type="checkbox"
                    checked={pullApplyDebounce}
                    onChange={(e) => setPullApplyDebounce(e.target.checked)}
                  />
                  <span>Tự động lọc quẹt đúp theo `debounce_mins` cấu hình trên từng máy</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                  <input
                    type="checkbox"
                    checked={pullApplyDualKey}
                    onChange={(e) => setPullApplyDualKey(e.target.checked)}
                  />
                  <span>Đối chiếu khóa kép `(device_code::att_code)` sang Mã NV ERP</span>
                </label>
              </div>

              {pullConsole.length > 0 && (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    background: '#0F172A',
                    color: '#34D399',
                    fontFamily: 'monospace',
                    fontSize: 11.5,
                    maxHeight: 150,
                    overflowY: 'auto',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#94A3B8', marginBottom: 6 }}>
                    <Terminal size={12} /> Console tiến trình kéo log
                  </div>
                  {pullConsole.map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </div>
              )}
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
                onClick={() => setPullModalOpen(false)}
                className="btn btn-secondary btn-sm"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={pulling}
                onClick={handleRunPull}
                className="btn btn-primary btn-sm"
              >
                {pulling ? 'Đang kéo...' : 'Bắt đầu kéo log'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Map Unknown Code (Dual-Key locked) */}
      {mapTarget && (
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
            onSubmit={handleSaveMapping}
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
                Gán Mã NV cho khóa kép
              </h3>
              <button
                type="button"
                onClick={() => setMapTarget(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Máy chấm công (Khóa cứng)</label>
                  <input
                    type="text"
                    readOnly
                    value={mapTarget.deviceCode}
                    style={{ ...inputStyle, background: '#F1F5F9', fontWeight: 700 }}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Mã CC trên máy (Khóa cứng)</label>
                  <input
                    type="text"
                    readOnly
                    value={mapTarget.attCode}
                    style={{ ...inputStyle, background: '#F1F5F9', fontWeight: 700 }}
                  />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Chọn Nhân viên ERP tương ứng *</label>
                <select
                  required
                  value={mapEmpCode}
                  onChange={(e) => setMapEmpCode(e.target.value)}
                  style={inputStyle}
                >
                  {employees.map((emp) => (
                    <option key={emp.empCode} value={emp.empCode}>
                      {emp.empCode} — {emp.fullName} ({emp.dept})
                    </option>
                  ))}
                </select>
              </div>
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
                onClick={() => setMapTarget(null)}
                className="btn btn-secondary btn-sm"
              >
                Hủy
              </button>
              <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
                Lưu liên kết &amp; Đối chiếu lại
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

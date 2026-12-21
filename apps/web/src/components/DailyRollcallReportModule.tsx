'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  Printer,
  RefreshCw,
  Save,
  Search,
  X,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';

interface Props {
  specData: HrSpecData | null;
  onSuiteAction?: SuiteActionFn;
}

type RollcallViewMode = 'form' | 'edit';

interface RollcallOverride {
  morningIn?: string;
  morningOut?: string;
  afternoonIn?: string;
  afternoonOut?: string;
  phepNam?: number;
  phepBu?: number;
  khongPhep?: number;
  phepRiengKL?: number;
  slCongTrinh?: number;
  tenCongTrinh?: string;
  diaChiCongTrinh?: string;
  ghiChu?: string;
  loaiNghi?: string;
}

interface RollcallRow {
  empId: string;
  fullName: string;
  deptId: string;
  deptName: string;
  blockName: 'Văn phòng' | 'Sản xuất';
  isSeasonal: boolean;
  morningIn: string;
  morningOut: string;
  afternoonIn: string;
  afternoonOut: string;
  slCnv: number;
  presentMorning: number;
  presentAfternoon: number;
  phepTonDau: number;
  phepNam: number;
  phepBu: number;
  khongPhep: number;
  phepRiengKL: number;
  phepTonCuoi: number;
  slCongTrinh: number;
  tenCongTrinh: string;
  diaChiCongTrinh: string;
  ghiChu: string;
  loaiNghi: string;
}

const STORAGE_PREFIX = 'vieterp_daily_rollcall_v1_';

function fmtDmy(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

function fmtNum(v: number): string {
  return v.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function extractVnDateTime(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { date: iso.slice(0, 10), time: iso.slice(11, 16) || '' };
  }
  const vn = new Date(d.getTime() + 7 * 3600 * 1000);
  return {
    date: vn.toISOString().slice(0, 10),
    time: vn.toISOString().slice(11, 16),
  };
}

function normalizeAttCode(val: unknown): string {
  const s = String(val || '').trim();
  if (!s) return '';
  return /^\d+$/.test(s) ? String(Number(s)) : s;
}

const thStyle: React.CSSProperties = {
  border: '1px solid #334155',
  padding: '4px 5px',
  fontSize: 10.5,
  fontWeight: 700,
  textAlign: 'center',
  color: '#0F172A',
  lineHeight: 1.25,
};

const tdStyle: React.CSSProperties = {
  border: '1px solid #94A3B8',
  padding: '3px 5px',
  fontSize: 11,
  color: '#0F172A',
  whiteSpace: 'nowrap',
};

const cellInputStyle: React.CSSProperties = {
  width: '100%',
  border: '1px solid #CBD5E1',
  background: '#FFFFFF',
  fontSize: 11,
  padding: '2px 4px',
  borderRadius: 4,
  outline: 'none',
  color: '#0F172A',
};

export default function DailyRollcallReportModule({ specData }: Props) {
  const [viewMode, setViewMode] = useState<RollcallViewMode>('form');
  const [reportDate, setReportDate] = useState<string>('2026-12-19');
  const [blockFilter, setBlockFilter] = useState<'all' | 'Văn phòng' | 'Sản xuất'>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [overrides, setOverrides] = useState<Record<string, RollcallOverride>>({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${reportDate}`);
      setOverrides(raw ? (JSON.parse(raw) as Record<string, RollcallOverride>) : {});
    } catch {
      setOverrides({});
    }
  }, [reportDate]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const updateOverride = (empId: string, patch: Partial<RollcallOverride>) => {
    setOverrides((prev) => ({
      ...prev,
      [empId]: { ...(prev[empId] || {}), ...patch },
    }));
  };

  const handleSaveLocal = () => {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${reportDate}`, JSON.stringify(overrides));
      showToast(`Đã lưu chỉnh sửa bảng điểm danh ngày ${fmtDmy(reportDate)}`);
    } catch {
      showToast('Không thể lưu dữ liệu vào trình duyệt');
    }
  };

  const handleResetAuto = () => {
    setOverrides({});
    try {
      localStorage.removeItem(`${STORAGE_PREFIX}${reportDate}`);
    } catch {
      // ignore
    }
    showToast(`Đã đồng bộ lại từ 3.4, Đơn nghỉ phép & 3.14 Lịch công tác cho ngày ${fmtDmy(reportDate)}`);
  };

  const departments = useMemo(() => {
    return (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];
  }, [specData]);

  const rows = useMemo<RollcallRow[]>(() => {
    const rawEmps = ((specData?.employees as Array<Record<string, unknown>> | undefined) ?? []).filter(
      (e) => String(e.status || '').toUpperCase() !== 'RESIGNED',
    );
    // 3.4 Tổng hợp chấm công vào ra
    const rawSheets34 =
      ((specData as unknown as { dailyAttendanceSheets?: Array<Record<string, unknown>> })
        ?.dailyAttendanceSheets) ?? [];
    // 3.2 fallback logs
    const rawLogs =
      ((specData as unknown as { attendanceLogs?: Array<Record<string, unknown>> })?.attendanceLogs) ?? [];
    const rawMappings =
      ((specData as unknown as { attendanceMappings?: Array<Record<string, unknown>> })
        ?.attendanceMappings) ?? [];
    // 3.5 Đơn nghỉ phép + đơn từ trực tuyến + 3.10 nghỉ bù
    const rawLeaveReqs = (specData?.leaveRequests as Array<Record<string, unknown>> | undefined) ?? [];
    const rawAttReqs = (specData?.attRequests as Array<Record<string, unknown>> | undefined) ?? [];
    const rawCompReqs =
      ((specData as unknown as { compLeaveRequests?: Array<Record<string, unknown>> })
        ?.compLeaveRequests) ?? [];
    // 3.14 Lịch công tác
    const rawTrips =
      ((specData as unknown as { businessTrips?: Array<Record<string, unknown>> })?.businessTrips) ?? [];

    const deptMap = new Map<string, { name: string; parentId: string | null }>();
    for (const d of departments) {
      deptMap.set(String(d.dept_id || ''), {
        name: String(d.dept_name || d.dept_id || ''),
        parentId: d.parent_dept_id ? String(d.parent_dept_id) : null,
      });
    }

    const resolveBlock = (deptId: string, deptName: string): 'Văn phòng' | 'Sản xuất' => {
      const n = deptName.toLowerCase();
      if (
        deptId.startsWith('DEPT_SX') ||
        deptId === 'DEPT_XSX' ||
        deptId === 'DEPT_KHO' ||
        deptId === 'DEPT_TV' ||
        deptId === 'DEPT_TC' ||
        n.includes('xưởng') ||
        n.includes('cnc') ||
        n.includes('bảo trì') ||
        n.includes('điều hành') ||
        n.includes('kho') ||
        n.includes('tạp vụ') ||
        n.includes('thời vụ') ||
        n.includes('thi công') ||
        n.includes('sản xuất')
      ) {
        return 'Sản xuất';
      }
      const d = deptMap.get(deptId);
      if (d?.parentId === 'DEPT_XSX') return 'Sản xuất';
      return 'Văn phòng';
    };

    // Index 3.4 rows by emp_code for reportDate
    const sheet34ByEmp = new Map<string, Record<string, unknown>>();
    for (const s of rawSheets34) {
      if (String(s.work_date || '').slice(0, 10) === reportDate && s.emp_code) {
        sheet34ByEmp.set(String(s.emp_code), s);
      }
    }

    // Fallback index 3.2 logs if 3.4 has no row yet
    const logsOnDate = rawLogs.filter((l) => {
      if (Boolean(l.is_duplicate)) return false;
      const dt = extractVnDateTime(String(l.check_time || ''));
      return dt.date === reportDate;
    });

    const timesByEmp = new Map<string, string[]>();
    const mapAttToEmp = new Map<string, string>();
    for (const m of rawMappings) {
      if (String(m.status || '') === 'mapped' && m.emp_id && m.att_code) {
        mapAttToEmp.set(normalizeAttCode(m.att_code), String(m.emp_id));
      }
    }
    for (const e of rawEmps) {
      const empId = String(e.emp_id || '');
      for (const part of String(e.att_code || '').split(/[,;|]+/)) {
        const att = normalizeAttCode(part);
        if (att) mapAttToEmp.set(att, empId);
      }
      const idNorm = normalizeAttCode(empId);
      if (idNorm) mapAttToEmp.set(idNorm, empId);
    }

    for (const l of logsOnDate) {
      const dt = extractVnDateTime(String(l.check_time || ''));
      let empId = l.emp_code ? String(l.emp_code) : '';
      if (!empId) {
        empId = mapAttToEmp.get(normalizeAttCode(l.att_code)) || '';
      }
      if (!empId || !dt.time) continue;
      const arr = timesByEmp.get(empId) || [];
      arr.push(dt.time);
      timesByEmp.set(empId, arr);
    }

    return rawEmps.map((e) => {
      const empId = String(e.emp_id || '');
      const fullName = String(e.full_name || '');
      const deptId = String(e.dept_id || '');
      const deptName = (deptMap.get(deptId)?.name || deptId || 'Khác').trim();
      const blockName = resolveBlock(deptId, deptName);
      const isSeasonal = deptId === 'DEPT_SX_05' || deptName.toLowerCase().includes('thời vụ');

      // 1) Fill time from 3.4 first, fallback to 3.2
      const s34 = sheet34ByEmp.get(empId);
      const punches = [...(timesByEmp.get(empId) || [])].sort();
      const autoMorningIn = s34
        ? String(s34.time_in || '').slice(0, 5)
        : punches.find((t) => t <= '10:30') || '';
      const autoMorningOut = s34
        ? String(s34.break_out || '').slice(0, 5)
        : punches.find((t) => t >= '11:00' && t <= '12:30') || '';
      const autoAfternoonIn = s34
        ? String(s34.break_in || '').slice(0, 5)
        : punches.find((t) => t > '12:30' && t <= '14:30') || '';
      const autoAfternoonOut = s34
        ? String(s34.time_out || '').slice(0, 5)
        : [...punches].reverse().find((t) => t >= '15:00') || '';

      // 2) Check 3.5 Đơn xin nghỉ phép + attRequests + 3.10 Nghỉ bù
      const leaveReq35 = rawLeaveReqs.find((r) => {
        if (String(r.emp_code || '') !== empId) return false;
        const st = String(r.status || '').toUpperCase();
        if (st === 'REJECTED') return false;
        const sd = String(r.start_date || '').slice(0, 10);
        const ed = String(r.end_date || sd).slice(0, 10);
        return sd && reportDate >= sd && reportDate <= ed;
      });
      const attReq = rawAttReqs.find((r) => {
        if (String(r.emp_id || '') !== empId) return false;
        const st = String(r.status || '').toUpperCase();
        if (st === 'REJECTED') return false;
        const sd = String(r.start_date || '').slice(0, 10);
        const ed = String(r.end_date || sd).slice(0, 10);
        return sd && reportDate >= sd && reportDate <= ed;
      });
      const compReq = rawCompReqs.find((r) => {
        if (String(r.emp_code || '') !== empId) return false;
        const st = String(r.status || '').toUpperCase();
        if (st === 'REJECTED') return false;
        const sd = String(r.leave_date || r.start_date || '').slice(0, 10);
        return sd === reportDate;
      });

      const ov = overrides[empId] || {};
      const morningIn = ov.morningIn !== undefined ? ov.morningIn : autoMorningIn;
      const morningOut = ov.morningOut !== undefined ? ov.morningOut : autoMorningOut;
      const afternoonIn = ov.afternoonIn !== undefined ? ov.afternoonIn : autoAfternoonIn;
      const afternoonOut = ov.afternoonOut !== undefined ? ov.afternoonOut : autoAfternoonOut;

      const presentMorning = morningIn ? 1 : 0;
      const presentAfternoon = afternoonIn || afternoonOut ? 1 : 0;
      const slCnv = presentMorning || presentAfternoon ? 1 : 0;

      const phepTonDau = Number(e.annual_leave_balance ?? 0);
      const reqType = String(attReq?.request_type || '').toUpperCase();
      const autoPhepNam =
        leaveReq35
          ? String(leaveReq35.duration_type || '').includes('HALF')
            ? 0.5
            : 1
          : attReq && (reqType.includes('PHEP_NAM') || reqType === 'NGHI_PHEP')
            ? 1
            : 0;
      const autoPhepBu = compReq || (attReq && reqType.includes('NGHI_BU')) ? 1 : 0;

      const phepNam = ov.phepNam !== undefined ? ov.phepNam : autoPhepNam;
      const phepBu = ov.phepBu !== undefined ? ov.phepBu : autoPhepBu;
      const khongPhep = ov.khongPhep ?? 0;
      const phepRiengKL = ov.phepRiengKL ?? 0;
      const phepTonCuoi = Math.max(0, phepTonDau - phepNam);

      // 3) Check 3.14 Lịch công tác (hr_business_trips)
      const trip = rawTrips.find((t) => {
        if (String(t.emp_id || '') !== empId) return false;
        const st = String(t.status || '').toUpperCase();
        if (st === 'REJECTED') return false;
        const sd = String(t.start_date || '').slice(0, 10);
        const ed = String(t.end_date || sd).slice(0, 10);
        return sd && reportDate >= sd && reportDate <= ed;
      });

      const slCongTrinh = ov.slCongTrinh !== undefined ? ov.slCongTrinh : trip ? 1 : 0;
      const tenCongTrinh =
        ov.tenCongTrinh !== undefined ? ov.tenCongTrinh : trip ? String(trip.project_name || '') : '';
      const diaChiCongTrinh =
        ov.diaChiCongTrinh !== undefined ? ov.diaChiCongTrinh : trip ? String(trip.location || '') : '';

      const autoNote =
        String(leaveReq35?.reason || '') ||
        String(attReq?.reason || '') ||
        String(compReq?.reason || '') ||
        String(trip?.note || '');
      const ghiChu = ov.ghiChu !== undefined ? ov.ghiChu : autoNote;
      const loaiNghi =
        ov.loaiNghi ||
        (phepNam > 0 ? 'PN' : phepBu > 0 ? 'PB' : khongPhep > 0 ? 'KP' : phepRiengKL > 0 ? 'PR' : '');

      return {
        empId,
        fullName,
        deptId,
        deptName,
        blockName,
        isSeasonal,
        morningIn,
        morningOut,
        afternoonIn,
        afternoonOut,
        slCnv,
        presentMorning,
        presentAfternoon,
        phepTonDau,
        phepNam,
        phepBu,
        khongPhep,
        phepRiengKL,
        phepTonCuoi,
        slCongTrinh,
        tenCongTrinh,
        diaChiCongTrinh,
        ghiChu,
        loaiNghi,
      };
    });
  }, [specData, departments, reportDate, overrides]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rows.filter((r) => {
      if (blockFilter !== 'all' && r.blockName !== blockFilter) return false;
      if (deptFilter !== 'all' && r.deptName !== deptFilter) return false;
      if (q && !`${r.empId} ${r.fullName} ${r.deptName} ${r.ghiChu} ${r.tenCongTrinh}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [rows, blockFilter, deptFilter, searchTerm]);

  const groupedByBlock = useMemo(() => {
    const blocks: Array<{
      blockName: 'Văn phòng' | 'Sản xuất';
      depts: Array<{ deptName: string; items: RollcallRow[] }>;
    }> = [];
    for (const blockName of ['Văn phòng', 'Sản xuất'] as const) {
      const inBlock = filteredRows.filter((r) => r.blockName === blockName);
      if (inBlock.length === 0) continue;
      const byDept = new Map<string, RollcallRow[]>();
      for (const item of inBlock) {
        const arr = byDept.get(item.deptName) || [];
        arr.push(item);
        byDept.set(item.deptName, arr);
      }
      blocks.push({
        blockName,
        depts: Array.from(byDept.entries()).map(([deptName, items]) => ({ deptName, items })),
      });
    }
    return blocks;
  }, [filteredRows]);

  const sumMetrics = (list: RollcallRow[]) =>
    list.reduce(
      (acc, r) => ({
        slCnv: acc.slCnv + r.slCnv,
        presentMorning: acc.presentMorning + r.presentMorning,
        presentAfternoon: acc.presentAfternoon + r.presentAfternoon,
        phepTonDau: acc.phepTonDau + r.phepTonDau,
        phepNam: acc.phepNam + r.phepNam,
        phepBu: acc.phepBu + r.phepBu,
        khongPhep: acc.khongPhep + r.khongPhep,
        phepRiengKL: acc.phepRiengKL + r.phepRiengKL,
        phepTonCuoi: acc.phepTonCuoi + r.phepTonCuoi,
        slCongTrinh: acc.slCongTrinh + r.slCongTrinh,
      }),
      {
        slCnv: 0,
        presentMorning: 0,
        presentAfternoon: 0,
        phepTonDau: 0,
        phepNam: 0,
        phepBu: 0,
        khongPhep: 0,
        phepRiengKL: 0,
        phepTonCuoi: 0,
        slCongTrinh: 0,
      },
    );

  const totalAll = useMemo(() => sumMetrics(filteredRows), [filteredRows]);
  const officialMorning = filteredRows.filter((r) => !r.isSeasonal && r.presentMorning > 0).length;
  const officialAfternoon = filteredRows.filter((r) => !r.isSeasonal && r.presentAfternoon > 0).length;
  const seasonalMorning = filteredRows.filter((r) => r.isSeasonal && r.presentMorning > 0).length;
  const seasonalAfternoon = filteredRows.filter((r) => r.isSeasonal && r.presentAfternoon > 0).length;

  const absentRows = useMemo(
    () =>
      filteredRows.filter(
        (r) =>
          r.presentMorning === 0 ||
          r.presentAfternoon === 0 ||
          r.phepNam > 0 ||
          r.phepBu > 0 ||
          r.khongPhep > 0 ||
          r.phepRiengKL > 0,
      ),
    [filteredRows],
  );

  const travelRows = useMemo(
    () => filteredRows.filter((r) => r.slCongTrinh > 0 || r.tenCongTrinh.trim() !== ''),
    [filteredRows],
  );

  const uniqueDepts = useMemo(
    () => Array.from(new Set(rows.map((r) => r.deptName))).sort(),
    [rows],
  );

  const handleExportCsv = () => {
    const header = [
      'Khối',
      'Bộ phận',
      'Ngày',
      'Mã NV',
      'Tên nhân viên',
      'Sáng Vào',
      'Sáng Ra',
      'Chiều Vào',
      'Chiều Ra',
      'SL CNV',
      'Có mặt Sáng',
      'Có mặt Chiều',
      'Phép tồn đầu',
      'Phép năm',
      'Phép bù',
      'Không phép',
      'Phép riêng KL',
      'Phép tồn cập nhật',
      'SL đi công trình',
      'Tên công trình',
      'Ghi chú',
    ];
    const csvRows = filteredRows.map((r) => [
      r.blockName,
      r.deptName,
      fmtDmy(reportDate),
      r.empId,
      r.fullName,
      r.morningIn,
      r.morningOut,
      r.afternoonIn,
      r.afternoonOut,
      String(r.slCnv),
      String(r.presentMorning),
      String(r.presentAfternoon),
      String(r.phepTonDau),
      String(r.phepNam),
      String(r.phepBu),
      String(r.khongPhep),
      String(r.phepRiengKL),
      String(r.phepTonCuoi),
      String(r.slCongTrinh),
      r.tenCongTrinh,
      r.ghiChu,
    ]);
    const csv =
      '\uFEFF' +
      [header, ...csvRows]
        .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao_cao_diem_danh_${reportDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất file Excel/CSV điểm danh ngày ${fmtDmy(reportDate)}`);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        position: 'relative',
        height: 'calc(100vh - 104px)',
        minHeight: 520,
        overflow: 'hidden',
      }}
    >
      <style>{`
        @page { size: A4 landscape; margin: 7mm; }
        @media print {
          body * { visibility: hidden !important; }
          #daily-rollcall-printable, #daily-rollcall-printable * { visibility: visible !important; }
          #daily-rollcall-printable {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
          }
          .rollcall-no-print { display: none !important; }
        }
      `}</style>

      {toast && (
        <div
          className="rollcall-no-print"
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
            background: '#065F46',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 500,
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
          }}
        >
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Controls Header */}
      <div
        className="panel rollcall-no-print"
        style={{
          flexShrink: 0,
          padding: '12px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: '#EEF2FF',
              color: '#4F46E5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CalendarCheck size={19} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
              3.13 Điểm danh hằng ngày — Bảng báo cáo điểm danh
            </h1>
            <div style={{ fontSize: 12, color: '#64748B', marginTop: 1 }}>
              Dữ liệu lấy từ <b>3.4 Tổng hợp vào ra</b> • Vắng mặt từ <b>3.5 Đơn nghỉ phép</b> • Công tác từ <b>3.14 Lịch công tác</b>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          {/* 2 View Switcher */}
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
              onClick={() => setViewMode('form')}
              style={{
                padding: '4px 10px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: viewMode === 'form' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'form' ? '#4F46E5' : '#475569',
                boxShadow: viewMode === 'form' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              <FileText size={13} /> Báo cáo theo mẫu
            </button>
            <button
              type="button"
              onClick={() => setViewMode('edit')}
              style={{
                padding: '4px 10px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: viewMode === 'edit' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'edit' ? '#4F46E5' : '#475569',
                boxShadow: viewMode === 'edit' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              <Edit3 size={13} /> Chỉnh sửa thủ công
            </button>
          </div>

          <div style={{ position: 'relative', width: 170 }}>
            <Search
              size={13}
              style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm mã NV, tên, BP..."
              style={{
                width: '100%',
                height: 30,
                padding: '0 24px 0 28px',
                borderRadius: 7,
                border: '1px solid #CBD5E1',
                fontSize: 12,
                outline: 'none',
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                style={{
                  position: 'absolute',
                  right: 6,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  color: '#94A3B8',
                  display: 'flex',
                }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          <input
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
            style={{
              height: 30,
              padding: '0 8px',
              borderRadius: 7,
              border: '1px solid #CBD5E1',
              fontSize: 12,
            }}
          />

          <select
            value={blockFilter}
            onChange={(e) => setBlockFilter(e.target.value as 'all' | 'Văn phòng' | 'Sản xuất')}
            style={{ height: 30, padding: '0 8px', borderRadius: 7, border: '1px solid #CBD5E1', fontSize: 12 }}
          >
            <option value="all">Tất cả khối</option>
            <option value="Văn phòng">Văn phòng</option>
            <option value="Sản xuất">Sản xuất</option>
          </select>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            style={{ height: 30, padding: '0 8px', borderRadius: 7, border: '1px solid #CBD5E1', fontSize: 12 }}
          >
            <option value="all">Tất cả bộ phận</option>
            {uniqueDepts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <button type="button" onClick={handleResetAuto} className="btn btn-secondary btn-sm">
            <RefreshCw size={13} /> Đồng bộ từ 3.4 &amp; 3.14
          </button>
          {viewMode === 'edit' && (
            <button type="button" onClick={handleSaveLocal} className="btn btn-primary btn-sm">
              <Save size={13} /> Lưu chỉnh sửa
            </button>
          )}
          <button type="button" onClick={handleExportCsv} className="btn btn-secondary btn-sm">
            <Download size={13} /> Xuất Excel
          </button>
          <button type="button" onClick={() => window.print()} className="btn btn-primary btn-sm">
            <Printer size={13} /> In / PDF
          </button>
        </div>
      </div>

      {/* Scrollable Report Body */}
      <div
        id="daily-rollcall-printable"
        className="panel"
        style={{
          flex: 1,
          minHeight: 0,
          overflow: 'auto',
          padding: 14,
          background: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        {/* Company Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 8,
                background: '#B91C1C',
                color: '#FFFFFF',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: 11,
                flexShrink: 0,
              }}
            >
              SĨ TẤN
            </div>
            <div style={{ fontSize: 11, lineHeight: 1.35, color: '#334155' }}>
              <div style={{ fontWeight: 800, fontSize: 12.5, color: '#0F172A' }}>
                CÔNG TY TNHH XD NỘI THẤT SĨ TẤN
              </div>
              <div>366A22 Phan Văn Trị, Phường An Nhơn, TP.HCM, Việt Nam</div>
              <div>Điện Thoại: (+084)914 492 020 • Sitancompany@sitan.com.vn</div>
            </div>
          </div>
          <div style={{ textAlign: 'center', flex: '1 1 280px' }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: '#0F172A', letterSpacing: '0.02em' }}>
              BẢNG BÁO CÁO ĐIỂM DANH {viewMode === 'edit' ? '(CHẾ ĐỘ CHỈNH SỬA THỦ CÔNG)' : ''}
            </div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#475569', marginTop: 2 }}>
              Ngày {fmtDmy(reportDate)}
            </div>
          </div>
        </div>

        {/* Main Attendance Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th rowSpan={3} style={{ ...thStyle, background: '#FEF08A', width: 34 }}>STT</th>
                <th rowSpan={3} style={{ ...thStyle, background: '#FEF08A', width: 78 }}>Ngày</th>
                <th rowSpan={3} style={{ ...thStyle, background: '#FEF08A', width: 68 }}>Mã nhân viên</th>
                <th rowSpan={3} style={{ ...thStyle, background: '#FEF08A', minWidth: 150 }}>Tên nhân viên</th>
                <th colSpan={4} style={{ ...thStyle, background: '#FEF08A' }}>Thời gian chấm công</th>
                <th rowSpan={3} style={{ ...thStyle, background: '#FFFFFF', width: 52 }}>SL<br />CNV</th>
                <th colSpan={2} style={{ ...thStyle, background: '#FFFFFF' }}>SL CNV<br />CÓ MẶT</th>
                <th rowSpan={3} style={{ ...thStyle, background: '#FFFFFF', width: 82 }}>PHÉP TỒN<br />ĐẦU KỲ</th>
                <th colSpan={4} style={{ ...thStyle, background: '#FEF08A' }}>VẮNG MẶT</th>
                <th rowSpan={3} style={{ ...thStyle, background: '#FFFFFF', width: 88 }}>PHÉP TỒN<br />CẬP NHẬT</th>
                <th colSpan={2} style={{ ...thStyle, background: '#22C55E', color: '#0F172A' }}>NV ĐI CÔNG TÁC</th>
                <th rowSpan={3} style={{ ...thStyle, background: '#FEF08A', minWidth: 130 }}>GHI CHÚ</th>
              </tr>
              <tr>
                <th colSpan={2} style={{ ...thStyle, background: '#FEF08A' }}>SÁNG</th>
                <th colSpan={2} style={{ ...thStyle, background: '#FEF08A' }}>CHIỀU</th>
                <th rowSpan={2} style={{ ...thStyle, background: '#FFFFFF', width: 52 }}>SÁNG</th>
                <th rowSpan={2} style={{ ...thStyle, background: '#FFFFFF', width: 52 }}>CHIỀU</th>
                <th rowSpan={2} style={{ ...thStyle, background: '#FEF08A', width: 52 }}>PHÉP<br />NĂM</th>
                <th rowSpan={2} style={{ ...thStyle, background: '#FEF08A', width: 52 }}>PHÉP<br />BÙ</th>
                <th rowSpan={2} style={{ ...thStyle, background: '#FEF08A', width: 54 }}>KHÔNG<br />PHÉP</th>
                <th rowSpan={2} style={{ ...thStyle, background: '#FEF08A', width: 56 }}>PHÉP<br />RIÊNG KL</th>
                <th rowSpan={2} style={{ ...thStyle, background: '#22C55E', width: 64 }}>SL ĐI<br />CÔNG TRÌNH</th>
                <th rowSpan={2} style={{ ...thStyle, background: '#22C55E', minWidth: 110 }}>TÊN<br />CÔNG TRÌNH</th>
              </tr>
              <tr>
                <th style={{ ...thStyle, background: '#FEF08A', width: 52 }}>Vào</th>
                <th style={{ ...thStyle, background: '#FEF08A', width: 52 }}>Ra</th>
                <th style={{ ...thStyle, background: '#FEF08A', width: 52 }}>Vào</th>
                <th style={{ ...thStyle, background: '#FEF08A', width: 52 }}>Ra</th>
              </tr>
            </thead>
            <tbody>
              {/* TỔNG CÔNG TY */}
              <tr style={{ background: '#0EA5E9', fontWeight: 700 }}>
                <td colSpan={8} style={{ ...tdStyle, fontWeight: 800 }}>
                  TỔNG CÔNG TY ({filteredRows.length} nhân sự)
                </td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(totalAll.slCnv)}</td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800, background: totalAll.presentMorning < filteredRows.length ? '#FCA5A5' : undefined }}>
                  {fmtNum(totalAll.presentMorning)}
                </td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800, background: totalAll.presentAfternoon < totalAll.presentMorning ? '#FCA5A5' : undefined }}>
                  {fmtNum(totalAll.presentAfternoon)}
                </td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(totalAll.phepTonDau)}</td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(totalAll.phepNam)}</td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(totalAll.phepBu)}</td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(totalAll.khongPhep)}</td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(totalAll.phepRiengKL)}</td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(totalAll.phepTonCuoi)}</td>
                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(totalAll.slCongTrinh)}</td>
                <td style={tdStyle} />
                <td style={tdStyle} />
              </tr>

              {groupedByBlock.map((block) => {
                const blockItems = block.depts.flatMap((d) => d.items);
                const bSum = sumMetrics(blockItems);
                return (
                  <React.Fragment key={block.blockName}>
                    {/* Block Row */}
                    <tr style={{ background: '#22C55E', fontWeight: 700 }}>
                      <td colSpan={8} style={{ ...tdStyle, fontWeight: 800 }}>
                        {block.blockName}
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(bSum.slCnv)}</td>
                      <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(bSum.presentMorning)}</td>
                      <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(bSum.presentAfternoon)}</td>
                      <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(bSum.phepTonDau)}</td>
                      <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(bSum.phepNam)}</td>
                      <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(bSum.phepBu)}</td>
                      <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(bSum.khongPhep)}</td>
                      <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(bSum.phepRiengKL)}</td>
                      <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(bSum.phepTonCuoi)}</td>
                      <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800 }}>{fmtNum(bSum.slCongTrinh)}</td>
                      <td style={tdStyle} />
                      <td style={tdStyle} />
                    </tr>

                    {block.depts.map((dept) => {
                      const dSum = sumMetrics(dept.items);
                      return (
                        <React.Fragment key={dept.deptName}>
                          {/* Department Subheader */}
                          <tr style={{ background: '#F1F5F9', fontWeight: 700 }}>
                            <td colSpan={8} style={{ ...tdStyle, fontWeight: 700 }}>
                              {dept.deptName}
                            </td>
                            <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 700 }}>{fmtNum(dSum.slCnv)}</td>
                            <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 700 }}>{fmtNum(dSum.presentMorning)}</td>
                            <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 700 }}>{fmtNum(dSum.presentAfternoon)}</td>
                            <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 700 }}>{fmtNum(dSum.phepTonDau)}</td>
                            <td colSpan={4} style={tdStyle} />
                            <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 700 }}>{fmtNum(dSum.phepTonCuoi)}</td>
                            <td colSpan={3} style={tdStyle} />
                          </tr>

                          {/* Employees */}
                          {dept.items.map((r, idx) => {
                            const isFullAbsent = r.presentMorning === 0 && r.presentAfternoon === 0;
                            const isHalfAbsent = !isFullAbsent && (r.presentMorning === 0 || r.presentAfternoon === 0);
                            const rowBg = isFullAbsent
                              ? '#FCA5A5'
                              : isHalfAbsent
                                ? '#FDE68A'
                                : '#FFFFFF';
                            return (
                              <tr key={r.empId} style={{ background: rowBg }}>
                                <td style={{ ...tdStyle, textAlign: 'center' }}>{idx + 1}</td>
                                <td style={{ ...tdStyle, textAlign: 'center' }}>{fmtDmy(reportDate)}</td>
                                <td style={{ ...tdStyle, textAlign: 'center', fontFamily: 'monospace', fontWeight: 600 }}>
                                  {r.empId}
                                </td>
                                <td style={{ ...tdStyle, fontWeight: 600 }}>{r.fullName}</td>
                                <td style={{ ...tdStyle, textAlign: 'center' }}>
                                  {viewMode === 'edit' ? (
                                    <input
                                      type="text"
                                      value={r.morningIn}
                                      onChange={(e) => updateOverride(r.empId, { morningIn: e.target.value })}
                                      style={{ ...cellInputStyle, textAlign: 'center', width: 48 }}
                                    />
                                  ) : (
                                    r.morningIn || ''
                                  )}
                                </td>
                                <td style={{ ...tdStyle, textAlign: 'center' }}>
                                  {viewMode === 'edit' ? (
                                    <input
                                      type="text"
                                      value={r.morningOut}
                                      onChange={(e) => updateOverride(r.empId, { morningOut: e.target.value })}
                                      style={{ ...cellInputStyle, textAlign: 'center', width: 48 }}
                                    />
                                  ) : (
                                    r.morningOut || ''
                                  )}
                                </td>
                                <td style={{ ...tdStyle, textAlign: 'center' }}>
                                  {viewMode === 'edit' ? (
                                    <input
                                      type="text"
                                      value={r.afternoonIn}
                                      onChange={(e) => updateOverride(r.empId, { afternoonIn: e.target.value })}
                                      style={{ ...cellInputStyle, textAlign: 'center', width: 48 }}
                                    />
                                  ) : (
                                    r.afternoonIn || ''
                                  )}
                                </td>
                                <td style={{ ...tdStyle, textAlign: 'center' }}>
                                  {viewMode === 'edit' ? (
                                    <input
                                      type="text"
                                      value={r.afternoonOut}
                                      onChange={(e) => updateOverride(r.empId, { afternoonOut: e.target.value })}
                                      style={{ ...cellInputStyle, textAlign: 'center', width: 48 }}
                                    />
                                  ) : (
                                    r.afternoonOut || ''
                                  )}
                                </td>
                                <td style={{ ...tdStyle, textAlign: 'right' }}>{fmtNum(r.slCnv)}</td>
                                <td style={{ ...tdStyle, textAlign: 'right' }}>{fmtNum(r.presentMorning)}</td>
                                <td style={{ ...tdStyle, textAlign: 'right' }}>{fmtNum(r.presentAfternoon)}</td>
                                <td style={{ ...tdStyle, textAlign: 'right' }}>{fmtNum(r.phepTonDau)}</td>
                                <td style={{ ...tdStyle, textAlign: 'right' }}>
                                  {viewMode === 'edit' ? (
                                    <input
                                      type="number"
                                      step="0.5"
                                      min="0"
                                      value={r.phepNam || ''}
                                      onChange={(e) => updateOverride(r.empId, { phepNam: Number(e.target.value || 0) })}
                                      style={{ ...cellInputStyle, textAlign: 'right', width: 46 }}
                                    />
                                  ) : (
                                    r.phepNam ? fmtNum(r.phepNam) : ''
                                  )}
                                </td>
                                <td style={{ ...tdStyle, textAlign: 'right' }}>
                                  {viewMode === 'edit' ? (
                                    <input
                                      type="number"
                                      step="0.5"
                                      min="0"
                                      value={r.phepBu || ''}
                                      onChange={(e) => updateOverride(r.empId, { phepBu: Number(e.target.value || 0) })}
                                      style={{ ...cellInputStyle, textAlign: 'right', width: 46 }}
                                    />
                                  ) : (
                                    r.phepBu ? fmtNum(r.phepBu) : ''
                                  )}
                                </td>
                                <td style={{ ...tdStyle, textAlign: 'right' }}>
                                  {viewMode === 'edit' ? (
                                    <input
                                      type="number"
                                      step="0.5"
                                      min="0"
                                      value={r.khongPhep || ''}
                                      onChange={(e) => updateOverride(r.empId, { khongPhep: Number(e.target.value || 0) })}
                                      style={{ ...cellInputStyle, textAlign: 'right', width: 48 }}
                                    />
                                  ) : (
                                    r.khongPhep ? fmtNum(r.khongPhep) : ''
                                  )}
                                </td>
                                <td style={{ ...tdStyle, textAlign: 'right' }}>
                                  {viewMode === 'edit' ? (
                                    <input
                                      type="number"
                                      step="0.5"
                                      min="0"
                                      value={r.phepRiengKL || ''}
                                      onChange={(e) => updateOverride(r.empId, { phepRiengKL: Number(e.target.value || 0) })}
                                      style={{ ...cellInputStyle, textAlign: 'right', width: 50 }}
                                    />
                                  ) : (
                                    r.phepRiengKL ? fmtNum(r.phepRiengKL) : ''
                                  )}
                                </td>
                                <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 600 }}>{fmtNum(r.phepTonCuoi)}</td>
                                <td style={{ ...tdStyle, textAlign: 'right' }}>
                                  {viewMode === 'edit' ? (
                                    <input
                                      type="number"
                                      min="0"
                                      value={r.slCongTrinh || ''}
                                      onChange={(e) => updateOverride(r.empId, { slCongTrinh: Number(e.target.value || 0) })}
                                      style={{ ...cellInputStyle, textAlign: 'right', width: 54 }}
                                    />
                                  ) : (
                                    r.slCongTrinh ? fmtNum(r.slCongTrinh) : ''
                                  )}
                                </td>
                                <td style={tdStyle}>
                                  {viewMode === 'edit' ? (
                                    <input
                                      type="text"
                                      value={r.tenCongTrinh}
                                      onChange={(e) => updateOverride(r.empId, { tenCongTrinh: e.target.value })}
                                      placeholder="..."
                                      style={{ ...cellInputStyle, minWidth: 100 }}
                                    />
                                  ) : (
                                    r.tenCongTrinh || ''
                                  )}
                                </td>
                                <td style={tdStyle}>
                                  {viewMode === 'edit' ? (
                                    <input
                                      type="text"
                                      value={r.ghiChu}
                                      onChange={(e) => updateOverride(r.empId, { ghiChu: e.target.value })}
                                      placeholder="..."
                                      style={{ ...cellInputStyle, minWidth: 115 }}
                                    />
                                  ) : (
                                    r.ghiChu || ''
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Summary Shift Strip */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <table style={{ borderCollapse: 'collapse', minWidth: 520 }}>
            <tbody>
              <tr>
                <td style={{ ...tdStyle, background: '#FEF3C7', fontWeight: 800, textAlign: 'center', padding: '5px 14px' }}>
                  TỔNG NHÂN VIÊN CHÍNH THỨC ĐI LÀM NGÀY {fmtDmy(reportDate)}
                </td>
                <td style={{ ...tdStyle, background: '#86EFAC', fontWeight: 700, textAlign: 'center', width: 65 }}>Sáng</td>
                <td style={{ ...tdStyle, background: '#86EFAC', fontWeight: 800, textAlign: 'center', width: 55 }}>{officialMorning}</td>
                <td style={{ ...tdStyle, background: '#93C5FD', fontWeight: 700, textAlign: 'center', width: 65 }}>Chiều</td>
                <td style={{ ...tdStyle, background: '#93C5FD', fontWeight: 800, textAlign: 'center', width: 55 }}>{officialAfternoon}</td>
              </tr>
              <tr>
                <td style={{ ...tdStyle, background: '#FEF3C7', fontWeight: 800, textAlign: 'center', padding: '5px 14px' }}>
                  TỔNG CÔNG NHÂN THỜI VỤ ĐI LÀM NGÀY {fmtDmy(reportDate)}
                </td>
                <td style={{ ...tdStyle, background: '#86EFAC', fontWeight: 700, textAlign: 'center' }}>Sáng</td>
                <td style={{ ...tdStyle, background: '#86EFAC', fontWeight: 800, textAlign: 'center' }}>{seasonalMorning}</td>
                <td style={{ ...tdStyle, background: '#93C5FD', fontWeight: 700, textAlign: 'center' }}>Chiều</td>
                <td style={{ ...tdStyle, background: '#93C5FD', fontWeight: 800, textAlign: 'center' }}>{seasonalAfternoon}</td>
              </tr>
              <tr>
                <td />
                <td style={{ ...tdStyle, background: '#86EFAC', fontWeight: 800, textAlign: 'center' }}>Tổng</td>
                <td style={{ ...tdStyle, background: '#86EFAC', fontWeight: 800, textAlign: 'center' }}>
                  {officialMorning + seasonalMorning}
                </td>
                <td style={{ ...tdStyle, background: '#93C5FD', fontWeight: 800, textAlign: 'center' }}>Tổng</td>
                <td style={{ ...tdStyle, background: '#93C5FD', fontWeight: 800, textAlign: 'center' }}>
                  {officialAfternoon + seasonalAfternoon}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Bottom 2 Summary Tables: TỔNG HỢP VẮNG MẶT & TỔNG HỢP NV ĐI CÔNG TÁC */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 16 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, textAlign: 'center', marginBottom: 6, color: '#0F172A' }}>
              TỔNG HỢP VẮNG MẶT ({absentRows.length})
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#FEF08A' }}>
                  <th style={thStyle}>MNV</th>
                  <th style={thStyle}>TÊN NV</th>
                  <th style={thStyle}>BP</th>
                  <th style={thStyle}>LÝ DO</th>
                  <th style={thStyle}>LOẠI NGHỈ</th>
                  <th style={thStyle}>NGHỈ</th>
                </tr>
              </thead>
              <tbody>
                {absentRows.map((r) => (
                  <tr key={r.empId}>
                    <td style={{ ...tdStyle, textAlign: 'center', fontFamily: 'monospace' }}>{r.empId}</td>
                    <td style={{ ...tdStyle, fontWeight: 600 }}>{r.fullName}</td>
                    <td style={{ ...tdStyle, textAlign: 'center' }}>{r.deptName}</td>
                    <td style={tdStyle}>{r.ghiChu || '—'}</td>
                    <td style={{ ...tdStyle, textAlign: 'center' }}>{r.loaiNghi || '—'}</td>
                    <td style={{ ...tdStyle, textAlign: 'center' }}>
                      {r.presentMorning === 0 && r.presentAfternoon === 0 ? '1 ngày' : '0.5 ngày'}
                    </td>
                  </tr>
                ))}
                {absentRows.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ ...tdStyle, textAlign: 'center', color: '#64748B', padding: 12 }}>
                      Không có nhân sự vắng mặt.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 800, textAlign: 'center', marginBottom: 6, color: '#0F172A' }}>
              TỔNG HỢP NV ĐI CÔNG TÁC ({travelRows.length})
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#FEF08A' }}>
                  <th style={thStyle}>TT</th>
                  <th style={thStyle}>MÃ NV</th>
                  <th style={thStyle}>TÊN</th>
                  <th style={thStyle}>CÔNG TRÌNH</th>
                  <th style={thStyle}>ĐỊA CHỈ</th>
                </tr>
              </thead>
              <tbody>
                {travelRows.map((r, i) => (
                  <tr key={r.empId}>
                    <td style={{ ...tdStyle, textAlign: 'center' }}>{i + 1}</td>
                    <td style={{ ...tdStyle, textAlign: 'center', fontFamily: 'monospace' }}>{r.empId}</td>
                    <td style={{ ...tdStyle, fontWeight: 600 }}>{r.fullName}</td>
                    <td style={tdStyle}>{r.tenCongTrinh || '—'}</td>
                    <td style={tdStyle}>
                      {viewMode === 'edit' ? (
                        <input
                          type="text"
                          value={r.diaChiCongTrinh}
                          onChange={(e) => updateOverride(r.empId, { diaChiCongTrinh: e.target.value })}
                          placeholder="Nhập địa chỉ..."
                          style={cellInputStyle}
                        />
                      ) : (
                        r.diaChiCongTrinh || '—'
                      )}
                    </td>
                  </tr>
                ))}
                {travelRows.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ ...tdStyle, textAlign: 'center', color: '#64748B', padding: 12 }}>
                      Chưa có nhân viên đi công trình (lấy từ 3.14 Lịch công tác).
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';
import { AttendanceLogApiService } from './attendanceLogApiService';
import { MobileAttendanceApiService } from './mobileAttendanceApiService';

export const USE_MOCK_DATA = false;

export interface DailyAttendanceRow {
  id: string;
  date: string; // 1. Ngày
  parentDept: string; // Bộ phận cha (Văn phòng / Sản xuất)
  dept: string; // Tổ / Bộ phận con
  empCode: string; // 2. Mã nhân viên
  empName: string; // 3. Tên nhân viên
  shiftCode: string; // 4. Ca
  attTypeCode: string; // 5. Loại chấm công
  workday: number; // 6. Công làm việc
  workHours: number; // 7. Thời gian làm việc (giờ)
  timeIn: string; // 8. Giờ vào
  breakOut: string; // 9. Nghỉ giữa giờ - Ra
  breakIn: string; // 10. Nghỉ giữa giờ - Vào
  timeOut: string; // 11. Giờ ra
  sourceIn: string;
  sourceOut: string;
  lateMins: number; // 12. Đi trễ (phút)
  earlyMins: number; // 13. Về sớm (phút)
  deductMins: number; // 14. Trừ công làm việc (phút)
  ot1Nt: number; // 15. TC 1 - NT
  ot2Nt: number; // 16. TC 2 - NT
  ot1Cn: number; // 17. TC 1 - CN
  ot2Cn: number; // 18. TC 2 - CN
  ot1Nl: number; // 19. TC 1 - NL
  ot2Nl: number; // 20. TC 2 - NL
  isSiteOt: boolean; // 21. Tăng ca công trình
  isTravelOt: boolean; // 22. Tăng ca đi đường
  isCompOt: boolean; // 23. Tăng ca nghỉ bù
  calcStart: string; // 24. Thời gian tính công - Bắt đầu
  calcEnd: string; // 25. Thời gian tính công - Kết thúc
  ot2Start: string; // 26. Thời gian TC 2 - Bắt đầu
  ot2End: string; // 27. Thời gian TC 2 - Kết thúc
  leaveStart: string; // 28. Thời gian ngày nghỉ trong năm - Bắt đầu
  leaveEnd: string; // 29. Thời gian ngày nghỉ trong năm - Kết thúc
  isHolidayPay: boolean; // 30. Công tính theo ngày lễ, tết
  isLeavePay: boolean; // 31. Công tính theo ngày nghỉ
  hasDataError: boolean; // 32. Có lỗi dữ liệu
  isManual: boolean;
}

export const MOCK_DAILY_SHEETS: DailyAttendanceRow[] = [
  {
    id: 'DA-20261210-NV001',
    date: '2026-12-10',
    parentDept: 'Văn phòng',
    dept: 'Ban Giám Đốc',
    empCode: 'NV001',
    empName: 'Nguyễn Minh Quân',
    shiftCode: 'CA_HC',
    attTypeCode: 'X',
    workday: 1.0,
    workHours: 8.0,
    timeIn: '07:55',
    breakOut: '12:00',
    breakIn: '13:30',
    timeOut: '17:35',
    sourceIn: 'MC-VP-01',
    sourceOut: 'MC-VP-01',
    lateMins: 0,
    earlyMins: 0,
    deductMins: 0,
    ot1Nt: 0,
    ot2Nt: 0,
    ot1Cn: 0,
    ot2Cn: 0,
    ot1Nl: 0,
    ot2Nl: 0,
    isSiteOt: false,
    isTravelOt: false,
    isCompOt: false,
    calcStart: '08:00',
    calcEnd: '17:30',
    ot2Start: '',
    ot2End: '',
    leaveStart: '',
    leaveEnd: '',
    isHolidayPay: false,
    isLeavePay: false,
    hasDataError: false,
    isManual: false,
  },
  {
    id: 'DA-20261210-NV003',
    date: '2026-12-10',
    parentDept: 'Văn phòng',
    dept: 'Phòng Thiết Kế & Kiến Trúc',
    empCode: 'NV003',
    empName: 'Trần Thu Hà',
    shiftCode: 'CA_HC',
    attTypeCode: 'X',
    workday: 1.0,
    workHours: 7.8,
    timeIn: '08:12',
    breakOut: '12:00',
    breakIn: '13:30',
    timeOut: '17:30',
    sourceIn: 'MC-VP-01',
    sourceOut: 'MC-VP-01',
    lateMins: 12,
    earlyMins: 0,
    deductMins: 12,
    ot1Nt: 0,
    ot2Nt: 0,
    ot1Cn: 0,
    ot2Cn: 0,
    ot1Nl: 0,
    ot2Nl: 0,
    isSiteOt: false,
    isTravelOt: false,
    isCompOt: false,
    calcStart: '08:12',
    calcEnd: '17:30',
    ot2Start: '',
    ot2End: '',
    leaveStart: '',
    leaveEnd: '',
    isHolidayPay: false,
    isLeavePay: false,
    hasDataError: false,
    isManual: false,
  },
  {
    id: 'DA-20261210-NV007',
    date: '2026-12-10',
    parentDept: 'Văn phòng',
    dept: 'Phòng Thiết Kế & Kiến Trúc',
    empCode: 'NV007',
    empName: 'Nguyễn Thảo Vy',
    shiftCode: 'CA_HC',
    attTypeCode: 'X',
    workday: 0.0,
    workHours: 0.0,
    timeIn: '08:05',
    breakOut: '',
    breakIn: '',
    timeOut: '',
    sourceIn: 'MC-VP-01',
    sourceOut: '',
    lateMins: 5,
    earlyMins: 0,
    deductMins: 0,
    ot1Nt: 0,
    ot2Nt: 0,
    ot1Cn: 0,
    ot2Cn: 0,
    ot1Nl: 0,
    ot2Nl: 0,
    isSiteOt: false,
    isTravelOt: false,
    isCompOt: false,
    calcStart: '08:05',
    calcEnd: '',
    ot2Start: '',
    ot2End: '',
    leaveStart: '',
    leaveEnd: '',
    isHolidayPay: false,
    isLeavePay: false,
    hasDataError: true,
    isManual: false,
  },
];

function hhmmToMins(hhmm: string): number | null {
  if (!hhmm || !hhmm.includes(':')) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function getShiftTimes(shiftCode: string): { start: string; end: string; breakMins: number } {
  const u = (shiftCode || '').toUpperCase();
  if (u.includes('XSX') || u.includes('CT')) return { start: '07:30', end: '17:00', breakMins: 90 };
  if (u.includes('X2')) return { start: '13:30', end: '22:00', breakMins: 30 };
  if (u.includes('DEM')) return { start: '17:30', end: '21:00', breakMins: 0 };
  return { start: '08:00', end: '17:30', breakMins: 90 };
}

export function recalculateDailyRow(row: DailyAttendanceRow): DailyAttendanceRow {
  const inMins = hhmmToMins(row.timeIn);
  const outMins = hhmmToMins(row.timeOut);
  const hasDataError = inMins === null || outMins === null || outMins <= inMins;

  if (hasDataError) {
    return {
      ...row,
      workday: 0,
      workHours: 0,
      lateMins: 0,
      earlyMins: 0,
      deductMins: 0,
      hasDataError: true,
    };
  }

  const sh = getShiftTimes(row.shiftCode);
  const shStart = hhmmToMins(sh.start) ?? 480;
  const shEnd = hhmmToMins(sh.end) ?? 1050;

  const lateMins = Math.max(0, inMins - shStart);
  const earlyMins = Math.max(0, shEnd - outMins);
  const deductMins = lateMins + earlyMins;

  let breakDuration = sh.breakMins;
  const bOut = hhmmToMins(row.breakOut);
  const bIn = hhmmToMins(row.breakIn);
  if (bOut !== null && bIn !== null && bIn > bOut) {
    breakDuration = bIn - bOut;
  }

  const workedMins = Math.max(0, outMins - inMins - breakDuration);
  const workHours = Math.round((workedMins / 60) * 100) / 100;
  const workday = workHours >= 7.5 ? 1.0 : workHours >= 3.5 ? 0.5 : 0.0;

  return {
    ...row,
    workday,
    workHours,
    lateMins,
    earlyMins,
    deductMins,
    calcStart: inMins > shStart ? row.timeIn : sh.start,
    calcEnd: outMins < shEnd ? row.timeOut : sh.end,
    hasDataError: false,
  };
}

export class DailyAttendanceApiService {
  static getDailySheet(
    params?: { date?: string; dept?: string; status?: string; search?: string },
    specData?: HrSpecData | null,
  ): DailyAttendanceRow[] {
    let list: DailyAttendanceRow[];
    if (USE_MOCK_DATA) {
      list = [...MOCK_DAILY_SHEETS];
    } else {
      const raw =
        ((specData as unknown as { dailyAttendanceSheets?: Array<Record<string, unknown>> })
          ?.dailyAttendanceSheets) ?? [];
      list = raw.map((r) => ({
        id: String(r.sheet_id || ''),
        date: String(r.work_date || '').slice(0, 10),
        parentDept: String(r.parent_dept || 'Văn phòng'),
        dept: String(r.dept || ''),
        empCode: String(r.emp_code || ''),
        empName: String(r.emp_name || ''),
        shiftCode: String(r.shift_code || 'CA_HC'),
        attTypeCode: String(r.att_type_code || 'X'),
        workday: Number(r.workday ?? 0),
        workHours: Number(r.work_hours ?? 0),
        timeIn: String(r.time_in || ''),
        breakOut: String(r.break_out || ''),
        breakIn: String(r.break_in || ''),
        timeOut: String(r.time_out || ''),
        sourceIn: String(r.source_in || ''),
        sourceOut: String(r.source_out || ''),
        lateMins: Number(r.late_mins ?? 0),
        earlyMins: Number(r.early_mins ?? 0),
        deductMins: Number(r.deduct_mins ?? 0),
        ot1Nt: Number(r.ot1_nt ?? 0),
        ot2Nt: Number(r.ot2_nt ?? 0),
        ot1Cn: Number(r.ot1_cn ?? 0),
        ot2Cn: Number(r.ot2_cn ?? 0),
        ot1Nl: Number(r.ot1_nl ?? 0),
        ot2Nl: Number(r.ot2_nl ?? 0),
        isSiteOt: Boolean(r.is_site_ot),
        isTravelOt: Boolean(r.is_travel_ot),
        isCompOt: Boolean(r.is_comp_ot),
        calcStart: String(r.calc_start || ''),
        calcEnd: String(r.calc_end || ''),
        ot2Start: String(r.ot2_start || ''),
        ot2End: String(r.ot2_end || ''),
        leaveStart: String(r.leave_start || ''),
        leaveEnd: String(r.leave_end || ''),
        isHolidayPay: Boolean(r.is_holiday_pay),
        isLeavePay: Boolean(r.is_leave_pay),
        hasDataError: Boolean(r.has_data_error),
        isManual: Boolean(r.is_manual),
      }));
    }

    const sorted = [...list].sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        a.parentDept.localeCompare(b.parentDept) ||
        a.dept.localeCompare(b.dept) ||
        a.empCode.localeCompare(b.empCode),
    );

    if (!params) return sorted;
    const q = (params.search || '').trim().toLowerCase();
    return sorted.filter((r) => {
      if (params.date && r.date !== params.date) return false;
      if (params.dept && params.dept !== 'all' && r.dept !== params.dept) return false;
      if (params.status === 'valid' && r.hasDataError) return false;
      if (params.status === 'error' && !r.hasDataError) return false;
      if (params.status === 'late_early' && r.lateMins === 0 && r.earlyMins === 0) return false;
      if (
        params.status === 'overtime' &&
        r.ot1Nt + r.ot2Nt + r.ot1Cn + r.ot2Cn + r.ot1Nl + r.ot2Nl <= 0
      ) {
        return false;
      }
      if (q) {
        const hay = `${r.empCode} ${r.empName} ${r.dept} ${r.parentDept}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  static async syncFromPunchSources(
    date: string,
    currentRows: DailyAttendanceRow[],
    specData?: HrSpecData | null,
    onSuiteAction?: SuiteActionFn,
  ): Promise<DailyAttendanceRow[]> {
    const machineLogs = AttendanceLogApiService.getLogs(
      { fromDate: date, toDate: date },
      specData,
    ).filter((l) => !l.isDuplicate && Boolean(l.empCode));

    const mobileLogs = MobileAttendanceApiService.getMobileLogs(
      { fromDate: date, toDate: date, status: 'approved' },
      specData,
    );

    const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];

    const punchesByEmp = new Map<
      string,
      Array<{ time: string; source: string }>
    >();

    machineLogs.forEach((l) => {
      if (!l.empCode) return;
      const arr = punchesByEmp.get(l.empCode) || [];
      arr.push({ time: l.time.slice(0, 5), source: l.deviceCode });
      punchesByEmp.set(l.empCode, arr);
    });

    mobileLogs.forEach((m) => {
      const arr = punchesByEmp.get(m.empCode) || [];
      arr.push({ time: m.time.slice(0, 5), source: 'APP-GPS-01' });
      punchesByEmp.set(m.empCode, arr);
    });

    const rowMap = new Map<string, DailyAttendanceRow>();
    currentRows
      .filter((r) => r.date === date)
      .forEach((r) => rowMap.set(r.empCode, { ...r }));

    for (const [empCode, punches] of punchesByEmp.entries()) {
      const existing = rowMap.get(empCode);
      if (existing && existing.isManual) continue; // Keep manual HR edits

      const sortedPunches = [...punches].sort((a, b) => a.time.localeCompare(b.time));
      const first = sortedPunches[0];
      const last = sortedPunches.length > 1 ? sortedPunches[sortedPunches.length - 1] : null;

      const empObj = emps.find((e) => String(e.emp_id) === empCode);
      const deptObj = depts.find((d) => String(d.dept_id) === String(empObj?.dept_id || ''));
      const deptName = existing?.dept || String(deptObj?.dept_name || 'Văn phòng');
      const parentDept =
        existing?.parentDept ||
        (deptName.includes('Xưởng') || deptName.includes('Thi Công') ? 'Sản xuất' : 'Văn phòng');

      const base: DailyAttendanceRow = existing || {
        id: `DA-${date.replace(/-/g, '')}-${empCode}`,
        date,
        parentDept,
        dept: deptName,
        empCode,
        empName: String(empObj?.full_name || empCode),
        shiftCode: String(empObj?.shift_code || 'CA_HC').replace('-', '_'),
        attTypeCode: 'X',
        workday: 0,
        workHours: 0,
        timeIn: '',
        breakOut: '',
        breakIn: '',
        timeOut: '',
        sourceIn: '',
        sourceOut: '',
        lateMins: 0,
        earlyMins: 0,
        deductMins: 0,
        ot1Nt: 0,
        ot2Nt: 0,
        ot1Cn: 0,
        ot2Cn: 0,
        ot1Nl: 0,
        ot2Nl: 0,
        isSiteOt: false,
        isTravelOt: false,
        isCompOt: false,
        calcStart: '',
        calcEnd: '',
        ot2Start: '',
        ot2End: '',
        leaveStart: '',
        leaveEnd: '',
        isHolidayPay: false,
        isLeavePay: false,
        hasDataError: false,
        isManual: false,
      };

      const updated = recalculateDailyRow({
        ...base,
        timeIn: first ? first.time : base.timeIn,
        sourceIn: first ? first.source : base.sourceIn,
        timeOut: last ? last.time : base.timeOut,
        sourceOut: last ? last.source : base.sourceOut,
      });

      rowMap.set(empCode, updated);
    }

    const syncedRows = Array.from(rowMap.values());
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'SYNC_DAILY_SHEETS_FROM_SOURCES', date, rows: syncedRows },
        `Đã đồng bộ giờ Vào/Ra từ Máy & Mobile cho ngày ${date}`,
      );
    }
    return syncedRows;
  }

  static async recalculateAll(
    date: string,
    rows: DailyAttendanceRow[],
    onSuiteAction?: SuiteActionFn,
  ): Promise<DailyAttendanceRow[]> {
    const recalculated = rows.map((r) => (r.date === date ? recalculateDailyRow(r) : r));
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'RECALCULATE_DAILY_SHEETS',
          date,
          rows: recalculated.filter((r) => r.date === date),
        },
        `Đã tính lại công tự động cho ngày ${date}`,
      );
    }
    return recalculated;
  }

  static async updateRow(
    id: string,
    payload: DailyAttendanceRow,
    onSuiteAction?: SuiteActionFn,
  ): Promise<DailyAttendanceRow> {
    const recalculated = recalculateDailyRow({ ...payload, isManual: true });
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'UPDATE_DAILY_SHEET_ROW', sheetId: id, ...recalculated },
        `Đã lưu & tính lại công cho ${recalculated.empName}`,
      );
    }
    return recalculated;
  }
}

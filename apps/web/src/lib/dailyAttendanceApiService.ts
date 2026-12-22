import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';
import { AttendanceLogApiService } from './attendanceLogApiService';
import { MobileAttendanceApiService } from './mobileAttendanceApiService';
import { WorkShiftApiService, type WorkShiftRecord } from './workShiftApiService';
import {
  ShiftAssignmentApiService,
  isEmployeeTerminatedOnDate,
  resolveShiftForCell,
} from './shiftAssignmentApiService';
import {
  calculateDeductByTiers,
  LateEarlyRuleApiService,
  resolveLateEarlyRuleForDate,
  type LateEarlyRuleRecord,
} from './lateEarlyRuleApiService';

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
  return { start: '08:00', end: '17:00', breakMins: 60 };
}

function normShiftKey(code: string): string {
  return (code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function findShiftRecord(shiftCode: string, shifts: WorkShiftRecord[]): WorkShiftRecord | null {
  const key = normShiftKey(shiftCode);
  if (!key) return null;
  return (
    shifts.find((s) => normShiftKey(s.code) === key || normShiftKey(s.id) === key) || null
  );
}

function isTimeInWindow(time: string, from?: string, to?: string): boolean {
  const t = hhmmToMins(time);
  const f = hhmmToMins(from || '');
  const e = hhmmToMins(to || '');
  if (t === null || f === null || e === null) return false;
  if (e >= f) return t >= f && t <= e;
  return t >= f || t <= e;
}

function classifyPunchesByShift(
  punches: Array<{ time: string; source: string }>,
  shift?: WorkShiftRecord | null,
): {
  timeIn: string;
  sourceIn: string;
  breakOut: string;
  breakIn: string;
  timeOut: string;
  sourceOut: string;
} {
  const sorted = [...punches].sort((a, b) => a.time.localeCompare(b.time));
  if (sorted.length === 0) {
    return { timeIn: '', sourceIn: '', breakOut: '', breakIn: '', timeOut: '', sourceOut: '' };
  }

  let inIdx = -1;
  if (shift?.validInFrom && shift?.validInTo) {
    inIdx = sorted.findIndex((p) => isTimeInWindow(p.time, shift.validInFrom, shift.validInTo));
  } else {
    inIdx = 0;
  }
  const timeIn = inIdx >= 0 ? sorted[inIdx].time : '';
  const sourceIn = inIdx >= 0 ? sorted[inIdx].source : '';

  let breakOut = '';
  let breakOutIdx = -1;
  let breakIn = '';
  let breakInIdx = -1;

  if (!shift?.noBreak) {
    if (shift?.validBreakOutFrom && shift?.validBreakOutTo) {
      breakOutIdx = sorted.findIndex(
        (p, idx) => idx !== inIdx && isTimeInWindow(p.time, shift.validBreakOutFrom, shift.validBreakOutTo),
      );
      if (breakOutIdx >= 0) breakOut = sorted[breakOutIdx].time;
    }
    if (shift?.validBreakInFrom && shift?.validBreakInTo) {
      breakInIdx = sorted.findIndex(
        (p, idx) =>
          idx !== inIdx &&
          idx !== breakOutIdx &&
          (breakOutIdx < 0 || idx > breakOutIdx) &&
          isTimeInWindow(p.time, shift.validBreakInFrom, shift.validBreakInTo),
      );
      if (breakInIdx >= 0) breakIn = sorted[breakInIdx].time;
    }
  }

  let outIdx = -1;
  if (shift?.validOutFrom && shift?.validOutTo) {
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (i === inIdx || i === breakOutIdx || i === breakInIdx) continue;
      if (isTimeInWindow(sorted[i].time, shift.validOutFrom, shift.validOutTo)) {
        outIdx = i;
        break;
      }
    }
  } else if (sorted.length > 1) {
    outIdx = sorted.length - 1;
  }

  const timeOut = outIdx >= 0 ? sorted[outIdx].time : '';
  const sourceOut = outIdx >= 0 ? sorted[outIdx].source : '';

  return { timeIn, sourceIn, breakOut, breakIn, timeOut, sourceOut };
}

export function recalculateDailyRow(
  row: DailyAttendanceRow,
  shift?: WorkShiftRecord | null,
  lateEarlyRule?: LateEarlyRuleRecord | null,
): DailyAttendanceRow {
  const inMins = hhmmToMins(row.timeIn);
  const outMins = hhmmToMins(row.timeOut);
  const hasPartialOrInvalid =
    (inMins !== null && outMins === null) ||
    (inMins === null && outMins !== null) ||
    (inMins !== null && outMins !== null && outMins <= inMins);

  if (inMins === null || outMins === null || outMins <= inMins) {
    return {
      ...row,
      workday: 0,
      workHours: 0,
      lateMins: 0,
      earlyMins: 0,
      deductMins: 0,
      hasDataError: hasPartialOrInvalid,
    };
  }

  const fallback = getShiftTimes(row.shiftCode);
  const shStartStr = shift?.start || fallback.start;
  const shEndStr = shift?.end || fallback.end;
  const shStart = hhmmToMins(shStartStr) ?? 480;
  const shEnd = hhmmToMins(shEndStr) ?? 1020;

  const rawLate = Math.max(0, inMins - shStart);
  const rawEarly = Math.max(0, shEnd - outMins);
  const lateDeduct = calculateDeductByTiers(rawLate, lateEarlyRule);
  const earlyDeduct = calculateDeductByTiers(rawEarly, lateEarlyRule);
  const lateMins = rawLate;
  const earlyMins = rawEarly;
  const deductMins = lateDeduct + earlyDeduct;

  let breakDuration = shift?.noBreak ? 0 : (shift?.breakMins ?? fallback.breakMins);
  const bOut = hhmmToMins(row.breakOut);
  const bIn = hhmmToMins(row.breakIn);
  if (!shift?.noBreak && bOut !== null && bIn !== null && bIn > bOut) {
    breakDuration = bIn - bOut;
  }

  // Adjust worked minutes by 3.15 rule: forgive grace minutes (e.g. 1-5p -> 0p) and apply block rounding (e.g. 6-15p -> 15p)
  const extraPenalty = Math.max(0, lateDeduct - rawLate) + Math.max(0, earlyDeduct - rawEarly);
  const graceForgiven = Math.max(0, rawLate - lateDeduct) + Math.max(0, rawEarly - earlyDeduct);
  const rawWorkedMins = Math.max(0, outMins - inMins - breakDuration);
  const workedMins = Math.max(0, rawWorkedMins - extraPenalty + graceForgiven);
  const workHours = Math.round((workedMins / 60) * 100) / 100;
  const stdWorkday = shift?.workdayValue ?? 1.0;
  const stdHours = shift?.workHoursValue ?? 8.0;
  const workday =
    workHours >= Math.max(0.5, stdHours - 0.5)
      ? stdWorkday
      : workHours >= stdHours * 0.45
        ? Math.round((stdWorkday / 2) * 100) / 100
        : 0.0;

  return {
    ...row,
    workday,
    workHours,
    lateMins,
    earlyMins,
    deductMins,
    calcStart: inMins > shStart ? row.timeIn : shStartStr,
    calcEnd: outMins < shEnd ? row.timeOut : shEndStr,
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
      // Chỉ hiển thị và bổ sung các nhân viên đã được phân ca cho ngày tương ứng
      if (specData) {
        const shiftEmployees = ShiftAssignmentApiService.listEmployees(specData);
        const assignments = ShiftAssignmentApiService.listAssignments(specData);
        const shiftOptions = ShiftAssignmentApiService.listWorkShifts(specData);
        const empByCode = new Map(shiftEmployees.map((e) => [e.empCode, e]));

        list = list.filter((r) => {
          const emp = empByCode.get(r.empCode);
          if (!emp || isEmployeeTerminatedOnDate(emp, r.date)) return false;
          const resolved = resolveShiftForCell(emp, r.date, assignments, shiftOptions);
          return Boolean(resolved.rule && resolved.shiftCode !== 'OFF');
        });

        if (params?.date) {
          const targetDate = params.date;
          const depts = (specData.departments as Array<Record<string, unknown>> | undefined) ?? [];
          const existingEmpCodes = new Set(
            list.filter((r) => r.date === targetDate).map((r) => r.empCode),
          );

          for (const emp of shiftEmployees) {
            if (!emp.empCode || existingEmpCodes.has(emp.empCode)) continue;
            if (isEmployeeTerminatedOnDate(emp, targetDate)) continue;
            const resolved = resolveShiftForCell(emp, targetDate, assignments, shiftOptions);
            if (!resolved.rule || resolved.shiftCode === 'OFF') continue;

            const deptObj = depts.find((d) => String(d.dept_id) === emp.deptId);
            const deptName = String(deptObj?.dept_name || emp.deptName || 'Văn phòng');
            const parentDept =
              deptName.includes('Xưởng') || deptName.includes('Thi Công') ? 'Sản xuất' : 'Văn phòng';

            list.push({
              id: `DA-${targetDate.replace(/-/g, '')}-${emp.empCode}`,
              date: targetDate,
              parentDept,
              dept: deptName,
              empCode: emp.empCode,
              empName: emp.fullName || emp.empCode,
              shiftCode: resolved.shiftCode,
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
            });
          }
        }
      }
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
    const workShifts = specData ? WorkShiftApiService.list(specData) : [];
    const lateEarlyRules = LateEarlyRuleApiService.list(specData);
    const activeLateEarlyRule = resolveLateEarlyRuleForDate(date, lateEarlyRules);
    const shiftEmployees = specData ? ShiftAssignmentApiService.listEmployees(specData) : [];
    const assignments = specData ? ShiftAssignmentApiService.listAssignments(specData) : [];
    const shiftOptions = specData ? ShiftAssignmentApiService.listWorkShifts(specData) : [];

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

    // Tập hợp nhân viên có lịch phân ca trong ngày (loại nhân viên đã nghỉ việc từ ngày hiệu lực)
    const scheduledShiftByEmp = new Map<string, string>();
    for (const emp of shiftEmployees) {
      if (!emp.empCode || isEmployeeTerminatedOnDate(emp, date)) continue;
      const resolved = resolveShiftForCell(emp, date, assignments, shiftOptions);
      if (resolved.rule && resolved.shiftCode !== 'OFF') {
        scheduledShiftByEmp.set(emp.empCode, resolved.shiftCode);
      }
    }

    const rowMap = new Map<string, DailyAttendanceRow>();
    currentRows
      .filter((r) => r.date === date && scheduledShiftByEmp.has(r.empCode))
      .forEach((r) => rowMap.set(r.empCode, { ...r }));

    const allEmpCodes = new Set<string>(scheduledShiftByEmp.keys());

    for (const empCode of allEmpCodes) {
      const existing = rowMap.get(empCode);
      if (existing && existing.isManual) continue; // Keep manual HR edits

      const punches = punchesByEmp.get(empCode) ?? [];
      const empObj = emps.find((e) => String(e.emp_id) === empCode);
      const deptObj = depts.find((d) => String(d.dept_id) === String(empObj?.dept_id || ''));
      const deptName = existing?.dept || String(deptObj?.dept_name || 'Văn phòng');
      const parentDept =
        existing?.parentDept ||
        (deptName.includes('Xưởng') || deptName.includes('Thi Công') ? 'Sản xuất' : 'Văn phòng');

      const assignedShiftCode =
        scheduledShiftByEmp.get(empCode) ||
        existing?.shiftCode ||
        String(empObj?.shift_code || 'CA_HC').replace('-', '_');
      const shiftRecord = findShiftRecord(assignedShiftCode, workShifts);

      const classified = classifyPunchesByShift(punches, shiftRecord);

      const base: DailyAttendanceRow = existing || {
        id: `DA-${date.replace(/-/g, '')}-${empCode}`,
        date,
        parentDept,
        dept: deptName,
        empCode,
        empName: String(empObj?.full_name || empCode),
        shiftCode: assignedShiftCode,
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

      const updated = recalculateDailyRow(
        {
          ...base,
          shiftCode: assignedShiftCode,
          timeIn: classified.timeIn || base.timeIn,
          sourceIn: classified.sourceIn || base.sourceIn,
          breakOut: classified.breakOut || base.breakOut,
          breakIn: classified.breakIn || base.breakIn,
          timeOut: classified.timeOut || base.timeOut,
          sourceOut: classified.sourceOut || base.sourceOut,
        },
        shiftRecord,
        activeLateEarlyRule,
      );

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
    specData?: HrSpecData | null,
  ): Promise<DailyAttendanceRow[]> {
    const workShifts = specData ? WorkShiftApiService.list(specData) : [];
    const lateEarlyRules = LateEarlyRuleApiService.list(specData);
    const activeLateEarlyRule = resolveLateEarlyRuleForDate(date, lateEarlyRules);
    const recalculated = rows.map((r) => {
      if (r.date !== date) return r;
      const shiftRecord = findShiftRecord(r.shiftCode, workShifts);
      return recalculateDailyRow(r, shiftRecord, activeLateEarlyRule);
    });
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
    specData?: HrSpecData | null,
  ): Promise<DailyAttendanceRow> {
    const workShifts = specData ? WorkShiftApiService.list(specData) : [];
    const lateEarlyRules = LateEarlyRuleApiService.list(specData);
    const activeLateEarlyRule = resolveLateEarlyRuleForDate(payload.date, lateEarlyRules);
    const shiftRecord = findShiftRecord(payload.shiftCode, workShifts);
    const recalculated = recalculateDailyRow(
      { ...payload, isManual: true },
      shiftRecord,
      activeLateEarlyRule,
    );
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'UPDATE_DAILY_SHEET_ROW', sheetId: id, ...recalculated },
        `Đã lưu & tính lại công cho ${recalculated.empName}`,
      );
    }
    return recalculated;
  }
}

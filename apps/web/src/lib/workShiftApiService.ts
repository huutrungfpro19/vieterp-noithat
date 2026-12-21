import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type ShiftGroup = 'all' | 'office' | 'factory' | 'site';

export interface WorkShiftRecord {
  id: string;
  code: string;
  name: string;
  name2?: string;
  group: ShiftGroup;
  start: string; // HH:mm
  end: string; // HH:mm
  validInFrom?: string;
  validInTo?: string;
  validOutFrom?: string;
  validOutTo?: string;
  breakStart: string; // HH:mm
  breakEnd?: string; // HH:mm
  validBreakOutFrom?: string;
  validBreakOutTo?: string;
  validBreakInFrom?: string;
  validBreakInTo?: string;
  breakMins: number;
  dayTypeCode?: string;
  workdayValue?: number;
  workHoursValue?: number;
  nightBySystem?: boolean;
  nightFrom?: string;
  nightTo?: string;
  nightBonusPct?: number;
  compWholeShift?: boolean;
  compOvertime?: boolean;
  unitId?: string;
  noBreak?: boolean;
  graceLate: number;
  graceEarly: number;
  otStartAfter: number;
  mealAllowanceK: number;
  depts: string[];
  assignedCount: number;
  note: string;
}

export const SHIFT_GROUP_META: Record<
  ShiftGroup,
  { label: string; shortLabel: string; color: string; bg: string; badgeText: string }
> = {
  all: {
    label: 'Toàn công ty',
    shortLabel: 'Toàn CT',
    color: '#4f46e5',
    bg: '#eef2ff',
    badgeText: '#3730a3',
  },
  office: {
    label: 'Văn phòng',
    shortLabel: 'Văn phòng',
    color: '#0284c7',
    bg: '#e0f2fe',
    badgeText: '#075985',
  },
  factory: {
    label: 'Xưởng sản xuất',
    shortLabel: 'Xưởng SX',
    color: '#d97706',
    bg: '#fef3c7',
    badgeText: '#92400e',
  },
  site: {
    label: 'Thi công công trình',
    shortLabel: 'Công trình',
    color: '#059669',
    bg: '#d1fae5',
    badgeText: '#065f46',
  },
};

export function timeToMins(hhmm: string): number {
  const [h, m] = (hhmm || '00:00').split(':').map((n) => Number(n) || 0);
  return h * 60 + m;
}

export function calcNetHours(start: string, end: string, breakMins: number): number {
  let s = timeToMins(start);
  let e = timeToMins(end);
  if (e <= s) e += 24 * 60; // Hỗ trợ ca qua đêm
  const netMins = Math.max(0, e - s - breakMins);
  return Math.round((netMins / 60) * 10) / 10;
}

export function simulateShiftCalculation(
  shift: WorkShiftRecord,
  inTime: string,
  outTime: string,
  hasOtApproval: boolean,
) {
  const startM = timeToMins(shift.start);
  let endM = timeToMins(shift.end);
  if (endM <= startM) endM += 24 * 60;

  const inM = timeToMins(inTime);
  let outM = timeToMins(outTime);
  if (outM < inM) outM += 24 * 60;

  const lateMins = Math.max(0, inM - startM);
  const earlyMins = Math.max(0, endM - outM);

  const lateViolation = lateMins > shift.graceLate;
  const earlyViolation = earlyMins > shift.graceEarly;

  let workDay = 1.0;
  if (lateViolation) workDay -= 0.5;
  if (earlyViolation) workDay -= 0.5;
  if (lateMins > 120 || earlyMins > 120) workDay = Math.max(0, workDay);
  workDay = Math.max(0, workDay);

  let otMins = 0;
  if (hasOtApproval && outM > endM + shift.otStartAfter) {
    otMins = Math.floor((outM - endM) / 30) * 30;
  }
  const otHours = Math.round((otMins / 60) * 10) / 10;
  const otMealBonus = otHours >= 2 ? 30_000 : 0;
  const totalAllowanceVnd = shift.mealAllowanceK * 1000 + otMealBonus;

  return {
    lateMins,
    earlyMins,
    lateViolation,
    earlyViolation,
    workDay,
    otMins,
    otHours,
    otMealBonus,
    totalAllowanceVnd,
  };
}

export const MOCK_WORK_SHIFTS: WorkShiftRecord[] = [
  { id: 'CA_HC', code: 'CA-VP', name: 'Ca Hành chính Văn phòng', group: 'office', start: '08:00', end: '17:30', breakStart: '12:00', breakMins: 90, graceLate: 15, graceEarly: 5, otStartAfter: 30, mealAllowanceK: 35, depts: ['Ban Giám Đốc', 'Phòng Kế toán', 'Phòng Nhân sự', 'Phòng Thiết kế'], assignedCount: 14, note: 'Áp dụng khối văn phòng; cho phép đi trễ tối đa 15 phút.' },
  { id: 'CA_XSX', code: 'CA-X1', name: 'Ca Xưởng 1', group: 'factory', start: '07:30', end: '17:00', breakStart: '11:30', breakMins: 90, graceLate: 10, graceEarly: 5, otStartAfter: 15, mealAllowanceK: 35, depts: ['Xưởng Sản Xuất', 'Tổ CNC', 'Tổ Mộc'], assignedCount: 22, note: 'Ca chính xưởng sản xuất; ăn trưa tại bếp xưởng.' },
  { id: 'CA_X2', code: 'CA-X2', name: 'Ca Xưởng 2 Chiều–Tối', group: 'factory', start: '13:30', end: '22:00', breakStart: '17:30', breakMins: 30, graceLate: 10, graceEarly: 5, otStartAfter: 15, mealAllowanceK: 50, depts: ['Tổ CNC', 'Tổ Sơn PU'], assignedCount: 4, note: 'Ca chiều tối vận hành máy CNC nối chuyền.' },
  { id: 'CA_CT', code: 'CA-CT', name: 'Ca Công trình GPS', group: 'site', start: '07:30', end: '17:00', breakStart: '12:00', breakMins: 90, graceLate: 20, graceEarly: 15, otStartAfter: 30, mealAllowanceK: 50, depts: ['Đội Thi Công Công Trình'], assignedCount: 7, note: 'Chấm công qua App GPS tại hiện trường công trình.' },
  { id: 'CA_DEM', code: 'CA-OT', name: 'Ca Tăng ca Xưởng Tối', group: 'factory', start: '17:30', end: '21:00', breakStart: '17:30', breakMins: 0, graceLate: 10, graceEarly: 0, otStartAfter: 0, mealAllowanceK: 30, depts: ['Xưởng Sản Xuất'], assignedCount: 0, note: 'Ca tăng cường buổi tối khi chạy tiến độ gấp.' },
];

export const WorkShiftApiService = {
  list(specData: HrSpecData): WorkShiftRecord[] {
    if (USE_MOCK_DATA || !specData.shifts || specData.shifts.length === 0) {
      return MOCK_WORK_SHIFTS;
    }

    const activeMappings = (specData.attendanceMappings ?? []).filter((m) => m.status === 'mapped');

    return specData.shifts.map((s) => {
      const code = (s.code || s.shift_id).toUpperCase();
      const group: ShiftGroup =
        s.shift_group === 'all' || s.shift_group === 'factory' || s.shift_group === 'site' || s.shift_group === 'office'
          ? s.shift_group
          : code.includes('X') || code.includes('OT') || code.includes('DEM')
            ? 'factory'
            : code.includes('CT')
              ? 'site'
              : 'office';

      // Đồng bộ read-only số nhân sự đang phân ca từ attendance_mappings
      const assignedCount = activeMappings.filter((m) => {
        const sn = (m.shift_name || '').toLowerCase();
        if (code === 'CA-VP' && sn.includes('văn phòng')) return true;
        if (code === 'CA-X1' && sn.includes('xưởng 1')) return true;
        if (code === 'CA-X2' && sn.includes('xưởng 2')) return true;
        if (code === 'CA-CT' && sn.includes('công trình')) return true;
        if (code === 'CA-OT' && sn.includes('tăng ca')) return true;
        return sn.includes(code.toLowerCase()) || sn === s.shift_name.toLowerCase();
      }).length;

      const ext = (s.ext_config && typeof s.ext_config === 'object' ? s.ext_config : {}) as Record<string, unknown>;
      return {
        id: s.shift_id,
        code,
        name: s.shift_name,
        name2: String(ext.name2 ?? ''),
        group,
        start: (s.start_time || '08:00:00').slice(0, 5),
        end: (s.end_time || '17:30:00').slice(0, 5),
        validInFrom: String(ext.validInFrom ?? '05:00'),
        validInTo: String(ext.validInTo ?? '10:00'),
        validOutFrom: String(ext.validOutFrom ?? '13:30'),
        validOutTo: String(ext.validOutTo ?? '23:00'),
        breakStart: (s.break_start || '12:00').slice(0, 5),
        breakEnd: String(ext.breakEnd ?? '13:00'),
        validBreakOutFrom: String(ext.validBreakOutFrom ?? '10:01'),
        validBreakOutTo: String(ext.validBreakOutTo ?? '12:30'),
        validBreakInFrom: String(ext.validBreakInFrom ?? '12:30'),
        validBreakInTo: String(ext.validBreakInTo ?? '14:20'),
        breakMins: Number(s.break_minutes ?? 60),
        dayTypeCode: String(ext.dayTypeCode ?? 'HC'),
        workdayValue: Number(ext.workdayValue ?? s.standard_work_day ?? 1),
        workHoursValue: Number(ext.workHoursValue ?? 8),
        nightBySystem: Boolean(ext.nightBySystem ?? false),
        nightFrom: String(ext.nightFrom ?? '22:00'),
        nightTo: String(ext.nightTo ?? '06:00'),
        nightBonusPct: Number(ext.nightBonusPct ?? 0),
        compWholeShift: Boolean(ext.compWholeShift ?? false),
        compOvertime: Boolean(ext.compOvertime ?? false),
        unitId: String(ext.unitId ?? 'Công Ty Sĩ Tấn'),
        noBreak: Boolean(ext.noBreak ?? false),
        graceLate: Number(s.grace_late ?? 15),
        graceEarly: Number(s.grace_early ?? 5),
        otStartAfter: Number(s.ot_start_after ?? 30),
        mealAllowanceK: Number(s.meal_allowance_k ?? 35),
        depts: Array.isArray(s.depts) ? s.depts : [],
        assignedCount,
        note: s.note || '',
      };
    });
  },

  async create(
    payload: Omit<WorkShiftRecord, 'id' | 'assignedCount'>,
    onSuiteAction: SuiteActionFn,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'CREATE_SHIFT',
        ...payload,
      },
      `Đã thêm ca làm việc ${payload.code} (${payload.name}).`,
    );
  },

  async update(
    shiftId: string,
    patch: Partial<Omit<WorkShiftRecord, 'id' | 'assignedCount'>>,
    onSuiteAction: SuiteActionFn,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'UPDATE_SHIFT',
        shiftId,
        ...patch,
      },
      `Đã cập nhật ca làm việc ${shiftId}.`,
    );
  },

  async remove(shiftId: string, code: string, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction(
      {
        action: 'DELETE_SHIFT',
        shiftId,
      },
      `Đã xóa ca làm việc ${code}.`,
    );
  },
};

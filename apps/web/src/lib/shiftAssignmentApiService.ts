import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type ShiftAssignmentScope = 'department' | 'employee' | 'exception';

export interface WorkShiftOption {
  code: string;
  name: string;
  start: string;
  end: string;
  color: string;
  bg: string;
  border: string;
}

export interface ShiftEmployeeItem {
  empCode: string;
  fullName: string;
  position: string;
  deptId: string;
  deptName: string;
  defaultShiftCode: string;
  employeeStatus?: string;
  terminationDecision?: {
    decNo: string;
    lastWorkDate: string;
    status: string;
  } | null;
}

export interface ShiftAssignmentRecord {
  id: string;
  scope: ShiftAssignmentScope;
  target: string;
  targetLabel: string;
  shiftCode: string;
  startDate: string;
  endDate: string | null;
  note: string;
}

export interface ResolvedShiftCell {
  shiftCode: string;
  shiftName: string;
  startTime: string;
  tier: 1 | 2 | 3 | 0; // 0 = Sunday default OFF or fallback
  tierLabel: string;
  rule: ShiftAssignmentRecord | null;
}

export const SCOPE_META: Record<
  ShiftAssignmentScope,
  {
    tier: 1 | 2 | 3;
    label: string;
    short: string;
    bg: string;
    color: string;
    border: string;
    dot: string;
  }
> = {
  department: {
    tier: 1,
    label: 'Tầng 1 — Theo Bộ phận (Mặc định)',
    short: 'T1 • Bộ phận',
    bg: '#F1F5F9',
    color: '#334155',
    border: '#CBD5E1',
    dot: '#64748B',
  },
  employee: {
    tier: 2,
    label: 'Tầng 2 — Theo Nhân viên (Ghi đè BP)',
    short: 'T2 • Nhân viên',
    bg: '#F5F3FF',
    color: '#6D28D9',
    border: '#DDD6FE',
    dot: '#7C3AED',
  },
  exception: {
    tier: 3,
    label: 'Tầng 3 — Đặc biệt theo ngày',
    short: 'T3 • Đặc biệt',
    bg: '#FEF2F2',
    color: '#B91C1C',
    border: '#FECACA',
    dot: '#DC2626',
  },
};

export const OFF_SHIFT: WorkShiftOption = {
  code: 'OFF',
  name: 'Nghỉ tuần / Nghỉ bù',
  start: '—',
  end: '—',
  color: '#64748B',
  bg: '#F8FAFC',
  border: '#E2E8F0',
};

export const MOCK_WORK_SHIFTS: WorkShiftOption[] = [
  {
    code: 'CA_HC',
    name: 'Ca Hành chính Văn phòng',
    start: '08:00',
    end: '17:30',
    color: '#1D4ED8',
    bg: '#EFF6FF',
    border: '#BFDBFE',
  },
  {
    code: 'CA_XSX',
    name: 'Ca Xưởng 1',
    start: '07:30',
    end: '17:00',
    color: '#B45309',
    bg: '#FFFBEB',
    border: '#FDE68A',
  },
  {
    code: 'CA_X2',
    name: 'Ca Xưởng 2 Chiều–Tối',
    start: '13:30',
    end: '22:00',
    color: '#7C3AED',
    bg: '#F5F3FF',
    border: '#DDD6FE',
  },
  {
    code: 'CA_CT',
    name: 'Ca Công trình GPS',
    start: '07:30',
    end: '17:00',
    color: '#047857',
    bg: '#ECFDF5',
    border: '#A7F3D0',
  },
  {
    code: 'CA_DEM',
    name: 'Ca Tăng ca Xưởng Tối',
    start: '17:30',
    end: '21:00',
    color: '#BE123C',
    bg: '#FFF1F2',
    border: '#FECDD3',
  },
  OFF_SHIFT,
];

export const MOCK_EMPLOYEES: ShiftEmployeeItem[] = [
  {
    empCode: 'NV001',
    fullName: 'Nguyễn Minh Quân',
    position: 'Giám đốc Điều hành',
    deptId: 'DEPT_BGD',
    deptName: 'Ban Giám Đốc',
    defaultShiftCode: 'CA_HC',
  },
  {
    empCode: 'NV002',
    fullName: 'Đặng Quốc Bảo',
    position: 'Trưởng phòng Nhân sự',
    deptId: 'DEPT_NS',
    deptName: 'Phòng Nhân Sự & Hành Chính',
    defaultShiftCode: 'CA_HC',
  },
  {
    empCode: 'NV003',
    fullName: 'Trần Thu Hà',
    position: 'Trưởng phòng Thiết kế',
    deptId: 'DEPT_TK',
    deptName: 'Phòng Thiết Kế & Kiến Trúc',
    defaultShiftCode: 'CA_HC',
  },
  {
    empCode: 'NV004',
    fullName: 'Lê Hoàng Nam',
    position: 'Quản đốc Xưởng SX',
    deptId: 'DEPT_XSX',
    deptName: 'Xưởng Sản Xuất Nội Thất',
    defaultShiftCode: 'CA_XSX',
  },
  {
    empCode: 'NV005',
    fullName: 'Vũ Đức Thịnh',
    position: 'Kế toán trưởng',
    deptId: 'DEPT_KT',
    deptName: 'Phòng Tài Chính - Kế Toán',
    defaultShiftCode: 'CA_HC',
  },
  {
    empCode: 'NV006',
    fullName: 'Phạm Quốc Huy',
    position: 'Chỉ huy trưởng Công trình',
    deptId: 'DEPT_TC',
    deptName: 'Đội Thi Công Công Trình',
    defaultShiftCode: 'CA_CT',
  },
];

export const MOCK_SHIFT_ASSIGNMENTS: ShiftAssignmentRecord[] = [
  {
    id: 'SA-01',
    scope: 'department',
    target: 'DEPT_BGD',
    targetLabel: 'Ban Giám Đốc',
    shiftCode: 'CA_HC',
    startDate: '2026-01-01',
    endDate: null,
    note: 'Ca hành chính mặc định khối Văn phòng',
  },
  {
    id: 'SA-02',
    scope: 'department',
    target: 'DEPT_NS',
    targetLabel: 'Phòng Nhân Sự & Hành Chính',
    shiftCode: 'CA_HC',
    startDate: '2026-01-01',
    endDate: null,
    note: 'Ca hành chính mặc định khối Văn phòng',
  },
  {
    id: 'SA-03',
    scope: 'department',
    target: 'DEPT_TK',
    targetLabel: 'Phòng Thiết Kế & Kiến Trúc',
    shiftCode: 'CA_HC',
    startDate: '2026-01-01',
    endDate: null,
    note: 'Ca hành chính mặc định phòng Thiết kế',
  },
  {
    id: 'SA-04',
    scope: 'department',
    target: 'DEPT_KT',
    targetLabel: 'Phòng Tài Chính - Kế Toán',
    shiftCode: 'CA_HC',
    startDate: '2026-01-01',
    endDate: null,
    note: 'Ca hành chính mặc định phòng Kế toán',
  },
  {
    id: 'SA-05',
    scope: 'department',
    target: 'DEPT_XSX',
    targetLabel: 'Xưởng Sản Xuất Nội Thất',
    shiftCode: 'CA_XSX',
    startDate: '2026-01-01',
    endDate: null,
    note: 'Ca xưởng sản xuất 1 (07:30 - 17:00)',
  },
  {
    id: 'SA-06',
    scope: 'department',
    target: 'DEPT_TC',
    targetLabel: 'Đội Thi Công Công Trình',
    shiftCode: 'CA_CT',
    startDate: '2026-01-01',
    endDate: null,
    note: 'Ca công trình GPS linh hoạt',
  },
  {
    id: 'SA-07',
    scope: 'employee',
    target: 'NV004',
    targetLabel: 'Lê Hoàng Nam (NV004)',
    shiftCode: 'CA_X2',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    note: 'Tầng 2: Điều phối ca chiều-tối tại Xưởng 2',
  },
  {
    id: 'SA-08',
    scope: 'exception',
    target: 'NV003',
    targetLabel: 'Trần Thu Hà (NV003)',
    shiftCode: 'CA_CT',
    startDate: '2026-12-10',
    endDate: '2026-12-11',
    note: 'Tầng 3: Đi khảo sát thực tế công trình Quận 2',
  },
  {
    id: 'SA-09',
    scope: 'exception',
    target: 'NV006',
    targetLabel: 'Phạm Quốc Huy (NV006)',
    shiftCode: 'OFF',
    startDate: '2026-12-12',
    endDate: '2026-12-12',
    note: 'Tầng 3: Nghỉ bù trực công trình cuối tuần',
  },
];

function getShiftColor(code: string): { color: string; bg: string; border: string } {
  const u = code.toUpperCase();
  if (u === 'OFF') return { color: '#64748B', bg: '#F8FAFC', border: '#E2E8F0' };
  if (u.includes('XSX') || u.includes('X1')) return { color: '#B45309', bg: '#FFFBEB', border: '#FDE68A' };
  if (u.includes('X2')) return { color: '#7C3AED', bg: '#F5F3FF', border: '#DDD6FE' };
  if (u.includes('CT')) return { color: '#047857', bg: '#ECFDF5', border: '#A7F3D0' };
  if (u.includes('DEM') || u.includes('OT')) return { color: '#BE123C', bg: '#FFF1F2', border: '#FECDD3' };
  return { color: '#1D4ED8', bg: '#EFF6FF', border: '#BFDBFE' };
}

function isDateInRange(dateStr: string, startDate: string, endDate: string | null): boolean {
  if (!startDate) return false;
  if (dateStr < startDate) return false;
  if (endDate && dateStr > endDate) return false;
  return true;
}

export function isEmployeeTerminatedOnDate(emp: ShiftEmployeeItem, dateStr: string): boolean {
  if (emp.employeeStatus === 'inactive') return true;
  if (!emp.terminationDecision) return false;
  const effectiveDate = emp.terminationDecision.lastWorkDate;
  if (!effectiveDate) return true;
  return dateStr >= effectiveDate;
}

export function resolveShiftForCell(
  employee: ShiftEmployeeItem,
  dateStr: string,
  assignments: ShiftAssignmentRecord[],
  shifts: WorkShiftOption[],
): ResolvedShiftCell {
  const findShift = (code: string) =>
    shifts.find((s) => s.code === code) || {
      code,
      name: code === 'OFF' ? OFF_SHIFT.name : code,
      start: code === 'OFF' ? '—' : '08:00',
      end: '17:30',
      ...getShiftColor(code),
    };

  // Priority 1: Tier 3 — exception matching empCode & date range
  const tier3 = assignments.find(
    (a) =>
      a.scope === 'exception' &&
      a.target === employee.empCode &&
      isDateInRange(dateStr, a.startDate, a.endDate),
  );
  if (tier3) {
    const sh = findShift(tier3.shiftCode);
    return {
      shiftCode: sh.code,
      shiftName: sh.name,
      startTime: sh.start,
      tier: 3,
      tierLabel: 'Tầng 3 — Đặc biệt theo ngày',
      rule: tier3,
    };
  }

  // Priority 2: Tier 2 — employee matching empCode & date range
  const tier2 = assignments.find(
    (a) =>
      a.scope === 'employee' &&
      a.target === employee.empCode &&
      isDateInRange(dateStr, a.startDate, a.endDate),
  );
  if (tier2) {
    const sh = findShift(tier2.shiftCode);
    return {
      shiftCode: sh.code,
      shiftName: sh.name,
      startTime: sh.start,
      tier: 2,
      tierLabel: 'Tầng 2 — Theo Nhân viên',
      rule: tier2,
    };
  }

  // Sunday default OFF if not overridden by Tier 2 / Tier 3
  const dayOfWeek = new Date(`${dateStr}T00:00:00`).getDay();
  if (dayOfWeek === 0) {
    return {
      shiftCode: 'OFF',
      shiftName: OFF_SHIFT.name,
      startTime: '—',
      tier: 0,
      tierLabel: 'Mặc định Chủ nhật',
      rule: null,
    };
  }

  // Priority 3: Tier 1 — department matching deptId or deptName & date range
  const tier1 = assignments.find(
    (a) =>
      a.scope === 'department' &&
      (a.target === employee.deptId || a.target === employee.deptName) &&
      isDateInRange(dateStr, a.startDate, a.endDate),
  );
  if (tier1) {
    const sh = findShift(tier1.shiftCode);
    return {
      shiftCode: sh.code,
      shiftName: sh.name,
      startTime: sh.start,
      tier: 1,
      tierLabel: 'Tầng 1 — Mặc định Bộ phận',
      rule: tier1,
    };
  }

  // Fallback: only use employee.defaultShiftCode if explicitly set, otherwise "Chưa phân ca"
  if (employee.defaultShiftCode) {
    const fallback = findShift(employee.defaultShiftCode);
    return {
      shiftCode: fallback.code,
      shiftName: fallback.name,
      startTime: fallback.start,
      tier: 1,
      tierLabel: 'Mặc định hồ sơ NV',
      rule: null,
    };
  }

  return {
    shiftCode: '',
    shiftName: 'Chưa phân ca',
    startTime: '—',
    tier: 0,
    tierLabel: 'Chưa phân ca',
    rule: null,
  };
}

export class ShiftAssignmentApiService {
  static listWorkShifts(specData?: HrSpecData | null): WorkShiftOption[] {
    if (USE_MOCK_DATA) return [...MOCK_WORK_SHIFTS];
    const rows = (specData?.shifts as Array<Record<string, unknown>> | undefined) ?? [];
    if (!rows.length) return [...MOCK_WORK_SHIFTS];
    const mapped: WorkShiftOption[] = rows.map((r) => {
      const code = String(r.shift_id || 'CA_HC');
      return {
        code,
        name: String(r.shift_name || code),
        start: String(r.start_time || '08:00').slice(0, 5),
        end: String(r.end_time || '17:30').slice(0, 5),
        ...getShiftColor(code),
      };
    });
    if (!mapped.some((m) => m.code === 'OFF')) {
      mapped.push(OFF_SHIFT);
    }
    return mapped;
  }

  static listEmployees(specData?: HrSpecData | null): ShiftEmployeeItem[] {
    if (USE_MOCK_DATA) return [...MOCK_EMPLOYEES];
    const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];
    const positions = (specData?.positions as Array<Record<string, unknown>> | undefined) ?? [];
    const terminations = specData?.terminationDecisions ?? [];
    if (!emps.length) return [...MOCK_EMPLOYEES];

    return emps.map((e) => {
      const empCode = String(e.emp_id || '');
      const deptId = String(e.dept_id || '');
      const deptObj = depts.find((d) => String(d.dept_id) === deptId);
      const posObj = positions.find((p) => String(p.position_id) === String(e.position_id || ''));
      const rawShift = e.shift_code ? String(e.shift_code).trim().replace('-', '_') : '';
      const td = terminations.find(
        (t) =>
          String(t.emp_code || '').trim().toUpperCase() === empCode.trim().toUpperCase() &&
          t.status !== 'cancelled',
      );
      return {
        empCode,
        fullName: String(e.full_name || ''),
        position: String(posObj?.position_name || 'Nhân viên'),
        deptId,
        deptName: String(deptObj?.dept_name || deptId || 'Chưa phân bộ phận'),
        defaultShiftCode: rawShift,
        employeeStatus: String(e.status || 'active'),
        terminationDecision: td
          ? {
              decNo: String(td.dec_no || ''),
              lastWorkDate: td.last_work_date ? String(td.last_work_date).slice(0, 10) : '',
              status: String(td.status || 'pending'),
            }
          : null,
      };
    });
  }

  static listAssignments(specData?: HrSpecData | null): ShiftAssignmentRecord[] {
    if (USE_MOCK_DATA) return [...MOCK_SHIFT_ASSIGNMENTS];
    const raw = (specData as unknown as { shiftAssignments?: Array<Record<string, unknown>> })
      ?.shiftAssignments;
    if (!raw || !raw.length) return [];
    return raw.map((r, idx) => ({
      id: String(r.assignment_id || `SA-${idx + 1}`),
      scope: (String(r.scope || 'department') as ShiftAssignmentScope),
      target: String(r.target || ''),
      targetLabel: String(r.target_label || r.target || ''),
      shiftCode: String(r.shift_code || 'CA_HC'),
      startDate: String(r.start_date || '').slice(0, 10),
      endDate: r.end_date ? String(r.end_date).slice(0, 10) : null,
      note: String(r.note || ''),
    }));
  }

  static async create(
    payload: Omit<ShiftAssignmentRecord, 'id'>,
    onSuiteAction?: SuiteActionFn,
  ): Promise<ShiftAssignmentRecord> {
    const created: ShiftAssignmentRecord = {
      ...payload,
      id: `SA-${Date.now().toString().slice(-6)}`,
    };
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'CREATE_SHIFT_ASSIGNMENT', ...payload },
        `Đã phân ca ${payload.shiftCode} cho ${payload.targetLabel}`,
      );
    }
    return created;
  }

  static async update(
    id: string,
    payload: Partial<ShiftAssignmentRecord>,
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'UPDATE_SHIFT_ASSIGNMENT', assignmentId: id, ...payload },
        `Đã cập nhật quy tắc phân ca ${id}`,
      );
    }
  }

  static async destroy(id: string, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'DELETE_SHIFT_ASSIGNMENT', assignmentId: id },
        'Đã xóa quy tắc phân ca',
      );
    }
  }
}

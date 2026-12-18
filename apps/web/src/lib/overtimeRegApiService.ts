import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type OtDayType = 'NT' | 'CN' | 'NL';
export type OtMode = 'TC1' | 'TC2' | 'CT' | 'DD' | 'NB';
export type OtRegStatus = 'pending' | 'confirmed' | 'cancelled';

export interface OvertimeRegRecord {
  id: string;
  regCode: string;
  empCode: string;
  empName: string;
  dept: string;
  otDate: string;
  dayType: OtDayType;
  otMode: OtMode;
  startTime: string;
  endTime: string;
  planHours: number;
  task: string;
  status: OtRegStatus;
  note: string;
}

export const DAY_TYPE_RATE: Record<OtDayType, { label: string; pct: number; attCode: string }> = {
  NT: { label: 'Ngày thường (NT)', pct: 150, attCode: 'OT-150' },
  CN: { label: 'Chủ nhật (CN)', pct: 200, attCode: 'OT-200' },
  NL: { label: 'Ngày lễ / Tết (NL)', pct: 300, attCode: 'OT-300' },
};

export const OT_MODE_META: Record<OtMode, { label: string; targetCol: string }> = {
  TC1: { label: 'Tăng ca 1 (TC1)', targetCol: 'TC 1' },
  TC2: { label: 'Tăng ca 2 (TC2)', targetCol: 'TC 2' },
  CT: { label: 'Tăng ca công trình', targetCol: 'Tăng ca công trình' },
  DD: { label: 'Tăng ca đi đường', targetCol: 'Tăng ca đi đường' },
  NB: { label: 'Tăng ca nghỉ bù', targetCol: 'Tăng ca nghỉ bù' },
};

export function resolveTargetOtGroup(otMode: OtMode, dayType: OtDayType): { otGroup: string; attCode: string } {
  if (otMode === 'CT') return { otGroup: 'Tăng ca công trình', attCode: DAY_TYPE_RATE[dayType].attCode };
  if (otMode === 'DD') return { otGroup: 'Tăng ca đi đường', attCode: DAY_TYPE_RATE[dayType].attCode };
  if (otMode === 'NB') return { otGroup: 'Tăng ca nghỉ bù', attCode: 'NB' };
  const prefix = otMode === 'TC2' ? 'TC 2' : 'TC 1';
  return { otGroup: `${prefix} - ${dayType}`, attCode: DAY_TYPE_RATE[dayType].attCode };
}

export function calcHoursBetween(start: string, end: string): number {
  if (!start || !end || !start.includes(':') || !end.includes(':')) return 0;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? Math.round((diff / 60) * 100) / 100 : 0;
}

export const MOCK_OT_REGS: OvertimeRegRecord[] = [
  {
    id: 'REG-01',
    regCode: 'DKTC-2026/01',
    empCode: 'NV004',
    empName: 'Lê Hoàng Nam',
    dept: 'Xưởng Sản Xuất Nội Thất',
    otDate: '2026-12-10',
    dayType: 'NT',
    otMode: 'TC1',
    startTime: '17:30',
    endTime: '20:30',
    planHours: 3.0,
    task: 'Chạy CNC lô tủ bếp dự án Thảo Điền cho kịp giao',
    status: 'confirmed',
    note: 'Đã tiếp nhận sang 3.8',
  },
];

export class OvertimeRegApiService {
  static list(specData?: HrSpecData | null): OvertimeRegRecord[] {
    if (USE_MOCK_DATA) return [...MOCK_OT_REGS];
    const raw =
      ((specData as unknown as { overtimeRegistrations?: Array<Record<string, unknown>> })
        ?.overtimeRegistrations) ?? [];
    const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];

    return raw.map((r) => {
      const empCode = String(r.emp_code || '');
      const emp = emps.find((e) => String(e.emp_id) === empCode);
      const dept = emp ? depts.find((d) => String(d.dept_id) === String(emp.dept_id || '')) : null;
      return {
        id: String(r.reg_id || ''),
        regCode: String(r.reg_code || ''),
        empCode,
        empName: String(emp?.full_name || empCode),
        dept: String(dept?.dept_name || emp?.dept_id || '—'),
        otDate: String(r.ot_date || '').slice(0, 10),
        dayType: (String(r.day_type || 'NT') as OtDayType),
        otMode: (String(r.ot_mode || 'TC1') as OtMode),
        startTime: String(r.start_time || ''),
        endTime: String(r.end_time || ''),
        planHours: Number(r.plan_hours ?? 0),
        task: String(r.task || ''),
        status: (String(r.status || 'pending') as OtRegStatus),
        note: String(r.note || ''),
      };
    });
  }

  static async create(
    payload: Omit<OvertimeRegRecord, 'id' | 'status' | 'note'>,
    onSuiteAction?: SuiteActionFn,
  ): Promise<OvertimeRegRecord> {
    const created: OvertimeRegRecord = {
      ...payload,
      id: `REG-${Date.now().toString().slice(-5)}`,
      status: 'pending',
      note: '',
    };
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction({ action: 'CREATE_OT_REG', ...payload }, `Đã tạo phiếu ${payload.regCode}`);
    }
    return created;
  }

  static async confirmAndTransfer(rec: OvertimeRegRecord, onSuiteAction?: SuiteActionFn): Promise<void> {
    const target = resolveTargetOtGroup(rec.otMode, rec.dayType);
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'CONFIRM_OT_REG',
          regId: rec.id,
          regCode: rec.regCode,
          empCode: rec.empCode,
          otDate: rec.otDate,
          startTime: rec.startTime,
          endTime: rec.endTime,
          otGroup: target.otGroup,
          attCode: target.attCode,
        },
        `Đã tiếp nhận ${rec.regCode} sang 3.8 Kết quả tăng ca`,
      );
    }
  }

  static async cancel(id: string, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction({ action: 'CANCEL_OT_REG', regId: id }, `Đã hủy phiếu ${id}`);
    }
  }
}

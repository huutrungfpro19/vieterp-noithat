import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type AttTypeCategory = 'work' | 'paid_leave' | 'insurance' | 'unpaid' | 'overtime';

export interface AttendanceTypeRecord {
  id: string;
  code: string;
  name: string;
  category: AttTypeCategory;
  workdayFactor: number;
  payRatePct: number;
  deductAnnualLeave: boolean;
  keepDiligenceBonus: boolean;
  requireApproval: boolean;
  note: string;
}

export interface SampleTimesheetRow {
  empId: string;
  name: string;
  deptLabel: string;
  days: string[]; // 10 days
}

export const ATT_CATEGORY_META: Record<
  AttTypeCategory,
  { label: string; shortLabel: string; bg: string; color: string; border: string }
> = {
  work: {
    label: 'Ngày công làm việc',
    shortLabel: 'Làm việc',
    bg: '#dcfce7',
    color: '#166534',
    border: '#86efac',
  },
  paid_leave: {
    label: 'Nghỉ hưởng 100% lương',
    shortLabel: 'Hưởng lương',
    bg: '#e0f2fe',
    color: '#075985',
    border: '#bae6fd',
  },
  insurance: {
    label: 'Nghỉ hưởng BHXH',
    shortLabel: 'Hưởng BHXH',
    bg: '#ede9fe',
    color: '#5b21b6',
    border: '#ddd6fe',
  },
  unpaid: {
    label: 'Nghỉ không lương & KP',
    shortLabel: 'Không lương / KP',
    bg: '#fee2e2',
    color: '#991b1b',
    border: '#fecaca',
  },
  overtime: {
    label: 'Tăng ca (OT)',
    shortLabel: 'Tăng ca',
    bg: '#fef3c7',
    color: '#92400e',
    border: '#fde68a',
  },
};

export const CYCLE_CODES = ['X', 'X/2', 'CT', 'P', 'KL', 'KP', '—'];

export const INITIAL_SAMPLE_TIMESHEET: SampleTimesheetRow[] = [
  { empId: 'NV-KD', name: 'Nguyễn Minh Anh', deptLabel: 'Kinh doanh', days: ['X', 'X', 'CT', 'X', 'X', 'X/2', 'X', 'X', 'P', 'X'] },
  { empId: 'NV-CNC', name: 'Trần Văn Hùng', deptLabel: 'Tổ CNC', days: ['X', 'X', 'X', 'X', 'X', 'X', 'X', 'X/2', 'X', 'X'] },
  { empId: 'NV-SON', name: 'Lê Hoàng Sơn', deptLabel: 'Tổ Sơn PU', days: ['X', 'X', 'X', 'KL', 'X', 'X', 'KP', 'X', 'X', 'X'] },
  { empId: 'NV-CT', name: 'Phạm Quốc Huy', deptLabel: 'Công trình', days: ['CT', 'CT', 'CT', 'CT', 'X', 'X', 'CT', 'CT', 'X', 'P'] },
];

export const MOCK_ATT_TYPES: AttendanceTypeRecord[] = [
  { id: 'AT-01', code: 'X', name: 'Công đủ ngày làm việc', category: 'work', workdayFactor: 1.0, payRatePct: 100, deductAnnualLeave: false, keepDiligenceBonus: true, requireApproval: false, note: 'Ghi nhận tự động khi đủ công theo ca chuẩn.' },
  { id: 'AT-02', code: 'X/2', name: 'Công nửa ngày làm việc', category: 'work', workdayFactor: 0.5, payRatePct: 100, deductAnnualLeave: false, keepDiligenceBonus: true, requireApproval: false, note: 'Làm việc 1 buổi.' },
  { id: 'AT-03', code: 'CT', name: 'Công tác / Lắp đặt công trình', category: 'work', workdayFactor: 1.0, payRatePct: 100, deductAnnualLeave: false, keepDiligenceBonus: true, requireApproval: true, note: 'Cần đơn công tác / GPS.' },
  { id: 'AT-04', code: 'P', name: 'Nghỉ phép năm hưởng lương', category: 'paid_leave', workdayFactor: 1.0, payRatePct: 100, deductAnnualLeave: true, keepDiligenceBonus: true, requireApproval: true, note: 'Trừ quỹ phép năm.' },
  { id: 'AT-05', code: 'L', name: 'Nghỉ Lễ / Tết theo quy định', category: 'paid_leave', workdayFactor: 1.0, payRatePct: 100, deductAnnualLeave: false, keepDiligenceBonus: true, requireApproval: false, note: 'Tự động theo lịch Lễ/Tết.' },
  { id: 'AT-06', code: 'CH', name: 'Nghỉ chế độ Cưới / Tang', category: 'paid_leave', workdayFactor: 1.0, payRatePct: 100, deductAnnualLeave: false, keepDiligenceBonus: true, requireApproval: true, note: 'Nghỉ việc hiếu/hỉ, cần đơn.' },
  { id: 'AT-07', code: 'Ô', name: 'Nghỉ ốm đau hưởng BHXH', category: 'insurance', workdayFactor: 0.0, payRatePct: 0, deductAnnualLeave: false, keepDiligenceBonus: true, requireApproval: true, note: 'Cần giấy C65-HD.' },
  { id: 'AT-08', code: 'TS', name: 'Nghỉ thai sản hưởng BHXH', category: 'insurance', workdayFactor: 0.0, payRatePct: 0, deductAnnualLeave: false, keepDiligenceBonus: true, requireApproval: true, note: 'Hồ sơ thai sản.' },
  { id: 'AT-09', code: 'KL', name: 'Nghỉ việc riêng không lương', category: 'unpaid', workdayFactor: 0.0, payRatePct: 0, deductAnnualLeave: false, keepDiligenceBonus: true, requireApproval: true, note: 'Giữ chuyên cần nếu có đơn.' },
  { id: 'AT-10', code: 'KP', name: 'Nghỉ không phép', category: 'unpaid', workdayFactor: 0.0, payRatePct: 0, deductAnnualLeave: false, keepDiligenceBonus: false, requireApproval: false, note: 'Mất thưởng chuyên cần.' },
  { id: 'AT-11', code: 'OT-150', name: 'Tăng ca ngày thường (150%)', category: 'overtime', workdayFactor: 0.0, payRatePct: 150, deductAnnualLeave: false, keepDiligenceBonus: true, requireApproval: true, note: 'Cần Lệnh tăng ca duyệt.' },
  { id: 'AT-12', code: 'OT-200', name: 'Tăng ca Chủ nhật (200%)', category: 'overtime', workdayFactor: 0.0, payRatePct: 200, deductAnnualLeave: false, keepDiligenceBonus: true, requireApproval: true, note: 'Cần Lệnh tăng ca duyệt.' },
  { id: 'AT-13', code: 'OT-300', name: 'Tăng ca ngày Lễ / Tết (300%)', category: 'overtime', workdayFactor: 0.0, payRatePct: 300, deductAnnualLeave: false, keepDiligenceBonus: true, requireApproval: true, note: 'Cần Lệnh tăng ca duyệt.' },
];

export const AttendanceTypeApiService = {
  list(specData: HrSpecData): AttendanceTypeRecord[] {
    if (USE_MOCK_DATA || !specData.attendanceTypes || specData.attendanceTypes.length === 0) {
      return MOCK_ATT_TYPES;
    }
    return specData.attendanceTypes.map((t) => ({
      id: t.at_id,
      code: t.code,
      name: t.name,
      category: (['work', 'paid_leave', 'insurance', 'unpaid', 'overtime'].includes(t.category)
        ? t.category
        : 'work') as AttTypeCategory,
      workdayFactor: Number(t.workday_factor ?? 1.0),
      payRatePct: Number(t.pay_rate_pct ?? 100),
      deductAnnualLeave: Boolean(t.deduct_annual_leave),
      keepDiligenceBonus: Boolean(t.keep_diligence_bonus),
      requireApproval: Boolean(t.require_approval),
      note: t.note || '',
    }));
  },

  async create(payload: Omit<AttendanceTypeRecord, 'id'>, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction({ action: 'CREATE_ATT_TYPE', ...payload }, `Đã thêm ký hiệu ${payload.code} (${payload.name}).`);
  },

  async update(atId: string, patch: Partial<Omit<AttendanceTypeRecord, 'id'>>, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction({ action: 'UPDATE_ATT_TYPE', atId, ...patch }, `Đã cập nhật ký hiệu ${atId}.`);
  },

  async remove(atId: string, code: string, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction({ action: 'DELETE_ATT_TYPE', atId }, `Đã xóa ký hiệu ${code}.`);
  },
};

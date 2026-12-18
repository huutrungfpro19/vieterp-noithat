import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';
import type { PositionTrack } from './positionApiService';

export const USE_MOCK_DATA = false;

export const STANDARD_WORK_DAYS = 26;
export const EMP_INS_RATE = 0.105; // 10.5% NLĐ
export const CORP_INS_RATE = 0.215; // 21.5% Doanh nghiệp

export interface SalaryScaleRecord {
  id: string;
  code: string;
  track: PositionTrack;
  name: string;
  base1: number;
  stepPct: number;
  allowance: number;
  allowNote: string;
  insBase: number;
  kpiPct: number;
  positions: string[];
}

export function computeStepSalary(
  base1: number,
  stepPct: number,
  stepIdx: number,
  inflationFactor = 1,
): number {
  const val = base1 * inflationFactor * Math.pow(1 + stepPct / 100, stepIdx);
  return Math.round(val * 10) / 10;
}

export const MOCK_SALARY_SCALES: SalaryScaleRecord[] = [
  { id: 'G-01', code: 'M1', track: 'M', name: 'Ban Giám đốc & Điều hành cấp cao', base1: 40, stepPct: 12, allowance: 5, allowNote: 'Phụ cấp điện thoại, tiếp khách & xe công tác', insBase: 25, kpiPct: 35, positions: ['Giám đốc Điều hành', 'Giám đốc Sản xuất'] },
  { id: 'G-02', code: 'M2', track: 'M', name: 'Trưởng phòng / Quản đốc / Chỉ huy trưởng', base1: 20, stepPct: 10, allowance: 3, allowNote: 'Phụ cấp quản lý, điện thoại & xăng xe', insBase: 12, kpiPct: 30, positions: ['Trưởng phòng Kinh doanh', 'Trưởng phòng Thiết kế', 'Quản đốc Xưởng', 'Chỉ huy trưởng Công trình'] },
  { id: 'G-03', code: 'P3', track: 'P', name: 'Kiến trúc sư 3D & Chuyên viên cao cấp', base1: 14, stepPct: 10, allowance: 1.5, allowNote: 'Phụ cấp ăn trưa & gửi xe văn phòng', insBase: 8, kpiPct: 25, positions: ['Kiến trúc sư 3D / BOQ'] },
  { id: 'G-04', code: 'P4', track: 'P', name: 'Chuyên viên Kế toán / HR / Sales Admin', base1: 9.5, stepPct: 9, allowance: 1.2, allowNote: 'Phụ cấp ăn trưa & chuyên cần văn phòng', insBase: 6, kpiPct: 20, positions: ['Chuyên viên Kế toán / HR', 'Sales Admin Dự án'] },
  { id: 'G-05', code: 'T3', track: 'T', name: 'Tổ trưởng Xưởng & Giám sát Công trình', base1: 14.5, stepPct: 10, allowance: 2.2, allowNote: 'Phụ cấp trách nhiệm tổ, công trình & điện thoại', insBase: 7.5, kpiPct: 25, positions: ['Tổ trưởng Tổ CNC', 'Tổ trưởng Tổ Sơn PU', 'Giám sát Công trình'] },
  { id: 'G-06', code: 'T4', track: 'T', name: 'Thợ chính CNC / Mộc / KTV Shopdrawing', base1: 10.5, stepPct: 9, allowance: 1.8, allowNote: 'Phụ cấp ăn trưa, độc hại xưởng & bảo hộ lao động', insBase: 5.5, kpiPct: 15, positions: ['Thợ mộc CNC / Sơn PU', 'Thợ Mộc & Lắp ráp Bậc 2', 'Kỹ thuật viên Shopdrawing'] },
  { id: 'G-07', code: 'T5', track: 'T', name: 'Thợ phụ Xưởng / Đóng gói & Kho vận', base1: 7.5, stepPct: 8, allowance: 1.2, allowNote: 'Phụ cấp ăn trưa & chuyên cần xưởng', insBase: 5, kpiPct: 10, positions: ['Thợ phụ Xưởng / Đóng gói'] },
];

export const salaryScaleApiService = {
  list(specData: HrSpecData): SalaryScaleRecord[] {
    if (USE_MOCK_DATA || !specData.salaryScales || specData.salaryScales.length === 0) {
      return MOCK_SALARY_SCALES;
    }
    return specData.salaryScales.map((s) => ({
      id: s.scale_id,
      code: s.code,
      track: (s.track === 'M' || s.track === 'P' || s.track === 'T' ? s.track : 'P') as PositionTrack,
      name: s.name,
      base1: Number(s.base1),
      stepPct: Number(s.step_pct),
      allowance: Number(s.allowance),
      allowNote: s.allow_note || '',
      insBase: Number(s.ins_base),
      kpiPct: Number(s.kpi_pct),
      positions: Array.isArray(s.positions) ? s.positions : [],
    }));
  },

  async create(
    payload: Omit<SalaryScaleRecord, 'id'>,
    onSuiteAction: SuiteActionFn,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'CREATE_SALARY_SCALE',
        ...payload,
      },
      `Đã thêm ngạch lương ${payload.code} (${payload.name}).`,
    );
  },

  async update(
    scaleId: string,
    patch: Partial<Omit<SalaryScaleRecord, 'id'>>,
    onSuiteAction: SuiteActionFn,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'UPDATE_SALARY_SCALE',
        scaleId,
        ...patch,
      },
      `Đã cập nhật ngạch lương ${scaleId}.`,
    );
  },

  async destroy(scaleId: string, code: string, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction(
      {
        action: 'DELETE_SALARY_SCALE',
        scaleId,
      },
      `Đã xóa ngạch lương ${code}.`,
    );
  },
};

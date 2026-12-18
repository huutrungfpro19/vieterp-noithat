import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type IncomeCategory = 'base' | 'allowance' | 'overtime' | 'bonus';
export type IncomeCalcMethod = 'prorated' | 'fixed_month' | 'per_hour' | 'kpi_piece';
export type IncomeTaxRule = 'taxable' | 'exempt' | 'partial_ot';

export interface IncomeTypeRecord {
  id: string;
  code: string;
  name: string;
  category: IncomeCategory;
  calcMethod: IncomeCalcMethod;
  refValue: string;
  isBhxh: boolean;
  taxRule: IncomeTaxRule;
  note: string;
}

export interface IncomeCategoryMeta {
  key: IncomeCategory;
  label: string;
  shortLabel: string;
  bg: string;
  text: string;
  border: string;
  dot: string;
}

export const INCOME_CATEGORY_META: Record<IncomeCategory, IncomeCategoryMeta> = {
  base: {
    key: 'base',
    label: 'Lương chính & Khoán',
    shortLabel: 'Lương chính',
    bg: '#EFF6FF',
    text: '#1D4ED8',
    border: '#BFDBFE',
    dot: '#2563EB',
  },
  allowance: {
    key: 'allowance',
    label: 'Phụ cấp',
    shortLabel: 'Phụ cấp',
    bg: '#ECFDF5',
    text: '#047857',
    border: '#A7F3D0',
    dot: '#10B981',
  },
  overtime: {
    key: 'overtime',
    label: 'Tăng ca OT',
    shortLabel: 'Tăng ca',
    bg: '#FFFBEB',
    text: '#B45309',
    border: '#FDE68A',
    dot: '#F59E0B',
  },
  bonus: {
    key: 'bonus',
    label: 'Thưởng & Hoa hồng',
    shortLabel: 'Thưởng / HH',
    bg: '#F5F3FF',
    text: '#6D28D9',
    border: '#DDD6FE',
    dot: '#8B5CF6',
  },
};

export const INCOME_CALC_METHOD_META: Record<IncomeCalcMethod, { label: string; shortLabel: string }> = {
  prorated: { label: 'Theo ngày công thực tế', shortLabel: 'Theo công' },
  fixed_month: { label: 'Cố định tháng', shortLabel: 'Cố định tháng' },
  per_hour: { label: 'Theo giờ OT', shortLabel: 'Theo giờ OT' },
  kpi_piece: { label: 'Khoán SL / KPI', shortLabel: 'Khoán SL / KPI' },
};

export const INCOME_TAX_RULE_META: Record<
  IncomeTaxRule,
  { label: string; bg: string; text: string; border: string }
> = {
  taxable: {
    label: 'Chịu thuế 100%',
    bg: '#FEF2F2',
    text: '#B91C1C',
    border: '#FECACA',
  },
  exempt: {
    label: 'Miễn thuế TNCN',
    bg: '#ECFDF5',
    text: '#047857',
    border: '#A7F3D0',
  },
  partial_ot: {
    label: 'Miễn phần chênh OT',
    bg: '#FFFBEB',
    text: '#B45309',
    border: '#FDE68A',
  },
};

export const MOCK_INCOME_TYPES: IncomeTypeRecord[] = [
  {
    id: 'IN-01',
    code: 'LCB',
    name: 'Lương cơ bản theo công',
    category: 'base',
    calcMethod: 'prorated',
    refValue: 'Theo bậc lương / 26 công',
    isBhxh: true,
    taxRule: 'taxable',
    note: 'Hưởng theo ngày công thực tế (workdays / 26). Làm nền đóng BHXH, BHYT, BHTN và chịu thuế TNCN 100%.',
  },
  {
    id: 'IN-02',
    code: 'LSP',
    name: 'Lương sản phẩm / Khoán tổ',
    category: 'base',
    calcMethod: 'kpi_piece',
    refValue: 'Đơn giá m² / sản phẩm',
    isBhxh: false,
    taxRule: 'taxable',
    note: 'Áp dụng cho tổ Mộc, CNC, Sơn PU theo sản lượng nghiệm thu hoàn thành tại xưởng.',
  },
  {
    id: 'IN-03',
    code: 'LNS',
    name: 'Lương năng suất / KPI tháng',
    category: 'base',
    calcMethod: 'kpi_piece',
    refValue: '15% – 30% lương bậc',
    isBhxh: false,
    taxRule: 'taxable',
    note: 'Đánh giá theo tỷ lệ hoàn thành KPI tháng của khối Văn phòng, Thiết kế và Quản lý.',
  },
  {
    id: 'IN-04',
    code: 'PC-AN',
    name: 'Phụ cấp tiền ăn ca',
    category: 'allowance',
    calcMethod: 'prorated',
    refValue: '35.000 đ/ca',
    isBhxh: false,
    taxRule: 'exempt',
    note: 'Tính theo số ngày công đi làm thực tế (workdays * 35.000 đ). Miễn thuế TNCN theo mức quy định.',
  },
  {
    id: 'IN-05',
    code: 'PC-XE',
    name: 'Phụ cấp xăng xe đi lại',
    category: 'allowance',
    calcMethod: 'fixed_month',
    refValue: '500.000 đ/tháng',
    isBhxh: false,
    taxRule: 'taxable',
    note: 'Khoán cố định hàng tháng cho nhân sự Kinh doanh, Giám sát và giao nhận thường xuyên di chuyển.',
  },
  {
    id: 'IN-06',
    code: 'PC-DT',
    name: 'Phụ cấp điện thoại công việc',
    category: 'allowance',
    calcMethod: 'fixed_month',
    refValue: '300.000 đ/tháng',
    isBhxh: false,
    taxRule: 'exempt',
    note: 'Khoán cước liên lạc phục vụ công việc theo quy chế tài chính nội bộ; miễn thuế TNCN trong hạn mức.',
  },
  {
    id: 'IN-07',
    code: 'PC-CV',
    name: 'Phụ cấp chức vụ / Trách nhiệm',
    category: 'allowance',
    calcMethod: 'fixed_month',
    refValue: '1.000.000 – 4.000.000 đ',
    isBhxh: true,
    taxRule: 'taxable',
    note: 'Áp dụng cho cấp Trưởng phòng, Quản đốc, Tổ trưởng, Chỉ huy trưởng; tính vào nền lương đóng BHXH.',
  },
  {
    id: 'IN-08',
    code: 'PC-TN',
    name: 'Phụ cấp tay nghề / Độc hại xưởng',
    category: 'allowance',
    calcMethod: 'prorated',
    refValue: '500.000 – 1.800.000 đ',
    isBhxh: false,
    taxRule: 'taxable',
    note: 'Căn cứ bậc tay nghề xưởng (B4–B6) hoặc phụ cấp môi trường sơn PU, chà nhám theo ngày công.',
  },
  {
    id: 'IN-09',
    code: 'PC-CT',
    name: 'Phụ cấp công trình / Lưu trú GPS',
    category: 'allowance',
    calcMethod: 'prorated',
    refValue: '50.000 – 150.000 đ/ngày',
    isBhxh: false,
    taxRule: 'exempt',
    note: 'Chi trả theo số ngày check-in GPS lắp đặt ngoại tỉnh / công trình xa; miễn thuế TNCN theo chứng từ công tác.',
  },
  {
    id: 'IN-10',
    code: 'OT-150',
    name: 'Tăng ca ngày thường (150%)',
    category: 'overtime',
    calcMethod: 'per_hour',
    refValue: '150% đơn giá giờ',
    isBhxh: false,
    taxRule: 'partial_ot',
    note: 'Phần 100% đơn giá giờ chịu thuế TNCN; phần chênh +50% được miễn thuế TNCN theo Luật Thuế TNCN.',
  },
  {
    id: 'IN-11',
    code: 'OT-200',
    name: 'Tăng ca ngày nghỉ hàng tuần (200%)',
    category: 'overtime',
    calcMethod: 'per_hour',
    refValue: '200% đơn giá giờ',
    isBhxh: false,
    taxRule: 'partial_ot',
    note: 'Áp dụng khi có lệnh tăng ca Chủ nhật được duyệt. Phần 100% chịu thuế; phần chênh +100% miễn thuế TNCN.',
  },
  {
    id: 'IN-12',
    code: 'OT-300',
    name: 'Tăng ca ngày Lễ / Tết (300%)',
    category: 'overtime',
    calcMethod: 'per_hour',
    refValue: '300% đơn giá giờ',
    isBhxh: false,
    taxRule: 'partial_ot',
    note: 'Làm thêm giờ vào ngày Lễ/Tết. Phần 100% đơn giá chịu thuế; phần chênh +200% miễn thuế TNCN.',
  },
  {
    id: 'IN-13',
    code: 'TH-CC',
    name: 'Thưởng chuyên cần tháng',
    category: 'bonus',
    calcMethod: 'fixed_month',
    refValue: '500.000 đ/tháng',
    isBhxh: false,
    taxRule: 'taxable',
    note: 'Hưởng đủ 500.000 đ khi không có ngày nghỉ không phép (KP) trong tháng; phát sinh KP bị cắt 100%.',
  },
  {
    id: 'IN-14',
    code: 'TH-KD',
    name: 'Hoa hồng / Thưởng tiến độ dự án',
    category: 'bonus',
    calcMethod: 'kpi_piece',
    refValue: '1% – 3% doanh số / DA',
    isBhxh: false,
    taxRule: 'taxable',
    note: 'Chi trả theo biên bản nghiệm thu bàn giao công trình hoặc doanh số thu tiền thực tế.',
  },
];

export type PayslipProfileKey = 'office' | 'factory' | 'site';

export interface PayslipSampleProfile {
  key: PayslipProfileKey;
  label: string;
  roleTitle: string;
  baseSalary: number; // LCB chuẩn 26 công
  positionAllowance: number; // PC-CV (đóng BHXH)
  phoneAllowance: number; // PC-DT (miễn thuế)
  fuelAllowance: number; // PC-XE (chịu thuế)
  craftOrSiteAllowanceFull: number; // PC-TN hoặc PC-CT theo 26 công
  craftOrSiteCode: 'PC-TN' | 'PC-CT' | null;
  craftOrSiteName: string;
  kpiOrPieceFull: number; // LNS hoặc LSP
  kpiOrPieceCode: 'LNS' | 'LSP';
  kpiOrPieceName: string;
  diligenceBonus: number; // TH-CC
}

export const PAYSLIP_PROFILES: Record<PayslipProfileKey, PayslipSampleProfile> = {
  office: {
    key: 'office',
    label: 'Văn phòng (Kế toán / KTS / Sales)',
    roleTitle: 'Chuyên viên / KTS Thiết kế',
    baseSalary: 12000000,
    positionAllowance: 1500000,
    phoneAllowance: 300000,
    fuelAllowance: 500000,
    craftOrSiteAllowanceFull: 0,
    craftOrSiteCode: null,
    craftOrSiteName: '',
    kpiOrPieceFull: 2500000,
    kpiOrPieceCode: 'LNS',
    kpiOrPieceName: 'Lương năng suất / KPI tháng',
    diligenceBonus: 500000,
  },
  factory: {
    key: 'factory',
    label: 'Thợ Mộc / CNC Xưởng',
    roleTitle: 'Thợ chính CNC / Mộc Xưởng 1',
    baseSalary: 10400000,
    positionAllowance: 800000,
    phoneAllowance: 200000,
    fuelAllowance: 0,
    craftOrSiteAllowanceFull: 1200000,
    craftOrSiteCode: 'PC-TN',
    craftOrSiteName: 'Phụ cấp tay nghề / Độc hại xưởng',
    kpiOrPieceFull: 2200000,
    kpiOrPieceCode: 'LSP',
    kpiOrPieceName: 'Lương sản phẩm / Khoán tổ',
    diligenceBonus: 500000,
  },
  site: {
    key: 'site',
    label: 'Kỹ sư Giám sát Công trình',
    roleTitle: 'Kỹ sư Giám sát / Chỉ huy công trình',
    baseSalary: 13000000,
    positionAllowance: 2000000,
    phoneAllowance: 300000,
    fuelAllowance: 500000,
    craftOrSiteAllowanceFull: 1800000,
    craftOrSiteCode: 'PC-CT',
    craftOrSiteName: 'Phụ cấp công trình / Lưu trú GPS',
    kpiOrPieceFull: 2000000,
    kpiOrPieceCode: 'LNS',
    kpiOrPieceName: 'Lương năng suất / Tiến độ DA',
    diligenceBonus: 500000,
  },
};

export interface PayslipLineItem {
  code: string;
  name: string;
  category: IncomeCategory;
  amount: number;
  bhxhPart: number;
  taxablePart: number;
  exemptPart: number;
  note: string;
}

export interface PayslipSimulationResult {
  profile: PayslipSampleProfile;
  workdays: number;
  otHours150: number;
  hasKp: boolean;
  hourlyRate: number;
  grossIncome: number;
  bhxhBase: number;
  taxableIncome: number;
  exemptIncome: number;
  lines: PayslipLineItem[];
}

export function simulatePayslipStructure(
  profileKey: PayslipProfileKey,
  workdaysInput: number,
  otHours150Input: number,
  hasKp: boolean,
): PayslipSimulationResult {
  const profile = PAYSLIP_PROFILES[profileKey];
  const workdays = Math.max(0, Math.min(31, Number(workdaysInput) || 0));
  const otHours150 = Math.max(0, Math.min(120, Number(otHours150Input) || 0));
  const ratio = workdays / 26;

  const lcbAmount = Math.round(profile.baseSalary * ratio);
  const mealAmount = Math.round(workdays * 35000);
  const hourlyRate = Math.round(profile.baseSalary / 26 / 8);
  const otTotal = Math.round(otHours150 * hourlyRate * 1.5);
  const otTaxable = Math.round(otHours150 * hourlyRate * 1.0);
  const otExempt = Math.max(0, otTotal - otTaxable);
  const diligenceAmount = hasKp ? 0 : profile.diligenceBonus;
  const kpiOrPieceAmount = Math.round(profile.kpiOrPieceFull * Math.min(1, ratio));

  const lines: PayslipLineItem[] = [
    {
      code: 'LCB',
      name: 'Lương cơ bản theo công',
      category: 'base',
      amount: lcbAmount,
      bhxhPart: profile.baseSalary,
      taxablePart: lcbAmount,
      exemptPart: 0,
      note: `${workdays}/26 công chuẩn`,
    },
    {
      code: profile.kpiOrPieceCode,
      name: profile.kpiOrPieceName,
      category: 'base',
      amount: kpiOrPieceAmount,
      bhxhPart: 0,
      taxablePart: kpiOrPieceAmount,
      exemptPart: 0,
      note: 'Theo công / sản lượng nghiệm thu',
    },
    {
      code: 'PC-CV',
      name: 'Phụ cấp chức vụ / Trách nhiệm',
      category: 'allowance',
      amount: profile.positionAllowance,
      bhxhPart: profile.positionAllowance,
      taxablePart: profile.positionAllowance,
      exemptPart: 0,
      note: 'Cố định tháng • Đóng BHXH',
    },
    {
      code: 'PC-AN',
      name: 'Phụ cấp tiền ăn ca',
      category: 'allowance',
      amount: mealAmount,
      bhxhPart: 0,
      taxablePart: 0,
      exemptPart: mealAmount,
      note: `${workdays} công × 35.000 đ`,
    },
    {
      code: 'PC-DT',
      name: 'Phụ cấp điện thoại công việc',
      category: 'allowance',
      amount: profile.phoneAllowance,
      bhxhPart: 0,
      taxablePart: 0,
      exemptPart: profile.phoneAllowance,
      note: 'Miễn thuế TNCN trong hạn mức',
    },
  ];

  if (profile.fuelAllowance > 0) {
    lines.push({
      code: 'PC-XE',
      name: 'Phụ cấp xăng xe đi lại',
      category: 'allowance',
      amount: profile.fuelAllowance,
      bhxhPart: 0,
      taxablePart: profile.fuelAllowance,
      exemptPart: 0,
      note: 'Cố định tháng • Chịu thuế TNCN',
    });
  }

  if (profile.craftOrSiteCode && profile.craftOrSiteAllowanceFull > 0) {
    const amount = Math.round(profile.craftOrSiteAllowanceFull * ratio);
    const isExempt = profile.craftOrSiteCode === 'PC-CT';
    lines.push({
      code: profile.craftOrSiteCode,
      name: profile.craftOrSiteName,
      category: 'allowance',
      amount,
      bhxhPart: 0,
      taxablePart: isExempt ? 0 : amount,
      exemptPart: isExempt ? amount : 0,
      note: isExempt ? `${workdays}/26 công • Miễn thuế CT` : `${workdays}/26 công • Chịu thuế`,
    });
  }

  if (otHours150 > 0) {
    lines.push({
      code: 'OT-150',
      name: 'Tăng ca ngày thường (150%)',
      category: 'overtime',
      amount: otTotal,
      bhxhPart: 0,
      taxablePart: otTaxable,
      exemptPart: otExempt,
      note: `${otHours150}h × ${hourlyRate.toLocaleString('vi-VN')} đ × 150% (miễn +50%)`,
    });
  }

  lines.push({
    code: 'TH-CC',
    name: 'Thưởng chuyên cần tháng',
    category: 'bonus',
    amount: diligenceAmount,
    bhxhPart: 0,
    taxablePart: diligenceAmount,
    exemptPart: 0,
    note: hasKp ? 'Bị cắt 100% do có ngày nghỉ KP' : 'Đạt chuyên cần tháng',
  });

  const grossIncome = lines.reduce((sum, l) => sum + l.amount, 0);
  const bhxhBase = lines.reduce((sum, l) => sum + l.bhxhPart, 0);
  const taxableIncome = lines.reduce((sum, l) => sum + l.taxablePart, 0);
  const exemptIncome = lines.reduce((sum, l) => sum + l.exemptPart, 0);

  return {
    profile,
    workdays,
    otHours150,
    hasKp,
    hourlyRate,
    grossIncome,
    bhxhBase,
    taxableIncome,
    exemptIncome,
    lines,
  };
}

export class IncomeTypeApiService {
  private suiteAction?: SuiteActionFn;
  private specData?: HrSpecData;

  constructor(opts?: { suiteAction?: SuiteActionFn; specData?: HrSpecData }) {
    this.suiteAction = opts?.suiteAction;
    this.specData = opts?.specData;
  }

  async list(): Promise<IncomeTypeRecord[]> {
    if (USE_MOCK_DATA) {
      return [...MOCK_INCOME_TYPES];
    }
    const rows = this.specData?.incomeTypes || [];
    if (rows.length > 0) {
      return rows.map((r) => ({
        id: r.in_id,
        code: r.code,
        name: r.name,
        category: (r.category as IncomeCategory) || 'allowance',
        calcMethod: (r.calc_method as IncomeCalcMethod) || 'fixed_month',
        refValue: r.ref_value || '',
        isBhxh: Boolean(r.is_bhxh),
        taxRule: (r.tax_rule as IncomeTaxRule) || 'taxable',
        note: r.note || '',
      }));
    }
    return [...MOCK_INCOME_TYPES];
  }

  async create(payload: Omit<IncomeTypeRecord, 'id'>): Promise<void> {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      {
        action: 'CREATE_INCOME_TYPE',
        code: payload.code,
        name: payload.name,
        category: payload.category,
        calcMethod: payload.calcMethod,
        refValue: payload.refValue,
        isBhxh: payload.isBhxh,
        taxRule: payload.taxRule,
        note: payload.note,
      },
      `Đã thêm khoản thu nhập ${payload.code}`,
    );
  }

  async update(id: string, payload: Partial<Omit<IncomeTypeRecord, 'id'>>): Promise<void> {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      {
        action: 'UPDATE_INCOME_TYPE',
        inId: id,
        ...payload,
      },
      `Đã cập nhật khoản thu nhập ${payload.code || id}`,
    );
  }

  async remove(id: string, label?: string): Promise<void> {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      {
        action: 'DELETE_INCOME_TYPE',
        inId: id,
      },
      `Đã xóa khoản thu nhập ${label || id}`,
    );
  }
}

import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type ContractGroup = 'labor' | 'probation' | 'outsourced';
export type TaxRule = 'Biểu lũy tiến' | 'Khấu trừ 10% vãng lai' | 'Miễn / Cam kết 08';

export interface ContractTypeRecord {
  id: string;
  code: string;
  name: string;
  group: ContractGroup;
  duration: string;
  remindDays: number;
  salaryPct: number;
  hasBhxh: boolean;
  taxRule: TaxRule;
  annualLeave: boolean;
  maxRenew: number;
  nextType: string;
  docs: string[];
  note: string;
  activeCount: number;
}

export interface ExpiringContractItem {
  contractId: string;
  empId: string;
  empName: string;
  deptName: string;
  contractTypeCode: string;
  contractTypeLabel: string;
  endDate: string;
  daysLeft: number;
  suggestedAction: string;
  nextContractType: string;
  mode: 'RENEW' | 'LIQUIDATE';
}

export const CONTRACT_GROUP_META: Record<
  ContractGroup,
  { label: string; shortLabel: string; color: string; bg: string; badgeText: string }
> = {
  labor: {
    label: 'HĐLĐ Chính thức (có BHXH)',
    shortLabel: 'HĐLĐ Chính thức',
    color: '#059669',
    bg: '#d1fae5',
    badgeText: '#065f46',
  },
  probation: {
    label: 'Thử việc / Học việc',
    shortLabel: 'Thử việc',
    color: '#d97706',
    bg: '#fef3c7',
    badgeText: '#92400e',
  },
  outsourced: {
    label: 'Khoán công trình / CTV',
    shortLabel: 'Khoán / CTV',
    color: '#7c3aed',
    bg: '#ede9fe',
    badgeText: '#5b21b6',
  },
};

export const TAX_RULES: TaxRule[] = [
  'Biểu lũy tiến',
  'Khấu trừ 10% vãng lai',
  'Miễn / Cam kết 08',
];

export const MOCK_CONTRACT_TYPES: ContractTypeRecord[] = [
  { id: 'CT-01', code: 'TV-60', name: 'Hợp đồng Thử việc 60 ngày', group: 'probation', duration: '60 ngày', remindDays: 10, salaryPct: 85, hasBhxh: false, taxRule: 'Biểu lũy tiến', annualLeave: false, maxRenew: 1, nextType: 'HDLD-12M', docs: ['CCCD gắn chip (photo)', 'Bằng cấp / Chứng chỉ', 'Phiếu đánh giá sau thử việc'], note: 'Áp dụng cho vị trí trình độ Cao đẳng / Đại học trở lên.', activeCount: 1 },
  { id: 'CT-02', code: 'TV-30', name: 'Hợp đồng Thử việc 30 ngày', group: 'probation', duration: '30 ngày', remindDays: 7, salaryPct: 85, hasBhxh: false, taxRule: 'Biểu lũy tiến', annualLeave: false, maxRenew: 1, nextType: 'HDLD-12M', docs: ['CCCD gắn chip', 'Giấy khám sức khỏe'], note: 'Áp dụng cho thợ mộc, thợ CNC, thợ sơn PU, kho vận.', activeCount: 0 },
  { id: 'CT-03', code: 'HDLD-12M', name: 'HĐLĐ Xác định thời hạn 12 tháng', group: 'labor', duration: '12 tháng', remindDays: 30, salaryPct: 100, hasBhxh: true, taxRule: 'Biểu lũy tiến', annualLeave: true, maxRenew: 2, nextType: 'HDLD-KXD', docs: ['Hồ sơ nhân sự gốc', 'Sổ BHXH', 'MST TNCN'], note: 'Tối đa 2 lần liên tiếp theo Bộ luật Lao động.', activeCount: 2 },
  { id: 'CT-04', code: 'HDLD-KXD', name: 'HĐLĐ Không xác định thời hạn', group: 'labor', duration: 'Vô thời hạn', remindDays: 0, salaryPct: 100, hasBhxh: true, taxRule: 'Biểu lũy tiến', annualLeave: true, maxRenew: 0, nextType: '', docs: ['Phụ lục điều chỉnh lương', 'Quyết định bổ nhiệm'], note: 'Áp dụng cho nhân sự nòng cốt hoặc sau 2 lần HĐ XĐTH.', activeCount: 3 },
  { id: 'CT-05', code: 'KHOAN-TC', name: 'Hợp đồng Khoán công trình / Tổ đội', group: 'outsourced', duration: 'Theo công trình', remindDays: 10, salaryPct: 100, hasBhxh: false, taxRule: 'Khấu trừ 10% vãng lai', annualLeave: false, maxRenew: 0, nextType: '', docs: ['CCCD đại diện tổ đội', 'Dự toán khoán', 'Biên bản nghiệm thu'], note: 'Khấu trừ 10% TNCN vãng lai nếu >= 2tr/lần.', activeCount: 0 },
  { id: 'CT-06', code: 'CTV-TK', name: 'Hợp đồng Cộng tác viên Thiết kế 3D', group: 'outsourced', duration: 'Theo dự án / 6T', remindDays: 15, salaryPct: 100, hasBhxh: false, taxRule: 'Miễn / Cam kết 08', annualLeave: false, maxRenew: 2, nextType: 'HDLD-12M', docs: ['CCCD', 'Cam kết 08/CK-TNCN', 'NDA bảo mật bản vẽ'], note: 'Thanh toán theo mốc duyệt bản vẽ 3D / Shopdrawing.', activeCount: 0 },
];

function mapLegacyContractTypeToCode(legacyType: string): string {
  const t = (legacyType || '').toUpperCase();
  if (t === 'VO_THOI_HAN' || t === 'HDLD-KXD') return 'HDLD-KXD';
  if (t === 'XAC_DINH_THOI_HAN' || t === 'HDLD-12M') return 'HDLD-12M';
  if (t === 'THU_VIEC' || t === 'TV-60') return 'TV-60';
  if (t === 'TV-30') return 'TV-30';
  if (t.includes('KHOAN')) return 'KHOAN-TC';
  if (t.includes('CTV')) return 'CTV-TK';
  return t;
}

export function mapContractTypesWithCounts(specData: HrSpecData): ContractTypeRecord[] {
  if (USE_MOCK_DATA || !specData.contractTypes || specData.contractTypes.length === 0) {
    return MOCK_CONTRACT_TYPES;
  }

  const activeContracts = specData.contracts.filter((c) => (c.contract_status || '').toUpperCase() === 'ACTIVE');
  const countsByCode = new Map<string, number>();
  for (const c of activeContracts) {
    const code = mapLegacyContractTypeToCode(c.contract_type);
    countsByCode.set(code, (countsByCode.get(code) ?? 0) + 1);
  }

  return specData.contractTypes.map((ct) => {
    const group: ContractGroup =
      ct.ct_group === 'probation' || ct.ct_group === 'outsourced' || ct.ct_group === 'labor'
        ? ct.ct_group
        : 'labor';
    const taxRule: TaxRule = TAX_RULES.includes(ct.tax_rule as TaxRule)
      ? (ct.tax_rule as TaxRule)
      : 'Biểu lũy tiến';
    return {
      id: ct.ct_id,
      code: ct.code,
      name: ct.name,
      group,
      duration: ct.duration,
      remindDays: Number(ct.remind_days ?? 30),
      salaryPct: Number(ct.salary_pct ?? 100),
      hasBhxh: Boolean(ct.has_bhxh),
      taxRule,
      annualLeave: Boolean(ct.annual_leave),
      maxRenew: Number(ct.max_renew ?? 2),
      nextType: ct.next_type || '',
      docs: Array.isArray(ct.docs) ? ct.docs : [],
      note: ct.note || '',
      activeCount: countsByCode.get(ct.code) ?? 0,
    };
  });
}

export function listExpiringContracts(specData: HrSpecData): ExpiringContractItem[] {
  const empById = new Map(specData.employees.map((e) => [e.emp_id, e]));
  const deptById = new Map(specData.departments.map((d) => [d.dept_id, d]));
  const now = new Date();

  return specData.contracts
    .filter((c) => (c.contract_status || '').toUpperCase() === 'ACTIVE' && Boolean(c.end_date))
    .map((c) => {
      const emp = empById.get(c.emp_id);
      const dept = emp ? deptById.get(emp.dept_id) : undefined;
      const end = new Date(c.end_date!);
      const daysLeft = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      const code = mapLegacyContractTypeToCode(c.contract_type);

      let suggestedAction = 'Ký HĐLĐ 12 tháng';
      let nextContractType = 'XAC_DINH_THOI_HAN';
      let mode: 'RENEW' | 'LIQUIDATE' = 'RENEW';

      if (code === 'HDLD-12M') {
        suggestedAction = 'Chuyển HĐ Không xác định';
        nextContractType = 'VO_THOI_HAN';
      } else if (code === 'KHOAN-TC' || code === 'CTV-TK') {
        suggestedAction = 'Nghiệm thu & Thanh lý';
        mode = 'LIQUIDATE';
      }

      return {
        contractId: c.contract_id,
        empId: c.emp_id,
        empName: emp?.full_name ?? c.emp_id,
        deptName: dept?.dept_name ?? '—',
        contractTypeCode: code,
        contractTypeLabel:
          code === 'TV-60'
            ? 'Thử việc 60 ngày'
            : code === 'HDLD-12M'
              ? 'HĐLĐ Xác định 12 tháng'
              : code,
        endDate: c.end_date!,
        daysLeft,
        suggestedAction,
        nextContractType,
        mode,
      } satisfies ExpiringContractItem;
    })
    .filter((item) => item.daysLeft <= 45)
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

export const contractTypeApiService = {
  list(specData: HrSpecData): ContractTypeRecord[] {
    return mapContractTypesWithCounts(specData);
  },

  listRenewals(specData: HrSpecData): ExpiringContractItem[] {
    return listExpiringContracts(specData);
  },

  async create(
    payload: Omit<ContractTypeRecord, 'id' | 'activeCount'>,
    onSuiteAction: SuiteActionFn,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'CREATE_CONTRACT_TYPE',
        ...payload,
      },
      `Đã thêm loại hợp đồng ${payload.code} (${payload.name}).`,
    );
  },

  async update(
    ctId: string,
    patch: Partial<Omit<ContractTypeRecord, 'id' | 'activeCount'>>,
    onSuiteAction: SuiteActionFn,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'UPDATE_CONTRACT_TYPE',
        ctId,
        ...patch,
      },
      `Đã cập nhật quy tắc hợp đồng ${ctId}.`,
    );
  },

  async destroy(ctId: string, code: string, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction(
      {
        action: 'DELETE_CONTRACT_TYPE',
        ctId,
      },
      `Đã xóa loại hợp đồng ${code}.`,
    );
  },

  async renewContract(
    item: ExpiringContractItem,
    onSuiteAction: SuiteActionFn,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'RENEW_CONTRACT',
        contractId: item.contractId,
        nextContractType: item.nextContractType,
        mode: item.mode,
      },
      `Đã xử lý "${item.suggestedAction}" cho ${item.empName}.`,
    );
  },
};

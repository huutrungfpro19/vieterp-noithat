import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type LaborContractStatus = 'active' | 'expiring' | 'draft' | 'terminated';

export const CONTRACT_TYPE_OPTIONS = [
  'HĐ Thử việc 60 ngày',
  'HĐLĐ 12 tháng',
  'HĐLĐ 36 tháng',
  'HĐLĐ Không thời hạn',
  'HĐ Khoán công trình',
] as const;

export interface LaborContractRecord {
  id: string;
  contractNo: string;
  type: string;
  empCode: string;
  empName: string;
  dept: string;
  position: string;
  startDate: string;
  endDate: string;
  salary: number;
  bhxhSalary: number;
  status: LaborContractStatus;
  appendixes: string[];
  note: string;
}

export const CONTRACT_STATUS_META: Record<
  LaborContractStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  active: { label: 'Đang hiệu lực', bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  expiring: { label: 'Sắp hết hạn', bg: '#FFFBEB', text: '#B45309', border: '#FDE68A' },
  draft: { label: 'Chờ ký', bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  terminated: { label: 'Đã thanh lý', bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' },
};

export function daysUntilContractEnd(endDate: string): number | null {
  if (!endDate) return null;
  const end = new Date(endDate);
  if (Number.isNaN(end.getTime())) return null;
  const today = new Date('2026-12-10T00:00:00');
  return Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeContractStatus(rawStatus: string, endDate: string): LaborContractStatus {
  const u = (rawStatus || '').toUpperCase();
  if (u === 'DRAFT') return 'draft';
  if (u === 'TERMINATED' || u === 'EXPIRED' || u === 'INACTIVE') return 'terminated';
  const days = daysUntilContractEnd(endDate);
  if (days !== null && days <= 30) return 'expiring';
  return 'active';
}

export function mapTypeLabelToDbCode(typeLabel: string): string {
  if (typeLabel.includes('Thử việc')) return 'THU_VIEC';
  if (typeLabel.includes('Không thời hạn')) return 'VO_THOI_HAN';
  if (typeLabel.includes('Khoán')) return 'KHOAN';
  return 'XAC_DINH_THOI_HAN';
}

export const MOCK_LABOR_CONTRACTS: LaborContractRecord[] = [
  {
    id: 'HD-2024-001',
    contractNo: 'HĐ-2024/001',
    type: 'HĐLĐ Không thời hạn',
    empCode: 'NV001',
    empName: 'Nguyễn Minh Quân',
    dept: 'Ban Giám Đốc',
    position: 'Giám đốc Điều hành',
    startDate: '2024-01-10',
    endDate: '',
    salary: 25000000,
    bhxhSalary: 25000000,
    status: 'active',
    appendixes: ['PL-01: Điều chỉnh lương BGD 2025'],
    note: 'Hợp đồng không xác định thời hạn Ban Giám Đốc',
  },
  {
    id: 'HD-2024-002',
    contractNo: 'HĐ-2024/002',
    type: 'HĐLĐ Không thời hạn',
    empCode: 'NV002',
    empName: 'Đặng Quốc Bảo',
    dept: 'Phòng Nhân Sự',
    position: 'Trưởng phòng Nhân sự',
    startDate: '2024-03-01',
    endDate: '',
    salary: 18000000,
    bhxhSalary: 18000000,
    status: 'active',
    appendixes: ['PL-01: Phụ cấp trách nhiệm Nhân sự'],
    note: 'Hợp đồng không xác định thời hạn Trưởng phòng NS',
  },
  {
    id: 'HD-2025-003',
    contractNo: 'HĐ-2025/003',
    type: 'HĐLĐ 12 tháng',
    empCode: 'NV003',
    empName: 'Trần Thu Hà',
    dept: 'Phòng Thiết Kế',
    position: 'Trưởng phòng Thiết kế',
    startDate: '2025-01-02',
    endDate: '2026-12-28',
    salary: 16000000,
    bhxhSalary: 16000000,
    status: 'expiring',
    appendixes: ['PL-01: Thưởng KPI dự án Thiết kế'],
    note: 'Sắp hết hạn 28/12/2026, chuẩn bị tái ký 36 tháng',
  },
  {
    id: 'HD-2026-004',
    contractNo: 'HĐ-2026/004',
    type: 'HĐLĐ 12 tháng',
    empCode: 'NV004',
    empName: 'Lê Hoàng Nam',
    dept: 'Xưởng Sản Xuất',
    position: 'Quản đốc Xưởng',
    startDate: '2026-01-05',
    endDate: '2027-01-05',
    salary: 15000000,
    bhxhSalary: 15000000,
    status: 'expiring',
    appendixes: ['PL-01: Phụ cấp độc hại Xưởng 1'],
    note: 'Hợp đồng Quản đốc Xưởng sản xuất',
  },
  {
    id: 'HD-2024-005',
    contractNo: 'HĐ-2024/005',
    type: 'HĐLĐ Không thời hạn',
    empCode: 'NV005',
    empName: 'Vũ Đức Thịnh',
    dept: 'Phòng Kế Toán',
    position: 'Kế toán Tổng hợp',
    startDate: '2024-06-01',
    endDate: '',
    salary: 14000000,
    bhxhSalary: 14000000,
    status: 'active',
    appendixes: [],
    note: 'Hợp đồng Kế toán tổng hợp',
  },
  {
    id: 'HD-2026-006',
    contractNo: 'TV-2026/006',
    empCode: 'NV006',
    empName: 'Phạm Quốc Huy',
    dept: 'Đội Thi Công Công Trình',
    position: 'Giám sát Công trình',
    type: 'HĐ Thử việc 60 ngày',
    startDate: '2026-11-01',
    endDate: '2026-12-31',
    salary: 10000000,
    bhxhSalary: 0,
    status: 'expiring',
    appendixes: [],
    note: 'Thử việc Giám sát công trình, sắp hết hạn 31/12/2026',
  },
  {
    id: 'TV-2026-041',
    contractNo: 'TV-2026/041',
    type: 'HĐ Thử việc 60 ngày',
    empCode: 'NV007',
    empName: 'Nguyễn Thảo Vy',
    dept: 'Phòng Thiết Kế',
    position: 'Kiến trúc sư 3D',
    startDate: '2026-12-10',
    endDate: '2027-02-08',
    salary: 9500000,
    bhxhSalary: 0,
    status: 'draft',
    appendixes: [],
    note: 'Hợp đồng thử việc KTS 3D chờ ký nhận việc',
  },
];

export class LaborContractApiService {
  private suiteAction?: SuiteActionFn;
  private specData?: HrSpecData;

  constructor(opts?: { suiteAction?: SuiteActionFn; specData?: HrSpecData }) {
    this.suiteAction = opts?.suiteAction;
    this.specData = opts?.specData;
  }

  async list(): Promise<LaborContractRecord[]> {
    if (USE_MOCK_DATA) {
      return [...MOCK_LABOR_CONTRACTS];
    }
    const rows = this.specData?.contracts || [];
    if (rows.length === 0) return [...MOCK_LABOR_CONTRACTS];

    const emps = this.specData?.employees || [];
    const depts = this.specData?.departments || [];
    const positions = this.specData?.positions || [];

    return rows.map((c) => {
      const emp = emps.find((e) => e.emp_id === c.emp_id);
      const deptObj = depts.find((d) => d.dept_id === emp?.dept_id);
      const posObj = positions.find((p) => p.position_id === emp?.position_id);
      const endStr = c.end_date ? String(c.end_date).slice(0, 10) : '';
      const typeLabel =
        c.type_label ||
        (c.contract_type === 'VO_THOI_HAN'
          ? 'HĐLĐ Không thời hạn'
          : c.contract_type === 'THU_VIEC'
            ? 'HĐ Thử việc 60 ngày'
            : 'HĐLĐ 12 tháng');

      return {
        id: c.contract_id,
        contractNo: c.contract_no || c.contract_id,
        type: typeLabel,
        empCode: c.emp_id,
        empName: emp?.full_name || c.emp_id,
        dept: deptObj?.dept_name || emp?.dept_id || '—',
        position: posObj?.position_name || emp?.position_id || '—',
        startDate: c.start_date ? String(c.start_date).slice(0, 10) : '',
        endDate: endStr,
        salary: Number(c.base_salary ?? 0),
        bhxhSalary: Number(c.bhxh_salary ?? (typeLabel.includes('Thử việc') || typeLabel.includes('Khoán') ? 0 : c.base_salary ?? 0)),
        status: computeContractStatus(c.contract_status, endStr),
        appendixes: Array.isArray(c.appendixes) ? c.appendixes : [],
        note: c.note || '',
      };
    });
  }

  async create(payload: Omit<LaborContractRecord, 'id' | 'empName' | 'dept' | 'position' | 'status'> & { isDraft?: boolean }) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      {
        action: 'CREATE_CONTRACT',
        contractNo: payload.contractNo,
        empId: payload.empCode,
        contractType: mapTypeLabelToDbCode(payload.type),
        typeLabel: payload.type,
        startDate: payload.startDate,
        endDate: payload.endDate || null,
        baseSalary: payload.salary,
        bhxhSalary: payload.bhxhSalary,
        contractStatus: payload.isDraft ? 'DRAFT' : 'ACTIVE',
        appendixes: payload.appendixes,
        note: payload.note,
      },
      `Đã tạo hợp đồng ${payload.contractNo}`,
    );
  }

  async update(id: string, payload: Partial<LaborContractRecord> & { contractStatus?: string }) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      {
        action: 'UPDATE_CONTRACT',
        contractId: id,
        contractNo: payload.contractNo,
        empId: payload.empCode,
        typeLabel: payload.type,
        contractType: payload.type ? mapTypeLabelToDbCode(payload.type) : undefined,
        startDate: payload.startDate,
        endDate: payload.endDate,
        baseSalary: payload.salary,
        bhxhSalary: payload.bhxhSalary,
        contractStatus: payload.contractStatus,
        note: payload.note,
      },
      `Đã cập nhật hợp đồng ${payload.contractNo || id}`,
    );
  }

  async remove(id: string, label?: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'DELETE_CONTRACT', contractId: id }, `Đã xóa hợp đồng ${label || id}`);
  }

  async addAppendix(id: string, appendixText: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      { action: 'ADD_CONTRACT_APPENDIX', contractId: id, appendixText },
      `Đã thêm phụ lục hợp đồng`,
    );
  }

  async renewToOfficial(id: string, newType: string, newStartDate: string, newEndDate: string, bhxhSalary: number) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      {
        action: 'RENEW_CONTRACT_TO_OFFICIAL',
        contractId: id,
        newType,
        newStartDate,
        newEndDate,
        bhxhSalary,
      },
      `Đã ký / gia hạn ${newType}`,
    );
  }
}

import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type EmployeeGroup = 'office' | 'factory' | 'site';
export type EmployeeStatus = 'active' | 'probation' | 'inactive';

export interface EmployeeRecord {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string;
  cccd: string;
  joinDate: string;
  deptId: string;
  dept: string;
  group: EmployeeGroup;
  positionId: string;
  position: string;
  managerId: string;
  manager: string;
  shift: string;
  attCode: string;
  device: string;
  contractType: string;
  contractEnd: string;
  scale: string;
  baseSalary: number;
  qual: string;
  certNote: string;
  status: EmployeeStatus;
  // Extended personal / contact / bank / tax / education / expertise fields
  avatarUrl?: string;
  gender?: string;
  birthDate?: string;
  cccdIssueDate?: string;
  cccdIssuePlace?: string;
  permanentAddress?: string;
  currentAddress?: string;
  emergencyContact?: string;
  bankAccount?: string;
  bankName?: string;
  personalTaxCode?: string;
  educationLevel?: string;
  major?: string;
  schoolName?: string;
  graduationYear?: string;
  skills?: string;
}

export interface EmployeeAlertItem {
  employee: EmployeeRecord;
  reasons: {
    type: 'contract' | 'att_code' | 'cert';
    label: string;
    severity: 'high' | 'medium';
  }[];
}

export const EMPLOYEE_GROUP_META: Record<
  EmployeeGroup,
  { label: string; bg: string; text: string; border: string }
> = {
  office: { label: 'Văn phòng', bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  factory: { label: 'Xưởng SX', bg: '#FFFBEB', text: '#B45309', border: '#FDE68A' },
  site: { label: 'Công trình', bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
};

export const EMPLOYEE_STATUS_META: Record<
  EmployeeStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  active: { label: 'Đang làm việc', bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  probation: { label: 'Đang thử việc', bg: '#FFFBEB', text: '#B45309', border: '#FDE68A' },
  inactive: { label: 'Đã nghỉ việc', bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' },
};

export const MOCK_EMPLOYEES: EmployeeRecord[] = [
  {
    id: 'NV001',
    code: 'NV001',
    name: 'Nguyễn Minh Quân',
    phone: '0909111001',
    email: 'quan.nm@noithat-erp.vn',
    cccd: '079085001122',
    joinDate: '2020-03-01',
    deptId: 'DEPT_BGD',
    dept: 'Ban Giám Đốc',
    group: 'office',
    positionId: 'POS_GD',
    position: 'Giám đốc Điều hành',
    managerId: '',
    manager: '—',
    shift: 'CA-VP',
    attCode: '0001',
    device: 'MC-VP-01',
    contractType: 'HDLD-KXD',
    contractEnd: '',
    scale: 'M1 • Bậc 5',
    baseSalary: 45000000,
    qual: 'HV-SDH',
    certNote: 'Đạt chuẩn BGD',
    status: 'active',
  },
  {
    id: 'NV002',
    code: 'NV002',
    name: 'Đặng Quốc Bảo',
    phone: '0909111002',
    email: 'bao.dq@noithat-erp.vn',
    cccd: '079090002233',
    joinDate: '2021-06-15',
    deptId: 'DEPT_NS',
    dept: 'Phòng Nhân Sự',
    group: 'office',
    positionId: 'POS_TP',
    position: 'Trưởng phòng Nhân sự',
    managerId: 'NV001',
    manager: 'Nguyễn Minh Quân',
    shift: 'CA-VP',
    attCode: '0002',
    device: 'MC-VP-01',
    contractType: 'HDLD-KXD',
    contractEnd: '',
    scale: 'M2 • Bậc 4',
    baseSalary: 22000000,
    qual: 'HV-DH',
    certNote: 'Đầy đủ hồ sơ NS',
    status: 'active',
  },
  {
    id: 'NV003',
    code: 'NV003',
    name: 'Trần Thu Hà',
    phone: '0909111003',
    email: 'ha.tt@noithat-erp.vn',
    cccd: '079092003344',
    joinDate: '2022-01-10',
    deptId: 'DEPT_TK',
    dept: 'Phòng Thiết Kế',
    group: 'office',
    positionId: 'POS_TP',
    position: 'Trưởng phòng Thiết kế',
    managerId: 'NV001',
    manager: 'Nguyễn Minh Quân',
    shift: 'CA-VP',
    attCode: '0003',
    device: 'MC-VP-01',
    contractType: 'HDLD-12M',
    contractEnd: '2027-06-30',
    scale: 'M2 • Bậc 3',
    baseSalary: 20000000,
    qual: 'HV-DH',
    certNote: 'Chứng chỉ AutoCAD / 3DMax',
    status: 'active',
  },
  {
    id: 'NV004',
    code: 'NV004',
    name: 'Lê Hoàng Nam',
    phone: '0909111004',
    email: 'nam.lh@noithat-erp.vn',
    cccd: '079088004455',
    joinDate: '2021-09-01',
    deptId: 'DEPT_XSX',
    dept: 'Xưởng Sản Xuất',
    group: 'factory',
    positionId: 'POS_TP',
    position: 'Quản đốc Xưởng',
    managerId: 'NV001',
    manager: 'Nguyễn Minh Quân',
    shift: 'CA-X1',
    attCode: '1004',
    device: 'MC-X1-01',
    contractType: 'HDLD-12M',
    contractEnd: '2027-03-15',
    scale: 'M2 • Bậc 4',
    baseSalary: 21000000,
    qual: 'TN-B6',
    certNote: 'CC-PCCC còn hạn 10 tháng',
    status: 'active',
  },
  {
    id: 'NV005',
    code: 'NV005',
    name: 'Vũ Đức Thịnh',
    phone: '0909111005',
    email: 'thinh.vd@noithat-erp.vn',
    cccd: '079094005566',
    joinDate: '2023-12-28',
    deptId: 'DEPT_KT',
    dept: 'Phòng Kế Toán',
    group: 'office',
    positionId: 'POS_KT',
    position: 'Kế toán Tổng hợp',
    managerId: 'NV001',
    manager: 'Nguyễn Minh Quân',
    shift: 'CA-VP',
    attCode: '0005',
    device: 'MC-VP-01',
    contractType: 'HDLD-12M',
    contractEnd: '2026-12-28',
    scale: 'P3 • Bậc 3',
    baseSalary: 14500000,
    qual: 'HV-DH',
    certNote: 'HĐ sắp hết hạn (cần tái ký)',
    status: 'active',
  },
  {
    id: 'NV006',
    code: 'NV006',
    name: 'Phạm Quốc Huy',
    phone: '0909111006',
    email: 'huy.pq@noithat-erp.vn',
    cccd: '079091006677',
    joinDate: '2023-04-20',
    deptId: 'DEPT_TC',
    dept: 'Đội Thi Công Công Trình',
    group: 'site',
    positionId: 'POS_GS',
    position: 'Giám sát Công trình',
    managerId: 'NV004',
    manager: 'Lê Hoàng Nam',
    shift: 'CA-CT',
    attCode: '2006',
    device: 'APP-GPS-01',
    contractType: 'HDLD-12M',
    contractEnd: '2027-04-20',
    scale: 'T3 • Bậc 4',
    baseSalary: 16500000,
    qual: 'CC-CHT',
    certNote: 'CC-ATLD sắp hết hạn (còn 12 ngày)',
    status: 'active',
  },
  {
    id: 'NV007',
    code: 'NV007',
    name: 'Nguyễn Thảo Vy',
    phone: '0909111007',
    email: 'vy.nt@noithat-erp.vn',
    cccd: '079099007788',
    joinDate: '2026-10-21',
    deptId: 'DEPT_TK',
    dept: 'Phòng Thiết Kế',
    group: 'office',
    positionId: 'POS_KTS',
    position: 'Kiến trúc sư 3D',
    managerId: 'NV003',
    manager: 'Trần Thu Hà',
    shift: 'CA-VP',
    attCode: '',
    device: 'MC-VP-01',
    contractType: 'TV-60',
    contractEnd: '2026-12-20',
    scale: 'P4 • Bậc 1',
    baseSalary: 9500000,
    qual: 'HV-DH',
    certNote: 'Chờ cấp mã chấm công & hết hạn thử việc',
    status: 'probation',
  },
];

function inferGroupFromDept(deptId: string, deptName: string): EmployeeGroup {
  const s = `${deptId} ${deptName}`.toLowerCase();
  if (s.includes('xsx') || s.includes('xưởng') || s.includes('sx')) return 'factory';
  if (s.includes('tc') || s.includes('công trình') || s.includes('site')) return 'site';
  return 'office';
}

function mapStatusFromDb(raw: string): EmployeeStatus {
  const u = (raw || '').toUpperCase();
  if (u === 'PROBATION') return 'probation';
  if (u === 'RESIGNED' || u === 'INACTIVE' || u === 'VACANT') return 'inactive';
  return 'active';
}

export function mapStatusToDb(status: EmployeeStatus): string {
  if (status === 'probation') return 'PROBATION';
  if (status === 'inactive') return 'RESIGNED';
  return 'ACTIVE';
}

export function daysUntilDate(dateStr: string): number | null {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date('2026-12-10T00:00:00');
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeEmployeeAlerts(employees: EmployeeRecord[]): EmployeeAlertItem[] {
  const alerts: EmployeeAlertItem[] = [];
  for (const emp of employees) {
    if (emp.status === 'inactive') continue;
    const reasons: EmployeeAlertItem['reasons'] = [];

    const days = daysUntilDate(emp.contractEnd);
    if (days !== null && days <= 30) {
      reasons.push({
        type: 'contract',
        label: days <= 0 ? `HĐ hết hạn (${emp.contractEnd})` : `HĐ còn ${days} ngày (${emp.contractEnd})`,
        severity: days <= 10 ? 'high' : 'medium',
      });
    }

    if (!emp.attCode || !emp.attCode.trim()) {
      reasons.push({
        type: 'att_code',
        label: 'Chưa nối mã máy chấm công',
        severity: 'high',
      });
    }

    const noteLower = (emp.certNote || '').toLowerCase();
    if (noteLower.includes('hết hạn') || noteLower.includes('chờ cấp') || noteLower.includes('thiếu')) {
      reasons.push({
        type: 'cert',
        label: emp.certNote,
        severity: 'medium',
      });
    }

    if (reasons.length > 0) {
      alerts.push({ employee: emp, reasons });
    }
  }
  return alerts;
}

export class EmployeeApiService {
  private suiteAction?: SuiteActionFn;
  private specData?: HrSpecData;

  constructor(opts?: { suiteAction?: SuiteActionFn; specData?: HrSpecData }) {
    this.suiteAction = opts?.suiteAction;
    this.specData = opts?.specData;
  }

  private static EXT_STORAGE_KEY = 'erpx_emp_extended_v1';

  private readExtMap(): Record<string, Partial<EmployeeRecord>> {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem(EmployeeApiService.EXT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, Partial<EmployeeRecord>>) : {};
    } catch {
      return {};
    }
  }

  private saveExtFields(empKey: string, payload: Partial<EmployeeRecord>) {
    if (typeof window === 'undefined' || !empKey) return;
    try {
      const map = this.readExtMap();
      const prev = map[empKey] ?? {};
      map[empKey] = {
        ...prev,
        avatarUrl: payload.avatarUrl ?? prev.avatarUrl,
        gender: payload.gender ?? prev.gender,
        birthDate: payload.birthDate ?? prev.birthDate,
        cccdIssueDate: payload.cccdIssueDate ?? prev.cccdIssueDate,
        cccdIssuePlace: payload.cccdIssuePlace ?? prev.cccdIssuePlace,
        permanentAddress: payload.permanentAddress ?? prev.permanentAddress,
        currentAddress: payload.currentAddress ?? prev.currentAddress,
        emergencyContact: payload.emergencyContact ?? prev.emergencyContact,
        bankAccount: payload.bankAccount ?? prev.bankAccount,
        bankName: payload.bankName ?? prev.bankName,
        personalTaxCode: payload.personalTaxCode ?? prev.personalTaxCode,
        educationLevel: payload.educationLevel ?? prev.educationLevel,
        major: payload.major ?? prev.major,
        schoolName: payload.schoolName ?? prev.schoolName,
        graduationYear: payload.graduationYear ?? prev.graduationYear,
        skills: payload.skills ?? prev.skills,
      };
      window.localStorage.setItem(EmployeeApiService.EXT_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // ignore storage quota error
    }
  }

  async list(): Promise<EmployeeRecord[]> {
    const extMap = this.readExtMap();
    if (USE_MOCK_DATA) {
      return MOCK_EMPLOYEES.map((e) => ({ ...e, ...(extMap[e.id] ?? {}) }));
    }
    const rows = this.specData?.employees || [];
    if (rows.length === 0) return MOCK_EMPLOYEES.map((e) => ({ ...e, ...(extMap[e.id] ?? {}) }));

    const depts = this.specData?.departments || [];
    const positions = this.specData?.positions || [];
    const empMap = new Map(rows.map((e) => [e.emp_id, e.full_name]));

    return rows.map((e) => {
      const deptObj = depts.find((d) => d.dept_id === e.dept_id);
      const posObj = positions.find((p) => p.position_id === e.position_id);
      const deptName = deptObj?.dept_name || e.dept_id;
      const posName = posObj?.position_name || e.position_id;

      return {
        id: e.emp_id,
        code: e.emp_id,
        name: e.full_name,
        phone: e.phone || '',
        email: e.email || '',
        cccd: e.cccd_number || '',
        joinDate: e.join_date ? String(e.join_date).slice(0, 10) : '',
        deptId: e.dept_id || 'DEPT_TK',
        dept: deptName,
        group: inferGroupFromDept(e.dept_id || '', deptName),
        positionId: e.position_id || 'POS_KTS',
        position: posName,
        managerId: e.manager_id || '',
        manager: e.manager_id ? empMap.get(e.manager_id) || e.manager_id : '—',
        shift: e.shift_code || 'CA-VP',
        attCode: e.att_code || '',
        device: e.device_code || 'MC-VP-01',
        contractType: e.contract_type_code || 'HDLD-12M',
        contractEnd: e.contract_end ? String(e.contract_end).slice(0, 10) : '',
        scale: e.scale_label || 'P3 • Bậc 3',
        baseSalary: Number(e.base_salary ?? 12000000),
        qual: e.qual_label || 'HV-DH',
        certNote: e.cert_note || 'Đầy đủ hồ sơ',
        status: mapStatusFromDb(e.status),
        ...(extMap[e.emp_id] ?? {}),
      };
    });
  }

  async create(payload: Omit<EmployeeRecord, 'id' | 'code' | 'dept' | 'position' | 'manager'> & { code?: string }) {
    if (payload.email) this.saveExtFields(`email:${payload.email}`, payload);
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      {
        action: 'CREATE_EMPLOYEE',
        empId: payload.code,
        fullName: payload.name,
        phone: payload.phone,
        email: payload.email,
        cccdNumber: payload.cccd,
        joinDate: payload.joinDate,
        deptId: payload.deptId,
        positionId: payload.positionId,
        managerId: payload.managerId || null,
        status: mapStatusToDb(payload.status),
        shiftCode: payload.shift,
        attCode: payload.attCode,
        deviceCode: payload.device,
        contractTypeCode: payload.contractType,
        contractEnd: payload.contractEnd || null,
        scaleLabel: payload.scale,
        baseSalary: payload.baseSalary,
        qualLabel: payload.qual,
        certNote: payload.certNote,
      },
      `Đã thêm hồ sơ nhân viên ${payload.name}`,
    );
  }

  async update(id: string, payload: Partial<EmployeeRecord>) {
    this.saveExtFields(payload.code || id, payload);
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      {
        action: 'UPDATE_EMPLOYEE_PROFILE',
        empId: id,
        newEmpId: payload.code,
        fullName: payload.name,
        phone: payload.phone,
        email: payload.email,
        cccdNumber: payload.cccd,
        joinDate: payload.joinDate,
        deptId: payload.deptId,
        positionId: payload.positionId,
        managerId: payload.managerId || null,
        status: payload.status ? mapStatusToDb(payload.status) : undefined,
        shiftCode: payload.shift,
        attCode: payload.attCode,
        deviceCode: payload.device,
        contractTypeCode: payload.contractType,
        contractEnd: payload.contractEnd || null,
        scaleLabel: payload.scale,
        baseSalary: payload.baseSalary,
        qualLabel: payload.qual,
        certNote: payload.certNote,
      },
      `Đã cập nhật hồ sơ ${payload.name || id}`,
    );
  }

  async remove(id: string, name?: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction({ action: 'DELETE_EMPLOYEE', empId: id }, `Đã xóa hồ sơ ${name || id}`);
  }

  async quickAssignAttCode(id: string, attCode: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      { action: 'QUICK_ASSIGN_ATT_CODE', empId: id, attCode },
      `Đã cấp mã chấm công ${attCode} cho ${id}`,
    );
  }

  async quickRenewContract(id: string, newType: string, newEndDate: string) {
    if (USE_MOCK_DATA || !this.suiteAction) return;
    await this.suiteAction(
      { action: 'QUICK_RENEW_CONTRACT', empId: id, newType, newEndDate },
      `Đã gia hạn hợp đồng ${newType} đến ${newEndDate}`,
    );
  }
}

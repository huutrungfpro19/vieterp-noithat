import type { HrSpecData } from '@/components/HrSuiteModule';

export const USE_MOCK_DATA = false;

export type OrgDeptKey = 'exec' | 'sales' | 'design' | 'factory' | 'site' | 'admin';
export type OrgStatusKey = 'active' | 'on_site' | 'on_leave' | 'vacant';

export interface OrgEmployee {
  id: string;
  manager_id: string | null;
  name: string;
  title: string;
  dept: OrgDeptKey;
  deptId: string;
  deptColor?: string;
  deptName?: string;
  positionId: string;
  status: OrgStatusKey;
  rawStatus: string;
  phone: string;
  email: string;
  approval: string;
  projects: string[];
}

export const DEPT_META: Record<
  OrgDeptKey,
  { label: string; color: string; bg: string; badgeText: string; defaultDeptId: string }
> = {
  exec: {
    label: 'Ban Giám Đốc',
    color: '#4f46e5',
    bg: '#eef2ff',
    badgeText: '#3730a3',
    defaultDeptId: 'DEPT_BGD',
  },
  sales: {
    label: 'Tài chính & Kinh doanh',
    color: '#0284c7',
    bg: '#e0f2fe',
    badgeText: '#075985',
    defaultDeptId: 'DEPT_KT',
  },
  design: {
    label: 'Thiết kế & Kiến trúc',
    color: '#9333ea',
    bg: '#f3e8ff',
    badgeText: '#6b21a8',
    defaultDeptId: 'DEPT_TK',
  },
  factory: {
    label: 'Xưởng Sản xuất',
    color: '#d97706',
    bg: '#fef3c7',
    badgeText: '#92400e',
    defaultDeptId: 'DEPT_XSX',
  },
  site: {
    label: 'Thi công Công trình',
    color: '#059669',
    bg: '#d1fae5',
    badgeText: '#065f46',
    defaultDeptId: 'DEPT_TC',
  },
  admin: {
    label: 'Nhân sự & Hành chính',
    color: '#e11d48',
    bg: '#ffe4e6',
    badgeText: '#9f1239',
    defaultDeptId: 'DEPT_NS',
  },
};

export const STATUS_META: Record<
  OrgStatusKey,
  { label: string; dot: string; badgeBg: string; badgeColor: string; hrStatus: string }
> = {
  active: {
    label: 'Đang làm việc',
    dot: '#10b981',
    badgeBg: '#dcfce7',
    badgeColor: '#166534',
    hrStatus: 'ACTIVE',
  },
  on_site: {
    label: 'Đi công trình',
    dot: '#f59e0b',
    badgeBg: '#fef3c7',
    badgeColor: '#92400e',
    hrStatus: 'ON_SITE',
  },
  on_leave: {
    label: 'Nghỉ phép',
    dot: '#94a3b8',
    badgeBg: '#f1f5f9',
    badgeColor: '#475569',
    hrStatus: 'ON_LEAVE',
  },
  vacant: {
    label: 'Vị trí đang tuyển',
    dot: '#6366f1',
    badgeBg: '#eef2ff',
    badgeColor: '#4338ca',
    hrStatus: 'VACANT',
  },
};

export function mapDeptIdToOrgDept(deptId: string, deptName = ''): OrgDeptKey {
  const id = (deptId || '').toUpperCase();
  const name = (deptName || '').toLowerCase();
  if (id.includes('BGD') || name.includes('giám đốc')) return 'exec';
  if (id.includes('TK') || name.includes('thiết kế') || name.includes('kiến trúc')) return 'design';
  if (id.includes('XSX') || name.includes('xưởng') || name.includes('sản xuất')) return 'factory';
  if (id.includes('TC') || name.includes('thi công') || name.includes('công trình')) return 'site';
  if (id.includes('NS') || name.includes('nhân sự') || name.includes('hành chính')) return 'admin';
  if (id.includes('KT') || id.includes('KD') || name.includes('kinh doanh') || name.includes('kế toán') || name.includes('tài chính')) return 'sales';
  return 'admin';
}

export function mapHrStatusToOrgStatus(status: string): OrgStatusKey {
  const s = (status || '').toUpperCase();
  if (s === 'ON_SITE') return 'on_site';
  if (s === 'ON_LEAVE') return 'on_leave';
  if (s === 'VACANT') return 'vacant';
  return 'active';
}

export const MOCK_ORG_EMPLOYEES: OrgEmployee[] = [
  {
    id: 'NV001',
    manager_id: null,
    name: 'Nguyễn Minh Quân',
    title: 'Giám đốc Điều hành',
    dept: 'exec',
    deptId: 'DEPT_BGD',
    positionId: 'POS_GD',
    status: 'active',
    rawStatus: 'ACTIVE',
    phone: '0901112233',
    email: 'quan.nm@noithat-erp.vn',
    approval: 'Phê duyệt ngân sách, hợp đồng > 500tr & quyết định nhân sự',
    projects: ['Chiến lược 2026', 'Biệt thự Thảo Điền'],
  },
  {
    id: 'NV002',
    manager_id: 'NV001',
    name: 'Đặng Quốc Bảo',
    title: 'Trưởng phòng Nhân sự',
    dept: 'admin',
    deptId: 'DEPT_NS',
    positionId: 'POS_TP',
    status: 'active',
    rawStatus: 'ACTIVE',
    phone: '0902223344',
    email: 'bao.dq@noithat-erp.vn',
    approval: 'Phê duyệt tuyển dụng, chấm công & đơn từ nhân sự',
    projects: ['Chuẩn hóa HR', 'Tuyển dụng Q4'],
  },
  {
    id: 'NV003',
    manager_id: 'NV001',
    name: 'Trần Thu Hà',
    title: 'Trưởng phòng Thiết kế',
    dept: 'design',
    deptId: 'DEPT_TK',
    positionId: 'POS_TP',
    status: 'active',
    rawStatus: 'ACTIVE',
    phone: '0903334455',
    email: 'ha.tt@noithat-erp.vn',
    approval: 'Phê duyệt bản vẽ 3D, hồ sơ kỹ thuật & BOQ',
    projects: ['Penthouse Landmark 81', 'Showroom Q2'],
  },
  {
    id: 'NV004',
    manager_id: 'NV001',
    name: 'Lê Hoàng Nam',
    title: 'Quản đốc Xưởng Sản xuất',
    dept: 'factory',
    deptId: 'DEPT_XSX',
    positionId: 'POS_TP',
    status: 'active',
    rawStatus: 'ACTIVE',
    phone: '0904445566',
    email: 'nam.lh@noithat-erp.vn',
    approval: 'Phê duyệt lệnh sản xuất xưởng & xuất vật tư',
    projects: ['Xưởng CNC Q9', 'Villa Sala'],
  },
  {
    id: 'NV005',
    manager_id: 'NV002',
    name: 'Vũ Đức Thịnh',
    title: 'Chuyên viên Kế toán / HR',
    dept: 'sales',
    deptId: 'DEPT_KT',
    positionId: 'POS_KT',
    status: 'active',
    rawStatus: 'ACTIVE',
    phone: '0905556677',
    email: 'thinh.vd@noithat-erp.vn',
    approval: 'Đối soát công nợ, hạch toán & tính lương',
    projects: ['Quyết toán Q4', 'Kiểm kê kho gỗ'],
  },
  {
    id: 'NV006',
    manager_id: 'NV004',
    name: 'Phạm Quốc Huy',
    title: 'Giám sát Công trình',
    dept: 'site',
    deptId: 'DEPT_TC',
    positionId: 'POS_GS',
    status: 'on_site',
    rawStatus: 'ON_SITE',
    phone: '0906667788',
    email: 'huy.pq@noithat-erp.vn',
    approval: 'Nghiệm thu lắp đặt tại công trình',
    projects: ['Villa Sala', 'Empire City'],
  },
  {
    id: 'NV007',
    manager_id: 'NV003',
    name: 'Nguyễn Thảo Vy',
    title: 'Kiến trúc sư 3D / BOQ',
    dept: 'design',
    deptId: 'DEPT_TK',
    positionId: 'POS_KTS',
    status: 'active',
    rawStatus: 'PROBATION',
    phone: '0939445566',
    email: 'vy.nt@gmail.com',
    approval: 'Thiết kế phối cảnh 3D & bản vẽ shop',
    projects: ['Penthouse Landmark 81'],
  },
];

export function mapHrEmployeesToOrg(specData: HrSpecData): OrgEmployee[] {
  const activeEmployees = specData.employees.filter(
    (e) => (e.status || '').toUpperCase() !== 'RESIGNED',
  );

  const deptById = new Map(specData.departments.map((d) => [d.dept_id, d]));
  const posById = new Map(specData.positions.map((p) => [p.position_id, p]));
  const existingIds = new Set(activeEmployees.map((e) => e.emp_id));

  // Tìm root mặc định (ưu tiên NV001 hoặc nhân sự có manager_id == null)
  const explicitRoot = activeEmployees.find((e) => !e.manager_id) ?? activeEmployees[0];
  const rootId = explicitRoot?.emp_id ?? null;

  return activeEmployees.map((e) => {
    const deptObj = deptById.get(e.dept_id);
    const posObj = posById.get(e.position_id);
    let managerId = e.manager_id ?? null;

    // Nếu chưa gán manager_id nhưng không phải root -> gắn tạm về trưởng bộ phận hoặc root
    if (!managerId && e.emp_id !== rootId) {
      const deptMgr = deptObj?.manager_emp_id;
      if (deptMgr && deptMgr !== e.emp_id && existingIds.has(deptMgr)) {
        managerId = deptMgr;
      } else {
        managerId = rootId;
      }
    }

    // Bảo vệ chống trỏ tới manager không tồn tại (vd manager vừa nghỉ việc)
    if (managerId && !existingIds.has(managerId)) {
      managerId = e.emp_id === rootId ? null : rootId;
    }

    return {
      id: e.emp_id,
      manager_id: managerId,
      name: e.full_name,
      title: posObj?.position_name ?? e.position_id,
      dept: mapDeptIdToOrgDept(e.dept_id, deptObj?.dept_name),
      deptId: e.dept_id,
      deptColor: deptObj?.color || undefined,
      deptName: deptObj?.dept_name || undefined,
      positionId: e.position_id,
      status: mapHrStatusToOrgStatus(e.status),
      rawStatus: e.status,
      phone: e.phone || '',
      email: e.email || '',
      approval: e.approval || 'Thực hiện công việc theo phân công bộ phận',
      projects: Array.isArray(e.projects) ? e.projects : [],
    };
  });
}

export type SuiteActionFn = (payload: Record<string, unknown>, successMsg: string) => Promise<void>;

export const orgApiService = {
  list(specData: HrSpecData): OrgEmployee[] {
    if (USE_MOCK_DATA) return MOCK_ORG_EMPLOYEES;
    return mapHrEmployeesToOrg(specData);
  },

  async create(
    payload: {
      name: string;
      managerId: string | null;
      deptId: string;
      positionId: string;
      status: string;
      phone: string;
      email: string;
      approval: string;
      projects: string[];
    },
    onSuiteAction: SuiteActionFn,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'ORG_CREATE_EMPLOYEE',
        ...payload,
      },
      `Đã thêm "${payload.name}" vào Sơ đồ tổ chức & Hồ sơ nhân viên.`,
    );
  },

  async update(
    empId: string,
    patch: {
      name?: string;
      managerId?: string | null;
      deptId?: string;
      positionId?: string;
      status?: string;
      phone?: string;
      email?: string;
      approval?: string;
      projects?: string[];
    },
    onSuiteAction: SuiteActionFn,
    successMsg = `Đã cập nhật thông tin ${empId} (đồng bộ Hồ sơ nhân viên).`,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'ORG_UPDATE_EMPLOYEE',
        empId,
        ...patch,
      },
      successMsg,
    );
  },

  async destroy(empId: string, name: string, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction(
      {
        action: 'ORG_DELETE_EMPLOYEE',
        empId,
      },
      `Đã xóa "${name}" và chuyển cấp dưới lên quản lý cấp trên.`,
    );
  },
};

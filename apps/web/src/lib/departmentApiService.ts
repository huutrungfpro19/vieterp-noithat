import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type DeptCostType = 'direct' | 'indirect';
export type DeptLocation = 'Văn phòng' | 'Xưởng' | 'Công trình';
export type DeptStatus = 'active' | 'inactive';

export interface DepartmentRecord {
  id: string;
  code: string;
  name: string;
  parent_id: string | null;
  head_employee_id: string;
  head: string;
  headTitle: string;
  cost_type: DeptCostType;
  location: DeptLocation;
  headcount_target: number;
  color: string;
  status: DeptStatus;
  mission: string;
}

export interface DepartmentComputed extends DepartmentRecord {
  actual: number;
  vacant: number;
  on_site: number;
  gap: number;
  childrenCount: number;
}

export const DEPT_COLOR_SWATCHES = [
  '#4f46e5',
  '#0284c7',
  '#9333ea',
  '#d97706',
  '#b45309',
  '#059669',
  '#e11d48',
  '#0f172a',
  '#0d9488',
  '#6366f1',
];

export const MOCK_DEPARTMENTS: DepartmentRecord[] = [
  {
    id: 'DEPT_BGD',
    code: 'BGD',
    name: 'Ban Giám Đốc',
    parent_id: null,
    head_employee_id: 'NV001',
    head: 'Nguyễn Minh Quân',
    headTitle: 'Giám đốc Điều hành',
    cost_type: 'indirect',
    location: 'Văn phòng',
    headcount_target: 2,
    color: '#4f46e5',
    status: 'active',
    mission: 'Điều hành chiến lược kinh doanh, phê duyệt ngân sách, hợp đồng > 500tr và ký quyết định nhân sự.',
  },
  {
    id: 'DEPT_KT',
    code: 'KT-HC',
    name: 'Phòng Tài Chính - Kế Toán',
    parent_id: 'DEPT_BGD',
    head_employee_id: 'NV005',
    head: 'Vũ Đức Thịnh',
    headTitle: 'Chuyên viên Kế toán / HR',
    cost_type: 'indirect',
    location: 'Văn phòng',
    headcount_target: 3,
    color: '#0284c7',
    status: 'active',
    mission: 'Quản lý tài chính, kế toán công nợ, kiểm soát chi phí dự án và quyết toán thuế.',
  },
  {
    id: 'DEPT_NS',
    code: 'NS-HC',
    name: 'Phòng Nhân Sự & Hành Chính',
    parent_id: 'DEPT_BGD',
    head_employee_id: 'NV002',
    head: 'Đặng Quốc Bảo',
    headTitle: 'Trưởng phòng Nhân sự',
    cost_type: 'indirect',
    location: 'Văn phòng',
    headcount_target: 3,
    color: '#e11d48',
    status: 'active',
    mission: 'Tuyển dụng, quản trị hồ sơ nhân sự, chấm công BioTime, tính lương và hành chính văn phòng.',
  },
  {
    id: 'DEPT_TK',
    code: 'TK',
    name: 'Phòng Thiết Kế & Kiến Trúc',
    parent_id: 'DEPT_BGD',
    head_employee_id: 'NV003',
    head: 'Trần Thu Hà',
    headTitle: 'Trưởng phòng Thiết kế',
    cost_type: 'direct',
    location: 'Văn phòng',
    headcount_target: 6,
    color: '#9333ea',
    status: 'active',
    mission: 'Khảo sát hiện trạng, thiết kế concept 3D, triển khai bản vẽ kỹ thuật shopdrawing & bóc tách BOQ.',
  },
  {
    id: 'DEPT_XSX',
    code: 'SX',
    name: 'Xưởng Sản Xuất Nội Thất',
    parent_id: 'DEPT_BGD',
    head_employee_id: 'NV004',
    head: 'Lê Hoàng Nam',
    headTitle: 'Quản đốc Xưởng Sản xuất',
    cost_type: 'direct',
    location: 'Xưởng',
    headcount_target: 12,
    color: '#d97706',
    status: 'active',
    mission: 'Lập kế hoạch sản xuất, gia công ván công nghiệp, gỗ tự nhiên, sơn PU và kiểm soát chất lượng KCS.',
  },
  {
    id: 'DEPT_SX_CNC',
    code: 'SX-CNC',
    name: 'Tổ Gia công CNC',
    parent_id: 'DEPT_XSX',
    head_employee_id: 'NV004',
    head: 'Lê Hoàng Nam',
    headTitle: 'Quản đốc Xưởng Sản xuất',
    cost_type: 'direct',
    location: 'Xưởng',
    headcount_target: 4,
    color: '#d97706',
    status: 'active',
    mission: 'Vận hành máy cắt CNC Nesting, dán cạnh tự động và khoan liên kết.',
  },
  {
    id: 'DEPT_SX_MOC',
    code: 'SX-MOC',
    name: 'Tổ Mộc & Lắp ráp',
    parent_id: 'DEPT_XSX',
    head_employee_id: 'NV004',
    head: 'Lê Hoàng Nam',
    headTitle: 'Quản đốc Xưởng Sản xuất',
    cost_type: 'direct',
    location: 'Xưởng',
    headcount_target: 5,
    color: '#b45309',
    status: 'active',
    mission: 'Lắp ráp khung gỗ tự nhiên, đóng tủ kệ và kiểm tra kết cấu trước khi sơn.',
  },
  {
    id: 'DEPT_SX_SON',
    code: 'SX-SON',
    name: 'Tổ Sơn PU & Hoàn thiện',
    parent_id: 'DEPT_XSX',
    head_employee_id: 'NV004',
    head: 'Lê Hoàng Nam',
    headTitle: 'Quản đốc Xưởng Sản xuất',
    cost_type: 'direct',
    location: 'Xưởng',
    headcount_target: 3,
    color: '#f59e0b',
    status: 'active',
    mission: 'Xử lý bề mặt, sơn lót, sơn phủ PU/2K và đóng gói thành phẩm.',
  },
  {
    id: 'DEPT_TC',
    code: 'TC',
    name: 'Đội Thi Công Công Trình',
    parent_id: 'DEPT_BGD',
    head_employee_id: 'NV006',
    head: 'Phạm Quốc Huy',
    headTitle: 'Giám sát Công trình',
    cost_type: 'direct',
    location: 'Công trình',
    headcount_target: 8,
    color: '#059669',
    status: 'active',
    mission: 'Giám sát thi công hiện trường, lắp đặt nội thất hoàn thiện và nghiệm thu bàn giao công trình.',
  },
];

export function mapDepartmentsWithMetrics(specData: HrSpecData): DepartmentComputed[] {
  const empById = new Map(specData.employees.map((e) => [e.emp_id, e]));
  const posById = new Map(specData.positions.map((p) => [p.position_id, p]));

  const baseList: DepartmentRecord[] = USE_MOCK_DATA
    ? MOCK_DEPARTMENTS
    : specData.departments.map((d) => {
        const mgr = empById.get(d.manager_emp_id);
        const mgrPos = mgr ? posById.get(mgr.position_id) : undefined;
        const costType: DeptCostType =
          d.cost_type === 'direct' || d.dept_id.includes('TK') || d.dept_id.includes('SX') || d.dept_id.includes('TC')
            ? 'direct'
            : 'indirect';
        const loc: DeptLocation =
          d.location === 'Xưởng' || d.location === 'Công trình' || d.location === 'Văn phòng'
            ? d.location
            : d.dept_id.includes('SX')
              ? 'Xưởng'
              : d.dept_id.includes('TC')
                ? 'Công trình'
                : 'Văn phòng';
        return {
          id: d.dept_id,
          code: (d.code || d.dept_id.replace(/^DEPT_/, '')).toUpperCase(),
          name: d.dept_name,
          parent_id: d.parent_dept_id ?? null,
          head_employee_id: d.manager_emp_id || '',
          head: d.manager_emp_id && mgr ? mgr.full_name : 'Chưa có trưởng bộ phận',
          headTitle: d.manager_emp_id && mgr ? (mgrPos?.position_name ?? 'Trưởng bộ phận') : 'Chưa phân công',
          cost_type: costType,
          location: loc,
          headcount_target: Number(d.headcount_target ?? 5),
          color: d.color || '#4f46e5',
          status: d.status === 'inactive' ? 'inactive' : 'active',
          mission: d.mission || 'Thực hiện chức năng chuyên môn theo phân công của Ban Giám đốc.',
        };
      });

  const activeEmps = specData.employees.filter((e) => (e.status || '').toUpperCase() !== 'RESIGNED');
  const childCountMap = new Map<string, number>();
  for (const d of baseList) {
    if (d.parent_id) {
      childCountMap.set(d.parent_id, (childCountMap.get(d.parent_id) ?? 0) + 1);
    }
  }

  return baseList.map((d) => {
    const members = activeEmps.filter((e) => e.dept_id === d.id);
    const actual = members.filter((e) => (e.status || '').toUpperCase() !== 'VACANT').length;
    const vacant = members.filter((e) => (e.status || '').toUpperCase() === 'VACANT').length;
    const on_site = members.filter((e) => (e.status || '').toUpperCase() === 'ON_SITE').length;
    const gap = d.headcount_target - actual;
    return {
      ...d,
      actual,
      vacant,
      on_site,
      gap,
      childrenCount: childCountMap.get(d.id) ?? 0,
    };
  });
}

export const departmentApiService = {
  list(specData: HrSpecData): DepartmentComputed[] {
    return mapDepartmentsWithMetrics(specData);
  },

  async create(
    payload: {
      code: string;
      deptName: string;
      parentId: string | null;
      managerEmpId: string;
      costType: DeptCostType;
      location: DeptLocation;
      headcountTarget: number;
      color: string;
      status: DeptStatus;
      mission: string;
    },
    onSuiteAction: SuiteActionFn,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'CREATE_DEPARTMENT',
        ...payload,
      },
      `Đã tạo bộ phận "${payload.deptName}" (${payload.code}).`,
    );
  },

  async update(
    deptId: string,
    patch: Partial<{
      code: string;
      deptName: string;
      parentId: string | null;
      managerEmpId: string;
      costType: DeptCostType;
      location: DeptLocation;
      headcountTarget: number;
      color: string;
      status: DeptStatus;
      mission: string;
    }>,
    onSuiteAction: SuiteActionFn,
    successMsg = `Đã cập nhật bộ phận ${deptId}.`,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'UPDATE_DEPARTMENT',
        deptId,
        ...patch,
      },
      successMsg,
    );
  },

  async destroy(deptId: string, name: string, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction(
      {
        action: 'DELETE_DEPARTMENT',
        deptId,
      },
      `Đã xóa bộ phận "${name}".`,
    );
  },
};

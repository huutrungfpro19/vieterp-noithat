import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type PositionTrack = 'M' | 'P' | 'T';
export type PositionLevel = 'L1' | 'L2' | 'L3' | 'L4' | 'L5';
export type PositionPayType =
  | 'Lương tháng + KPI'
  | 'Lương + Hoa hồng DA'
  | 'Ngày công + Tăng ca'
  | 'Lương cố định';

export interface PositionIncumbent {
  emp_id: string;
  full_name: string;
  status: string;
  dept_id: string;
}

export interface PositionComputed {
  id: string;
  code: string;
  name: string;
  track: PositionTrack;
  level: PositionLevel;
  department_id: string;
  deptCode: string;
  deptName: string;
  deptColor: string;
  salMin: number;
  salMax: number;
  payType: PositionPayType;
  approval: string;
  jd: string;
  kpis: string[];
  status: 'active' | 'inactive';
  incumbents: PositionIncumbent[];
  vacant: number;
}

export const TRACK_META: Record<
  PositionTrack,
  { code: PositionTrack; label: string; shortLabel: string; bg: string; color: string; border: string }
> = {
  M: {
    code: 'M',
    label: 'Quản lý (Management)',
    shortLabel: 'Quản lý',
    bg: '#eef2ff',
    color: '#3730a3',
    border: '#c7d2fe',
  },
  P: {
    code: 'P',
    label: 'Chuyên môn / Văn phòng',
    shortLabel: 'Chuyên môn/VP',
    bg: '#e0f2fe',
    color: '#075985',
    border: '#bae6fd',
  },
  T: {
    code: 'T',
    label: 'Kỹ thuật / Xưởng / Công trình',
    shortLabel: 'Kỹ thuật/Xưởng',
    bg: '#fef3c7',
    color: '#92400e',
    border: '#fde68a',
  },
};

export const LEVEL_META: Record<PositionLevel, { code: PositionLevel; label: string; desc: string }> = {
  L1: { code: 'L1', label: 'L1 — Ban Giám đốc', desc: 'Cấp điều hành' },
  L2: { code: 'L2', label: 'L2 — Trưởng phòng / QĐ / CHT', desc: 'Quản lý cấp trung' },
  L3: { code: 'L3', label: 'L3 — Tổ trưởng / Chủ trì', desc: 'Trưởng nhóm / Senior' },
  L4: { code: 'L4', label: 'L4 — Chuyên viên / Thợ chính', desc: 'Thực thi độc lập' },
  L5: { code: 'L5', label: 'L5 — Nhân viên / Thợ phụ', desc: 'Hỗ trợ vận hành' },
};

export const PAY_TYPES: PositionPayType[] = [
  'Lương tháng + KPI',
  'Lương + Hoa hồng DA',
  'Ngày công + Tăng ca',
  'Lương cố định',
];

export const MOCK_POSITIONS: PositionComputed[] = [
  { id: 'POS_GD', code: 'CEO', name: 'Giám đốc Điều hành', track: 'M', level: 'L1', department_id: 'DEPT_BGD', deptCode: 'BGD', deptName: 'Ban Giám Đốc', deptColor: '#4f46e5', salMin: 45, salMax: 80, payType: 'Lương tháng + KPI', approval: 'Phê duyệt ngân sách, hợp đồng > 500tr & QĐ nhân sự', jd: 'Điều hành toàn bộ hoạt động Thiết kế – Sản xuất – Thi công.', kpis: ['Doanh thu & Lợi nhuận', 'Hiệu suất vốn'], status: 'active', incumbents: [], vacant: 0 },
  { id: 'POS_SX_DIR', code: 'SX-DIR', name: 'Giám đốc Sản xuất', track: 'M', level: 'L1', department_id: 'DEPT_XSX', deptCode: 'SX', deptName: 'Xưởng Sản Xuất', deptColor: '#d97706', salMin: 38, salMax: 60, payType: 'Lương tháng + KPI', approval: 'Phê duyệt kế hoạch SX tổng thể', jd: 'Điều hành khối Xưởng sản xuất.', kpis: ['Công suất xưởng', 'Giá thành SX'], status: 'active', incumbents: [], vacant: 0 },
];

export function mapPositionsWithMetrics(specData: HrSpecData): PositionComputed[] {
  if (USE_MOCK_DATA) return MOCK_POSITIONS;

  const deptById = new Map(specData.departments.map((d) => [d.dept_id, d]));
  const activeEmps = specData.employees.filter((e) => (e.status || '').toUpperCase() !== 'RESIGNED');

  return specData.positions
    .map((p) => {
      const deptId = p.department_id || 'DEPT_BGD';
      const dept = deptById.get(deptId);
      const track: PositionTrack =
        p.track === 'M' || p.track === 'P' || p.track === 'T'
          ? p.track
          : p.job_level >= 3
            ? 'M'
            : deptId.includes('SX') || deptId.includes('TC')
              ? 'T'
              : 'P';

      const level: PositionLevel =
        p.level === 'L1' || p.level === 'L2' || p.level === 'L3' || p.level === 'L4' || p.level === 'L5'
          ? p.level
          : p.job_level >= 4
            ? 'L1'
            : p.job_level === 3
              ? 'L2'
              : p.job_level === 2
                ? 'L3'
                : 'L4';

      const payType: PositionPayType = PAY_TYPES.includes(p.pay_type as PositionPayType)
        ? (p.pay_type as PositionPayType)
        : 'Lương tháng + KPI';

      const matchingEmps = activeEmps.filter((e) => e.position_id === p.position_id);
      const incumbents: PositionIncumbent[] = matchingEmps
        .filter((e) => (e.status || '').toUpperCase() !== 'VACANT')
        .map((e) => ({ emp_id: e.emp_id, full_name: e.full_name, status: e.status, dept_id: e.dept_id }));
      const vacant = matchingEmps.filter((e) => (e.status || '').toUpperCase() === 'VACANT').length;

      return {
        id: p.position_id,
        code: (p.code || p.position_id.replace(/^POS_/, '')).toUpperCase(),
        name: p.position_name,
        track,
        level,
        department_id: deptId,
        deptCode: (dept?.code || deptId.replace(/^DEPT_/, '')).toUpperCase(),
        deptName: dept?.dept_name ?? deptId,
        deptColor: dept?.color || '#4f46e5',
        salMin: Number(p.sal_min ?? 10),
        salMax: Number(p.sal_max ?? 18),
        payType,
        approval: p.approval || '',
        jd: p.jd || 'Thực hiện nhiệm vụ chuyên môn theo phân công của Trưởng bộ phận.',
        kpis: Array.isArray(p.kpis) ? p.kpis : [],
        status: p.status === 'inactive' ? 'inactive' : 'active',
        incumbents,
        vacant,
      } satisfies PositionComputed;
    })
    .sort((a, b) => a.level.localeCompare(b.level) || a.track.localeCompare(b.track) || a.code.localeCompare(b.code));
}

export const positionApiService = {
  list(specData: HrSpecData): PositionComputed[] {
    return mapPositionsWithMetrics(specData);
  },

  async create(
    payload: {
      code: string;
      positionName: string;
      track: PositionTrack;
      level: PositionLevel;
      departmentId: string;
      salMin: number;
      salMax: number;
      payType: PositionPayType;
      approval: string;
      jd: string;
      kpis: string[];
      status: 'active' | 'inactive';
    },
    onSuiteAction: SuiteActionFn,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'CREATE_POSITION',
        ...payload,
      },
      `Đã thêm chức vụ "${payload.positionName}" (${payload.code}).`,
    );
  },

  async update(
    positionId: string,
    patch: Partial<{
      code: string;
      positionName: string;
      track: PositionTrack;
      level: PositionLevel;
      departmentId: string;
      salMin: number;
      salMax: number;
      payType: PositionPayType;
      approval: string;
      jd: string;
      kpis: string[];
      status: 'active' | 'inactive';
    }>,
    onSuiteAction: SuiteActionFn,
    successMsg = `Đã cập nhật chức vụ ${positionId}.`,
  ): Promise<void> {
    await onSuiteAction(
      {
        action: 'UPDATE_POSITION',
        positionId,
        ...patch,
      },
      successMsg,
    );
  },

  async destroy(positionId: string, name: string, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction(
      {
        action: 'DELETE_POSITION',
        positionId,
      },
      `Đã xóa chức vụ "${name}".`,
    );
  },
};

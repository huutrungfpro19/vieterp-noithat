import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type LeaveDurationType = 'full' | 'morning' | 'afternoon';
export type LeaveRequestStatus = 'pending' | 'approved' | 'rejected';

export interface LeaveTypeOption {
  code: string; // P, CH, Ô, TS, KL
  name: string;
  category: string;
  payRatePct: number;
  deductAnnualLeave: boolean;
  keepDiligenceBonus: boolean;
  note: string;
}

export interface EmployeeLeaveBalance {
  empCode: string;
  fullName: string;
  dept: string;
  stdLeave: number;
  carryOver: number;
  usedApproved: number;
  pendingDays: number;
  remaining: number;
}

export interface LeaveRequestRecord {
  id: string;
  reqCode: string;
  empCode: string;
  empName: string;
  dept: string;
  attCode: string;
  startDate: string;
  endDate: string;
  durationType: LeaveDurationType;
  daysCount: number;
  handoverTo: string;
  reason: string;
  rejectReason: string;
  status: LeaveRequestStatus;
}

export const LEAVE_STATUS_META: Record<
  LeaveRequestStatus,
  { label: string; bg: string; color: string; border: string }
> = {
  pending: { label: 'Chờ duyệt', bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
  approved: { label: 'Đã duyệt', bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' },
  rejected: { label: 'Từ chối', bg: '#FEF2F2', color: '#B91C1C', border: '#FECACA' },
};

export const DURATION_LABELS: Record<LeaveDurationType, string> = {
  full: 'Cả ngày',
  morning: 'Buổi sáng (0.5)',
  afternoon: 'Buổi chiều (0.5)',
};

export const FALLBACK_LEAVE_TYPES: LeaveTypeOption[] = [
  {
    code: 'P',
    name: 'Nghỉ phép năm',
    category: 'paid_leave',
    payRatePct: 100,
    deductAnnualLeave: true,
    keepDiligenceBonus: true,
    note: 'Trừ vào quỹ phép năm 12 ngày/năm; hưởng 100% lương và giữ thưởng chuyên cần.',
  },
  {
    code: 'CH',
    name: 'Nghỉ chế độ (Cưới/Tang)',
    category: 'paid_leave',
    payRatePct: 100,
    deductAnnualLeave: false,
    keepDiligenceBonus: true,
    note: 'Hưởng 100% lương theo Luật LĐ (bản thân kết hôn 3 ngày; nộp giấy ĐKKH / giấy báo tử).',
  },
  {
    code: 'Ô',
    name: 'Nghỉ ốm đau (BHXH)',
    category: 'insurance',
    payRatePct: 0,
    deductAnnualLeave: false,
    keepDiligenceBonus: true,
    note: 'Bắt buộc nộp Giấy chứng nhận nghỉ việc hưởng BHXH (C65-HD) trong vòng 3 ngày.',
  },
  {
    code: 'TS',
    name: 'Nghỉ thai sản (BHXH)',
    category: 'insurance',
    payRatePct: 0,
    deductAnnualLeave: false,
    keepDiligenceBonus: true,
    note: 'Hưởng chế độ BHXH 6 tháng; nộp giấy khai sinh / giấy chứng sinh.',
  },
  {
    code: 'KL',
    name: 'Nghỉ việc riêng không lương',
    category: 'unpaid',
    payRatePct: 0,
    deductAnnualLeave: false,
    keepDiligenceBonus: true,
    note: 'Không hưởng lương; giữ thưởng chuyên cần nếu có đơn duyệt trước ít nhất 1 ngày.',
  },
];

export const MOCK_LEAVE_REQUESTS: LeaveRequestRecord[] = [
  {
    id: 'NP-01',
    reqCode: 'NP-2026/01',
    empCode: 'NV003',
    empName: 'Trần Thu Hà',
    dept: 'Phòng Thiết Kế & Kiến Trúc',
    attCode: 'P',
    startDate: '2026-12-14',
    endDate: '2026-12-15',
    durationType: 'full',
    daysCount: 2.0,
    handoverTo: 'Nguyễn Thảo Vy (NV007)',
    reason: 'Giải quyết việc gia đình tại quê',
    rejectReason: '',
    status: 'pending',
  },
  {
    id: 'NP-02',
    reqCode: 'NP-2026/02',
    empCode: 'NV004',
    empName: 'Lê Hoàng Nam',
    dept: 'Xưởng Sản Xuất Nội Thất',
    attCode: 'P',
    startDate: '2026-12-03',
    endDate: '2026-12-03',
    durationType: 'morning',
    daysCount: 0.5,
    handoverTo: 'Phạm Quốc Huy (NV006)',
    reason: 'Khám sức khỏe định kỳ buổi sáng',
    rejectReason: '',
    status: 'approved',
  },
];

export function calcLeaveDays(
  startDate: string,
  endDate: string,
  durationType: LeaveDurationType,
): number {
  if (!startDate) return 0;
  if (durationType === 'morning' || durationType === 'afternoon') return 0.5;
  const s = new Date(`${startDate}T00:00:00`);
  const e = new Date(`${(endDate || startDate)}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 1.0;
  const diff = Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
  return Math.max(1, diff);
}

export class LeaveRequestApiService {
  static getLeaveTypes(specData?: HrSpecData | null): LeaveTypeOption[] {
    if (USE_MOCK_DATA) return [...FALLBACK_LEAVE_TYPES];
    const raw = (specData?.attendanceTypes as Array<Record<string, unknown>> | undefined) ?? [];
    const filtered = raw.filter(
      (t) =>
        Boolean(t.require_approval) &&
        ['paid_leave', 'insurance', 'unpaid'].includes(String(t.category || '')),
    );
    if (!filtered.length) return [...FALLBACK_LEAVE_TYPES];
    return filtered.map((t) => ({
      code: String(t.code || 'P'),
      name: String(t.name || ''),
      category: String(t.category || 'paid_leave'),
      payRatePct: Number(t.pay_rate_pct ?? 100),
      deductAnnualLeave: Boolean(t.deduct_annual_leave),
      keepDiligenceBonus: Boolean(t.keep_diligence_bonus),
      note: String(t.note || ''),
    }));
  }

  static getLeaveRequests(
    params?: { attCode?: string; status?: string; search?: string },
    specData?: HrSpecData | null,
  ): LeaveRequestRecord[] {
    const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];

    let list: LeaveRequestRecord[];
    if (USE_MOCK_DATA) {
      list = [...MOCK_LEAVE_REQUESTS];
    } else {
      const raw =
        ((specData as unknown as { leaveRequests?: Array<Record<string, unknown>> })
          ?.leaveRequests) ?? [];
      list = raw.map((r) => {
        const empCode = String(r.emp_code || '');
        const emp = emps.find((e) => String(e.emp_id) === empCode);
        const dept = emp
          ? depts.find((d) => String(d.dept_id) === String(emp.dept_id || ''))
          : null;
        return {
          id: String(r.req_id || ''),
          reqCode: String(r.req_code || ''),
          empCode,
          empName: String(emp?.full_name || empCode),
          dept: String(dept?.dept_name || emp?.dept_id || '—'),
          attCode: String(r.att_code || 'P'),
          startDate: String(r.start_date || '').slice(0, 10),
          endDate: String(r.end_date || '').slice(0, 10),
          durationType: (String(r.duration_type || 'full') as LeaveDurationType),
          daysCount: Number(r.days_count ?? 1),
          handoverTo: String(r.handover_to || ''),
          reason: String(r.reason || ''),
          rejectReason: String(r.reject_reason || ''),
          status: (String(r.status || 'pending') as LeaveRequestStatus),
        };
      });
    }

    if (!params) return list;
    const q = (params.search || '').trim().toLowerCase();
    return list.filter((r) => {
      if (params.attCode && params.attCode !== 'all' && r.attCode !== params.attCode) return false;
      if (params.status && params.status !== 'all' && r.status !== params.status) return false;
      if (q) {
        const hay = `${r.reqCode} ${r.empCode} ${r.empName} ${r.dept} ${r.reason}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  static getEmployeesLeaveBalance(
    requests: LeaveRequestRecord[],
    leaveTypes: LeaveTypeOption[],
    specData?: HrSpecData | null,
  ): EmployeeLeaveBalance[] {
    const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];

    const deductCodes = new Set(
      leaveTypes.filter((t) => t.deductAnnualLeave).map((t) => t.code),
    );

    return emps.map((e) => {
      const empCode = String(e.emp_id || '');
      const dept = depts.find((d) => String(d.dept_id) === String(e.dept_id || ''));
      const stdLeave = 12;
      const carryOver = 1;
      const empReqs = requests.filter((r) => r.empCode === empCode && deductCodes.has(r.attCode));
      const usedApproved = empReqs
        .filter((r) => r.status === 'approved')
        .reduce((s, r) => s + r.daysCount, 0);
      const pendingDays = empReqs
        .filter((r) => r.status === 'pending')
        .reduce((s, r) => s + r.daysCount, 0);
      const remaining = Math.max(0, stdLeave + carryOver - usedApproved);

      return {
        empCode,
        fullName: String(e.full_name || empCode),
        dept: String(dept?.dept_name || e.dept_id || '—'),
        stdLeave,
        carryOver,
        usedApproved,
        pendingDays,
        remaining,
      };
    });
  }

  static async createLeaveRequest(
    payload: Omit<LeaveRequestRecord, 'id' | 'rejectReason' | 'status'>,
    onSuiteAction?: SuiteActionFn,
  ): Promise<LeaveRequestRecord> {
    const created: LeaveRequestRecord = {
      ...payload,
      id: `NP-${Date.now().toString().slice(-5)}`,
      rejectReason: '',
      status: 'pending',
    };
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'CREATE_LEAVE_REQUEST', ...payload },
        `Đã tạo đơn nghỉ phép ${payload.reqCode}`,
      );
    }
    return created;
  }

  static async approveLeaveRequest(
    req: LeaveRequestRecord,
    deductAnnualLeave: boolean,
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'APPROVE_LEAVE_REQUEST',
          reqId: req.id,
          empCode: req.empCode,
          attCode: req.attCode,
          startDate: req.startDate,
          endDate: req.endDate,
          daysCount: req.daysCount,
          deductAnnualLeave,
        },
        `Đã duyệt đơn ${req.reqCode} & đồng bộ bảng công (${req.attCode})`,
      );
    }
  }

  static async rejectLeaveRequest(
    id: string,
    reason: string,
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'REJECT_LEAVE_REQUEST', reqId: id, reason },
        `Đã từ chối đơn ${id}`,
      );
    }
  }

  static async reopenLeaveRequest(id: string, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'REOPEN_LEAVE_REQUEST', reqId: id },
        `Đã mở lại trạng thái Chờ duyệt cho đơn ${id}`,
      );
    }
  }
}

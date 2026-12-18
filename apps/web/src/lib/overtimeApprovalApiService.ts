import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type OtPayMode = 'salary' | 'comp';
export type OtApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface OvertimeApprovalRecord {
  id: string;
  approvalCode: string;
  resId: string | null;
  empCode: string;
  empName: string;
  dept: string;
  otDate: string;
  otGroup: string;
  attCode: string;
  planHours: number;
  actualHours: number;
  approvedHours: number;
  payMode: OtPayMode;
  status: OtApprovalStatus;
  note: string;
}

export const MOCK_OT_APPROVALS: OvertimeApprovalRecord[] = [
  {
    id: 'DTC-01',
    approvalCode: 'DTC-2026/01',
    resId: 'RES-03',
    empCode: 'NV005',
    empName: 'Vũ Đức Thịnh',
    dept: 'Phòng Tài Chính - Kế Toán',
    otDate: '2026-12-09',
    otGroup: 'TC 1 - NT',
    attCode: 'OT-150',
    planHours: 2.0,
    actualHours: 2.0,
    approvedHours: 2.0,
    payMode: 'salary',
    status: 'approved',
    note: 'Đã đẩy 2.0h vào bảng công TC 1 - NT',
  },
];

export class OvertimeApprovalApiService {
  static list(specData?: HrSpecData | null): OvertimeApprovalRecord[] {
    if (USE_MOCK_DATA) return [...MOCK_OT_APPROVALS];
    const raw =
      ((specData as unknown as { overtimeApprovals?: Array<Record<string, unknown>> })
        ?.overtimeApprovals) ?? [];
    const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];

    return raw.map((r) => {
      const empCode = String(r.emp_code || '');
      const emp = emps.find((e) => String(e.emp_id) === empCode);
      const dept = emp ? depts.find((d) => String(d.dept_id) === String(emp.dept_id || '')) : null;
      return {
        id: String(r.approval_id || ''),
        approvalCode: String(r.approval_code || ''),
        resId: r.res_id ? String(r.res_id) : null,
        empCode,
        empName: String(emp?.full_name || empCode),
        dept: String(dept?.dept_name || emp?.dept_id || '—'),
        otDate: String(r.ot_date || '').slice(0, 10),
        otGroup: String(r.ot_group || 'TC 1 - NT'),
        attCode: String(r.att_code || 'OT-150'),
        planHours: Number(r.plan_hours ?? 0),
        actualHours: Number(r.actual_hours ?? 0),
        approvedHours: Number(r.approved_hours ?? 0),
        payMode: (String(r.pay_mode || 'salary') as OtPayMode),
        status: (String(r.status || 'pending') as OtApprovalStatus),
        note: String(r.note || ''),
      };
    });
  }

  static async approve(rec: OvertimeApprovalRecord, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'APPROVE_OT_APPROVAL',
          approvalId: rec.id,
          approvalCode: rec.approvalCode,
          empCode: rec.empCode,
          otDate: rec.otDate,
          otGroup: rec.otGroup,
          approvedHours: rec.approvedHours,
          payMode: rec.payMode,
        },
        rec.payMode === 'comp'
          ? `Đã duyệt ${rec.approvalCode} & cộng +${rec.approvedHours}h vào quỹ nghỉ bù 3.11`
          : `Đã duyệt ${rec.approvalCode} & đẩy ${rec.approvedHours}h vào ${rec.otGroup}`,
      );
    }
  }

  static async batchApprove(
    items: OvertimeApprovalRecord[],
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'BATCH_APPROVE_OT_APPROVALS',
          items: items.map((r) => ({
            approvalId: r.id,
            approvalCode: r.approvalCode,
            empCode: r.empCode,
            otDate: r.otDate,
            otGroup: r.otGroup,
            approvedHours: r.approvedHours,
            payMode: r.payMode,
          })),
        },
        `Đã duyệt hàng loạt ${items.length} phiếu tăng ca`,
      );
    }
  }

  static async reject(id: string, reason: string, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction({ action: 'REJECT_OT_APPROVAL', approvalId: id, reason }, `Đã từ chối ${id}`);
    }
  }

  static async reopen(id: string, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction({ action: 'REOPEN_OT_APPROVAL', approvalId: id }, `Đã mở lại ${id}`);
    }
  }
}

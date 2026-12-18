import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type CompLeaveStatus = 'pending' | 'approved' | 'rejected';

export interface CompLeaveReqRecord {
  id: string;
  reqCode: string;
  empCode: string;
  empName: string;
  dept: string;
  leaveDate: string;
  startTime: string;
  endTime: string;
  hours: number;
  reason: string;
  status: CompLeaveStatus;
  note: string;
}

export const MOCK_COMP_LEAVE_REQS: CompLeaveReqRecord[] = [
  {
    id: 'DNB-01',
    reqCode: 'DNB-2026/01',
    empCode: 'NV003',
    empName: 'Trần Thu Hà',
    dept: 'Phòng Thiết Kế & Kiến Trúc',
    leaveDate: '2026-12-16',
    startTime: '13:30',
    endTime: '17:30',
    hours: 4.0,
    reason: 'Nghỉ bù chiều thứ 4 sau đợt trực CN',
    status: 'pending',
    note: '',
  },
];

export class CompLeaveReqApiService {
  static list(specData?: HrSpecData | null): CompLeaveReqRecord[] {
    if (USE_MOCK_DATA) return [...MOCK_COMP_LEAVE_REQS];
    const raw =
      ((specData as unknown as { compLeaveRequests?: Array<Record<string, unknown>> })
        ?.compLeaveRequests) ?? [];
    const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];

    return raw.map((r) => {
      const empCode = String(r.emp_code || '');
      const emp = emps.find((e) => String(e.emp_id) === empCode);
      const dept = emp ? depts.find((d) => String(d.dept_id) === String(emp.dept_id || '')) : null;
      return {
        id: String(r.req_id || ''),
        reqCode: String(r.req_code || ''),
        empCode,
        empName: String(emp?.full_name || empCode),
        dept: String(dept?.dept_name || emp?.dept_id || '—'),
        leaveDate: String(r.leave_date || '').slice(0, 10),
        startTime: String(r.start_time || ''),
        endTime: String(r.end_time || ''),
        hours: Number(r.hours ?? 0),
        reason: String(r.reason || ''),
        status: (String(r.status || 'pending') as CompLeaveStatus),
        note: String(r.note || ''),
      };
    });
  }

  static async create(
    payload: Omit<CompLeaveReqRecord, 'id' | 'status' | 'note'>,
    onSuiteAction?: SuiteActionFn,
  ): Promise<CompLeaveReqRecord> {
    const created: CompLeaveReqRecord = {
      ...payload,
      id: `DNB-${Date.now().toString().slice(-5)}`,
      status: 'pending',
      note: '',
    };
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction({ action: 'CREATE_COMP_LEAVE_REQ', ...payload }, `Đã tạo đơn ${payload.reqCode}`);
    }
    return created;
  }

  static async approve(rec: CompLeaveReqRecord, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'APPROVE_COMP_LEAVE_REQ',
          reqId: rec.id,
          reqCode: rec.reqCode,
          empCode: rec.empCode,
          leaveDate: rec.leaveDate,
          hours: rec.hours,
        },
        `Đã duyệt ${rec.reqCode} (-${rec.hours}h quỹ nghỉ bù & đồng bộ NB)`,
      );
    }
  }

  static async reject(id: string, reason: string, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction({ action: 'REJECT_COMP_LEAVE_REQ', reqId: id, reason }, `Đã từ chối ${id}`);
    }
  }
}

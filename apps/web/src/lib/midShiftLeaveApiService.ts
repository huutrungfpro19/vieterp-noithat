import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';
import { AttendanceLogApiService } from './attendanceLogApiService';

export const USE_MOCK_DATA = false;

export type MidShiftModeCode = 'KL' | 'CT' | 'P';
export type MidShiftLeaveStatus = 'pending' | 'approved' | 'rejected';

export interface MidShiftLeaveRecord {
  id: string;
  requestCode: string;
  empCode: string;
  empName: string;
  dept: string;
  shiftCode: string;
  leaveDate: string;
  modeCode: MidShiftModeCode;
  planOut: string;
  planIn: string;
  planMins: number;
  actualOut: string | null;
  actualIn: string | null;
  actualMins: number | null;
  deviceCode: string | null;
  reason: string;
  status: MidShiftLeaveStatus;
  note: string;
}

export const MID_SHIFT_MODE_META: Record<
  MidShiftModeCode,
  {
    code: MidShiftModeCode;
    label: string;
    deductWork: boolean;
    ruleText: string;
    bg: string;
    color: string;
    border: string;
  }
> = {
  KL: {
    code: 'KL',
    label: 'Việc riêng (Trừ phút công)',
    deductWork: true,
    ruleText:
      'deduct_work = true: Khi duyệt sẽ cộng số phút nghỉ thực tế (hoặc phút xin) vào cột "Trừ công làm việc (phút)" trên daily_attendance_sheets.',
    bg: '#FEF2F2',
    color: '#B91C1C',
    border: '#FECACA',
  },
  CT: {
    code: 'CT',
    label: 'Công việc ngoài / Gặp khách',
    deductWork: false,
    ruleText:
      'deduct_work = false: Giữ nguyên 100% giờ công trên bảng công hằng ngày nếu được Quản lý duyệt.',
    bg: '#EFF6FF',
    color: '#1D4ED8',
    border: '#BFDBFE',
  },
  P: {
    code: 'P',
    label: 'Trừ quỹ phép theo giờ',
    deductWork: false,
    ruleText:
      'deduct_work = false: Quy đổi trừ vào quỹ phép năm (0.25 hoặc 0.5 ngày phép), không trừ lương.',
    bg: '#ECFDF5',
    color: '#047857',
    border: '#A7F3D0',
  },
};

export const MID_SHIFT_STATUS_META: Record<
  MidShiftLeaveStatus,
  { label: string; bg: string; color: string; border: string }
> = {
  pending: { label: 'Chờ duyệt', bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
  approved: { label: 'Đã duyệt', bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' },
  rejected: { label: 'Từ chối', bg: '#FEF2F2', color: '#B91C1C', border: '#FECACA' },
};

export const MOCK_MID_SHIFT_LEAVES: MidShiftLeaveRecord[] = [
  {
    id: 'NGG-01',
    requestCode: 'NGG-2026/01',
    empCode: 'NV003',
    empName: 'Trần Thu Hà',
    dept: 'Phòng Thiết Kế & Kiến Trúc',
    shiftCode: 'CA_HC',
    leaveDate: '2026-12-10',
    modeCode: 'CT',
    planOut: '14:00',
    planIn: '16:00',
    planMins: 120,
    actualOut: '13:58',
    actualIn: '16:05',
    actualMins: 127,
    deviceCode: 'MC-VP-01',
    reason: 'Đi xem mẫu đá Quartz tại showroom đối tác',
    status: 'approved',
    note: 'Hưởng 100% công (Công việc ngoài)',
  },
  {
    id: 'NGG-02',
    requestCode: 'NGG-2026/02',
    empCode: 'NV004',
    empName: 'Lê Hoàng Nam',
    dept: 'Xưởng Sản Xuất Nội Thất',
    shiftCode: 'CA_XSX',
    leaveDate: '2026-12-10',
    modeCode: 'KL',
    planOut: '09:30',
    planIn: '10:30',
    planMins: 60,
    actualOut: '09:28',
    actualIn: '10:52',
    actualMins: 84,
    deviceCode: 'MC-X1-01',
    reason: 'Về nhà xử lý việc gia đình đột xuất',
    status: 'pending',
    note: 'Cảnh báo: Thực tế 84p (vượt 24p so với giờ xin)',
  },
];

export function calcDiffMins(outTime?: string | null, inTime?: string | null): number | null {
  if (!outTime || !inTime || !outTime.includes(':') || !inTime.includes(':')) return null;
  const [oh, om] = outTime.split(':').map(Number);
  const [ih, im] = inTime.split(':').map(Number);
  if ([oh, om, ih, im].some((n) => Number.isNaN(n))) return null;
  const diff = ih * 60 + im - (oh * 60 + om);
  return diff > 0 ? diff : null;
}

export class MidShiftLeaveApiService {
  static fetchInitData(specData?: HrSpecData | null): {
    requests: MidShiftLeaveRecord[];
    employees: Array<{ empCode: string; fullName: string; dept: string; shiftCode: string }>;
    devices: Array<{ code: string; name: string }>;
  } {
    const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];
    const devs = (specData?.attendanceDevices as Array<Record<string, unknown>> | undefined) ?? [];

    const employeeList = emps.map((e) => {
      const dept = depts.find((d) => String(d.dept_id) === String(e.dept_id || ''));
      return {
        empCode: String(e.emp_id || ''),
        fullName: String(e.full_name || ''),
        dept: String(dept?.dept_name || e.dept_id || '—'),
        shiftCode: String(e.shift_code || 'CA_HC').replace('-', '_'),
      };
    });

    const deviceList = devs.map((d) => ({
      code: String(d.code || ''),
      name: String(d.name || ''),
    }));

    if (USE_MOCK_DATA) {
      return {
        requests: [...MOCK_MID_SHIFT_LEAVES],
        employees: employeeList,
        devices: deviceList,
      };
    }

    const raw =
      ((specData as unknown as { midShiftLeaveRequests?: Array<Record<string, unknown>> })
        ?.midShiftLeaveRequests) ?? [];

    const requests: MidShiftLeaveRecord[] = raw.map((r) => {
      const empCode = String(r.emp_code || '');
      const emp = employeeList.find((x) => x.empCode === empCode);
      const actualOut = r.actual_out ? String(r.actual_out) : null;
      const actualIn = r.actual_in ? String(r.actual_in) : null;
      return {
        id: String(r.req_id || ''),
        requestCode: String(r.request_code || ''),
        empCode,
        empName: emp?.fullName || empCode,
        dept: emp?.dept || '—',
        shiftCode: emp?.shiftCode || 'CA_HC',
        leaveDate: String(r.leave_date || '').slice(0, 10),
        modeCode: (String(r.mode_code || 'KL') as MidShiftModeCode),
        planOut: String(r.plan_out || ''),
        planIn: String(r.plan_in || ''),
        planMins: Number(r.plan_mins ?? 0),
        actualOut,
        actualIn,
        actualMins: calcDiffMins(actualOut, actualIn),
        deviceCode: r.device_code ? String(r.device_code) : null,
        reason: String(r.reason || ''),
        status: (String(r.status || 'pending') as MidShiftLeaveStatus),
        note: String(r.note || ''),
      };
    });

    return {
      requests,
      employees: employeeList,
      devices: deviceList,
    };
  }

  static async create(
    payload: Omit<MidShiftLeaveRecord, 'id' | 'actualOut' | 'actualIn' | 'actualMins' | 'status' | 'note'>,
    onSuiteAction?: SuiteActionFn,
  ): Promise<MidShiftLeaveRecord> {
    const created: MidShiftLeaveRecord = {
      ...payload,
      id: `NGG-${Date.now().toString().slice(-5)}`,
      actualOut: null,
      actualIn: null,
      actualMins: null,
      status: 'pending',
      note: '',
    };
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'CREATE_MID_SHIFT_LEAVE', ...payload },
        `Đã tạo đơn nghỉ giữa giờ ${payload.requestCode}`,
      );
    }
    return created;
  }

  static async approve(rec: MidShiftLeaveRecord, onSuiteAction?: SuiteActionFn): Promise<void> {
    const effectiveMins = rec.actualMins ?? rec.planMins;
    const outTime = rec.actualOut || rec.planOut;
    const inTime = rec.actualIn || rec.planIn;
    const note =
      rec.modeCode === 'KL'
        ? `Đã duyệt • Trừ ${effectiveMins} phút công`
        : rec.modeCode === 'P'
          ? `Đã duyệt • Trừ ${effectiveMins >= 180 ? 0.5 : 0.25} ngày phép năm`
          : 'Đã duyệt • Giữ nguyên 100% công';

    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'APPROVE_MID_SHIFT_LEAVE',
          reqId: rec.id,
          modeCode: rec.modeCode,
          empCode: rec.empCode,
          leaveDate: rec.leaveDate,
          effectiveMins,
          outTime,
          inTime,
          note,
        },
        `Đã duyệt đơn ${rec.requestCode} & đồng bộ bảng công`,
      );
    }
  }

  static async reject(id: string, reason: string, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'REJECT_MID_SHIFT_LEAVE', reqId: id, reason },
        `Đã từ chối đơn ${id}`,
      );
    }
  }

  static async reopen(id: string, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'REOPEN_MID_SHIFT_LEAVE', reqId: id },
        `Đã mở lại trạng thái Chờ duyệt cho ${id}`,
      );
    }
  }

  static async syncActualPunches(
    requests: MidShiftLeaveRecord[],
    specData?: HrSpecData | null,
    onSuiteAction?: SuiteActionFn,
  ): Promise<MidShiftLeaveRecord[]> {
    const machineLogs = AttendanceLogApiService.getLogs(undefined, specData).filter(
      (l) => !l.isDuplicate && Boolean(l.empCode),
    );
    const updates: Array<{
      reqId: string;
      actualOut: string | null;
      actualIn: string | null;
      deviceCode: string | null;
      note: string;
    }> = [];

    const next = requests.map((req) => {
      if (req.actualOut && req.actualIn) return req;
      const dayPunches = machineLogs
        .filter(
          (l) =>
            l.empCode === req.empCode &&
            l.date === req.leaveDate &&
            l.time.slice(0, 5) > '08:30' &&
            l.time.slice(0, 5) < '17:00',
        )
        .sort((a, b) => a.time.localeCompare(b.time));

      if (dayPunches.length >= 2) {
        const aOut = dayPunches[0].time.slice(0, 5);
        const aIn = dayPunches[dayPunches.length - 1].time.slice(0, 5);
        const aMins = calcDiffMins(aOut, aIn);
        const diff = aMins !== null ? aMins - req.planMins : 0;
        const note =
          diff > 0
            ? `Cảnh báo: Thực tế ${aMins}p (vượt ${diff}p so với giờ xin)`
            : `Đã khớp log máy ${dayPunches[0].deviceCode}`;
        updates.push({
          reqId: req.id,
          actualOut: aOut,
          actualIn: aIn,
          deviceCode: dayPunches[0].deviceCode,
          note,
        });
        return {
          ...req,
          actualOut: aOut,
          actualIn: aIn,
          actualMins: aMins,
          deviceCode: dayPunches[0].deviceCode,
          note,
        };
      }
      return req;
    });

    if (!USE_MOCK_DATA && onSuiteAction && updates.length > 0) {
      await onSuiteAction(
        { action: 'SYNC_MID_SHIFT_PUNCHES', updates },
        `Đã đối chiếu cập nhật ${updates.length} đơn từ log máy chấm công`,
      );
    }
    return next;
  }
}

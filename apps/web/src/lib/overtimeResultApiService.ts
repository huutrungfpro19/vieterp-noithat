import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';
import { calcHoursBetween } from './overtimeRegApiService';
import { AttendanceLogApiService } from './attendanceLogApiService';
import { MobileAttendanceApiService } from './mobileAttendanceApiService';

export const USE_MOCK_DATA = false;

export type OtResultState = 'matched' | 'diff' | 'sent';

export interface OvertimeResultRecord {
  id: string;
  resCode: string;
  regId: string | null;
  empCode: string;
  empName: string;
  dept: string;
  otDate: string;
  otGroup: string;
  attCode: string;
  planStart: string;
  planEnd: string;
  planHours: number;
  actualStart: string | null;
  actualEnd: string | null;
  actualHours: number;
  diffHours: number;
  deviceCode: string | null;
  state: OtResultState;
  note: string;
}

export const MOCK_OT_RESULTS: OvertimeResultRecord[] = [
  {
    id: 'RES-01',
    resCode: 'KQTC-2026/01',
    regId: 'REG-01',
    empCode: 'NV004',
    empName: 'Lê Hoàng Nam',
    dept: 'Xưởng Sản Xuất Nội Thất',
    otDate: '2026-12-10',
    otGroup: 'TC 1 - NT',
    attCode: 'OT-150',
    planStart: '17:30',
    planEnd: '20:30',
    planHours: 3.0,
    actualStart: '17:30',
    actualEnd: '20:25',
    actualHours: 2.92,
    diffHours: -0.08,
    deviceCode: 'MC-X1-01',
    state: 'matched',
    note: 'Khớp giờ quẹt máy Xưởng 1',
  },
];

export class OvertimeResultApiService {
  static list(specData?: HrSpecData | null): OvertimeResultRecord[] {
    if (USE_MOCK_DATA) return [...MOCK_OT_RESULTS];
    const raw =
      ((specData as unknown as { overtimeResults?: Array<Record<string, unknown>> })
        ?.overtimeResults) ?? [];
    const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];

    return raw.map((r) => {
      const empCode = String(r.emp_code || '');
      const emp = emps.find((e) => String(e.emp_id) === empCode);
      const dept = emp ? depts.find((d) => String(d.dept_id) === String(emp.dept_id || '')) : null;
      const planStart = String(r.plan_start || '');
      const planEnd = String(r.plan_end || '');
      const actualStart = r.actual_start ? String(r.actual_start) : null;
      const actualEnd = r.actual_end ? String(r.actual_end) : null;
      const planHours = calcHoursBetween(planStart, planEnd);
      const actualHours = actualStart && actualEnd ? calcHoursBetween(actualStart, actualEnd) : 0;
      const diffHours = Math.round((actualHours - planHours) * 100) / 100;
      return {
        id: String(r.res_id || ''),
        resCode: String(r.res_code || ''),
        regId: r.reg_id ? String(r.reg_id) : null,
        empCode,
        empName: String(emp?.full_name || empCode),
        dept: String(dept?.dept_name || emp?.dept_id || '—'),
        otDate: String(r.ot_date || '').slice(0, 10),
        otGroup: String(r.ot_group || 'TC 1 - NT'),
        attCode: String(r.att_code || 'OT-150'),
        planStart,
        planEnd,
        planHours,
        actualStart,
        actualEnd,
        actualHours,
        diffHours,
        deviceCode: r.device_code ? String(r.device_code) : null,
        state: (String(r.state || 'matched') as OtResultState),
        note: String(r.note || ''),
      };
    });
  }

  static async syncFromMachineLogs(
    results: OvertimeResultRecord[],
    specData?: HrSpecData | null,
    onSuiteAction?: SuiteActionFn,
  ): Promise<OvertimeResultRecord[]> {
    const machineLogs = AttendanceLogApiService.getLogs(undefined, specData).filter(
      (l) => !l.isDuplicate && Boolean(l.empCode),
    );
    const mobileLogs = MobileAttendanceApiService.getMobileLogs(
      { status: 'approved' },
      specData,
    );

    const updated: OvertimeResultRecord[] = [];
    for (const r of results) {
      if (r.state === 'sent') {
        updated.push(r);
        continue;
      }
      const punches = [
        ...machineLogs
          .filter((l) => l.empCode === r.empCode && l.date === r.otDate)
          .map((l) => ({ time: l.time.slice(0, 5), dev: l.deviceCode })),
        ...mobileLogs
          .filter((m) => m.empCode === r.empCode && m.date === r.otDate)
          .map((m) => ({ time: m.time.slice(0, 5), dev: 'APP-GPS-01' })),
      ].sort((a, b) => a.time.localeCompare(b.time));

      if (punches.length > 0) {
        const last = punches[punches.length - 1];
        const aStart = r.actualStart || r.planStart;
        const aEnd = last.time > aStart ? last.time : r.actualEnd;
        const aHours = aStart && aEnd ? calcHoursBetween(aStart, aEnd) : 0;
        const diff = Math.round((aHours - r.planHours) * 100) / 100;
        const nextState: OtResultState =
          !aEnd || Math.abs(diff) > 0.25 ? 'diff' : 'matched';
        const note = !aEnd
          ? 'Thiếu log quẹt ra OT'
          : Math.abs(diff) > 0.25
            ? `Chênh lệch ${diff > 0 ? '+' : ''}${diff}h (> 0.25h)`
            : `Khớp log ${last.dev}`;
        const nextRec = {
          ...r,
          actualStart: aStart,
          actualEnd: aEnd,
          actualHours: aHours,
          diffHours: diff,
          deviceCode: last.dev,
          state: nextState,
          note,
        };
        updated.push(nextRec);
        if (!USE_MOCK_DATA && onSuiteAction) {
          await onSuiteAction(
            {
              action: 'ADJUST_OT_RESULT',
              resId: r.id,
              actualStart: aStart,
              actualEnd: aEnd || '',
              deviceCode: last.dev,
              state: nextState,
              note,
            },
            `Đã đồng bộ log cho ${r.resCode}`,
          );
        }
      } else {
        updated.push(r);
      }
    }
    return updated;
  }

  static async adjustActualTime(
    resId: string,
    payload: { actualStart: string; actualEnd: string; deviceCode: string; note: string; planHours: number },
    onSuiteAction?: SuiteActionFn,
  ): Promise<{ actualHours: number; diffHours: number; state: OtResultState }> {
    const actualHours = calcHoursBetween(payload.actualStart, payload.actualEnd);
    const diffHours = Math.round((actualHours - payload.planHours) * 100) / 100;
    const state: OtResultState = Math.abs(diffHours) > 0.25 ? 'diff' : 'matched';
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        { action: 'ADJUST_OT_RESULT', resId, ...payload, state },
        `Đã hiệu chỉnh giờ thực tế cho ${resId}`,
      );
    }
    return { actualHours, diffHours, state };
  }

  static async sendToApproval39(rec: OvertimeResultRecord, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'SEND_OT_RESULT_TO_39',
          resId: rec.id,
          resCode: rec.resCode,
          empCode: rec.empCode,
          otDate: rec.otDate,
          otGroup: rec.otGroup,
          attCode: rec.attCode,
          planHours: rec.planHours,
          actualHours: rec.actualHours,
          approvedHours: rec.actualHours || rec.planHours,
        },
        `Đã chuyển ${rec.resCode} sang 3.9 Duyệt tăng ca`,
      );
    }
  }
}

import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type TravelTripStatus = 'pending' | 'approved';

export interface TravelTimeRecord {
  id: string;
  tripCode: string;
  empCode: string;
  empName: string;
  dept: string;
  travelDate: string;
  routeName: string;
  startTime: string;
  endTime: string;
  hours: number;
  status: TravelTripStatus;
  note: string;
}

export const MOCK_TRAVEL_TRIPS: TravelTimeRecord[] = [
  {
    id: 'DD-01',
    tripCode: 'DD-2026/01',
    empCode: 'NV006',
    empName: 'Phạm Quốc Huy',
    dept: 'Đội Thi Công Công Trình',
    travelDate: '2026-12-10',
    routeName: 'Xưởng Củ Chi ↔ Công trình Biệt thự Thảo Điền Q2',
    startTime: '06:30',
    endTime: '07:30',
    hours: 1.0,
    status: 'approved',
    note: 'Đã chốt vào cột Tăng ca đi đường',
  },
];

export class TravelTimeApiService {
  static list(specData?: HrSpecData | null): TravelTimeRecord[] {
    if (USE_MOCK_DATA) return [...MOCK_TRAVEL_TRIPS];
    const raw =
      ((specData as unknown as { travelTimeSummaries?: Array<Record<string, unknown>> })
        ?.travelTimeSummaries) ?? [];
    const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];

    return raw.map((r) => {
      const empCode = String(r.emp_code || '');
      const emp = emps.find((e) => String(e.emp_id) === empCode);
      const dept = emp ? depts.find((d) => String(d.dept_id) === String(emp.dept_id || '')) : null;
      return {
        id: String(r.trip_id || ''),
        tripCode: String(r.trip_code || ''),
        empCode,
        empName: String(emp?.full_name || empCode),
        dept: String(dept?.dept_name || emp?.dept_id || '—'),
        travelDate: String(r.travel_date || '').slice(0, 10),
        routeName: String(r.route_name || ''),
        startTime: String(r.start_time || ''),
        endTime: String(r.end_time || ''),
        hours: Number(r.hours ?? 0),
        status: (String(r.status || 'pending') as TravelTripStatus),
        note: String(r.note || ''),
      };
    });
  }

  static async create(
    payload: Omit<TravelTimeRecord, 'id' | 'status' | 'note'>,
    onSuiteAction?: SuiteActionFn,
  ): Promise<TravelTimeRecord> {
    const created: TravelTimeRecord = {
      ...payload,
      id: `DD-${Date.now().toString().slice(-5)}`,
      status: 'pending',
      note: 'Chờ chốt bảng công',
    };
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction({ action: 'CREATE_TRAVEL_TIME', ...payload }, `Đã tạo phiếu ${payload.tripCode}`);
    }
    return created;
  }

  static async approveToTimesheet(rec: TravelTimeRecord, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (!USE_MOCK_DATA && onSuiteAction) {
      await onSuiteAction(
        {
          action: 'APPROVE_TRAVEL_TIME',
          tripId: rec.id,
          empCode: rec.empCode,
          travelDate: rec.travelDate,
          hours: rec.hours,
        },
        `Đã chốt ${rec.tripCode} (+${rec.hours}h) vào cột Tăng ca đi đường`,
      );
    }
  }
}

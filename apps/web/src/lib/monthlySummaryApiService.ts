export const USE_MOCK_DATA = false;

export interface MonthlyAttendanceSummaryRecord {
  id: string;
  summary_id: string;
  emp_code: string;
  period_month: string;
  std_days: number;
  x_work_days: number;
  p_leave_days: number;
  nb_leave_days: number;
  kl_leave_days: number;
  deduct_mins: number;
  ot_150_hours: number;
  ot_200_hours: number;
  ot_300_hours: number;
  travel_hours: number;
  payable_days: number;
  is_locked: boolean;
  locked_at?: string | null;
  locked_by?: string;
}

export class MonthlySummaryApiService {
  static async list(periodMonth = '2026-12'): Promise<MonthlyAttendanceSummaryRecord[]> {
    const res = await fetch('/api/v1/hrm/suite');
    if (!res.ok) throw new Error('Không tải được bảng tổng hợp công tháng');
    const data = await res.json();
    const rows = (data.monthlyAttendanceSummaries ?? []) as Record<string, unknown>[];
    return rows
      .filter((r) => String(r.period_month ?? '2026-12') === periodMonth)
      .map((r) => ({
        id: String(r.summary_id ?? r.id ?? ''),
        summary_id: String(r.summary_id ?? ''),
        emp_code: String(r.emp_code ?? ''),
        period_month: String(r.period_month ?? '2026-12'),
        std_days: Number(r.std_days ?? 26),
        x_work_days: Number(r.x_work_days ?? 0),
        p_leave_days: Number(r.p_leave_days ?? 0),
        nb_leave_days: Number(r.nb_leave_days ?? 0),
        kl_leave_days: Number(r.kl_leave_days ?? 0),
        deduct_mins: Number(r.deduct_mins ?? 0),
        ot_150_hours: Number(r.ot_150_hours ?? 0),
        ot_200_hours: Number(r.ot_200_hours ?? 0),
        ot_300_hours: Number(r.ot_300_hours ?? 0),
        travel_hours: Number(r.travel_hours ?? 0),
        payable_days: Number(r.payable_days ?? 0),
        is_locked: Boolean(r.is_locked),
        locked_at: r.locked_at ? String(r.locked_at) : null,
        locked_by: String(r.locked_by ?? ''),
      }));
  }

  static async recalculate(periodMonth = '2026-12') {
    const res = await fetch('/api/v1/hrm/suite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'RECALC_MONTHLY_SUMMARY', periodMonth }),
    });
    if (!res.ok) throw new Error('Tính lại công tháng thất bại');
    return res.json();
  }

  static async setLock(params: { periodMonth?: string; summaryId?: string; isLocked: boolean }) {
    const res = await fetch('/api/v1/hrm/suite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'LOCK_MONTHLY_SUMMARY', ...params }),
    });
    if (!res.ok) throw new Error('Cập nhật khóa công tháng thất bại');
    return res.json();
  }
}

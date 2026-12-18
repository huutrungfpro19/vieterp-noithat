export const USE_MOCK_DATA = false;

export interface AnnualLeaveSummaryRecord {
  id: string;
  summary_id: string;
  emp_code: string;
  leave_year: number;
  carry_over_days: number;
  standard_days: number;
  seniority_days: number;
  total_granted: number;
  used_days: number;
  remaining_days: number;
}

export class AnnualLeaveSummaryApiService {
  static async list(leaveYear = 2026): Promise<AnnualLeaveSummaryRecord[]> {
    const res = await fetch('/api/v1/hrm/suite');
    if (!res.ok) throw new Error('Không tải được tổng hợp phép năm');
    const data = await res.json();
    const rows = (data.annualLeaveSummaries ?? []) as Record<string, unknown>[];
    return rows
      .filter((r) => Number(r.leave_year ?? 2026) === leaveYear)
      .map((r) => ({
        id: String(r.summary_id ?? r.id ?? ''),
        summary_id: String(r.summary_id ?? ''),
        emp_code: String(r.emp_code ?? ''),
        leave_year: Number(r.leave_year ?? 2026),
        carry_over_days: Number(r.carry_over_days ?? 0),
        standard_days: Number(r.standard_days ?? 12),
        seniority_days: Number(r.seniority_days ?? 0),
        total_granted: Number(r.total_granted ?? 12),
        used_days: Number(r.used_days ?? 0),
        remaining_days: Number(r.remaining_days ?? 12),
      }));
  }

  static async grantMonthly(leaveYear = 2026, days = 1.0) {
    const res = await fetch('/api/v1/hrm/suite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'GRANT_MONTHLY_LEAVE', leaveYear, days }),
    });
    if (!res.ok) throw new Error('Cấp phép định kỳ thất bại');
    return res.json();
  }
}

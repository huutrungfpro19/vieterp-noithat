export const USE_MOCK_DATA = false;

export interface DailyAttendanceSummaryRecord {
  id: string;
  summary_id: string;
  emp_code: string;
  period_month: string;
  day_of_month: number;
  day_type: 'NT' | 'CN' | 'NL';
  attendance_symbol: string;
  ot_hours: number;
  source_ref: string;
  note: string;
}

export class DailySummaryApiService {
  static async list(periodMonth = '2026-12'): Promise<DailyAttendanceSummaryRecord[]> {
    const res = await fetch('/api/v1/hrm/suite');
    if (!res.ok) throw new Error('Không tải được bảng tổng hợp công ngày');
    const data = await res.json();
    const rows = (data.dailyAttendanceSummaries ?? []) as Record<string, unknown>[];
    return rows
      .filter((r) => String(r.period_month ?? '2026-12') === periodMonth)
      .map((r) => ({
        id: String(r.summary_id ?? r.id ?? ''),
        summary_id: String(r.summary_id ?? ''),
        emp_code: String(r.emp_code ?? ''),
        period_month: String(r.period_month ?? '2026-12'),
        day_of_month: Number(r.day_of_month ?? 1),
        day_type: (String(r.day_type ?? 'NT') as 'NT' | 'CN' | 'NL'),
        attendance_symbol: String(r.attendance_symbol ?? 'X'),
        ot_hours: Number(r.ot_hours ?? 0),
        source_ref: String(r.source_ref ?? ''),
        note: String(r.note ?? ''),
      }));
  }

  static async syncFromSources(periodMonth = '2026-12') {
    const res = await fetch('/api/v1/hrm/suite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'SYNC_DAILY_SUMMARIES', periodMonth }),
    });
    if (!res.ok) throw new Error('Đồng bộ công ngày thất bại');
    return res.json();
  }
}

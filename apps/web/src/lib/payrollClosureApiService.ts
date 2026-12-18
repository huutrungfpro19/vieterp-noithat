export const USE_MOCK_DATA = false;

export interface PayrollChecklistItem {
  key: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface PayrollPeriodClosureRecord {
  id: string;
  closure_id: string;
  period_month: string;
  is_closed: boolean;
  closed_at: string | null;
  closed_by: string;
  checklist_json: PayrollChecklistItem[];
  note: string;
}

export class PayrollClosureApiService {
  static async check(periodMonth = '2026-12') {
    const res = await fetch('/api/v1/hrm/suite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'CHECK_PAYROLL_CLOSURE', periodMonth }),
    });
    if (!res.ok) throw new Error('Kiểm tra điều kiện chốt kỳ lương thất bại');
    return res.json();
  }

  static async close(periodMonth = '2026-12') {
    const res = await fetch('/api/v1/hrm/suite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'CLOSE_PAYROLL_PERIOD', periodMonth }),
    });
    if (!res.ok) throw new Error('Chưa đạt đủ 5/5 điều kiện chốt kỳ lương');
    return res.json();
  }

  static async reopen(periodMonth = '2026-12') {
    const res = await fetch('/api/v1/hrm/suite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'REOPEN_PAYROLL_PERIOD', periodMonth }),
    });
    if (!res.ok) throw new Error('Mở khóa kỳ lương thất bại');
    return res.json();
  }
}

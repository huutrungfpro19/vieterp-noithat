export const USE_MOCK_DATA = false;

export interface PayrollCalcRecord {
  id: string;
  calc_id: string;
  period_month: string;
  emp_code: string;
  std_days: number;
  work_days: number;
  base_salary: number;
  work_salary: number;
  allowance_total: number;
  ot_pay: number;
  gross_salary: number;
  bhxh_base: number;
  bhxh_deduct: number;
  late_deduct: number;
  net_salary: number;
  is_published: boolean;
  breakdown_json: Record<string, number>;
}

export class PayrollCalcApiService {
  static async recalculate(periodMonth = '2026-12') {
    const res = await fetch('/api/v1/hrm/suite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'RECALC_PAYROLL_46', periodMonth }),
    });
    if (!res.ok) throw new Error('Tính lương thất bại');
    return res.json();
  }

  static async publishPayslips(periodMonth = '2026-12') {
    const res = await fetch('/api/v1/hrm/suite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'PUBLISH_PAYSLIPS_47', periodMonth }),
    });
    if (!res.ok) throw new Error('Xuất phiếu lương sang 4.7 thất bại');
    return res.json();
  }
}

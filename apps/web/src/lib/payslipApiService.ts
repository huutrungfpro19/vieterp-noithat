export const USE_MOCK_DATA = false;

export interface HrPayslipRecord {
  payslip_code: string;
  period_month: string;
  emp_code: string;
  work_days: number;
  std_days: number;
  base_salary: number;
  work_salary: number;
  allowance_total: number;
  ot_pay: number;
  bhxh_deduct: number;
  late_deduct: number;
  net_salary: number;
  is_sent: boolean;
  sent_at: string | null;
}

export class PayslipApiService {
  static async sendOne(payslipCode: string) {
    const res = await fetch('/api/v1/hrm/suite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'SEND_PAYSLIP', payslipCode }),
    });
    if (!res.ok) throw new Error('Gửi phiếu lương thất bại');
    return res.json();
  }

  static async sendAll(periodMonth = '2026-12') {
    const res = await fetch('/api/v1/hrm/suite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'SEND_ALL_PAYSLIPS', periodMonth }),
    });
    if (!res.ok) throw new Error('Gửi tất cả phiếu lương thất bại');
    return res.json();
  }
}

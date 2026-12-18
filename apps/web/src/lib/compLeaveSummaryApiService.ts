import type { HrSpecData } from '@/components/HrSuiteModule';

export const USE_MOCK_DATA = false;

export interface CompLeaveBalanceRecord {
  id: string;
  empCode: string;
  empName: string;
  block: 'Văn phòng' | 'Sản xuất';
  dept: string;
  periodMonth: string;
  openHours: number;
  accruedHours: number;
  usedHours: number;
  remainHours: number;
}

export interface CompLeaveLedgerRecord {
  id: string;
  empCode: string;
  refCode: string;
  transDate: string;
  transType: '+' | '-';
  hours: number;
  description: string;
}

export const MOCK_COMP_BALANCES: CompLeaveBalanceRecord[] = [
  {
    id: 'BAL-NV003',
    empCode: 'NV003',
    empName: 'Trần Thu Hà',
    block: 'Văn phòng',
    dept: 'Phòng Thiết Kế & Kiến Trúc',
    periodMonth: '2026-12',
    openHours: 4,
    accruedHours: 4,
    usedHours: 0,
    remainHours: 8,
  },
];

export const MOCK_COMP_LEDGER: CompLeaveLedgerRecord[] = [
  {
    id: 'LDG-01',
    empCode: 'NV003',
    refCode: 'DTC-2026/03',
    transDate: '2026-12-08',
    transType: '+',
    hours: 4,
    description: 'Quy đổi tăng ca trực shopdrawing sang nghỉ bù',
  },
];

export class CompLeaveSummaryApiService {
  static listBalances(specData?: HrSpecData | null): CompLeaveBalanceRecord[] {
    if (USE_MOCK_DATA) return [...MOCK_COMP_BALANCES];
    const raw =
      ((specData as unknown as { compLeaveBalances?: Array<Record<string, unknown>> })
        ?.compLeaveBalances) ?? [];
    const emps = (specData?.employees as Array<Record<string, unknown>> | undefined) ?? [];
    const depts = (specData?.departments as Array<Record<string, unknown>> | undefined) ?? [];

    return raw.map((r) => {
      const empCode = String(r.emp_code || '');
      const emp = emps.find((e) => String(e.emp_id) === empCode);
      const dept = emp ? depts.find((d) => String(d.dept_id) === String(emp.dept_id || '')) : null;
      const deptName = String(dept?.dept_name || emp?.dept_id || '—');
      const block: 'Văn phòng' | 'Sản xuất' =
        deptName.includes('Xưởng') || deptName.includes('Thi Công') ? 'Sản xuất' : 'Văn phòng';
      const openHours = Number(r.open_hours ?? 0);
      const accruedHours = Number(r.accrued_hours ?? 0);
      const usedHours = Number(r.used_hours ?? 0);
      const remainHours = Number(r.remain_hours ?? openHours + accruedHours - usedHours);
      return {
        id: String(r.bal_id || ''),
        empCode,
        empName: String(emp?.full_name || empCode),
        block,
        dept: deptName,
        periodMonth: String(r.period_month || '2026-12'),
        openHours,
        accruedHours,
        usedHours,
        remainHours,
      };
    });
  }

  static listLedger(specData?: HrSpecData | null): CompLeaveLedgerRecord[] {
    if (USE_MOCK_DATA) return [...MOCK_COMP_LEDGER];
    const raw =
      ((specData as unknown as { compLeaveLedger?: Array<Record<string, unknown>> })
        ?.compLeaveLedger) ?? [];
    return raw.map((r) => ({
      id: String(r.ledger_id || ''),
      empCode: String(r.emp_code || ''),
      refCode: String(r.ref_code || ''),
      transDate: String(r.trans_date || '').slice(0, 10),
      transType: (String(r.trans_type || '+') as '+' | '-'),
      hours: Number(r.hours ?? 0),
      description: String(r.description || ''),
    }));
  }
}

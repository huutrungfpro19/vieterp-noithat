export const USE_MOCK_DATA = false;

export interface AnnualLeaveDetailRecord {
  id: string;
  detail_id: string;
  trans_date: string;
  ref_code: string;
  emp_code: string;
  trans_type: '+' | '-';
  days: number;
  description: string;
}

export class AnnualLeaveDetailApiService {
  static async list(): Promise<AnnualLeaveDetailRecord[]> {
    const res = await fetch('/api/v1/hrm/suite');
    if (!res.ok) throw new Error('Không tải được chi tiết phép năm');
    const data = await res.json();
    const rows = (data.annualLeaveDetails ?? []) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.detail_id ?? r.id ?? ''),
      detail_id: String(r.detail_id ?? ''),
      trans_date: String(r.trans_date ?? ''),
      ref_code: String(r.ref_code ?? ''),
      emp_code: String(r.emp_code ?? ''),
      trans_type: (String(r.trans_type ?? '+') as '+' | '-'),
      days: Number(r.days ?? 0),
      description: String(r.description ?? ''),
    }));
  }
}

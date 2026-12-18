export const USE_MOCK_DATA = false;

export interface TrainingCourseRecord {
  course_code: string;
  course_name: string;
  group_name: string;
  delivery_type: string;
  duration_hours: number;
  estimated_cost: number;
  validity_months: number;
  material_url: string;
}

export interface PositionCompetencyRecord {
  comp_id: string;
  position_id: string;
  position_name: string;
  department_group: string;
  required_course_codes: string[];
  upgrade_condition: string;
  gap_employee_count: number;
}

export interface TrainingNeedRecord {
  request_code: string;
  department: string;
  proposer_id: string;
  course_code: string;
  trainee_count: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface TrainingClassRecord {
  class_code: string;
  course_code: string;
  need_id: string;
  start_date: string;
  time_range: string;
  location: string;
  trainer_name: string;
  trainee_ids: string[];
  budget: number;
  status: 'planned' | 'ongoing' | 'done';
}

export interface TrainingAttendanceRecord {
  att_id: string;
  class_code: string;
  employee_id: string;
  status: 'present' | 'excused' | 'absent';
  actual_hours: number;
  sync_to_timesheet: boolean;
  timesheet_code: string;
  note: string;
}

export interface TrainingResultRecord {
  result_id: string;
  class_code: string;
  employee_id: string;
  course_code: string;
  theory_score: number;
  practice_score: number;
  total_score: number;
  passed: boolean;
  cert_code: string;
  issue_date: string | null;
  expiry_date: string | null;
}

export interface TrainingCommitmentRecord {
  doc_no: string;
  employee_id: string;
  course_name: string;
  training_cost: number;
  total_months: number;
  elapsed_months: number;
  start_date: string;
  reimbursement_amount: number;
  status: 'active' | 'completed' | 'resigned_due' | 'deducted';
}

export class TrainingApiService {
  static async fetchAll() {
    const res = await fetch('/api/v1/hrm/suite');
    if (!res.ok) throw new Error('Không tải được dữ liệu đào tạo');
    return res.json();
  }

  static async postAction(payload: Record<string, unknown>) {
    const res = await fetch('/api/v1/hrm/suite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Thao tác đào tạo thất bại');
    }
    return res.json();
  }
}

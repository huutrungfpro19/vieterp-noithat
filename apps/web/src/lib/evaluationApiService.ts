export const USE_MOCK_DATA = false;

export interface EvalCriteriaRecord {
  criteria_code: string;
  criteria_name: string;
  target_block: string;
  weight_percent: number;
  description: string;
  grading_scale: string;
  is_active: boolean;
}

export interface EvalCycleRecord {
  cycle_code: string;
  cycle_name: string;
  cycle_type: string;
  target_block: string;
  self_deadline: string;
  manager_deadline: string;
  participant_count: number;
  status: 'draft' | 'open' | 'calibrating' | 'closed';
}

export interface SelfEvalRecord {
  self_eval_id: string;
  cycle_id: string;
  employee_id: string;
  criteria_scores: { criteria_code: string; self_score: number; evidence: string }[];
  self_total_score: number;
  achievements: string;
  system_attendance_days: number;
  system_late_count: number;
  system_training_hours: number;
  system_reward_discipline_summary: string;
  status: 'draft' | 'submitted';
}

export interface ManagerEvalRecord {
  mgr_eval_id: string;
  self_eval_id: string;
  cycle_id: string;
  employee_id: string;
  manager_id: string;
  peer_360_score: number | null;
  final_score: number;
  grade: 'A' | 'B' | 'C' | 'D';
  strengths: string;
  improvements: string;
  status: 'pending' | 'reviewed';
}

export interface EvalCalibrationRecord {
  calibration_id: string;
  cycle_id: string;
  department: string;
  employee_id: string;
  raw_score: number;
  raw_grade: string;
  calibrated_score: number;
  calibrated_grade: string;
  calibration_reason: string;
  approved_by: string;
  approved_at: string | null;
  status: 'pending' | 'approved';
}

export interface EvalActionRecord {
  action_id: string;
  calibration_id: string;
  employee_id: string;
  cycle_id: string;
  final_grade: string;
  action_type: string;
  bonus_amount_or_coef: string;
  target_module: string;
  status: 'proposed' | 'synced';
}

export interface EvalPipRecord {
  pip_code: string;
  employee_id: string;
  cycle_id: string;
  mentor_id: string;
  weak_areas: string;
  action_plan: string;
  duration_days: number;
  start_date: string;
  review_date: string;
  employee_acknowledged: boolean;
  outcome: 'in_progress' | 'passed' | 'failed';
}

export class EvaluationApiService {
  static async fetchAll() {
    const res = await fetch('/api/v1/hrm/suite');
    if (!res.ok) throw new Error('Không tải được dữ liệu đánh giá');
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
      throw new Error(err.error || 'Thao tác đánh giá thất bại');
    }
    return res.json();
  }
}

'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Database,
  DollarSign,
  Download,
  FileText,
  LayoutDashboard,
  Lock,
  MapPin,
  Package,
  Play,
  Plus,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { formatDate, formatDateTime, formatVND } from '@erp/shared';
import FormModal from './FormModal';
import HrCatalogsModule from './HrCatalogsModule';
import EmployeesMasterModule from './EmployeesMasterModule';
import LaborContractsMasterModule from './LaborContractsMasterModule';
import HrDecisionsMasterModule from './HrDecisionsMasterModule';
import TerminationDecisionsMasterModule from './TerminationDecisionsMasterModule';
import RecruitmentRequestsMasterModule from './RecruitmentRequestsMasterModule';
import RecruitmentPlansMasterModule from './RecruitmentPlansMasterModule';
import CandidatesMasterModule from './CandidatesMasterModule';
import InterviewsMasterModule from './InterviewsMasterModule';
import ShiftAssignmentsMasterModule from './ShiftAssignmentsMasterModule';
import AttendanceMachineLogsModule from './AttendanceMachineLogsModule';
import MobileAttendanceModule from './MobileAttendanceModule';
import DailyAttendanceSheetModule from './DailyAttendanceSheetModule';
import LeaveRequestsMasterModule from './LeaveRequestsMasterModule';
import MidShiftLeaveModule from './MidShiftLeaveModule';
import OvertimeRegistrationsModule from './OvertimeRegistrationsModule';
import OvertimeResultsModule from './OvertimeResultsModule';
import OvertimeApprovalsModule from './OvertimeApprovalsModule';
import CompLeaveRequestsModule from './CompLeaveRequestsModule';
import CompLeaveSummaryModule from './CompLeaveSummaryModule';
import TravelTimeSummaryModule from './TravelTimeSummaryModule';
import DailyRollcallReportModule from './DailyRollcallReportModule';
import BusinessTripsMasterModule from './BusinessTripsMasterModule';
import LateEarlyRulesModule from './LateEarlyRulesModule';
import DailyAttendanceSummaryModule from './DailyAttendanceSummaryModule';
import MonthlyAttendanceSummaryModule from './MonthlyAttendanceSummaryModule';
import AnnualLeaveSummaryModule from './AnnualLeaveSummaryModule';
import AnnualLeaveDetailModule from './AnnualLeaveDetailModule';
import PayrollPeriodClosureModule from './PayrollPeriodClosureModule';
import PayrollCalculationModule from './PayrollCalculationModule';
import PayslipsModule from './PayslipsModule';
import TrainingCoursesModule from './TrainingCoursesModule';
import PositionCompetenciesModule from './PositionCompetenciesModule';
import TrainingNeedsModule from './TrainingNeedsModule';
import TrainingClassesModule from './TrainingClassesModule';
import TrainingAttendanceModule from './TrainingAttendanceModule';
import TrainingResultsModule from './TrainingResultsModule';
import TrainingCommitmentsModule from './TrainingCommitmentsModule';
import TrainingReportsModule from './TrainingReportsModule';
import EvalCriteriaModule from './EvalCriteriaModule';
import EvalCyclesModule from './EvalCyclesModule';
import SelfEvaluationsModule from './SelfEvaluationsModule';
import ManagerEvaluationsModule from './ManagerEvaluationsModule';
import EvalCalibrationsModule from './EvalCalibrationsModule';
import EvalActionsModule from './EvalActionsModule';
import EvalPipModule from './EvalPipModule';
import EvalReportsModule from './EvalReportsModule';

export type HrSubKey =
  | '01_tong_quan'
  | '01_yeu_cau'
  | '01_ke_hoach'
  | '01_ung_vien'
  | '01_lich_pv'
  | '02_ho_so_ns'
  | '02_hop_dong'
  | '02_quyet_dinh'
  | '02_thoi_viec'
  | '02_luu_tru'
  | '03_cham_cong'
  | '03_don_tu'
  | '03_phan_ca'
  | '03_tg_may_cc'
  | '03_tg_mobile'
  | '03_tong_hop_vao_ra'
  | '03_don_nghi_phep'
  | '03_don_nghi_giua_gio'
  | '03_dang_ky_tang_ca'
  | '03_ket_qua_tang_ca'
  | '03_duyet_tang_ca'
  | '03_don_nghi_bu'
  | '03_tong_hop_nghi_bu'
  | '03_tong_hop_di_duong'
  | '03_diem_danh'
  | '03_lich_cong_tac'
  | '03_quy_tac_di_tre'
  | '04_tong_hop_cong_ngay'
  | '04_tong_hop_cong_thang'
  | '04_tong_hop_phep_nam'
  | '04_chi_tiet_phep_nam'
  | '04_chot_ky_luong'
  | '04_tinh_luong'
  | '04_phieu_luong'
  | '05_kho_vpp'
  | '06_danh_muc'
  | '06_so_do_to_chuc'
  | '06_bo_phan'
  | '06_chuc_vu'
  | '06_thang_luong'
  | '06_loai_hop_dong'
  | '06_trinh_do'
  | '06_chuyen_mon'
  | '06_nv_cham_cong'
  | '06_ca_lam_viec'
  | '06_di_tre_ve_som'
  | '06_may_cham_cong'
  | '06_loai_cham_cong'
  | '06_loai_ngay_cong'
  | '06_loai_thu_nhap'
  | '06_dieu_kien_td'
  | '06_tieu_chi_dg'
  | '06_tham_so_dg'
  | '06_thuong_phat'
  | '06_thue_bh'
  | '07_dao_tao'
  | '07_khoa_hoc'
  | '07_ma_tran_nang_luc'
  | '07_nhu_cau_dao_tao'
  | '07_lop_dao_tao'
  | '07_diem_danh'
  | '07_ket_qua_chung_chi'
  | '07_cam_ket_boi_hoan'
  | '07_bao_cao_dao_tao'
  | '08_danh_gia'
  | '08_bo_tieu_chi'
  | '08_ky_danh_gia'
  | '08_tu_danh_gia'
  | '08_quan_ly_cham_diem'
  | '08_hoi_dong_hieu_chinh'
  | '08_de_xuat_sau_dg'
  | '08_ke_hoach_pip'
  | '08_bao_cao_9box'
  | '09_bhxh_cong_doan';

export interface HrSpecData {
  companies: { company_id: string; company_name: string; tax_code: string; address: string }[];
  departments: {
    dept_id: string;
    company_id: string;
    parent_dept_id?: string | null;
    dept_name: string;
    manager_emp_id: string;
    code?: string;
    cost_type?: string;
    location?: string;
    headcount_target?: number;
    color?: string;
    status?: string;
    mission?: string;
  }[];
  positions: {
    position_id: string;
    position_name: string;
    job_level: number;
    vpp_monthly_quota: number;
    code?: string;
    track?: string;
    level?: string;
    department_id?: string;
    sal_min?: number;
    sal_max?: number;
    pay_type?: string;
    approval?: string;
    jd?: string;
    kpis?: string[];
    status?: string;
  }[];
  taxRates: {
    config_id: string;
    region_min_wage: number;
    emp_bhxh_rate: number;
    emp_bhyt_rate: number;
    emp_bhtn_rate: number;
    personal_deduction: number;
    dependent_deduction: number;
  } | null;
  vppItems: {
    item_id: string;
    item_name: string;
    category: string;
    unit: string;
    standard_price: number;
    min_stock: number;
    current_stock: number;
  }[];
  recRequests: {
    req_id: string;
    dept_id: string;
    position_id: string;
    quantity: number;
    expected_date: string;
    status: string;
  }[];
  recPosts: { post_id: string; req_id: string; job_title: string; channels: string; is_active: boolean }[];
  recCandidates: {
    candidate_id: string;
    post_id: string;
    full_name: string;
    phone: string;
    email: string;
    source: string;
    stage: string;
  }[];
  recInterviews: {
    interview_id: string;
    candidate_id: string;
    interviewer_id?: string;
    interview_time: string;
    score: number;
    feedback: string;
    result: string;
  }[];
  employees: {
    emp_id: string;
    full_name: string;
    cccd_number: string;
    tax_id: string;
    bhxh_number: string;
    dependents_count: number;
    phone: string;
    email: string;
    bank_account: string;
    bank_code: string;
    dept_id: string;
    position_id: string;
    join_date: string;
    status: string;
    annual_leave_balance: number;
    manager_id?: string | null;
    approval?: string;
    projects?: string[];
    shift_code?: string;
    att_code?: string;
    device_code?: string;
    contract_type_code?: string;
    contract_end?: string | null;
    scale_label?: string;
    base_salary?: number;
    qual_label?: string;
    cert_note?: string;
  }[];
  contracts: {
    contract_id: string;
    emp_id: string;
    contract_type: string;
    start_date: string;
    end_date: string | null;
    base_salary: number;
    agreed_salary: number;
    allowance_total: number;
    contract_status: string;
    contract_no?: string;
    type_label?: string;
    bhxh_salary?: number;
    appendixes?: string[];
    note?: string;
  }[];
  movements: {
    movement_id: string;
    emp_id: string;
    movement_type: string;
    effective_date: string;
    reason: string;
  }[];
  shifts: {
    shift_id: string;
    shift_name: string;
    start_time: string;
    end_time: string;
    break_minutes: number;
    standard_work_day: number;
    code?: string;
    shift_group?: string;
    break_start?: string;
    grace_late?: number;
    grace_early?: number;
    ot_start_after?: number;
    meal_allowance_k?: number;
    depts?: string[];
    note?: string;
    ext_config?: Record<string, unknown>;
  }[];
  rawLogs: { log_id: string; emp_id: string; check_time: string; source_type: string; gps_coords: string }[];
  attRequests: {
    request_id: string;
    emp_id: string;
    request_type: string;
    from_datetime: string;
    to_datetime: string;
    total_hours: number;
    ot_multiplier: number;
    status: string;
    reason: string;
  }[];
  attSummaries: {
    summary_id: string;
    month_year: string;
    emp_id: string;
    standard_days: number;
    actual_work_days: number;
    paid_leave_days: number;
    unpaid_leave_days: number;
    ot_hours_normal: number;
    ot_hours_weekend: number;
    ot_hours_holiday: number;
    is_locked: boolean;
  }[];
  payAdjustments: {
    adj_id: string;
    month_year: string;
    emp_id: string;
    adj_type: string;
    category: string;
    amount: number;
    ref_doc_id: string;
  }[];
  payrollRuns: { run_id: string; month_year: string; total_net_amount: number; status: string }[];
  payslips: {
    payslip_id: string;
    run_id: string;
    emp_id: string;
    actual_base_salary: number;
    ot_amount: number;
    allowance_amount: number;
    bonus_amount: number;
    gross_income: number;
    insurance_deduction: number;
    pit_tax_amount: number;
    other_deductions: number;
    net_salary: number;
  }[];
  vppTransactions: {
    trans_id: string;
    trans_type: string;
    trans_date: string;
    dept_id: string;
    emp_id: string;
    total_value: number;
    is_over_quota: boolean;
    status: string;
    vpp_transaction_details?: { item_id: string; quantity: number; vpp_items?: { item_name: string; unit: string } }[];
  }[];
  masterCatalogs: {
    catalog_id: string;
    category: string;
    code: string;
    name: string;
    description: string;
    meta_value: string;
    is_active: boolean;
    sort_order: number;
  }[];
  salaryScales?: {
    scale_id: string;
    code: string;
    track: string;
    name: string;
    base1: number;
    step_pct: number;
    allowance: number;
    allow_note: string;
    ins_base: number;
    kpi_pct: number;
    positions: string[];
  }[];
  contractTypes?: {
    ct_id: string;
    code: string;
    name: string;
    ct_group: string;
    duration: string;
    remind_days: number;
    salary_pct: number;
    has_bhxh: boolean;
    tax_rule: string;
    annual_leave: boolean;
    max_renew: number;
    next_type: string;
    docs: string[];
    note: string;
  }[];
  qualifications?: {
    qual_id: string;
    code: string;
    name: string;
    category: string;
    rank_num: number;
    validity: string;
    allowance_k: number;
    criteria: string;
    required_for: string[];
    holders_count: number;
    holders: string[];
  }[];
  qualificationCompliance?: {
    comp_id: string;
    emp_id: string;
    emp_name: string;
    dept_name: string;
    qual_code: string;
    qual_name: string;
    expiry_date: string;
    status: string;
  }[];
  attendanceMappings?: {
    map_id: string;
    att_code: string;
    device: string;
    method: string;
    emp_id: string | null;
    shift_name: string;
    status: string;
    last_punch: string;
  }[];
  attendanceRules?: {
    rule_id: string;
    code: string;
    name: string;
    rule_type: string;
    apply_group: string;
    min_mins: number;
    max_mins: number;
    action_type: string;
    action_val: number;
    monthly_free_quota: number;
    is_active: boolean;
    note: string;
  }[];
  attendanceDevices?: {
    device_id: string;
    code: string;
    name: string;
    dev_group: string;
    conn_type: string;
    endpoint: string;
    sn: string;
    model: string;
    auth_methods: string;
    debounce_mins: number;
    status: string;
    ping_ms: number;
    last_sync: string;
    user_count: number;
    logs_today: number;
    note: string;
  }[];
  attendanceTypes?: {
    at_id: string;
    code: string;
    name: string;
    category: string;
    workday_factor: number;
    pay_rate_pct: number;
    deduct_annual_leave: boolean;
    keep_diligence_bonus: boolean;
    require_approval: boolean;
    note: string;
  }[];
  dayTypes?: {
    dt_id: string;
    code: string;
    name: string;
    apply_group: string;
    std_factor: number;
    work_pct: number;
    ot_pct: number;
    default_att: string;
    note: string;
  }[];
  incomeTypes?: {
    in_id: string;
    code: string;
    name: string;
    category: string;
    calc_method: string;
    ref_value: string;
    is_bhxh: boolean;
    tax_rule: string;
    note: string;
  }[];
  recruitmentConditions?: {
    rc_id: string;
    code: string;
    name: string;
    grp: string;
    level: string;
    val: string;
    note: string;
    dept_id?: string;
    position_id?: string;
    qual_id?: string;
  }[];
  evaluationCriteria?: {
    ec_id: string;
    code: string;
    name: string;
    grp: string;
    weight: number;
    val: string;
    note: string;
  }[];
  evaluationScales?: {
    es_id: string;
    code: string;
    name: string;
    min_score: number;
    max_score: number;
    kpi_factor: number;
    val: string;
    note: string;
  }[];
  rewardPenaltyRules?: {
    rp_id: string;
    code: string;
    name: string;
    rule_type: string;
    grp: string;
    val: string;
    note: string;
  }[];
  hrDecisions?: {
    dec_id: string;
    dec_no: string;
    dec_type: string;
    emp_code: string;
    emp_name: string;
    dept: string;
    title: string;
    change_summary: string;
    effective_date: string;
    amount: number;
    sync_target: string;
    status: string;
    signer: string;
    reason: string;
  }[];
  terminationDecisions?: {
    td_id: string;
    dec_no: string;
    term_type: string;
    emp_code: string;
    emp_name: string;
    dept: string;
    position: string;
    tenure_months: number;
    reason_group: string;
    reason_detail: string;
    submit_date: string;
    last_work_date: string;
    notice_days: number;
    handover_done: boolean;
    settlement_amount: number;
    status: string;
    signer: string;
  }[];
  recruitmentPlans?: {
    plan_id: string;
    plan_code: string;
    req_code: string;
    plan_name: string;
    position: string;
    dept: string;
    owner: string;
    reviewer: string;
    target_qty: number;
    hired_qty: number;
    stage: string;
    start_date: string;
    end_date: string;
    budget: number;
    spent: number;
    channels: string;
    milestones: { title: string; done: boolean }[];
    status: string;
  }[];
  leaveRequests?: {
    req_id: string;
    req_code: string;
    emp_code: string;
    att_code: string;
    start_date: string;
    end_date: string;
    days_count: number;
    status: string;
  }[];
  dailyAttendanceSheets?: {
    sheet_id: string;
    work_date: string;
    dept: string;
    emp_code: string;
    emp_name: string;
    shift_code: string;
    att_type_code: string;
    workday: number;
    work_hours: number;
    late_mins: number;
    early_mins: number;
  }[];
  dailyAttendanceSummaries?: Record<string, unknown>[];
  monthlyAttendanceSummaries?: Record<string, unknown>[];
  annualLeaveSummaries?: Record<string, unknown>[];
  annualLeaveDetails?: Record<string, unknown>[];
  payrollPeriodClosures?: Record<string, unknown>[];
  payrollCalculations?: Record<string, unknown>[];
  hrPayslips?: Record<string, unknown>[];
  trainingCourses?: Record<string, unknown>[];
  positionCompetencies?: Record<string, unknown>[];
  trainingNeeds?: Record<string, unknown>[];
  trainingClasses?: Record<string, unknown>[];
  trainingAttendance?: Record<string, unknown>[];
  trainingResults?: Record<string, unknown>[];
  trainingCommitments?: Record<string, unknown>[];
  evalCriteria?: Record<string, unknown>[];
  evalCycles?: Record<string, unknown>[];
  selfEvaluations?: Record<string, unknown>[];
  managerEvaluations?: Record<string, unknown>[];
  evalCalibrations?: Record<string, unknown>[];
  evalActions?: Record<string, unknown>[];
  evalPips?: Record<string, unknown>[];
}

interface Props {
  activeSub: HrSubKey;
  specData: HrSpecData;
  onSuiteAction: (payload: Record<string, unknown>, successMsg: string) => Promise<void>;
  onNavigateSub?: (sub: HrSubKey) => void;
  currentUserId?: string;
  currentUserName?: string;
}

type ModalKey =
  | null
  | 'rec_req'
  | 'candidate'
  | 'interview'
  | 'employee'
  | 'contract'
  | 'movement'
  | 'resignation'
  | 'att_req'
  | 'pay_adj'
  | 'vpp_tx';

export default function HrSuiteModule({ activeSub, specData, onSuiteAction, onNavigateSub, currentUserId, currentUserName }: Props) {
  const [modal, setModal] = useState<ModalKey>(null);

  const empName = (id: string) => specData.employees.find((e) => e.emp_id === id)?.full_name ?? id;
  const deptName = (id: string) => specData.departments.find((d) => d.dept_id === id)?.dept_name ?? id;
  const posName = (id: string) => specData.positions.find((p) => p.position_id === id)?.position_name ?? id;

  const [recForm, setRecForm] = useState({ deptId: 'DEPT_TK', positionId: 'POS_KTS', quantity: 1, expectedDate: '2027-01-15' });
  const [candForm, setCandForm] = useState({ postId: 'POST-01', fullName: '', phone: '', email: '', source: 'Form' });
  const [intForm, setIntForm] = useState({
    candidateId: 'CAND-01',
    interviewerId: 'NV001',
    interviewTime: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    feedback: '',
  });
  const [empForm, setEmpForm] = useState({
    fullName: '',
    cccdNumber: '',
    phone: '',
    email: '',
    deptId: 'DEPT_TK',
    positionId: 'POS_KTS',
    dependentsCount: 0,
    bankAccount: '',
    bankCode: 'VCB',
  });
  const [conForm, setConForm] = useState({
    empId: 'NV006',
    contractType: 'XAC_DINH_THOI_HAN',
    baseSalary: 14000000,
    agreedSalary: 18000000,
    allowanceTotal: 1500000,
    endDate: '2027-12-31',
  });
  const [movForm, setMovForm] = useState({
    empId: 'NV003',
    movementType: 'DIEU_CHUYEN',
    effectiveDate: new Date().toISOString().slice(0, 10),
    newDeptId: 'DEPT_TK',
    newPositionId: 'POS_KTS',
    reason: '',
  });
  const [resignForm, setResignForm] = useState({
    empId: 'NV006',
    lastWorkDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    reason: '',
  });
  const [attForm, setAttForm] = useState({
    empId: 'NV003',
    requestType: 'NGHI_PHEP',
    totalHours: 8,
    otMultiplier: 1.0,
    reason: '',
  });
  const [adjForm, setAdjForm] = useState({
    empId: 'NV003',
    adjType: 'ADDITION',
    category: 'THUONG_KPI',
    amount: 2000000,
  });
  const [vppForm, setVppForm] = useState({
    transType: 'EXPORT',
    empId: 'NV006',
    itemId: 'VPP_GIAY_A4',
    quantity: 3,
  });

  const exportBankCsv = () => {
    const header = 'MaNV,HoTen,SoTK,NganHang,LuongThucLanh\n';
    const rows = specData.payslips
      .map((p) => {
        const e = specData.employees.find((x) => x.emp_id === p.emp_id);
        return `"${p.emp_id}","${e?.full_name ?? ''}","${e?.bank_account ?? ''}","${e?.bank_code ?? ''}",${p.net_salary}`;
      })
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'UNC_Chi_Luong_2026_12.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      {/* TỔNG QUAN TUYỂN DỤNG */}
      {activeSub === '01_tong_quan' && (() => {
        const totalTarget = specData.recRequests.reduce((acc, r) => acc + (r.quantity || 0), 0);
        const pendingReqs = specData.recRequests.filter((r) => r.status === 'PENDING').length;
        const approvedReqs = specData.recRequests.filter((r) => r.status === 'APPROVED').length;
        const activePosts = specData.recPosts.filter((p) => p.is_active).length;
        const totalCands = specData.recCandidates.length;
        const stageCounts = [
          { key: 'NEW', label: 'Hồ sơ mới (Sàng lọc)', color: '#2563eb' },
          { key: 'INTERVIEW', label: 'Đang phỏng vấn', color: '#4f46e5' },
          { key: 'OFFER', label: 'Đề xuất nhận việc (Offer)', color: '#d97706' },
          { key: 'HIRED', label: 'Đã nhận việc', color: '#059669' },
          { key: 'REJECTED', label: 'Không đạt / Loại', color: '#dc2626' },
        ].map((st) => ({
          ...st,
          count: specData.recCandidates.filter((c) => c.stage === st.key).length,
        }));

        return (
          <>
            <section className="kpi-grid">
              <div className="kpi-card">
                <div className="kpi-header">
                  <span>Yêu cầu tuyển dụng</span>
                  <ClipboardList size={16} color="#4f46e5" />
                </div>
                <div className="kpi-value">{specData.recRequests.length} phiếu</div>
                <div className="kpi-sub">
                  {pendingReqs} chờ duyệt • {approvedReqs} đã duyệt
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-header">
                  <span>Chỉ tiêu cần tuyển</span>
                  <Briefcase size={16} color="#059669" />
                </div>
                <div className="kpi-value">{totalTarget} vị trí</div>
                <div className="kpi-sub">Đang mở {activePosts} / {specData.recPosts.length} tin tuyển dụng</div>
              </div>

              <div className="kpi-card">
                <div className="kpi-header">
                  <span>Tổng hồ sơ ứng viên</span>
                  <UserPlus size={16} color="#2563eb" />
                </div>
                <div className="kpi-value">{totalCands} ứng viên</div>
                <div className="kpi-sub">
                  {stageCounts.find((s) => s.key === 'HIRED')?.count ?? 0} đã nhận việc •{' '}
                  {stageCounts.find((s) => s.key === 'INTERVIEW')?.count ?? 0} phỏng vấn
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-header">
                  <span>Lịch phỏng vấn</span>
                  <CalendarClock size={16} color="#d97706" />
                </div>
                <div className="kpi-value">{specData.recInterviews.length} buổi</div>
                <div className="kpi-sub">Theo dõi đánh giá &amp; kết quả</div>
              </div>
            </section>

            <section className="grid-2">
              <div className="panel">
                <div className="panel-header">
                  <h2 className="panel-title">Phễu Tuyển dụng (Pipeline)</h2>
                  <div className="toolbar">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setModal('rec_req')}
                    >
                      <Plus size={14} /> Tạo yêu cầu
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setModal('candidate')}
                    >
                      <UserPlus size={14} /> Thêm ứng viên
                    </button>
                  </div>
                </div>
                <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {stageCounts.map((st) => {
                    const pct = totalCands > 0 ? Math.round((st.count / totalCands) * 100) : 0;
                    return (
                      <div key={st.key} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                          <span style={{ fontWeight: 600 }}>{st.label}</span>
                          <span style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>
                            {st.count} ({pct}%)
                          </span>
                        </div>
                        <div style={{ height: 8, background: 'var(--bg-subtle)', borderRadius: 999, overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              background: st.color,
                              borderRadius: 999,
                              transition: 'width 0.25s ease',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}

                  {onNavigateSub && (
                    <div className="toolbar" style={{ marginTop: 8, paddingTop: 12, borderTop: '1px solid var(--border-color)' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onNavigateSub('01_yeu_cau')}
                      >
                        1.1 Yêu cầu <ArrowRight size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onNavigateSub('01_ke_hoach')}
                      >
                        1.2 Kế hoạch <ArrowRight size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onNavigateSub('01_ung_vien')}
                      >
                        1.3 Ứng viên <ArrowRight size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onNavigateSub('01_lich_pv')}
                      >
                        1.4 Lịch PV <ArrowRight size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <h2 className="panel-title">Yêu cầu tuyển dụng gần đây</h2>
                  {onNavigateSub && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onNavigateSub('01_yeu_cau')}
                    >
                      Xem tất cả
                    </button>
                  )}
                </div>
                <div className="table-wrap">
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Phòng ban &amp; Vị trí</th>
                        <th>SL</th>
                        <th>Ngày cần</th>
                        <th>Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {specData.recRequests.slice(0, 5).map((r) => (
                        <tr key={r.req_id}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{posName(r.position_id)}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{deptName(r.dept_id)}</div>
                          </td>
                          <td style={{ fontWeight: 700 }}>{r.quantity}</td>
                          <td>{formatDate(r.expected_date)}</td>
                          <td>
                            <span className={`badge ${r.status === 'APPROVED' ? 'badge-success' : 'badge-warning'}`}>
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {specData.recRequests.length === 0 && (
                        <tr>
                          <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                            Chưa có yêu cầu tuyển dụng.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title">Ứng viên mới cập nhật</h2>
                {onNavigateSub && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onNavigateSub('01_ung_vien')}
                  >
                    Quản lý ứng viên <ArrowRight size={13} />
                  </button>
                )}
              </div>
              <div className="table-wrap">
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Ứng viên</th>
                      <th>Liên hệ</th>
                      <th>Nguồn</th>
                      <th>Giai đoạn</th>
                    </tr>
                  </thead>
                  <tbody>
                    {specData.recCandidates.slice(0, 6).map((c) => (
                      <tr key={c.candidate_id}>
                        <td style={{ fontWeight: 600 }}>{c.full_name}</td>
                        <td>
                          <div>{c.phone}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.email}</div>
                        </td>
                        <td>{c.source}</td>
                        <td>
                          <span
                            className={`badge ${
                              c.stage === 'HIRED'
                                ? 'badge-success'
                                : c.stage === 'REJECTED'
                                  ? 'badge-danger'
                                  : c.stage === 'OFFER'
                                    ? 'badge-warning'
                                    : 'badge-info'
                            }`}
                          >
                            {c.stage}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {specData.recCandidates.length === 0 && (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                          Chưa có hồ sơ ứng viên.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        );
      })()}

      {/* 1.1 YEU CAU TUYEN DUNG */}
      {activeSub === '01_yeu_cau' && (
        <RecruitmentRequestsMasterModule
          specData={specData}
          onSuiteAction={onSuiteAction}
          currentUserId={currentUserId}
          currentUserName={currentUserName}
        />
      )}

      {/* 1.2 KE HOACH TUYEN DUNG */}
      {activeSub === '01_ke_hoach' && (
        <RecruitmentPlansMasterModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 1.3 HO SO UNG VIEN */}
      {activeSub === '01_ung_vien' && (
        <CandidatesMasterModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 1.4 LỊCH PHỎNG VẤN */}
      {activeSub === '01_lich_pv' && (
        <InterviewsMasterModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 02_QUAN_LY_NHAN_SU: HO SO NHAN VIEN */}
      {activeSub === '02_ho_so_ns' && (
        <EmployeesMasterModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 02_HOP_DONG */}
      {activeSub === '02_hop_dong' && (
        <LaborContractsMasterModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 02_QUYET_DINH: QUYẾT ĐỊNH NHÂN SỰ */}
      {activeSub === '02_quyet_dinh' && (
        <HrDecisionsMasterModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 02_THOI_VIEC: ĐƠN THÔI VIỆC */}
      {activeSub === '02_thoi_viec' && (
        <TerminationDecisionsMasterModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 02_LUU_TRU: HỒ SƠ LƯU TRỮ (NGHỈ VIỆC) */}
      {activeSub === '02_luu_tru' && (
        <EmployeesMasterModule specData={specData} onSuiteAction={onSuiteAction} mode="archived" />
      )}

      {/* 03_CHAM_CONG: CA & CHOT CONG THANG */}
      {activeSub === '03_cham_cong' && (
        <>
          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title">03. Bảng Tổng hợp &amp; Chốt công tháng (`att_monthly_summaries`)</h2>
              <button
                type="button"
                className="btn btn-teal btn-sm"
                onClick={() =>
                  onSuiteAction(
                    { action: 'CREATE_RAW_LOG', empId: 'NV002', sourceType: 'MOBILE_GPS' },
                    'Đã ghi nhận log chấm công GPS!',
                  )
                }
              >
                <MapPin size={14} /> Check-in GPS ngay
              </button>
            </div>
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Mã kỳ công</th>
                    <th>Nhân viên</th>
                    <th>Công chuẩn / Thực tế</th>
                    <th>Phép hưởng lương</th>
                    <th>OT (Thường / Cuối tuần)</th>
                    <th>Khóa sổ (`is_locked`)</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {specData.attSummaries.map((s) => (
                    <tr key={s.summary_id}>
                      <td className="mono">{s.summary_id}</td>
                      <td style={{ fontWeight: 600 }}>{empName(s.emp_id)}</td>
                      <td>
                        {s.actual_work_days} / {s.standard_days} ngày
                      </td>
                      <td>{s.paid_leave_days} ngày</td>
                      <td className="mono">
                        {s.ot_hours_normal}h (1.5x) / {s.ot_hours_weekend}h (2.0x)
                      </td>
                      <td>
                        <span className={`badge ${s.is_locked ? 'badge-success' : 'badge-warning'}`}>
                          {s.is_locked ? 'Đã chốt công' : 'Chưa chốt'}
                        </span>
                      </td>
                      <td>
                        {!s.is_locked && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() =>
                              onSuiteAction({ action: 'LOCK_ATT_SUMMARY', summaryId: s.summary_id }, `Đã khóa sổ công ${s.summary_id}.`)
                            }
                          >
                            <Lock size={13} /> Chốt công
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title">Ca làm việc (`att_shifts`) &amp; Log chấm công GPS gần nhất</h2>
              <CalendarClock size={16} color="var(--odoo-teal)" />
            </div>
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Mã Ca</th>
                    <th>Tên Ca</th>
                    <th>Giờ vào – ra</th>
                    <th>Nghỉ giữa ca</th>
                    <th>Hệ số công</th>
                  </tr>
                </thead>
                <tbody>
                  {specData.shifts.map((sh) => (
                    <tr key={sh.shift_id}>
                      <td className="mono">{sh.shift_id}</td>
                      <td style={{ fontWeight: 600 }}>{sh.shift_name}</td>
                      <td className="mono">
                        {sh.start_time} – {sh.end_time}
                      </td>
                      <td>{sh.break_minutes} phút</td>
                      <td>{sh.standard_work_day}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* 03_DON_TU */}
      {activeSub === '03_don_tu' && (
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Đơn từ trực tuyến (`att_requests`) — Tự động trừ quỹ phép năm khi duyệt</h2>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setModal('att_req')}>
              <Plus size={14} /> Tạo đơn từ mới
            </button>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Nhân viên</th>
                  <th>Loại đơn</th>
                  <th>Số giờ / Hệ số OT</th>
                  <th>Lý do</th>
                  <th>Trạng thái</th>
                  <th>Phê duyệt</th>
                </tr>
              </thead>
              <tbody>
                {specData.attRequests.map((r) => (
                  <tr key={r.request_id}>
                    <td className="mono">{r.request_id}</td>
                    <td style={{ fontWeight: 600 }}>{empName(r.emp_id)}</td>
                    <td className="mono">{r.request_type}</td>
                    <td>
                      {r.total_hours}h (x{r.ot_multiplier})
                    </td>
                    <td>{r.reason}</td>
                    <td>
                      <span
                        className={`badge ${
                          r.status === 'APPROVED'
                            ? 'badge-success'
                            : r.status === 'REJECTED'
                              ? 'badge-danger'
                              : 'badge-warning'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td>
                      {r.status === 'PENDING' && (
                        <div className="toolbar">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() =>
                              onSuiteAction(
                                { action: 'APPROVE_ATT_REQUEST', requestId: r.request_id, status: 'APPROVED' },
                                `Đã duyệt đơn ${r.request_id} (nếu nghỉ phép đã tự trừ quỹ phép).`,
                              )
                            }
                          >
                            Duyệt
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              onSuiteAction(
                                { action: 'APPROVE_ATT_REQUEST', requestId: r.request_id, status: 'REJECTED' },
                                `Đã từ chối đơn ${r.request_id}.`,
                              )
                            }
                          >
                            Từ chối
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3.1 PHAN CA - LICH PHAN CA */}
      {activeSub === '03_phan_ca' && (
        <ShiftAssignmentsMasterModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 3.2 THOI GIAN MAY CHAM CONG */}
      {activeSub === '03_tg_may_cc' && (
        <AttendanceMachineLogsModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 3.3 THOI GIAN MOBILE APP */}
      {activeSub === '03_tg_mobile' && (
        <MobileAttendanceModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 3.4 TONG HOP CHAM CONG VAO RA */}
      {activeSub === '03_tong_hop_vao_ra' && (
        <DailyAttendanceSheetModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 3.5 DON NGHI PHEP */}
      {activeSub === '03_don_nghi_phep' && (
        <LeaveRequestsMasterModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 3.6 DON NGHI GIUA GIO */}
      {activeSub === '03_don_nghi_giua_gio' && (
        <MidShiftLeaveModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 3.7 DANG KY TANG CA */}
      {activeSub === '03_dang_ky_tang_ca' && (
        <OvertimeRegistrationsModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 3.8 KET QUA TANG CA */}
      {activeSub === '03_ket_qua_tang_ca' && (
        <OvertimeResultsModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 3.9 DUYET TANG CA */}
      {activeSub === '03_duyet_tang_ca' && (
        <OvertimeApprovalsModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 3.10 DON NGHI BU */}
      {activeSub === '03_don_nghi_bu' && (
        <CompLeaveRequestsModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 3.11 TONG HOP NGHI BU */}
      {activeSub === '03_tong_hop_nghi_bu' && (
        <CompLeaveSummaryModule specData={specData} />
      )}

      {/* 3.12 TONG HOP DI DUONG */}
      {activeSub === '03_tong_hop_di_duong' && (
        <TravelTimeSummaryModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 3.13 DIEM DANH HANG NGAY */}
      {activeSub === '03_diem_danh' && (
        <DailyRollcallReportModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 3.14 LICH CONG TAC */}
      {activeSub === '03_lich_cong_tac' && (
        <BusinessTripsMasterModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 3.15 QUY TAC DI TRE VE SOM */}
      {activeSub === '03_quy_tac_di_tre' && (
        <LateEarlyRulesModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 4.1 BANG TONG HOP CONG NGAY */}
      {activeSub === '04_tong_hop_cong_ngay' && (
        <DailyAttendanceSummaryModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 4.2 BANG TONG HOP CONG THANG */}
      {activeSub === '04_tong_hop_cong_thang' && (
        <MonthlyAttendanceSummaryModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 4.3 BANG TONG HOP PHEP NAM */}
      {activeSub === '04_tong_hop_phep_nam' && (
        <AnnualLeaveSummaryModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 4.4 BANG CHI TIET PHEP NAM */}
      {activeSub === '04_chi_tiet_phep_nam' && (
        <AnnualLeaveDetailModule specData={specData} />
      )}

      {/* 4.5 CHOT KY TINH LUONG */}
      {activeSub === '04_chot_ky_luong' && (
        <PayrollPeriodClosureModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 4.6 TINH LUONG */}
      {activeSub === '04_tinh_luong' && (
        <PayrollCalculationModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 4.7 PHIEU LUONG */}
      {activeSub === '04_phieu_luong' && (
        <PayslipsModule specData={specData} onSuiteAction={onSuiteAction} />
      )}

      {/* 05_KHO_VPP */}
      {activeSub === '05_kho_vpp' && (
        <>
          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title">05. Phiếu Nhập / Xuất Cấp phát VPP (`vpp_transactions`)</h2>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setModal('vpp_tx')}>
                <Plus size={14} /> Tạo phiếu VPP / Bảo hộ
              </button>
            </div>
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Mã phiếu</th>
                    <th>Loại</th>
                    <th>Nhân viên nhận</th>
                    <th>Chi tiết vật tư</th>
                    <th>Tổng tiền</th>
                    <th>Định mức</th>
                    <th>Trạng thái</th>
                    <th>Xử lý</th>
                  </tr>
                </thead>
                <tbody>
                  {specData.vppTransactions.map((tx) => (
                    <tr key={tx.trans_id}>
                      <td className="mono">{tx.trans_id}</td>
                      <td>
                        <span className={`badge ${tx.trans_type === 'IMPORT' ? 'badge-success' : 'badge-info'}`}>
                          {tx.trans_type}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{empName(tx.emp_id)}</td>
                      <td>
                        {(tx.vpp_transaction_details ?? [])
                          .map((d) => `${d.vpp_items?.item_name ?? d.item_id} x${d.quantity}`)
                          .join(', ')}
                      </td>
                      <td style={{ fontWeight: 700 }}>{formatVND(Number(tx.total_value))}</td>
                      <td>
                        {tx.is_over_quota ? (
                          <span className="badge badge-danger">Vượt định mức (Trừ lương)</span>
                        ) : (
                          <span className="badge badge-success">Trong định mức</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${tx.status === 'COMPLETED' ? 'badge-success' : 'badge-warning'}`}>
                          {tx.status}
                        </span>
                      </td>
                      <td>
                        {tx.status === 'PENDING' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() =>
                              onSuiteAction(
                                { action: 'COMPLETE_VPP_TX', transId: tx.trans_id },
                                `Đã hoàn tất phiếu ${tx.trans_id} & cập nhật tồn kho.`,
                              )
                            }
                          >
                            Duyệt &amp; Hoàn tất
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title">Danh mục Tồn kho VPP &amp; Bảo hộ (`vpp_items`)</h2>
              <Package size={16} color="var(--warning)" />
            </div>
            <div className="table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Mã hàng</th>
                    <th>Tên vật tư / Bảo hộ</th>
                    <th>Nhóm</th>
                    <th>Đơn giá</th>
                    <th>Tồn thực tế</th>
                    <th>Cảnh báo</th>
                  </tr>
                </thead>
                <tbody>
                  {specData.vppItems.map((it) => (
                    <tr key={it.item_id}>
                      <td className="mono">{it.item_id}</td>
                      <td style={{ fontWeight: 600 }}>{it.item_name}</td>
                      <td className="mono">{it.category}</td>
                      <td>{formatVND(Number(it.standard_price))}</td>
                      <td style={{ fontWeight: 700 }}>
                        {it.current_stock} {it.unit}
                      </td>
                      <td>
                        <span className={`badge ${it.current_stock <= it.min_stock ? 'badge-warning' : 'badge-success'}`}>
                          {it.current_stock <= it.min_stock ? `Dưới định mức (${it.min_stock})` : 'An toàn'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* 06_DANH_MUC (6.1 - 6.20) */}
      {activeSub.startsWith('06_') && (
        <HrCatalogsModule
          activeSub={activeSub}
          specData={specData}
          onSuiteAction={onSuiteAction}
        />
      )}

      {/* 7.1 - 7.8 PHAN HE DAO TAO */}
      {activeSub === '07_khoa_hoc' && (
        <TrainingCoursesModule specData={specData} onSuiteAction={onSuiteAction} />
      )}
      {activeSub === '07_ma_tran_nang_luc' && (
        <PositionCompetenciesModule specData={specData} onSuiteAction={onSuiteAction} />
      )}
      {activeSub === '07_nhu_cau_dao_tao' && (
        <TrainingNeedsModule specData={specData} onSuiteAction={onSuiteAction} />
      )}
      {activeSub === '07_lop_dao_tao' && (
        <TrainingClassesModule specData={specData} onSuiteAction={onSuiteAction} />
      )}
      {activeSub === '07_diem_danh' && (
        <TrainingAttendanceModule specData={specData} onSuiteAction={onSuiteAction} />
      )}
      {activeSub === '07_ket_qua_chung_chi' && (
        <TrainingResultsModule specData={specData} onSuiteAction={onSuiteAction} />
      )}
      {activeSub === '07_cam_ket_boi_hoan' && (
        <TrainingCommitmentsModule specData={specData} onSuiteAction={onSuiteAction} />
      )}
      {activeSub === '07_bao_cao_dao_tao' && (
        <TrainingReportsModule specData={specData} />
      )}

      {/* 07_DAO_TAO */}
      {activeSub === '07_dao_tao' && (
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">07. Đào Tạo &amp; Phát Triển Tay Nghề</h2>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                Quản lý kế hoạch đào tạo nội bộ, chứng chỉ An toàn lao động (ATLĐ), PCCC &amp; nâng bậc tay nghề xưởng
              </div>
            </div>
            <span className="badge badge-info">{(specData.qualifications ?? []).length} chuẩn trình độ / chứng chỉ</span>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã chứng chỉ / Tay nghề</th>
                  <th>Tên chương trình / Chuẩn</th>
                  <th>Nhóm</th>
                  <th>Thời hạn</th>
                  <th>Số nhân sự đạt chuẩn</th>
                  <th>Tiêu chuẩn đánh giá</th>
                </tr>
              </thead>
              <tbody>
                {(specData.qualifications ?? []).map((q) => (
                  <tr key={q.qual_id}>
                    <td className="mono">{q.code}</td>
                    <td style={{ fontWeight: 600 }}>{q.name}</td>
                    <td><span className="badge badge-info">{q.category}</span></td>
                    <td className="mono">{q.validity}</td>
                    <td className="mono" style={{ fontWeight: 700 }}>{q.holders_count}</td>
                    <td>{q.criteria}</td>
                  </tr>
                ))}
                {(specData.qualifications ?? []).length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      Chưa có dữ liệu chương trình đào tạo &amp; chứng chỉ.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8.1 - 8.8 PHAN HE DANH GIA */}
      {activeSub === '08_bo_tieu_chi' && (
        <EvalCriteriaModule specData={specData} onSuiteAction={onSuiteAction} />
      )}
      {activeSub === '08_ky_danh_gia' && (
        <EvalCyclesModule specData={specData} onSuiteAction={onSuiteAction} />
      )}
      {activeSub === '08_tu_danh_gia' && (
        <SelfEvaluationsModule specData={specData} onSuiteAction={onSuiteAction} />
      )}
      {activeSub === '08_quan_ly_cham_diem' && (
        <ManagerEvaluationsModule specData={specData} onSuiteAction={onSuiteAction} />
      )}
      {activeSub === '08_hoi_dong_hieu_chinh' && (
        <EvalCalibrationsModule specData={specData} onSuiteAction={onSuiteAction} />
      )}
      {activeSub === '08_de_xuat_sau_dg' && (
        <EvalActionsModule specData={specData} onSuiteAction={onSuiteAction} />
      )}
      {activeSub === '08_ke_hoach_pip' && (
        <EvalPipModule specData={specData} onSuiteAction={onSuiteAction} />
      )}
      {activeSub === '08_bao_cao_9box' && (
        <EvalReportsModule specData={specData} />
      )}

      {/* 08_DANH_GIA */}
      {activeSub === '08_danh_gia' && (
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">08. Đánh Giá KPI &amp; Năng Lực Nhân Sự</h2>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                Tổng hợp tiêu chí đánh giá định kỳ &amp; khung xếp loại năng lực (liên kết 6.16 Tiêu chí &amp; 6.17 Tham số)
              </div>
            </div>
            <span className="badge badge-info">{(specData.evaluationCriteria ?? []).length} tiêu chí</span>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã tiêu chí</th>
                  <th>Tên tiêu chí đánh giá</th>
                  <th>Nhóm đánh giá</th>
                  <th>Trọng số (%)</th>
                  <th>Mục tiêu chuẩn</th>
                  <th>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {(specData.evaluationCriteria ?? []).map((c) => (
                  <tr key={c.ec_id}>
                    <td className="mono">{c.code}</td>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td><span className="badge badge-info">{c.grp}</span></td>
                    <td className="mono" style={{ fontWeight: 700 }}>{c.weight}%</td>
                    <td>{c.val}</td>
                    <td>{c.note}</td>
                  </tr>
                ))}
                {(specData.evaluationCriteria ?? []).length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      Chưa có tiêu chí đánh giá nào được thiết lập.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 09_BHXH_CONG_DOAN */}
      {activeSub === '09_bhxh_cong_doan' && (
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">09. BHXH &amp; Công Đoàn</h2>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                Theo dõi mã số BHXH, tỷ lệ trích đóng BHXH/BHYT/BHTN (10.5% NLĐ) &amp; đoàn viên Công đoàn
              </div>
            </div>
            <span className="badge badge-info">{specData.employees.length} nhân sự</span>
          </div>
          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Mã NV</th>
                  <th>Họ và tên</th>
                  <th>Bộ phận</th>
                  <th>Số sổ BHXH</th>
                  <th>Mã số thuế</th>
                  <th>Người phụ thuộc</th>
                  <th>Lương tham chiếu BHXH</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {specData.employees.map((e) => (
                  <tr key={e.emp_id}>
                    <td className="mono">{e.emp_id}</td>
                    <td style={{ fontWeight: 600 }}>{e.full_name}</td>
                    <td>{deptName(e.dept_id)}</td>
                    <td className="mono">{e.bhxh_number || 'Chưa cập nhật'}</td>
                    <td className="mono">{e.tax_id || 'Chưa cập nhật'}</td>
                    <td className="mono">{e.dependents_count}</td>
                    <td>{formatVND(Math.min(Number(e.base_salary ?? 15000000), 36000000))}</td>
                    <td>
                      <span className={`badge ${e.bhxh_number ? 'badge-success' : 'badge-warning'}`}>
                        {e.bhxh_number ? 'Đang tham gia' : 'Chờ cấp sổ'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* POPUP MODALS */}
      <FormModal open={modal === 'rec_req'} title="Tạo Đề xuất Tuyển dụng (rec_requests)" onClose={() => setModal(null)}>
        <form
          className="form-grid"
          style={{ gridTemplateColumns: '1fr' }}
          onSubmit={async (e) => {
            e.preventDefault();
            await onSuiteAction({ action: 'CREATE_REC_REQUEST', ...recForm }, 'Đã tạo đề xuất tuyển dụng.');
            setModal(null);
          }}
        >
          <div className="field">
            <label>Phòng ban yêu cầu</label>
            <select className="select" value={recForm.deptId} onChange={(e) => setRecForm({ ...recForm, deptId: e.target.value })}>
              {specData.departments.map((d) => (
                <option key={d.dept_id} value={d.dept_id}>
                  {d.dept_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Vị trí cần tuyển</label>
            <select
              className="select"
              value={recForm.positionId}
              onChange={(e) => setRecForm({ ...recForm, positionId: e.target.value })}
            >
              {specData.positions.map((p) => (
                <option key={p.position_id} value={p.position_id}>
                  {p.position_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Số lượng</label>
            <input
              type="number"
              min={1}
              className="input"
              value={recForm.quantity}
              onChange={(e) => setRecForm({ ...recForm, quantity: Number(e.target.value) })}
            />
          </div>
          <div className="field">
            <label>Ngày cần nhận việc</label>
            <input
              type="date"
              className="input"
              value={recForm.expectedDate}
              onChange={(e) => setRecForm({ ...recForm, expectedDate: e.target.value })}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Gửi đề xuất
            </button>
          </div>
        </form>
      </FormModal>

      <FormModal open={modal === 'candidate'} title="Tiếp nhận CV Ứng viên (rec_candidates)" onClose={() => setModal(null)}>
        <form
          className="form-grid"
          style={{ gridTemplateColumns: '1fr' }}
          onSubmit={async (e) => {
            e.preventDefault();
            await onSuiteAction({ action: 'CREATE_CANDIDATE', ...candForm }, 'Đã tiếp nhận CV ứng viên.');
            setCandForm({ ...candForm, fullName: '', phone: '', email: '' });
            setModal(null);
          }}
        >
          <div className="field">
            <label>Tin tuyển dụng</label>
            <select className="select" value={candForm.postId} onChange={(e) => setCandForm({ ...candForm, postId: e.target.value })}>
              {specData.recPosts.map((p) => (
                <option key={p.post_id} value={p.post_id}>
                  {p.job_title}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Họ và tên</label>
            <input
              className="input"
              value={candForm.fullName}
              onChange={(e) => setCandForm({ ...candForm, fullName: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>Số điện thoại</label>
            <input
              className="input"
              value={candForm.phone}
              onChange={(e) => setCandForm({ ...candForm, phone: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              className="input"
              value={candForm.email}
              onChange={(e) => setCandForm({ ...candForm, email: e.target.value })}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Lưu ứng viên
            </button>
          </div>
        </form>
      </FormModal>

      <FormModal open={modal === 'employee'} title="Thêm Hồ sơ Nhân viên (hr_employees)" onClose={() => setModal(null)}>
        <form
          className="form-grid"
          style={{ gridTemplateColumns: '1fr' }}
          onSubmit={async (e) => {
            e.preventDefault();
            await onSuiteAction({ action: 'CREATE_EMPLOYEE', ...empForm }, 'Đã thêm hồ sơ nhân viên mới.');
            setEmpForm({ ...empForm, fullName: '', cccdNumber: '', phone: '', email: '', bankAccount: '' });
            setModal(null);
          }}
        >
          <div className="field">
            <label>Họ và tên</label>
            <input
              className="input"
              value={empForm.fullName}
              onChange={(e) => setEmpForm({ ...empForm, fullName: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>Số CCCD</label>
            <input
              className="input"
              value={empForm.cccdNumber}
              onChange={(e) => setEmpForm({ ...empForm, cccdNumber: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Phòng ban</label>
            <select className="select" value={empForm.deptId} onChange={(e) => setEmpForm({ ...empForm, deptId: e.target.value })}>
              {specData.departments.map((d) => (
                <option key={d.dept_id} value={d.dept_id}>
                  {d.dept_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Chức vụ</label>
            <select
              className="select"
              value={empForm.positionId}
              onChange={(e) => setEmpForm({ ...empForm, positionId: e.target.value })}
            >
              {specData.positions.map((p) => (
                <option key={p.position_id} value={p.position_id}>
                  {p.position_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Số người phụ thuộc</label>
            <input
              type="number"
              min={0}
              className="input"
              value={empForm.dependentsCount}
              onChange={(e) => setEmpForm({ ...empForm, dependentsCount: Number(e.target.value) })}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Lưu nhân viên
            </button>
          </div>
        </form>
      </FormModal>

      <FormModal open={modal === 'contract'} title="Ký Hợp đồng Lao động (hr_contracts)" onClose={() => setModal(null)}>
        <form
          className="form-grid"
          style={{ gridTemplateColumns: '1fr' }}
          onSubmit={async (e) => {
            e.preventDefault();
            await onSuiteAction({ action: 'CREATE_CONTRACT', ...conForm }, 'Đã ký hợp đồng lao động mới.');
            setModal(null);
          }}
        >
          <div className="field">
            <label>Nhân viên</label>
            <select className="select" value={conForm.empId} onChange={(e) => setConForm({ ...conForm, empId: e.target.value })}>
              {specData.employees.map((e) => (
                <option key={e.emp_id} value={e.emp_id}>
                  {e.emp_id} — {e.full_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Loại hợp đồng</label>
            <select
              className="select"
              value={conForm.contractType}
              onChange={(e) => setConForm({ ...conForm, contractType: e.target.value })}
            >
              <option value="THU_VIEC">Thử việc</option>
              <option value="XAC_DINH_THOI_HAN">Xác định thời hạn</option>
              <option value="VO_THOI_HAN">Vô thời hạn</option>
            </select>
          </div>
          <div className="field">
            <label>Lương đóng BHXH (base_salary)</label>
            <input
              type="number"
              step={500000}
              className="input"
              value={conForm.baseSalary}
              onChange={(e) => setConForm({ ...conForm, baseSalary: Number(e.target.value) })}
            />
          </div>
          <div className="field">
            <label>Tổng lương thỏa thuận (agreed_salary)</label>
            <input
              type="number"
              step={500000}
              className="input"
              value={conForm.agreedSalary}
              onChange={(e) => setConForm({ ...conForm, agreedSalary: Number(e.target.value) })}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Lưu hợp đồng
            </button>
          </div>
        </form>
      </FormModal>

      <FormModal open={modal === 'att_req'} title="Tạo Đơn từ Trực tuyến (att_requests)" onClose={() => setModal(null)}>
        <form
          className="form-grid"
          style={{ gridTemplateColumns: '1fr' }}
          onSubmit={async (e) => {
            e.preventDefault();
            await onSuiteAction({ action: 'CREATE_ATT_REQUEST', ...attForm }, 'Đã gửi đơn từ.');
            setAttForm({ ...attForm, reason: '' });
            setModal(null);
          }}
        >
          <div className="field">
            <label>Nhân viên</label>
            <select className="select" value={attForm.empId} onChange={(e) => setAttForm({ ...attForm, empId: e.target.value })}>
              {specData.employees.map((e) => (
                <option key={e.emp_id} value={e.emp_id}>
                  {e.emp_id} — {e.full_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Loại đơn</label>
            <select
              className="select"
              value={attForm.requestType}
              onChange={(e) => setAttForm({ ...attForm, requestType: e.target.value })}
            >
              <option value="NGHI_PHEP">Nghỉ phép năm (tự trừ quỹ phép)</option>
              <option value="TANG_CA">Đăng ký Tăng ca OT</option>
              <option value="DI_TRE">Đi trễ / Về sớm</option>
              <option value="CONG_TAC">Công tác / Quên chấm công</option>
            </select>
          </div>
          <div className="field">
            <label>Tổng số giờ</label>
            <input
              type="number"
              min={1}
              className="input"
              value={attForm.totalHours}
              onChange={(e) => setAttForm({ ...attForm, totalHours: Number(e.target.value) })}
            />
          </div>
          <div className="field">
            <label>Lý do</label>
            <input
              className="input"
              value={attForm.reason}
              onChange={(e) => setAttForm({ ...attForm, reason: e.target.value })}
              required
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Gửi đơn
            </button>
          </div>
        </form>
      </FormModal>

      <FormModal open={modal === 'pay_adj'} title="Thêm Khoản Cộng / Trừ Tháng (pay_adjustments)" onClose={() => setModal(null)}>
        <form
          className="form-grid"
          style={{ gridTemplateColumns: '1fr' }}
          onSubmit={async (e) => {
            e.preventDefault();
            await onSuiteAction({ action: 'CREATE_PAY_ADJ', ...adjForm }, 'Đã thêm khoản phát sinh lương.');
            setModal(null);
          }}
        >
          <div className="field">
            <label>Nhân viên</label>
            <select className="select" value={adjForm.empId} onChange={(e) => setAdjForm({ ...adjForm, empId: e.target.value })}>
              {specData.employees.map((e) => (
                <option key={e.emp_id} value={e.emp_id}>
                  {e.emp_id} — {e.full_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Loại phát sinh</label>
            <select
              className="select"
              value={adjForm.adjType}
              onChange={(e) => setAdjForm({ ...adjForm, adjType: e.target.value })}
            >
              <option value="ADDITION">Khoản cộng (Thưởng KPI / Hoa hồng)</option>
              <option value="DEDUCTION">Khoản trừ (Tạm ứng / Phạt)</option>
            </select>
          </div>
          <div className="field">
            <label>Số tiền (VNĐ)</label>
            <input
              type="number"
              step={100000}
              className="input"
              value={adjForm.amount}
              onChange={(e) => setAdjForm({ ...adjForm, amount: Number(e.target.value) })}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Lưu phát sinh
            </button>
          </div>
        </form>
      </FormModal>

      <FormModal open={modal === 'vpp_tx'} title="Tạo Phiếu Kho VPP / Bảo hộ (vpp_transactions)" onClose={() => setModal(null)}>
        <form
          className="form-grid"
          style={{ gridTemplateColumns: '1fr' }}
          onSubmit={async (e) => {
            e.preventDefault();
            await onSuiteAction({ action: 'CREATE_VPP_TX', ...vppForm }, 'Đã lập phiếu kho VPP.');
            setModal(null);
          }}
        >
          <div className="field">
            <label>Loại phiếu</label>
            <select
              className="select"
              value={vppForm.transType}
              onChange={(e) => setVppForm({ ...vppForm, transType: e.target.value })}
            >
              <option value="EXPORT">Xuất cấp phát (Kiểm tra định mức)</option>
              <option value="IMPORT">Nhập kho VPP mới</option>
            </select>
          </div>
          <div className="field">
            <label>Nhân viên nhận</label>
            <select className="select" value={vppForm.empId} onChange={(e) => setVppForm({ ...vppForm, empId: e.target.value })}>
              {specData.employees.map((e) => (
                <option key={e.emp_id} value={e.emp_id}>
                  {e.emp_id} — {e.full_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Mặt hàng VPP / Bảo hộ</label>
            <select className="select" value={vppForm.itemId} onChange={(e) => setVppForm({ ...vppForm, itemId: e.target.value })}>
              {specData.vppItems.map((it) => (
                <option key={it.item_id} value={it.item_id}>
                  {it.item_name} (Tồn: {it.current_stock} {it.unit})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Số lượng</label>
            <input
              type="number"
              min={1}
              className="input"
              value={vppForm.quantity}
              onChange={(e) => setVppForm({ ...vppForm, quantity: Number(e.target.value) })}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Tạo phiếu kho
            </button>
          </div>
        </form>
      </FormModal>

      <FormModal open={modal === 'movement'} title="Ban hành Quyết định Nhân sự" onClose={() => setModal(null)}>
        <form
          className="form-grid"
          style={{ gridTemplateColumns: '1fr' }}
          onSubmit={async (e) => {
            e.preventDefault();
            await onSuiteAction(
              { action: 'CREATE_MOVEMENT', ...movForm },
              'Đã ban hành quyết định nhân sự mới.',
            );
            setMovForm({ ...movForm, reason: '' });
            setModal(null);
          }}
        >
          <div className="field">
            <label>Nhân viên</label>
            <select
              className="select"
              value={movForm.empId}
              onChange={(e) => setMovForm({ ...movForm, empId: e.target.value })}
            >
              {specData.employees.map((e) => (
                <option key={e.emp_id} value={e.emp_id}>
                  {e.emp_id} — {e.full_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Loại quyết định</label>
            <select
              className="select"
              value={movForm.movementType}
              onChange={(e) => setMovForm({ ...movForm, movementType: e.target.value })}
            >
              <option value="BO_NHIEM">Bổ nhiệm</option>
              <option value="DIEU_CHUYEN">Điều chuyển</option>
              <option value="THANG_CHUC">Thăng chức</option>
              <option value="MIEN_NHIEM">Miễn nhiệm</option>
              <option value="KHEN_THUONG">Khen thưởng</option>
              <option value="KY_LUAT">Kỷ luật</option>
              <option value="CHAM_DUT_HD">Chấm dứt HĐLĐ</option>
            </select>
          </div>
          <div className="field">
            <label>Phòng ban mới (nếu thay đổi)</label>
            <select
              className="select"
              value={movForm.newDeptId}
              onChange={(e) => setMovForm({ ...movForm, newDeptId: e.target.value })}
            >
              {specData.departments.map((d) => (
                <option key={d.dept_id} value={d.dept_id}>
                  {d.dept_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Chức vụ mới (nếu thay đổi)</label>
            <select
              className="select"
              value={movForm.newPositionId}
              onChange={(e) => setMovForm({ ...movForm, newPositionId: e.target.value })}
            >
              {specData.positions.map((p) => (
                <option key={p.position_id} value={p.position_id}>
                  {p.position_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Ngày hiệu lực</label>
            <input
              type="date"
              className="input"
              value={movForm.effectiveDate}
              onChange={(e) => setMovForm({ ...movForm, effectiveDate: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>Lý do / Nội dung quyết định</label>
            <input
              className="input"
              placeholder="VD: Điều chuyển sang phòng Thiết kế từ 01/01..."
              value={movForm.reason}
              onChange={(e) => setMovForm({ ...movForm, reason: e.target.value })}
              required
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Ban hành quyết định
            </button>
          </div>
        </form>
      </FormModal>

      <FormModal open={modal === 'resignation'} title="Tạo Đơn Thôi việc" onClose={() => setModal(null)}>
        <form
          className="form-grid"
          style={{ gridTemplateColumns: '1fr' }}
          onSubmit={async (e) => {
            e.preventDefault();
            await onSuiteAction(
              {
                action: 'CREATE_ATT_REQUEST',
                empId: resignForm.empId,
                requestType: 'THOI_VIEC',
                fromDatetime: `${resignForm.lastWorkDate}T08:00:00Z`,
                toDatetime: `${resignForm.lastWorkDate}T17:30:00Z`,
                totalHours: 0,
                otMultiplier: 1.0,
                reason: resignForm.reason,
              },
              'Đã tạo đơn thôi việc mới.',
            );
            setResignForm({ ...resignForm, reason: '' });
            setModal(null);
          }}
        >
          <div className="field">
            <label>Nhân viên</label>
            <select
              className="select"
              value={resignForm.empId}
              onChange={(e) => setResignForm({ ...resignForm, empId: e.target.value })}
            >
              {specData.employees.map((e) => (
                <option key={e.emp_id} value={e.emp_id}>
                  {e.emp_id} — {e.full_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Ngày nghỉ việc dự kiến</label>
            <input
              type="date"
              className="input"
              value={resignForm.lastWorkDate}
              onChange={(e) => setResignForm({ ...resignForm, lastWorkDate: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>Lý do thôi việc</label>
            <input
              className="input"
              placeholder="VD: Chuyển nơi ở / Lý do cá nhân..."
              value={resignForm.reason}
              onChange={(e) => setResignForm({ ...resignForm, reason: e.target.value })}
              required
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Gửi đơn thôi việc
            </button>
          </div>
        </form>
      </FormModal>

      <FormModal open={modal === 'interview'} title="Lên Lịch Phỏng vấn Ứng viên" onClose={() => setModal(null)}>
        <form
          className="form-grid"
          style={{ gridTemplateColumns: '1fr' }}
          onSubmit={async (e) => {
            e.preventDefault();
            await onSuiteAction(
              {
                action: 'CREATE_INTERVIEW',
                candidateId: intForm.candidateId || specData.recCandidates[0]?.candidate_id || '',
                interviewerId: intForm.interviewerId,
                interviewTime: new Date(intForm.interviewTime).toISOString(),
                feedback: intForm.feedback,
              },
              'Đã lên lịch phỏng vấn mới.',
            );
            setIntForm({ ...intForm, feedback: '' });
            setModal(null);
          }}
        >
          <div className="field">
            <label>Ứng viên</label>
            <select
              className="select"
              value={intForm.candidateId}
              onChange={(e) => setIntForm({ ...intForm, candidateId: e.target.value })}
            >
              {specData.recCandidates.map((c) => (
                <option key={c.candidate_id} value={c.candidate_id}>
                  {c.candidate_id} — {c.full_name} ({c.stage})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Người phỏng vấn</label>
            <select
              className="select"
              value={intForm.interviewerId}
              onChange={(e) => setIntForm({ ...intForm, interviewerId: e.target.value })}
            >
              {specData.employees.map((e) => (
                <option key={e.emp_id} value={e.emp_id}>
                  {e.emp_id} — {e.full_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Thời gian phỏng vấn</label>
            <input
              type="datetime-local"
              className="input"
              value={intForm.interviewTime}
              onChange={(e) => setIntForm({ ...intForm, interviewTime: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>Ghi chú / Địa điểm / Link Meet</label>
            <input
              className="input"
              placeholder="VD: Phòng họp tầng 2 hoặc Google Meet..."
              value={intForm.feedback}
              onChange={(e) => setIntForm({ ...intForm, feedback: e.target.value })}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Lưu lịch phỏng vấn
            </button>
          </div>
        </form>
      </FormModal>
    </>
  );
}

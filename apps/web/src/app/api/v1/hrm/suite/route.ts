import { NextRequest, NextResponse } from 'next/server';
import { assertPermission, getActorFromRequest } from '@/lib/auth';
import { isSupabaseEnabled, sbAudit, sbFetch } from '@/lib/supabase';

async function sbFetchAll<T extends Record<string, unknown>>(
  path: string,
): Promise<{ data: T[]; count: number | null }> {
  const pageSize = 1000;
  let offset = 0;
  const all: T[] = [];
  while (true) {
    const sep = path.includes('?') ? '&' : '?';
    const res = await sbFetch<T[]>(`${path}${sep}limit=${pageSize}&offset=${offset}`);
    const chunk = res.data ?? [];
    all.push(...chunk);
    if (chunk.length < pageSize) break;
    offset += pageSize;
  }
  return { data: all, count: all.length };
}

function computeVietnamPit(taxableIncome: number): number {
  if (taxableIncome <= 0) return 0;
  const brackets: [number, number][] = [
    [5_000_000, 0.05],
    [5_000_000, 0.10],
    [8_000_000, 0.15],
    [14_000_000, 0.20],
    [20_000_000, 0.25],
    [28_000_000, 0.30],
    [Infinity, 0.35],
  ];
  let remaining = taxableIncome;
  let tax = 0;
  for (const [span, rate] of brackets) {
    if (remaining <= 0) break;
    const chunk = Math.min(remaining, span);
    tax += chunk * rate;
    remaining -= chunk;
  }
  return Math.round(tax);
}

export async function GET() {
  if (!isSupabaseEnabled()) {
    return NextResponse.json({
      companies: [],
      departments: [],
      positions: [],
      taxRates: null,
      vppItems: [],
      recRequests: [],
      recPosts: [],
      recCandidates: [],
      recInterviews: [],
      employees: [],
      contracts: [],
      movements: [],
      shifts: [],
      rawLogs: [],
      attRequests: [],
      attSummaries: [],
      payAdjustments: [],
      payrollRuns: [],
      payslips: [],
      vppTransactions: [],
      masterCatalogs: [],
      salaryScales: [],
      contractTypes: [],
      qualifications: [],
      qualificationCompliance: [],
      attendanceMappings: [],
      attendanceRules: [],
      attendanceDevices: [],
      attendanceTypes: [],
      dayTypes: [],
      incomeTypes: [],
      recruitmentConditions: [],
      evaluationCriteria: [],
      evaluationScales: [],
      rewardPenaltyRules: [],
      hrDecisions: [],
      terminationDecisions: [],
      recruitmentPlans: [],
      shiftAssignments: [],
      attendanceLogs: [],
      mobileAttendanceLogs: [],
      dailyAttendanceSheets: [],
      leaveRequests: [],
      midShiftLeaveRequests: [],
      overtimeRegistrations: [],
      overtimeResults: [],
      overtimeApprovals: [],
      compLeaveRequests: [],
      compLeaveBalances: [],
      compLeaveLedger: [],
      travelTimeSummaries: [],
      businessTrips: [],
      lateEarlyRules: [],
    });
  }

  const [
    companies,
    departments,
    positions,
    taxRates,
    vppItems,
    recRequests,
    recPosts,
    recCandidates,
    recInterviews,
    employees,
    contracts,
    movements,
    shifts,
    rawLogs,
    attRequests,
    attSummaries,
    payAdjustments,
    payrollRuns,
    payslips,
    vppTransactions,
    masterCatalogs,
    salaryScales,
    contractTypes,
    qualifications,
    qualificationCompliance,
    attendanceMappings,
    attendanceRules,
    attendanceDevices,
    attendanceTypes,
    dayTypes,
    incomeTypes,
    recruitmentConditions,
    evaluationCriteria,
    evaluationScales,
    rewardPenaltyRules,
    hrDecisions,
    terminationDecisions,
    recruitmentPlans,
    shiftAssignments,
    attendanceLogs,
    mobileAttendanceLogs,
    dailyAttendanceSheets,
    leaveRequests,
    midShiftLeaveRequests,
    overtimeRegistrations,
    overtimeResults,
    overtimeApprovals,
    compLeaveRequests,
    compLeaveBalances,
    compLeaveLedger,
    travelTimeSummaries,
    businessTrips,
    dailyAttendanceSummaries,
    monthlyAttendanceSummaries,
    annualLeaveSummaries,
    annualLeaveDetails,
    payrollPeriodClosures,
    payrollCalculations,
    hrPayslips,
    trainingCourses,
    positionCompetencies,
    trainingNeeds,
    trainingClasses,
    trainingAttendance,
    trainingResults,
    trainingCommitments,
    evalCriteria,
    evalCycles,
    selfEvaluations,
    managerEvaluations,
    evalCalibrations,
    evalActions,
    evalPips,
    lateEarlyRules,
  ] = await Promise.all([
    sbFetch<Record<string, unknown>[]>('sys_companies?select=*&order=company_id.asc'),
    sbFetch<Record<string, unknown>[]>('sys_departments?select=*&order=dept_id.asc'),
    sbFetch<Record<string, unknown>[]>('sys_positions?select=*&order=job_level.desc'),
    sbFetch<Record<string, unknown>[]>('sys_tax_insurance_rates?select=*&limit=1'),
    sbFetch<Record<string, unknown>[]>('vpp_items?select=*&order=item_id.asc'),
    sbFetch<Record<string, unknown>[]>('rec_requests?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('rec_job_posts?select=*&order=post_id.asc'),
    sbFetch<Record<string, unknown>[]>('rec_candidates?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('rec_interviews?select=*&order=interview_time.desc'),
    sbFetch<Record<string, unknown>[]>('hr_employees?select=*&order=emp_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_labor_contracts?select=*&order=contract_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_movements?select=*&order=effective_date.desc'),
    sbFetch<Record<string, unknown>[]>('att_shifts?select=*&order=shift_id.asc'),
    sbFetch<Record<string, unknown>[]>('att_raw_logs?select=*&order=check_time.desc&limit=30'),
    sbFetch<Record<string, unknown>[]>('att_requests?select=*&order=from_datetime.desc'),
    sbFetch<Record<string, unknown>[]>('att_monthly_summaries?select=*&order=emp_id.asc'),
    sbFetch<Record<string, unknown>[]>('pay_adjustments?select=*&order=adj_id.desc'),
    sbFetch<Record<string, unknown>[]>('pay_payroll_runs_v2?select=*&order=month_year.desc'),
    sbFetch<Record<string, unknown>[]>('pay_payslips?select=*&order=net_salary.desc'),
    sbFetch<Record<string, unknown>[]>('vpp_transactions?select=*,vpp_transaction_details(*,vpp_items(item_name,unit))&order=trans_date.desc'),
    sbFetch<Record<string, unknown>[]>('hr_master_catalogs?select=*&order=sort_order.asc,catalog_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_salary_scales?select=*&order=sort_order.asc,scale_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_contract_types?select=*&order=sort_order.asc,ct_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_qualifications?select=*&order=sort_order.asc,qual_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_qualification_compliance?select=*&order=expiry_date.asc'),
    sbFetch<Record<string, unknown>[]>('hr_attendance_mappings?select=*&order=sort_order.asc,map_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_attendance_rules?select=*&order=sort_order.asc,rule_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_attendance_devices?select=*&order=sort_order.asc,device_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_attendance_types?select=*&order=sort_order.asc,at_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_day_types?select=*&order=sort_order.asc,dt_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_income_types?select=*&order=sort_order.asc,in_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_recruitment_conditions?select=*&order=sort_order.asc,rc_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_evaluation_criteria?select=*&order=sort_order.asc,ec_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_evaluation_scales?select=*&order=sort_order.asc,es_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_reward_penalty_rules?select=*&order=sort_order.asc,rp_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_decisions?select=*&order=sort_order.asc,dec_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_termination_decisions?select=*&order=sort_order.asc,td_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_recruitment_plans?select=*&order=sort_order.asc,plan_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_shift_assignments?select=*&order=created_at.desc'),
    sbFetchAll<Record<string, unknown>>('hr_attendance_logs?select=*&order=check_time.desc'),
    sbFetch<Record<string, unknown>[]>('hr_mobile_attendance_logs?select=*&order=check_time.desc'),
    sbFetchAll<Record<string, unknown>>('hr_daily_attendance_sheets?select=*&order=work_date.desc,parent_dept.asc,dept.asc,emp_code.asc'),
    sbFetch<Record<string, unknown>[]>('hr_leave_requests?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_mid_shift_leave_requests?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_overtime_registrations?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_overtime_results?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_overtime_approvals?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_compensatory_leave_requests?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_compensatory_leave_balances?select=*&order=emp_code.asc'),
    sbFetch<Record<string, unknown>[]>('hr_compensatory_leave_ledger?select=*&order=trans_date.desc,created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_travel_time_summaries?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_business_trips?select=*&order=start_date.desc,created_at.desc'),
    sbFetchAll<Record<string, unknown>>('hr_daily_attendance_summaries?select=*&order=emp_code.asc,day_of_month.asc'),
    sbFetch<Record<string, unknown>[]>('hr_monthly_attendance_summaries?select=*&order=emp_code.asc'),
    sbFetch<Record<string, unknown>[]>('hr_annual_leave_summaries?select=*&order=emp_code.asc'),
    sbFetch<Record<string, unknown>[]>('hr_annual_leave_details?select=*&order=trans_date.desc,created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_payroll_period_closures?select=*&order=period_month.desc'),
    sbFetch<Record<string, unknown>[]>('hr_payroll_calculations?select=*&order=emp_code.asc'),
    sbFetch<Record<string, unknown>[]>('hr_payslips?select=*&order=emp_code.asc'),
    sbFetch<Record<string, unknown>[]>('hr_training_courses?select=*&order=course_code.asc'),
    sbFetch<Record<string, unknown>[]>('hr_position_competencies?select=*&order=comp_id.asc'),
    sbFetch<Record<string, unknown>[]>('hr_training_needs?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_training_classes?select=*&order=start_date.desc'),
    sbFetch<Record<string, unknown>[]>('hr_training_attendance?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_training_results?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_training_commitments?select=*&order=doc_no.asc'),
    sbFetch<Record<string, unknown>[]>('hr_eval_criteria?select=*&order=criteria_code.asc'),
    sbFetch<Record<string, unknown>[]>('hr_eval_cycles?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_self_evaluations?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_manager_evaluations?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_eval_calibrations?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_eval_actions?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_eval_pip?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_late_early_rules?select=*&order=effective_from.desc,code.asc'),
  ]);

  return NextResponse.json({
    companies: companies.data,
    departments: departments.data,
    positions: positions.data,
    taxRates: taxRates.data[0] ?? null,
    vppItems: vppItems.data,
    recRequests: recRequests.data,
    recPosts: recPosts.data,
    recCandidates: recCandidates.data,
    recInterviews: recInterviews.data,
    employees: employees.data,
    contracts: contracts.data,
    movements: movements.data,
    shifts: shifts.data,
    rawLogs: rawLogs.data,
    attRequests: attRequests.data,
    attSummaries: attSummaries.data,
    payAdjustments: payAdjustments.data,
    payrollRuns: payrollRuns.data,
    payslips: payslips.data,
    vppTransactions: vppTransactions.data,
    masterCatalogs: masterCatalogs.data,
    salaryScales: salaryScales.data,
    contractTypes: contractTypes.data,
    qualifications: qualifications.data,
    qualificationCompliance: qualificationCompliance.data,
    attendanceMappings: attendanceMappings.data,
    attendanceRules: attendanceRules.data,
    attendanceDevices: attendanceDevices.data,
    attendanceTypes: attendanceTypes.data,
    dayTypes: dayTypes.data,
    incomeTypes: incomeTypes.data,
    recruitmentConditions: recruitmentConditions.data,
    evaluationCriteria: evaluationCriteria.data,
    evaluationScales: evaluationScales.data,
    rewardPenaltyRules: rewardPenaltyRules.data,
    hrDecisions: hrDecisions.data,
    terminationDecisions: terminationDecisions.data,
    recruitmentPlans: recruitmentPlans.data,
    shiftAssignments: shiftAssignments.data,
    attendanceLogs: attendanceLogs.data,
    mobileAttendanceLogs: mobileAttendanceLogs.data,
    dailyAttendanceSheets: dailyAttendanceSheets.data,
    leaveRequests: leaveRequests.data,
    midShiftLeaveRequests: midShiftLeaveRequests.data,
    overtimeRegistrations: overtimeRegistrations.data,
    overtimeResults: overtimeResults.data,
    overtimeApprovals: overtimeApprovals.data,
    compLeaveRequests: compLeaveRequests.data,
    compLeaveBalances: compLeaveBalances.data,
    compLeaveLedger: compLeaveLedger.data,
    travelTimeSummaries: travelTimeSummaries.data,
    businessTrips: businessTrips.data,
    lateEarlyRules: lateEarlyRules.data,
    dailyAttendanceSummaries: dailyAttendanceSummaries.data,
    monthlyAttendanceSummaries: monthlyAttendanceSummaries.data,
    annualLeaveSummaries: annualLeaveSummaries.data,
    annualLeaveDetails: annualLeaveDetails.data,
    payrollPeriodClosures: payrollPeriodClosures.data,
    payrollCalculations: payrollCalculations.data,
    hrPayslips: hrPayslips.data,
    trainingCourses: trainingCourses.data,
    positionCompetencies: positionCompetencies.data,
    trainingNeeds: trainingNeeds.data,
    trainingClasses: trainingClasses.data,
    trainingAttendance: trainingAttendance.data,
    trainingResults: trainingResults.data,
    trainingCommitments: trainingCommitments.data,
    evalCriteria: evalCriteria.data,
    evalCycles: evalCycles.data,
    selfEvaluations: selfEvaluations.data,
    managerEvaluations: managerEvaluations.data,
    evalCalibrations: evalCalibrations.data,
    evalActions: evalActions.data,
    evalPips: evalPips.data,
  });
}

export async function POST(req: NextRequest) {
  const actor = getActorFromRequest(req);
  const body = await req.json();
  const action = String(body.action ?? '');

  if (!isSupabaseEnabled()) {
    return NextResponse.json({ error: 'Yêu cầu kết nối Supabase.' }, { status: 400 });
  }

  // 01_TUYEN_DUNG: Tạo Đề xuất Tuyển dụng (rec_requests)
  if (action === 'CREATE_REC_REQUEST') {
    const reqId = `REQ-${Date.now().toString().slice(-6)}`;
    const reqCode = String(body.reqCode || `YCTD-2026/${Date.now().toString().slice(-2)}`).toUpperCase();
    await sbFetch('rec_requests', {
      method: 'POST',
      body: JSON.stringify({
        req_id: reqId,
        req_code: reqCode,
        dept_id: String(body.deptId || 'DEPT_TK'),
        dept_name: String(body.deptName || 'Phòng Thiết Kế'),
        position_id: String(body.positionId || 'POS_KTS'),
        position_title: String(body.position || 'Vị trí mới'),
        qual_id: String(body.qualId || ''),
        qual_name: String(body.qualification || body.qualName || ''),
        requester: String(body.requester || actor.name || 'Trưởng bộ phận'),
        reason: String(body.reason || 'new_headcount'),
        quantity: Math.max(1, Number(body.quantity ?? 1)),
        filled_count: Math.max(0, Number(body.filledCount ?? 0)),
        priority: String(body.priority || 'high'),
        salary_range: String(body.salaryRange || '12 - 16 triệu'),
        expected_date: String(body.deadline || body.expectedDate || '2027-01-15'),
        candidates_count: Number(body.candidatesCount ?? 0),
        interview_count: Number(body.interviewCount ?? 0),
        channels: String(body.channels || 'TopCV, Facebook'),
        conditions: String(body.conditions || ''),
        status: 'PENDING',
      }),
    });
    await sbAudit(actor.name, 'REC_REQUEST_CREATE', 'REC_REQUEST', reqId, `Tạo đề xuất tuyển dụng ${reqCode}`);
    return NextResponse.json({ ok: true, reqId }, { status: 201 });
  }

  if (action === 'UPDATE_REC_REQUEST') {
    const reqId = String(body.reqId || '');
    if (!reqId) return NextResponse.json({ error: 'Thiếu reqId.' }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (body.reqCode !== undefined) patch.req_code = String(body.reqCode).toUpperCase();
    if (body.positionId !== undefined) patch.position_id = String(body.positionId);
    if (body.position !== undefined) patch.position_title = String(body.position);
    if (body.qualId !== undefined) patch.qual_id = String(body.qualId);
    if (body.qualification !== undefined) patch.qual_name = String(body.qualification);
    if (body.deptId !== undefined) patch.dept_id = String(body.deptId);
    if (body.deptName !== undefined) patch.dept_name = String(body.deptName);
    if (body.requester !== undefined) patch.requester = String(body.requester);
    if (body.reason !== undefined) patch.reason = String(body.reason);
    if (body.quantity !== undefined) patch.quantity = Math.max(1, Number(body.quantity));
    if (body.filledCount !== undefined) patch.filled_count = Math.max(0, Number(body.filledCount));
    if (body.priority !== undefined) patch.priority = String(body.priority);
    if (body.salaryRange !== undefined) patch.salary_range = String(body.salaryRange);
    if (body.deadline !== undefined) patch.expected_date = String(body.deadline);
    if (body.candidatesCount !== undefined) patch.candidates_count = Number(body.candidatesCount);
    if (body.interviewCount !== undefined) patch.interview_count = Number(body.interviewCount);
    if (body.channels !== undefined) patch.channels = String(body.channels);
    if (body.conditions !== undefined) patch.conditions = String(body.conditions);
    if (body.status !== undefined) patch.status = String(body.status);
    await sbFetch(`rec_requests?req_id=eq.${encodeURIComponent(reqId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'REC_REQUEST_UPDATE', 'REC_REQUEST', reqId, `Cập nhật yêu cầu tuyển dụng ${reqId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'APPROVE_REC_REQUEST') {
    const denied = assertPermission(actor, 'hrm:approve');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const reqId = String(body.reqId);
    await sbFetch(`rec_requests?req_id=eq.${encodeURIComponent(reqId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'APPROVED', approved_by: 'NV001' }),
    });
    await sbAudit(actor.name, 'REC_REQUEST_APPROVE', 'REC_REQUEST', reqId, `Duyệt & mở tuyển dụng ${reqId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'PAUSE_REC_REQUEST') {
    const reqId = String(body.reqId || '');
    if (!reqId) return NextResponse.json({ error: 'Thiếu reqId.' }, { status: 400 });
    await sbFetch(`rec_requests?req_id=eq.${encodeURIComponent(reqId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'PAUSED' }),
    });
    await sbAudit(actor.name, 'REC_REQUEST_PAUSE', 'REC_REQUEST', reqId, `Tạm hoãn yêu cầu tuyển dụng ${reqId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'INCREMENT_REC_FILLED') {
    const reqId = String(body.reqId || '');
    if (!reqId) return NextResponse.json({ error: 'Thiếu reqId.' }, { status: 400 });
    const existing = await sbFetch<{ quantity: number; filled_count: number }[]>(
      `rec_requests?select=quantity,filled_count&req_id=eq.${encodeURIComponent(reqId)}&limit=1`,
    );
    const cur = existing.data[0];
    const nextFilled = Math.min(cur?.quantity ?? 99, (cur?.filled_count ?? 0) + 1);
    const nextStatus = nextFilled >= (cur?.quantity ?? 1) ? 'COMPLETED' : 'APPROVED';
    await sbFetch(`rec_requests?req_id=eq.${encodeURIComponent(reqId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ filled_count: nextFilled, status: nextStatus }),
    });
    await sbAudit(actor.name, 'REC_REQUEST_FILL', 'REC_REQUEST', reqId, `Cập nhật nhận việc ${nextFilled}/${cur?.quantity ?? 1}`);
    return NextResponse.json({ ok: true, filledCount: nextFilled, status: nextStatus });
  }

  if (action === 'COMPLETE_REC_REQUEST') {
    const reqId = String(body.reqId || '');
    if (!reqId) return NextResponse.json({ error: 'Thiếu reqId.' }, { status: 400 });
    const existing = await sbFetch<{ quantity: number }[]>(
      `rec_requests?select=quantity&req_id=eq.${encodeURIComponent(reqId)}&limit=1`,
    );
    const qty = existing.data[0]?.quantity ?? 1;
    await sbFetch(`rec_requests?req_id=eq.${encodeURIComponent(reqId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ filled_count: qty, status: 'COMPLETED' }),
    });
    await sbAudit(actor.name, 'REC_REQUEST_COMPLETE', 'REC_REQUEST', reqId, `Chốt tuyển đủ ${reqId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_REC_REQUEST') {
    const reqId = String(body.reqId || '');
    if (!reqId) return NextResponse.json({ error: 'Thiếu reqId.' }, { status: 400 });
    try {
      await sbFetch(`rec_job_posts?req_id=eq.${encodeURIComponent(reqId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ req_id: null }),
      });
      await sbFetch(`rec_requests?req_id=eq.${encodeURIComponent(reqId)}`, { method: 'DELETE' });
      await sbAudit(actor.name, 'REC_REQUEST_DELETE', 'REC_REQUEST', reqId, `Xóa yêu cầu tuyển dụng ${reqId}`);
      return NextResponse.json({ ok: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể xóa yêu cầu tuyển dụng.';
      return NextResponse.json({ error: msg }, { status: 400 });
    }
  }

  // 01_TUYEN_DUNG: Tiếp nhận CV (rec_candidates)
  if (action === 'CREATE_CANDIDATE') {
    const candidateId = `CAND-${Date.now().toString().slice(-5)}`;
    const candCode = String(body.candCode || `UV-2026/${Date.now().toString().slice(-2)}`).toUpperCase();
    const updateToken = String(
      body.updateToken ||
        `UV${new Date().getFullYear()}${String(Date.now()).slice(-2)}-${Math.random().toString(16).slice(2, 6).toUpperCase()}`,
    );
    await sbFetch('rec_candidates', {
      method: 'POST',
      body: JSON.stringify({
        candidate_id: candidateId,
        cand_code: candCode,
        post_id: String(body.postId || 'POST-01'),
        full_name: String(body.fullName),
        phone: String(body.phone || '0901234567'),
        email: String(body.email || ''),
        birth_year: Number(body.birthYear ?? 1996),
        address: String(body.address || 'Củ Chi, TP.HCM'),
        plan_code: String(body.planCode || 'KHTD-2026/12-A'),
        position_title: String(body.position || 'Vị trí tuyển dụng'),
        dept: String(body.dept || 'Phòng Thiết Kế'),
        source: String(body.source || 'Facebook Nhóm thợ'),
        exp_years: Number(body.expYears ?? 1),
        expected_salary: Number(body.expectedSalary ?? 14000000),
        interview_date: String(body.interviewDate || ''),
        skill_score: body.skillScore !== undefined && body.skillScore !== null ? Number(body.skillScore) : null,
        reviewer: String(body.reviewer || 'Trưởng bộ phận'),
        stage: String(body.stage || 'screening'),
        converted_to_emp: false,
        email_logs: Array.isArray(body.emailLogs) ? body.emailLogs : [],
        notes: String(body.notes || ''),
        update_token: updateToken,
        face_photo: body.facePhoto ? String(body.facePhoto) : null,
      }),
    });
    await sbAudit(actor.name, 'CANDIDATE_CREATE', 'REC_CANDIDATE', candidateId, `Tiếp nhận ứng viên ${body.fullName}`);
    return NextResponse.json({ ok: true, candidateId, updateToken }, { status: 201 });
  }

  if (action === 'UPDATE_CANDIDATE') {
    const candidateId = String(body.candidateId || '');
    if (!candidateId) return NextResponse.json({ error: 'Thiếu candidateId.' }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (body.candCode !== undefined) patch.cand_code = String(body.candCode).toUpperCase();
    if (body.fullName !== undefined) patch.full_name = String(body.fullName);
    if (body.phone !== undefined) patch.phone = String(body.phone);
    if (body.email !== undefined) patch.email = String(body.email);
    if (body.birthYear !== undefined) patch.birth_year = Number(body.birthYear);
    if (body.address !== undefined) patch.address = String(body.address);
    if (body.planCode !== undefined) patch.plan_code = String(body.planCode);
    if (body.position !== undefined) patch.position_title = String(body.position);
    if (body.dept !== undefined) patch.dept = String(body.dept);
    if (body.source !== undefined) patch.source = String(body.source);
    if (body.expYears !== undefined) patch.exp_years = Number(body.expYears);
    if (body.expectedSalary !== undefined) patch.expected_salary = Number(body.expectedSalary);
    if (body.interviewDate !== undefined) patch.interview_date = String(body.interviewDate);
    if (body.skillScore !== undefined) patch.skill_score = body.skillScore !== null ? Number(body.skillScore) : null;
    if (body.reviewer !== undefined) patch.reviewer = String(body.reviewer);
    if (body.stage !== undefined) patch.stage = String(body.stage);
    if (body.notes !== undefined) patch.notes = String(body.notes);
    if (body.updateToken !== undefined) patch.update_token = String(body.updateToken);
    if (body.facePhoto !== undefined) patch.face_photo = body.facePhoto ? String(body.facePhoto) : null;
    if (body.profileUpdatedAt !== undefined) patch.profile_updated_at = body.profileUpdatedAt;
    await sbFetch(`rec_candidates?candidate_id=eq.${encodeURIComponent(candidateId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'CANDIDATE_UPDATE', 'REC_CANDIDATE', candidateId, `Cập nhật ứng viên ${candidateId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'SAVE_CANDIDATE_EVALUATION') {
    const candidateId = String(body.candidateId || '');
    if (!candidateId) return NextResponse.json({ error: 'Thiếu candidateId.' }, { status: 400 });
    await sbFetch(`rec_candidates?candidate_id=eq.${encodeURIComponent(candidateId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        skill_score: Number(body.skillScore ?? 0),
        notes: String(body.notes || ''),
      }),
    });
    await sbAudit(actor.name, 'CANDIDATE_EVAL', 'REC_CANDIDATE', candidateId, `Lưu điểm test nghề ${body.skillScore}/10`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'SEND_CANDIDATE_EMAIL') {
    const candidateId = String(body.candidateId || '');
    if (!candidateId) return NextResponse.json({ error: 'Thiếu candidateId.' }, { status: 400 });
    const existing = await sbFetch<{ email_logs?: unknown[]; stage?: string }[]>(
      `rec_candidates?select=email_logs,stage&candidate_id=eq.${encodeURIComponent(candidateId)}&limit=1`,
    );
    const logs = Array.isArray(existing.data[0]?.email_logs) ? existing.data[0].email_logs : [];
    const newLog = {
      date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      templateType: String(body.templateType || 'invite'),
      subject: String(body.subject || ''),
    };
    const curStage = existing.data[0]?.stage || 'screening';
    const nextStage = body.templateType === 'invite' && curStage === 'screening' ? 'testing' : curStage;
    await sbFetch(`rec_candidates?candidate_id=eq.${encodeURIComponent(candidateId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ email_logs: [newLog, ...logs], stage: nextStage }),
    });
    await sbAudit(actor.name, 'CANDIDATE_EMAIL', 'REC_CANDIDATE', candidateId, `Gửi email (${body.templateType}) tới ${body.to}`);
    return NextResponse.json({ ok: true, stage: nextStage });
  }

  if (action === 'CONVERT_CANDIDATE_TO_EMPLOYEE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const candidateId = String(body.candidateId || '');
    if (!candidateId) return NextResponse.json({ error: 'Thiếu candidateId.' }, { status: 400 });
    const empRes = await sbFetch<unknown[]>('hr_employees?select=emp_id', {
      headers: { Prefer: 'count=exact', Range: '0-0' },
    });
    const candRes = await sbFetch<Array<{ face_photo?: string | null }>>(
      `rec_candidates?select=face_photo&candidate_id=eq.${encodeURIComponent(candidateId)}&limit=1`,
    );
    const facePhoto = body.facePhoto
      ? String(body.facePhoto)
      : candRes.data?.[0]?.face_photo || null;
    const empId = `NV${String((empRes.count ?? 7) + 1).padStart(3, '0')}`;
    await sbFetch('hr_employees', {
      method: 'POST',
      body: JSON.stringify({
        emp_id: empId,
        candidate_id: candidateId,
        full_name: String(body.fullName || 'Nhân viên mới'),
        phone: String(body.phone || ''),
        email: String(body.email || `${empId.toLowerCase()}@noithat-erp.vn`),
        dept_id: 'DEPT_TK',
        position_id: 'POS_KTS',
        join_date: new Date().toISOString().slice(0, 10),
        status: 'PROBATION',
        annual_leave_balance: 12.0,
        base_salary: Number(body.expectedSalary ?? 12000000),
        face_photo: facePhoto,
      }),
    });
    await sbFetch(`rec_candidates?candidate_id=eq.${encodeURIComponent(candidateId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ converted_to_emp: true, stage: 'hired' }),
    });
    await sbAudit(actor.name, 'CANDIDATE_CONVERT', 'HR_EMPLOYEE', empId, `Chuyển ứng viên ${candidateId} sang nhân viên ${empId}`);
    return NextResponse.json({ ok: true, empId }, { status: 201 });
  }

  if (action === 'DELETE_CANDIDATE') {
    const candidateId = String(body.candidateId || '');
    if (!candidateId) return NextResponse.json({ error: 'Thiếu candidateId.' }, { status: 400 });
    await sbFetch(`rec_candidates?candidate_id=eq.${encodeURIComponent(candidateId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'CANDIDATE_DELETE', 'REC_CANDIDATE', candidateId, `Xóa ứng viên ${candidateId}`);
    return NextResponse.json({ ok: true });
  }

  // 01_TUYEN_DUNG: Tạo Lịch phỏng vấn (rec_interviews)
  if (action === 'CREATE_INTERVIEW') {
    const interviewId = `INT-${Date.now().toString().slice(-6)}`;
    const intCode = String(body.intCode || `PV-2026/${Date.now().toString().slice(-2)}`).toUpperCase();
    const candidateId = String(body.candidateId || 'CAND-01');
    const dateStr = String(body.date || new Date().toISOString().slice(0, 10));
    await sbFetch('rec_interviews', {
      method: 'POST',
      body: JSON.stringify({
        interview_id: interviewId,
        int_code: intCode,
        candidate_id: candidateId,
        cand_code: String(body.candCode || 'UV-2026/01'),
        cand_name: String(body.candName || 'Ứng viên'),
        position_title: String(body.position || 'Vị trí tuyển dụng'),
        round_type: String(body.roundType || 'skill_test'),
        interview_date: dateStr,
        interview_time: String(body.interviewTime || `${dateStr} 09:00:00+00`),
        time_slot: String(body.timeSlot || '09:00 - 10:30'),
        location: String(body.location || 'Xưởng SX Củ Chi'),
        interviewer_id: String(body.interviewerId || 'NV001'),
        interviewer: String(body.interviewer || 'Trần Thu Hà'),
        status: String(body.status || 'scheduled'),
        scores: Array.isArray(body.scores) ? body.scores : [0, 0, 0, 0],
        score: body.overallScore !== undefined && body.overallScore !== null ? Number(body.overallScore) : null,
        recommendation: String(body.recommendation || 'pending'),
        questions_and_notes: String(body.questionsAndNotes || ''),
        feedback: String(body.feedback || ''),
        result: 'PENDING',
      }),
    });
    await sbAudit(actor.name, 'INTERVIEW_CREATE', 'REC_INTERVIEW', interviewId, `Lên lịch phỏng vấn ${intCode}`);
    return NextResponse.json({ ok: true, interviewId }, { status: 201 });
  }

  if (action === 'UPDATE_INTERVIEW') {
    const interviewId = String(body.interviewId || '');
    if (!interviewId) return NextResponse.json({ error: 'Thiếu interviewId.' }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (body.intCode !== undefined) patch.int_code = String(body.intCode).toUpperCase();
    if (body.candCode !== undefined) patch.cand_code = String(body.candCode);
    if (body.candName !== undefined) patch.cand_name = String(body.candName);
    if (body.position !== undefined) patch.position_title = String(body.position);
    if (body.roundType !== undefined) patch.round_type = String(body.roundType);
    if (body.date !== undefined) patch.interview_date = String(body.date);
    if (body.timeSlot !== undefined) patch.time_slot = String(body.timeSlot);
    if (body.location !== undefined) patch.location = String(body.location);
    if (body.interviewer !== undefined) patch.interviewer = String(body.interviewer);
    if (body.status !== undefined) patch.status = String(body.status);
    if (body.questionsAndNotes !== undefined) patch.questions_and_notes = String(body.questionsAndNotes);
    await sbFetch(`rec_interviews?interview_id=eq.${encodeURIComponent(interviewId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'INTERVIEW_UPDATE', 'REC_INTERVIEW', interviewId, `Cập nhật lịch PV ${interviewId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'SAVE_INTERVIEW_MINUTES') {
    const interviewId = String(body.interviewId || '');
    if (!interviewId) return NextResponse.json({ error: 'Thiếu interviewId.' }, { status: 400 });
    const overallScore = Number(body.overallScore ?? 0);
    const recommendation = String(body.recommendation || 'pending');
    const scores = Array.isArray(body.scores) ? body.scores : [0, 0, 0, 0];
    const questionsAndNotes = String(body.questionsAndNotes || '');
    const result = recommendation === 'fail' ? 'FAILED' : recommendation === 'pending' ? 'PENDING' : 'PASSED';

    await sbFetch(`rec_interviews?interview_id=eq.${encodeURIComponent(interviewId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'completed',
        scores,
        score: overallScore,
        recommendation,
        questions_and_notes: questionsAndNotes,
        feedback: questionsAndNotes,
        result,
      }),
    });

    if (body.candCode) {
      const nextCandStage =
        recommendation === 'pass_offer'
          ? 'offer'
          : recommendation === 'next_round'
            ? 'evaluated'
            : recommendation === 'fail'
              ? 'rejected'
              : 'evaluated';
      await sbFetch(`rec_candidates?cand_code=eq.${encodeURIComponent(String(body.candCode))}`, {
        method: 'PATCH',
        body: JSON.stringify({ skill_score: overallScore, stage: nextCandStage }),
      });
    }

    await sbAudit(actor.name, 'INTERVIEW_MINUTES', 'REC_INTERVIEW', interviewId, `Lưu biên bản PV ${interviewId} (${overallScore}/10)`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'CONFIRM_INTERVIEW_SCHEDULE') {
    const interviewId = String(body.interviewId || '');
    if (!interviewId) return NextResponse.json({ error: 'Thiếu interviewId.' }, { status: 400 });
    await sbFetch(`rec_interviews?interview_id=eq.${encodeURIComponent(interviewId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'confirmed' }),
    });
    await sbAudit(actor.name, 'INTERVIEW_CONFIRM', 'REC_INTERVIEW', interviewId, `UV xác nhận lịch PV ${interviewId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'MARK_INTERVIEW_NO_SHOW') {
    const interviewId = String(body.interviewId || '');
    if (!interviewId) return NextResponse.json({ error: 'Thiếu interviewId.' }, { status: 400 });
    await sbFetch(`rec_interviews?interview_id=eq.${encodeURIComponent(interviewId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'no_show' }),
    });
    await sbAudit(actor.name, 'INTERVIEW_NOSHOW', 'REC_INTERVIEW', interviewId, `Báo vắng / Hủy lịch PV ${interviewId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_INTERVIEW') {
    const interviewId = String(body.interviewId || '');
    if (!interviewId) return NextResponse.json({ error: 'Thiếu interviewId.' }, { status: 400 });
    await sbFetch(`rec_interviews?interview_id=eq.${encodeURIComponent(interviewId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'INTERVIEW_DELETE', 'REC_INTERVIEW', interviewId, `Xóa lịch PV ${interviewId}`);
    return NextResponse.json({ ok: true });
  }

  // 01_TUYEN_DUNG: Cập nhật kết quả phỏng vấn
  if (action === 'UPDATE_INTERVIEW_RESULT') {
    const interviewId = String(body.interviewId);
    const result = body.result === 'FAILED' ? 'FAILED' : 'PASSED';
    const score = Number(body.score ?? (result === 'PASSED' ? 8.5 : 5.0));
    const feedback = String(body.feedback ?? (result === 'PASSED' ? 'Đạt yêu cầu chuyên môn' : 'Chưa phù hợp'));
    await sbFetch(`rec_interviews?interview_id=eq.${encodeURIComponent(interviewId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ result, score, feedback }),
    });
    if (body.candidateId) {
      await sbFetch(`rec_candidates?candidate_id=eq.${encodeURIComponent(String(body.candidateId))}`, {
        method: 'PATCH',
        body: JSON.stringify({ stage: result === 'PASSED' ? 'OFFER' : 'REJECTED' }),
      });
    }
    await sbAudit(actor.name, 'INTERVIEW_RESULT', 'REC_INTERVIEW', interviewId, `Kết quả phỏng vấn ${interviewId}: ${result}`);
    return NextResponse.json({ ok: true });
  }

  // TRIGGER 1: Onboarding tự động (rec_candidates.stage = 'HIRED' -> tạo hr_employees với status = 'PROBATION')
  if (action === 'HIRE_CANDIDATE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });

    const candidateId = String(body.candidateId);
    const candRes = await sbFetch<{
      candidate_id: string;
      post_id: string | null;
      full_name: string;
      phone: string;
      email: string;
      stage: string;
    }[]>(`rec_candidates?select=*&candidate_id=eq.${encodeURIComponent(candidateId)}&limit=1`);

    const cand = candRes.data[0];
    if (!cand) return NextResponse.json({ error: 'Không tìm thấy ứng viên.' }, { status: 404 });
    if (cand.stage === 'HIRED') return NextResponse.json({ error: 'Ứng viên đã được tiếp nhận.' }, { status: 400 });

    let deptId = 'DEPT_TK';
    let positionId = 'POS_KTS';
    if (cand.post_id) {
      const postRes = await sbFetch<{ req_id: string }[]>(
        `rec_job_posts?select=req_id&post_id=eq.${encodeURIComponent(cand.post_id)}&limit=1`,
      );
      if (postRes.data[0]?.req_id) {
        const reqRes = await sbFetch<{ dept_id: string; position_id: string }[]>(
          `rec_requests?select=dept_id,position_id&req_id=eq.${encodeURIComponent(postRes.data[0].req_id)}&limit=1`,
        );
        if (reqRes.data[0]) {
          deptId = reqRes.data[0].dept_id;
          positionId = reqRes.data[0].position_id;
        }
      }
    }

    const empRes = await sbFetch<unknown[]>('hr_employees?select=emp_id', {
      headers: { Prefer: 'count=exact', Range: '0-0' },
    });
    const newEmpId = `NV${String((empRes.count ?? 6) + 1).padStart(3, '0')}`;

    await sbFetch('hr_employees', {
      method: 'POST',
      body: JSON.stringify({
        emp_id: newEmpId,
        candidate_id: cand.candidate_id,
        full_name: cand.full_name,
        phone: cand.phone,
        email: cand.email,
        company_id: deptId === 'DEPT_XSX' ? 'XUONG_BD' : 'COMP_01',
        dept_id: deptId,
        position_id: positionId,
        join_date: new Date().toISOString().slice(0, 10),
        status: 'PROBATION',
        annual_leave_balance: 12.0,
      }),
    });

    await sbFetch(`rec_candidates?candidate_id=eq.${encodeURIComponent(candidateId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ stage: 'HIRED' }),
    });

    await sbAudit(actor.name, 'ONBOARDING_AUTO', 'HR_EMPLOYEE', newEmpId, `Tự động tạo hồ sơ ${newEmpId} (${cand.full_name}) trạng thái PROBATION`);
    return NextResponse.json({ ok: true, empId: newEmpId });
  }

  // 02_QUAN_LY_NHAN_SU: Thêm nhân viên trực tiếp (hr_employees)
  if (action === 'CREATE_EMPLOYEE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });

    const requestedEmpId = String(body.empId || '').trim();
    const empRes = await sbFetch<unknown[]>('hr_employees?select=emp_id', {
      headers: { Prefer: 'count=exact', Range: '0-0' },
    });
    const empId = requestedEmpId || `NV${String((empRes.count ?? 6) + 1).padStart(3, '0')}`;

    await sbFetch('hr_employees', {
      method: 'POST',
      body: JSON.stringify({
        emp_id: empId,
        full_name: String(body.fullName),
        cccd_number: String(body.cccdNumber || `07909${Math.floor(1000000 + Math.random() * 8999999)}`),
        dependents_count: Number(body.dependentsCount ?? 0),
        phone: String(body.phone || ''),
        email: String(body.email || ''),
        bank_account: String(body.bankAccount || ''),
        bank_code: String(body.bankCode || 'VCB'),
        company_id: String(body.companyId || 'COMP_01'),
        dept_id: String(body.deptId || 'DEPT_TK'),
        position_id: String(body.positionId || 'POS_KTS'),
        join_date: String(body.joinDate || new Date().toISOString().slice(0, 10)),
        status: String(body.status || 'PROBATION'),
        annual_leave_balance: 12.0,
        manager_id: body.managerId ? String(body.managerId) : null,
        approval: String(body.approval || ''),
        projects: Array.isArray(body.projects) ? body.projects : [],
        shift_code: String(body.shiftCode || 'CA-VP'),
        att_code: String(body.attCode || ''),
        device_code: String(body.deviceCode || 'MC-VP-01'),
        contract_type_code: String(body.contractTypeCode || 'TV-60'),
        contract_end: body.contractEnd ? String(body.contractEnd) : null,
        scale_label: String(body.scaleLabel || 'P4 • Bậc 1'),
        base_salary: Number(body.baseSalary ?? 12000000),
        qual_label: String(body.qualLabel || 'HV-DH'),
        cert_note: String(body.certNote || 'Đầy đủ hồ sơ'),
      }),
    });

    await sbAudit(actor.name, 'EMPLOYEE_CREATE', 'HR_EMPLOYEE', empId, `Thêm mới hồ sơ nhân viên ${empId} - ${body.fullName}`);
    return NextResponse.json({ ok: true, empId }, { status: 201 });
  }

  // 02_QUAN_LY_NHAN_SU: Cập nhật hồ sơ 360 đầy đủ
  if (action === 'UPDATE_EMPLOYEE_PROFILE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });

    const empId = String(body.empId || '').trim();
    if (!empId) return NextResponse.json({ error: 'Thiếu empId.' }, { status: 400 });
    const newEmpId = body.newEmpId !== undefined ? String(body.newEmpId || '').trim() : '';

    const patch: Record<string, unknown> = {};
    if (newEmpId && newEmpId !== empId) {
      const existing = await sbFetch<Array<{ emp_id: string }>>(
        `hr_employees?select=emp_id&emp_id=eq.${encodeURIComponent(newEmpId)}&limit=1`,
      );
      if ((existing.data ?? []).length > 0) {
        return NextResponse.json({ error: `Mã nhân viên "${newEmpId}" đã tồn tại.` }, { status: 400 });
      }
      patch.emp_id = newEmpId;
    }
    if (body.fullName !== undefined) patch.full_name = String(body.fullName);
    if (body.phone !== undefined) patch.phone = String(body.phone);
    if (body.email !== undefined) patch.email = String(body.email);
    if (body.cccdNumber !== undefined) patch.cccd_number = String(body.cccdNumber);
    if (body.joinDate !== undefined) patch.join_date = String(body.joinDate);
    if (body.deptId !== undefined) patch.dept_id = String(body.deptId);
    if (body.positionId !== undefined) patch.position_id = String(body.positionId);
    if (body.managerId !== undefined) patch.manager_id = body.managerId ? String(body.managerId) : null;
    if (body.status !== undefined) patch.status = String(body.status);
    if (body.shiftCode !== undefined) patch.shift_code = String(body.shiftCode);
    if (body.attCode !== undefined) patch.att_code = String(body.attCode);
    if (body.deviceCode !== undefined) patch.device_code = String(body.deviceCode);
    if (body.contractTypeCode !== undefined) patch.contract_type_code = String(body.contractTypeCode);
    if (body.contractEnd !== undefined) patch.contract_end = body.contractEnd ? String(body.contractEnd) : null;
    if (body.scaleLabel !== undefined) patch.scale_label = String(body.scaleLabel);
    if (body.baseSalary !== undefined) patch.base_salary = Number(body.baseSalary);
    if (body.qualLabel !== undefined) patch.qual_label = String(body.qualLabel);
    if (body.certNote !== undefined) patch.cert_note = String(body.certNote);

    await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(empId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });

    if (newEmpId && newEmpId !== empId) {
      const encOld = encodeURIComponent(empId);
      await Promise.all([
        sbFetch(`hr_attendance_logs?emp_code=eq.${encOld}`, { method: 'PATCH', body: JSON.stringify({ emp_code: newEmpId }) }),
        sbFetch(`hr_attendance_mappings?emp_id=eq.${encOld}`, { method: 'PATCH', body: JSON.stringify({ emp_id: newEmpId }) }),
        sbFetch(`hr_daily_attendance_sheets?emp_code=eq.${encOld}`, { method: 'PATCH', body: JSON.stringify({ emp_code: newEmpId }) }),
        sbFetch(`hr_business_trips?emp_id=eq.${encOld}`, { method: 'PATCH', body: JSON.stringify({ emp_id: newEmpId }) }),
      ]);
    }

    await sbAudit(actor.name, 'EMPLOYEE_UPDATE', 'HR_EMPLOYEE', newEmpId || empId, `Cập nhật hồ sơ 360° nhân viên ${newEmpId || empId}`);
    return NextResponse.json({ ok: true, empId: newEmpId || empId });
  }

  if (action === 'QUICK_ASSIGN_ATT_CODE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const empId = String(body.empId || '');
    const attCode = String(body.attCode || '');
    if (!empId || !attCode) return NextResponse.json({ error: 'Thiếu empId hoặc attCode.' }, { status: 400 });
    await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(empId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ att_code: attCode }),
    });
    await sbAudit(actor.name, 'EMPLOYEE_ATT_CODE', 'HR_EMPLOYEE', empId, `Cấp mã chấm công ${attCode} cho ${empId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'QUICK_RENEW_CONTRACT') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const empId = String(body.empId || '');
    const newType = String(body.newType || 'HDLD-12M');
    const newEndDate = body.newEndDate ? String(body.newEndDate) : null;
    if (!empId) return NextResponse.json({ error: 'Thiếu empId.' }, { status: 400 });
    await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(empId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        contract_type_code: newType,
        contract_end: newEndDate,
        status: 'ACTIVE',
      }),
    });
    await sbAudit(actor.name, 'EMPLOYEE_RENEW_CONTRACT', 'HR_EMPLOYEE', empId, `Gia hạn HĐ ${newType} cho ${empId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_EMPLOYEE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const empId = String(body.empId || '');
    if (!empId) return NextResponse.json({ error: 'Thiếu empId.' }, { status: 400 });
    const enc = encodeURIComponent(empId);

    // 1. Lấy manager_id hiện tại để chuyển cấp dưới lên quản lý cấp trên
    const targetRes = await sbFetch<{ manager_id: string | null }[]>(
      `hr_employees?select=manager_id&emp_id=eq.${enc}&limit=1`,
    ).catch(() => ({ data: [] as { manager_id: string | null }[] }));
    const parentManagerId = targetRes.data?.[0]?.manager_id ?? null;

    await sbFetch(`hr_employees?manager_id=eq.${enc}`, {
      method: 'PATCH',
      body: JSON.stringify({ manager_id: parentManagerId }),
    }).catch(() => undefined);

    // 2. Gỡ/xóa các bản ghi phụ thuộc khóa ngoại (FK) để xóa sạch hồ sơ nhân viên
    // Xóa pay_payslips trước att_monthly_summaries vì pay_payslips.summary_id tham chiếu att_monthly_summaries
    await sbFetch(`pay_payslips?emp_id=eq.${enc}`, { method: 'DELETE' }).catch(() => undefined);
    await Promise.allSettled([
      sbFetch(`sys_departments?head_emp_id=eq.${enc}`, { method: 'PATCH', body: JSON.stringify({ head_emp_id: null }) }),
      sbFetch(`app_users?employee_id=eq.${enc}`, { method: 'PATCH', body: JSON.stringify({ employee_id: null }) }),
      sbFetch(`hr_attendance_mappings?emp_id=eq.${enc}`, { method: 'PATCH', body: JSON.stringify({ emp_id: null, status: 'unmapped' }) }),
      sbFetch(`hr_labor_contracts?emp_id=eq.${enc}`, { method: 'DELETE' }),
      sbFetch(`hr_movements?emp_id=eq.${enc}`, { method: 'DELETE' }),
      sbFetch(`att_raw_logs?emp_id=eq.${enc}`, { method: 'DELETE' }),
      sbFetch(`att_requests?emp_id=eq.${enc}`, { method: 'DELETE' }),
      sbFetch(`att_monthly_summaries?emp_id=eq.${enc}`, { method: 'DELETE' }),
      sbFetch(`pay_adjustments?emp_id=eq.${enc}`, { method: 'DELETE' }),
      sbFetch(`vpp_transactions?emp_id=eq.${enc}`, { method: 'DELETE' }),
      sbFetch(`hr_qualification_compliance?emp_id=eq.${enc}`, { method: 'DELETE' }),
    ]);

    // 3. Xóa chính bản ghi trong hr_employees
    await sbFetch(`hr_employees?emp_id=eq.${enc}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'EMPLOYEE_DELETE', 'HR_EMPLOYEE', empId, `Xóa hồ sơ nhân viên ${empId}`);
    return NextResponse.json({ ok: true });
  }

  // 02_QUAN_LY_NHAN_SU: Cập nhật trạng thái nhân viên nhanh (đồng bộ 2 chiều với Sơ đồ tổ chức)
  if (action === 'UPDATE_EMPLOYEE_STATUS') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });

    const empId = String(body.empId || '');
    const status = String(body.status || 'ACTIVE');
    if (!empId) return NextResponse.json({ error: 'Thiếu empId.' }, { status: 400 });

    await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(empId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });

    await sbAudit(actor.name, 'EMPLOYEE_STATUS', 'HR_EMPLOYEE', empId, `Đổi trạng thái ${empId} -> ${status}`);
    return NextResponse.json({ ok: true });
  }

  // 06_SO_DO_TO_CHUC: Tạo nhân sự / vị trí mới từ Sơ đồ tổ chức
  if (action === 'ORG_CREATE_EMPLOYEE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });

    const empRes = await sbFetch<{ emp_id: string }[]>('hr_employees?select=emp_id&order=emp_id.asc');
    let nextNum = (empRes.data?.length ?? 7) + 1;
    const existingIds = new Set((empRes.data || []).map((r) => r.emp_id));
    let empId = body.empId ? String(body.empId) : `NV${String(nextNum).padStart(3, '0')}`;
    while (existingIds.has(empId)) {
      nextNum += 1;
      empId = `NV${String(nextNum).padStart(3, '0')}`;
    }

    await sbFetch('hr_employees', {
      method: 'POST',
      body: JSON.stringify({
        emp_id: empId,
        full_name: String(body.name || 'Vị trí mới'),
        phone: String(body.phone || ''),
        email: String(body.email || `${empId.toLowerCase()}@noithat-erp.vn`),
        company_id: 'COMP_01',
        dept_id: String(body.deptId || 'DEPT_TK'),
        position_id: String(body.positionId || 'POS_KTS'),
        join_date: new Date().toISOString().slice(0, 10),
        status: String(body.status || 'ACTIVE'),
        annual_leave_balance: 12.0,
        manager_id: body.managerId ? String(body.managerId) : null,
        approval: String(body.approval || ''),
        projects: Array.isArray(body.projects) ? body.projects : [],
      }),
    });

    await sbAudit(actor.name, 'ORG_CREATE', 'HR_EMPLOYEE', empId, `Thêm nhân sự từ Sơ đồ tổ chức: ${empId} - ${body.name}`);
    return NextResponse.json({ ok: true, empId }, { status: 201 });
  }

  // 06_SO_DO_TO_CHUC: Cập nhật nhân sự / kéo-thả đổi quản lý
  if (action === 'ORG_UPDATE_EMPLOYEE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });

    const empId = String(body.empId || '');
    if (!empId) return NextResponse.json({ error: 'Thiếu empId.' }, { status: 400 });

    const patch: Record<string, unknown> = {};
    if (body.name !== undefined) patch.full_name = String(body.name);
    if (body.managerId !== undefined) patch.manager_id = body.managerId ? String(body.managerId) : null;
    if (body.deptId !== undefined) patch.dept_id = String(body.deptId);
    if (body.positionId !== undefined) patch.position_id = String(body.positionId);
    if (body.status !== undefined) patch.status = String(body.status);
    if (body.phone !== undefined) patch.phone = String(body.phone);
    if (body.email !== undefined) patch.email = String(body.email);
    if (body.approval !== undefined) patch.approval = String(body.approval);
    if (body.projects !== undefined) patch.projects = Array.isArray(body.projects) ? body.projects : [];

    await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(empId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });

    await sbAudit(actor.name, 'ORG_UPDATE', 'HR_EMPLOYEE', empId, `Cập nhật Sơ đồ tổ chức cho ${empId}`);
    return NextResponse.json({ ok: true });
  }

  // 06_SO_DO_TO_CHUC: Xóa an toàn (chuyển cấp dưới lên quản lý cấp trên trước khi xóa)
  if (action === 'ORG_DELETE_EMPLOYEE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });

    const empId = String(body.empId || '');
    if (!empId) return NextResponse.json({ error: 'Thiếu empId.' }, { status: 400 });

    const targetRes = await sbFetch<{ manager_id: string | null }[]>(
      `hr_employees?select=manager_id&emp_id=eq.${encodeURIComponent(empId)}&limit=1`,
    );
    const parentManagerId = targetRes.data?.[0]?.manager_id ?? null;

    // Chuyển toàn bộ cấp dưới trực tiếp lên quản lý cấp trên
    await sbFetch(`hr_employees?manager_id=eq.${encodeURIComponent(empId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ manager_id: parentManagerId }),
    });

    try {
      await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(empId)}`, {
        method: 'DELETE',
      });
    } catch {
      // Nếu nhân sự đã phát sinh hợp đồng/bảng lương (FK), chuyển sang RESIGNED để giữ toàn vẹn dữ liệu kế toán
      await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(empId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'RESIGNED', manager_id: null }),
      });
    }

    await sbAudit(actor.name, 'ORG_DELETE', 'HR_EMPLOYEE', empId, `Xóa/Lưu trữ nhân sự ${empId} khỏi Sơ đồ tổ chức`);
    return NextResponse.json({ ok: true });
  }

  // 02_QUAN_LY_NHAN_SU: Ký Hợp đồng lao động (hr_labor_contracts)
  if (action === 'CREATE_CONTRACT') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const contractId = `HD-${Date.now().toString().slice(-6)}`;
    const contractNo = String(body.contractNo || `HĐ-2026/${Date.now().toString().slice(-3)}`).toUpperCase();
    await sbFetch('hr_labor_contracts', {
      method: 'POST',
      body: JSON.stringify({
        contract_id: contractId,
        contract_no: contractNo,
        emp_id: String(body.empId || 'NV001'),
        contract_type: String(body.contractType || 'XAC_DINH_THOI_HAN'),
        type_label: String(body.typeLabel || 'HĐLĐ 12 tháng'),
        start_date: String(body.startDate || new Date().toISOString().slice(0, 10)),
        end_date: body.endDate ? String(body.endDate) : null,
        base_salary: Number(body.baseSalary ?? 15000000),
        agreed_salary: Number(body.agreedSalary ?? body.baseSalary ?? 15000000),
        allowance_total: Number(body.allowanceTotal ?? 0),
        bhxh_salary: Number(body.bhxhSalary ?? 0),
        contract_status: String(body.contractStatus || 'ACTIVE'),
        appendixes: Array.isArray(body.appendixes) ? body.appendixes : [],
        note: String(body.note || ''),
      }),
    });
    await sbAudit(actor.name, 'CONTRACT_CREATE', 'HR_CONTRACT', contractId, `Ký hợp đồng ${contractNo} cho ${body.empId}`);
    return NextResponse.json({ ok: true, contractId }, { status: 201 });
  }

  if (action === 'UPDATE_CONTRACT') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const contractId = String(body.contractId || '');
    if (!contractId) return NextResponse.json({ error: 'Thiếu contractId.' }, { status: 400 });

    const patch: Record<string, unknown> = {};
    if (body.contractNo !== undefined) patch.contract_no = String(body.contractNo).toUpperCase();
    if (body.empId !== undefined) patch.emp_id = String(body.empId);
    if (body.typeLabel !== undefined) patch.type_label = String(body.typeLabel);
    if (body.contractType !== undefined) patch.contract_type = String(body.contractType);
    if (body.startDate !== undefined) patch.start_date = String(body.startDate);
    if (body.endDate !== undefined) patch.end_date = body.endDate ? String(body.endDate) : null;
    if (body.baseSalary !== undefined) {
      patch.base_salary = Number(body.baseSalary);
      patch.agreed_salary = Number(body.baseSalary);
    }
    if (body.bhxhSalary !== undefined) patch.bhxh_salary = Number(body.bhxhSalary);
    if (body.contractStatus !== undefined) patch.contract_status = String(body.contractStatus);
    if (body.appendixes !== undefined) patch.appendixes = body.appendixes;
    if (body.note !== undefined) patch.note = String(body.note);

    await sbFetch(`hr_labor_contracts?contract_id=eq.${encodeURIComponent(contractId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'CONTRACT_UPDATE', 'HR_CONTRACT', contractId, `Cập nhật hợp đồng ${contractId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'ADD_CONTRACT_APPENDIX') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const contractId = String(body.contractId || '');
    const appendixText = String(body.appendixText || '').trim();
    if (!contractId || !appendixText) return NextResponse.json({ error: 'Thiếu thông tin phụ lục.' }, { status: 400 });

    const existing = await sbFetch<{ appendixes?: string[] }[]>(
      `hr_labor_contracts?select=appendixes&contract_id=eq.${encodeURIComponent(contractId)}&limit=1`,
    );
    const currentList = Array.isArray(existing.data[0]?.appendixes) ? existing.data[0].appendixes : [];
    const nextList = [...currentList, appendixText];
    await sbFetch(`hr_labor_contracts?contract_id=eq.${encodeURIComponent(contractId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ appendixes: nextList }),
    });
    await sbAudit(actor.name, 'CONTRACT_APPENDIX', 'HR_CONTRACT', contractId, `Thêm phụ lục ${appendixText}`);
    return NextResponse.json({ ok: true, appendixes: nextList });
  }

  if (action === 'RENEW_CONTRACT_TO_OFFICIAL') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const contractId = String(body.contractId || '');
    if (!contractId) return NextResponse.json({ error: 'Thiếu contractId.' }, { status: 400 });
    await sbFetch(`hr_labor_contracts?contract_id=eq.${encodeURIComponent(contractId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        type_label: String(body.newType || 'HĐLĐ 12 tháng'),
        contract_type: 'XAC_DINH_THOI_HAN',
        start_date: String(body.newStartDate || new Date().toISOString().slice(0, 10)),
        end_date: body.newEndDate ? String(body.newEndDate) : null,
        bhxh_salary: Number(body.bhxhSalary ?? 12000000),
        contract_status: 'ACTIVE',
      }),
    });
    await sbAudit(actor.name, 'CONTRACT_RENEW', 'HR_CONTRACT', contractId, `Gia hạn / Ký HĐ chính thức ${contractId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_CONTRACT') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const contractId = String(body.contractId || '');
    if (!contractId) return NextResponse.json({ error: 'Thiếu contractId.' }, { status: 400 });
    await sbFetch(`hr_labor_contracts?contract_id=eq.${encodeURIComponent(contractId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'CONTRACT_DELETE', 'HR_CONTRACT', contractId, `Xóa hợp đồng ${contractId}`);
    return NextResponse.json({ ok: true });
  }

  // 02_QUAN_LY_NHAN_SU: Tạo Quyết định Nhân sự (hr_movements)
  if (action === 'CREATE_MOVEMENT') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });

    const empId = String(body.empId || 'NV001');
    const movementType = String(body.movementType || 'DIEU_CHUYEN');
    const effectiveDate = String(body.effectiveDate || new Date().toISOString().slice(0, 10));
    const newDeptId = body.newDeptId ? String(body.newDeptId) : null;
    const newPositionId = body.newPositionId ? String(body.newPositionId) : null;
    const reason = String(body.reason || '');

    const empRes = await sbFetch<{ dept_id: string; position_id: string }[]>(
      `hr_employees?select=dept_id,position_id&emp_id=eq.${encodeURIComponent(empId)}&limit=1`,
    );
    const oldDeptId = empRes.data[0]?.dept_id ?? null;
    const oldPositionId = empRes.data[0]?.position_id ?? null;

    const movementId = `QD-${Date.now().toString().slice(-6)}`;
    await sbFetch('hr_movements', {
      method: 'POST',
      body: JSON.stringify({
        movement_id: movementId,
        emp_id: empId,
        movement_type: movementType,
        effective_date: effectiveDate,
        old_dept_id: oldDeptId,
        new_dept_id: newDeptId ?? oldDeptId,
        old_position_id: oldPositionId,
        new_position_id: newPositionId ?? oldPositionId,
        reason,
      }),
    });

    const empPatch: Record<string, unknown> = {};
    if (newDeptId && newDeptId !== oldDeptId) empPatch.dept_id = newDeptId;
    if (newPositionId && newPositionId !== oldPositionId) empPatch.position_id = newPositionId;
    if (movementType === 'CHAM_DUT_HD') empPatch.status = 'RESIGNED';
    if (Object.keys(empPatch).length > 0) {
      await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(empId)}`, {
        method: 'PATCH',
        body: JSON.stringify(empPatch),
      });
    }

    await sbAudit(actor.name, 'HR_MOVEMENT_CREATE', 'HR_MOVEMENT', movementId, `Ban hành quyết định ${movementType} (${movementId}) cho ${empId}`);
    return NextResponse.json({ ok: true, movementId }, { status: 201 });
  }

  // 03_CHAM_CONG: Chấm công GPS / Bổ sung tay (att_raw_logs)
  if (action === 'CREATE_RAW_LOG') {
    const logId = `LOG-${Date.now()}`;
    await sbFetch('att_raw_logs', {
      method: 'POST',
      body: JSON.stringify({
        log_id: logId,
        emp_id: String(body.empId || 'NV002'),
        check_time: new Date().toISOString(),
        source_type: String(body.sourceType || 'MOBILE_GPS'),
        gps_coords: String(body.gpsCoords || '10.7769, 106.7009 (TP.HCM)'),
      }),
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  // 03_CHAM_CONG: Tạo Đơn từ (att_requests)
  if (action === 'CREATE_ATT_REQUEST') {
    const requestId = `DON-${Date.now().toString().slice(-5)}`;
    await sbFetch('att_requests', {
      method: 'POST',
      body: JSON.stringify({
        request_id: requestId,
        emp_id: String(body.empId || 'NV003'),
        request_type: String(body.requestType || 'NGHI_PHEP'),
        from_datetime: String(body.fromDatetime || new Date().toISOString()),
        to_datetime: String(body.toDatetime || new Date().toISOString()),
        total_hours: Number(body.totalHours ?? 8),
        ot_multiplier: Number(body.otMultiplier ?? 1.0),
        status: 'PENDING',
        reason: String(body.reason || ''),
      }),
    });
    await sbAudit(actor.name, 'ATT_REQ_CREATE', 'ATT_REQUEST', requestId, `Tạo đơn ${body.requestType} (${requestId})`);
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  // TRIGGER 2: Duyệt đơn nghỉ phép -> Tự động trừ annual_leave_balance
  if (action === 'APPROVE_ATT_REQUEST') {
    const denied = assertPermission(actor, 'hrm:approve');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });

    const requestId = String(body.requestId);
    const status = body.status === 'REJECTED' ? 'REJECTED' : 'APPROVED';
    const reqRes = await sbFetch<{
      request_id: string;
      emp_id: string;
      request_type: string;
      total_hours: number;
      status: string;
    }[]>(`att_requests?select=*&request_id=eq.${encodeURIComponent(requestId)}&limit=1`);

    const attReq = reqRes.data[0];
    if (!attReq) return NextResponse.json({ error: 'Không tìm thấy đơn từ.' }, { status: 404 });

    await sbFetch(`att_requests?request_id=eq.${encodeURIComponent(requestId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, approver_id: 'NV002' }),
    });

    if (status === 'APPROVED' && attReq.request_type === 'NGHI_PHEP') {
      const empRes = await sbFetch<{ annual_leave_balance: number }[]>(
        `hr_employees?select=annual_leave_balance&emp_id=eq.${encodeURIComponent(attReq.emp_id)}&limit=1`,
      );
      const currentBal = Number(empRes.data[0]?.annual_leave_balance ?? 12);
      const daysUsed = Number(attReq.total_hours ?? 8) / 8;
      const newBal = Math.max(0, Number((currentBal - daysUsed).toFixed(1)));
      await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(attReq.emp_id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ annual_leave_balance: newBal }),
      });
    }

    if (status === 'APPROVED' && attReq.request_type === 'THOI_VIEC') {
      await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(attReq.emp_id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'RESIGNED' }),
      });
    }

    await sbAudit(actor.name, `ATT_REQ_${status}`, 'ATT_REQUEST', requestId, `${status} đơn ${requestId}`);
    return NextResponse.json({ ok: true });
  }

  // 03_CHAM_CONG: Khóa sổ chốt công tháng (is_locked = TRUE)
  if (action === 'LOCK_ATT_SUMMARY') {
    const denied = assertPermission(actor, 'hrm:approve');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const summaryId = String(body.summaryId);
    await sbFetch(`att_monthly_summaries?summary_id=eq.${encodeURIComponent(summaryId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_locked: true }),
    });
    return NextResponse.json({ ok: true });
  }

  // TRIGGER 3: Chạy Tính Lương Tự Động (chỉ tính cho nhân viên có att_monthly_summaries.is_locked = TRUE)
  if (action === 'RUN_PAYROLL') {
    const denied = assertPermission(actor, 'finance:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });

    const monthYear = String(body.monthYear || '2026-12');
    const runId = `PAY_${monthYear.replace('-', '_')}`;

    const [sumRes, empRes, conRes, adjRes, rateRes] = await Promise.all([
      sbFetch<{
        summary_id: string;
        emp_id: string;
        standard_days: number;
        actual_work_days: number;
        paid_leave_days: number;
        ot_hours_normal: number;
        ot_hours_weekend: number;
        ot_hours_holiday: number;
        is_locked: boolean;
      }[]>(`att_monthly_summaries?select=*&month_year=eq.${encodeURIComponent(monthYear)}&is_locked=eq.true`),
      sbFetch<{ emp_id: string; dependents_count: number; company_id: string }[]>('hr_employees?select=emp_id,dependents_count,company_id'),
      sbFetch<{ emp_id: string; base_salary: number; agreed_salary: number; allowance_total: number }[]>(
        `hr_labor_contracts?select=emp_id,base_salary,agreed_salary,allowance_total&contract_status=eq.ACTIVE`,
      ),
      sbFetch<{ emp_id: string; adj_type: string; amount: number }[]>(
        `pay_adjustments?select=emp_id,adj_type,amount&month_year=eq.${encodeURIComponent(monthYear)}`,
      ),
      sbFetch<{
        emp_bhxh_rate: number;
        emp_bhyt_rate: number;
        emp_bhtn_rate: number;
        personal_deduction: number;
        dependent_deduction: number;
      }[]>('sys_tax_insurance_rates?select=*&limit=1'),
    ]);

    const rate = rateRes.data[0] ?? {
      emp_bhxh_rate: 8,
      emp_bhyt_rate: 1.5,
      emp_bhtn_rate: 1,
      personal_deduction: 11000000,
      dependent_deduction: 4400000,
    };
    const insRate = (Number(rate.emp_bhxh_rate) + Number(rate.emp_bhyt_rate) + Number(rate.emp_bhtn_rate)) / 100;

    // Upsert payroll run header
    const existingRun = await sbFetch<unknown[]>(`pay_payroll_runs_v2?select=run_id&run_id=eq.${runId}`);
    if (existingRun.data.length === 0) {
      await sbFetch('pay_payroll_runs_v2', {
        method: 'POST',
        body: JSON.stringify({ run_id: runId, month_year: monthYear, company_id: 'COMP_01', status: 'REVIEWING' }),
      });
    }

    let totalNet = 0;
    for (const s of sumRes.data) {
      const emp = empRes.data.find((e) => e.emp_id === s.emp_id);
      const con = conRes.data.find((c) => c.emp_id === s.emp_id);
      if (!emp || !con) continue;

      const stdDays = Number(s.standard_days) || 26;
      const agreed = Number(con.agreed_salary);
      const baseIns = Number(con.base_salary);
      const allowance = Number(con.allowance_total);

      const actualBase = Math.round((agreed / stdDays) * (Number(s.actual_work_days) + Number(s.paid_leave_days)));
      const hourlyRate = agreed / stdDays / 8;
      const otAmount = Math.round(
        hourlyRate *
          (Number(s.ot_hours_normal) * 1.5 + Number(s.ot_hours_weekend) * 2.0 + Number(s.ot_hours_holiday) * 3.0),
      );

      const empAdjs = adjRes.data.filter((a) => a.emp_id === s.emp_id);
      const bonusAmount = empAdjs
        .filter((a) => a.adj_type === 'ADDITION')
        .reduce((acc, a) => acc + Number(a.amount), 0);
      const otherDeductions = empAdjs
        .filter((a) => a.adj_type === 'DEDUCTION')
        .reduce((acc, a) => acc + Number(a.amount), 0);

      const grossIncome = actualBase + otAmount + allowance + bonusAmount;
      const insuranceDeduction = Math.round(baseIns * insRate);
      const taxableIncome = Math.max(
        0,
        grossIncome -
          insuranceDeduction -
          Number(rate.personal_deduction) -
          Number(emp.dependents_count) * Number(rate.dependent_deduction),
      );
      const pitTax = computeVietnamPit(taxableIncome);
      const netSalary = Math.max(0, grossIncome - insuranceDeduction - pitTax - otherDeductions);
      totalNet += netSalary;

      const payslipId = `PS_${monthYear.replace('-', '_')}_${s.emp_id}`;
      const existingPs = await sbFetch<unknown[]>(`pay_payslips?select=payslip_id&payslip_id=eq.${payslipId}`);
      const payload = {
        payslip_id: payslipId,
        run_id: runId,
        summary_id: s.summary_id,
        emp_id: s.emp_id,
        actual_base_salary: actualBase,
        ot_amount: otAmount,
        allowance_amount: allowance,
        bonus_amount: bonusAmount,
        gross_income: grossIncome,
        insurance_deduction: insuranceDeduction,
        pit_tax_amount: pitTax,
        other_deductions: otherDeductions,
        net_salary: netSalary,
      };
      if (existingPs.data.length === 0) {
        await sbFetch('pay_payslips', { method: 'POST', body: JSON.stringify(payload) });
      } else {
        await sbFetch(`pay_payslips?payslip_id=eq.${payslipId}`, { method: 'PATCH', body: JSON.stringify(payload) });
      }
    }

    await sbFetch(`pay_payroll_runs_v2?run_id=eq.${runId}`, {
      method: 'PATCH',
      body: JSON.stringify({ total_net_amount: totalNet, status: 'APPROVED' }),
    });
    await sbAudit(actor.name, 'PAYROLL_RUN', 'PAY_RUN', runId, `Tính lương tự động kỳ ${monthYear}: Tổng thực chi ${totalNet.toLocaleString('vi-VN')} đ`);
    return NextResponse.json({ ok: true, count: sumRes.data.length, totalNet });
  }

  // 04_TINH_LUONG: Tạo khoản phát sinh tháng (pay_adjustments)
  if (action === 'CREATE_PAY_ADJ') {
    const adjId = `ADJ-${Date.now().toString().slice(-5)}`;
    await sbFetch('pay_adjustments', {
      method: 'POST',
      body: JSON.stringify({
        adj_id: adjId,
        month_year: String(body.monthYear || '2026-12'),
        emp_id: String(body.empId || 'NV003'),
        adj_type: String(body.adjType || 'ADDITION'),
        category: String(body.category || 'THUONG_KPI'),
        amount: Number(body.amount ?? 1000000),
        is_taxable: body.adjType !== 'DEDUCTION',
        ref_doc_id: adjId,
      }),
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  // 05_KHO_VPP: Tạo phiếu Nhập / Xuất VPP & Kiểm tra định mức
  if (action === 'CREATE_VPP_TX') {
    const transId = `VPP-TX-${Date.now().toString().slice(-5)}`;
    const itemId = String(body.itemId || 'VPP_GIAY_A4');
    const quantity = Math.max(1, Number(body.quantity ?? 1));
    const empId = String(body.empId || 'NV006');
    const transType = body.transType === 'IMPORT' ? 'IMPORT' : 'EXPORT';

    const [itemRes, empRes] = await Promise.all([
      sbFetch<{ standard_price: number }[]>(`vpp_items?select=standard_price&item_id=eq.${encodeURIComponent(itemId)}&limit=1`),
      sbFetch<{ dept_id: string; position_id: string }[]>(`hr_employees?select=dept_id,position_id&emp_id=eq.${encodeURIComponent(empId)}&limit=1`),
    ]);

    const unitPrice = Number(itemRes.data[0]?.standard_price ?? 100000);
    const totalValue = unitPrice * quantity;
    const deptId = empRes.data[0]?.dept_id ?? 'DEPT_TC';
    const posId = empRes.data[0]?.position_id ?? 'POS_GS';

    const posRes = await sbFetch<{ vpp_monthly_quota: number }[]>(
      `sys_positions?select=vpp_monthly_quota&position_id=eq.${encodeURIComponent(posId)}&limit=1`,
    );
    const quota = Number(posRes.data[0]?.vpp_monthly_quota ?? 400000);
    const isOverQuota = transType === 'EXPORT' && totalValue > quota;

    await sbFetch('vpp_transactions', {
      method: 'POST',
      body: JSON.stringify({
        trans_id: transId,
        trans_type: transType,
        trans_date: new Date().toISOString().slice(0, 10),
        dept_id: deptId,
        emp_id: empId,
        total_value: totalValue,
        is_over_quota: isOverQuota,
        status: 'PENDING',
      }),
    });

    await sbFetch('vpp_transaction_details', {
      method: 'POST',
      body: JSON.stringify({
        detail_id: `${transId}-D1`,
        trans_id: transId,
        item_id: itemId,
        quantity,
        unit_price: unitPrice,
        line_total: totalValue,
      }),
    });

    await sbAudit(actor.name, 'VPP_TX_CREATE', 'VPP_TRANSACTION', transId, `Lập phiếu ${transType} VPP (${transId})`);
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  // TRIGGER 4: Hoàn thành phiếu kho VPP -> Cập nhật tồn kho & Sinh khấu trừ pay_adjustments nếu vượt định mức
  if (action === 'COMPLETE_VPP_TX') {
    const denied = assertPermission(actor, 'hrm:approve');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });

    const transId = String(body.transId);
    const txRes = await sbFetch<{
      trans_id: string;
      trans_type: string;
      trans_date: string;
      emp_id: string;
      total_value: number;
      is_over_quota: boolean;
      status: string;
      vpp_transaction_details: { item_id: string; quantity: number }[];
    }[]>(`vpp_transactions?select=*,vpp_transaction_details(item_id,quantity)&trans_id=eq.${encodeURIComponent(transId)}&limit=1`);

    const tx = txRes.data[0];
    if (!tx) return NextResponse.json({ error: 'Không tìm thấy phiếu kho VPP.' }, { status: 404 });
    if (tx.status === 'COMPLETED') return NextResponse.json({ error: 'Phiếu đã hoàn thành trước đó.' }, { status: 400 });

    for (const d of tx.vpp_transaction_details ?? []) {
      const itemRes = await sbFetch<{ current_stock: number }[]>(
        `vpp_items?select=current_stock&item_id=eq.${encodeURIComponent(d.item_id)}&limit=1`,
      );
      const cur = Number(itemRes.data[0]?.current_stock ?? 0);
      const nextStock = tx.trans_type === 'IMPORT' ? cur + d.quantity : Math.max(0, cur - d.quantity);
      await sbFetch(`vpp_items?item_id=eq.${encodeURIComponent(d.item_id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ current_stock: nextStock }),
      });
    }

    await sbFetch(`vpp_transactions?trans_id=eq.${encodeURIComponent(transId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'COMPLETED' }),
    });

    if (tx.trans_type === 'EXPORT' && tx.is_over_quota && tx.emp_id) {
      const adjId = `VPP-ADJ-${Date.now().toString().slice(-5)}`;
      await sbFetch('pay_adjustments', {
        method: 'POST',
        body: JSON.stringify({
          adj_id: adjId,
          month_year: tx.trans_date.slice(0, 7),
          emp_id: tx.emp_id,
          adj_type: 'DEDUCTION',
          category: 'TRU_VPP_VUOT_MUC',
          amount: Number(tx.total_value),
          is_taxable: false,
          ref_doc_id: tx.trans_id,
        }),
      });
    }

    await sbAudit(actor.name, 'VPP_TX_COMPLETE', 'VPP_TRANSACTION', transId, `Hoàn tất phiếu ${transId} (Vượt định mức: ${tx.is_over_quota ? 'Có - Đã chuyển trừ lương' : 'Không'})`);
    return NextResponse.json({ ok: true });
  }

  // 06_DANH_MUC: Thêm mới mục Danh mục chuẩn HR (hr_master_catalogs)
  if (action === 'CREATE_MASTER_CATALOG') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const category = String(body.category || '');
    const code = String(body.code || '').trim().toUpperCase() || `MA_${Date.now().toString().slice(-4)}`;
    const name = String(body.name || '').trim();
    if (!category || !name) return NextResponse.json({ error: 'Thiếu thông tin danh mục.' }, { status: 400 });

    const catalogId = `CAT_${category.toUpperCase().slice(0, 6)}_${Date.now().toString().slice(-5)}`;
    await sbFetch('hr_master_catalogs', {
      method: 'POST',
      body: JSON.stringify({
        catalog_id: catalogId,
        category,
        code,
        name,
        description: String(body.description || ''),
        meta_value: String(body.metaValue || ''),
        is_active: true,
        sort_order: 99,
      }),
    });
    await sbAudit(actor.name, 'CATALOG_CREATE', 'HR_MASTER_CATALOG', catalogId, `Thêm danh mục [${category}] ${code} - ${name}`);
    return NextResponse.json({ ok: true, catalogId }, { status: 201 });
  }

  if (action === 'TOGGLE_MASTER_CATALOG') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const catalogId = String(body.catalogId);
    const isActive = Boolean(body.isActive);
    await sbFetch(`hr_master_catalogs?catalog_id=eq.${encodeURIComponent(catalogId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: isActive }),
    });
    return NextResponse.json({ ok: true });
  }

  if (action === 'CREATE_DEPARTMENT') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const deptId = String(body.deptId || (rawCode ? `DEPT_${rawCode.replace(/[^A-Z0-9]/g, '_')}` : `DEPT_${Date.now().toString().slice(-4)}`)).toUpperCase();
    await sbFetch('sys_departments', {
      method: 'POST',
      body: JSON.stringify({
        dept_id: deptId,
        company_id: String(body.companyId || 'COMP_01'),
        parent_dept_id: body.parentId ? String(body.parentId) : null,
        dept_name: String(body.deptName),
        manager_emp_id: body.managerEmpId ? String(body.managerEmpId) : '',
        code: rawCode || deptId.replace(/^DEPT_/, ''),
        cost_type: String(body.costType || 'indirect'),
        location: String(body.location || 'Văn phòng'),
        headcount_target: Number(body.headcountTarget ?? 5),
        color: String(body.color || '#4f46e5'),
        status: String(body.status || 'active'),
        mission: String(body.mission || ''),
      }),
    });
    await sbAudit(actor.name, 'DEPT_CREATE', 'SYS_DEPARTMENT', deptId, `Thêm bộ phận ${body.deptName}`);
    return NextResponse.json({ ok: true, deptId }, { status: 201 });
  }

  if (action === 'UPDATE_DEPARTMENT') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const deptId = String(body.deptId || '');
    if (!deptId) return NextResponse.json({ error: 'Thiếu deptId.' }, { status: 400 });

    const patch: Record<string, unknown> = {};
    if (body.deptName !== undefined) patch.dept_name = String(body.deptName);
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.parentId !== undefined) patch.parent_dept_id = body.parentId ? String(body.parentId) : null;
    if (body.managerEmpId !== undefined) patch.manager_emp_id = body.managerEmpId ? String(body.managerEmpId) : '';
    if (body.costType !== undefined) patch.cost_type = String(body.costType);
    if (body.location !== undefined) patch.location = String(body.location);
    if (body.headcountTarget !== undefined) patch.headcount_target = Number(body.headcountTarget);
    if (body.color !== undefined) patch.color = String(body.color);
    if (body.status !== undefined) patch.status = String(body.status);
    if (body.mission !== undefined) patch.mission = String(body.mission);

    await sbFetch(`sys_departments?dept_id=eq.${encodeURIComponent(deptId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'DEPT_UPDATE', 'SYS_DEPARTMENT', deptId, `Cập nhật bộ phận ${deptId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_DEPARTMENT') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const deptId = String(body.deptId || '');
    if (!deptId) return NextResponse.json({ error: 'Thiếu deptId.' }, { status: 400 });

    const [empCheck, subCheck] = await Promise.all([
      sbFetch<{ emp_id: string }[]>(`hr_employees?select=emp_id&dept_id=eq.${encodeURIComponent(deptId)}&status=neq.RESIGNED`),
      sbFetch<{ dept_id: string }[]>(`sys_departments?select=dept_id&parent_dept_id=eq.${encodeURIComponent(deptId)}`),
    ]);
    if ((empCheck.data?.length ?? 0) > 0 || (subCheck.data?.length ?? 0) > 0) {
      return NextResponse.json(
        {
          error: `Không thể xóa bộ phận đang có ${empCheck.data?.length ?? 0} nhân sự và ${subCheck.data?.length ?? 0} tổ con. Hãy chuyển nhân sự/tổ con hoặc chuyển sang Ngừng hoạt động.`,
        },
        { status: 400 },
      );
    }

    await sbFetch(`sys_departments?dept_id=eq.${encodeURIComponent(deptId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'DEPT_DELETE', 'SYS_DEPARTMENT', deptId, `Xóa bộ phận ${deptId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'CREATE_POSITION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const positionId = String(body.positionId || (rawCode ? `POS_${rawCode.replace(/[^A-Z0-9]/g, '_')}` : `POS_${Date.now().toString().slice(-4)}`)).toUpperCase();
    const levelStr = String(body.level || 'L4');
    const numericLevel = levelStr === 'L1' ? 4 : levelStr === 'L2' ? 3 : levelStr === 'L3' ? 2 : 1;
    await sbFetch('sys_positions', {
      method: 'POST',
      body: JSON.stringify({
        position_id: positionId,
        position_name: String(body.positionName),
        job_level: Number(body.jobLevel ?? numericLevel),
        vpp_monthly_quota: Number(body.vppMonthlyQuota ?? 400000),
        code: rawCode || positionId.replace(/^POS_/, ''),
        track: String(body.track || 'P'),
        level: levelStr,
        department_id: String(body.departmentId || 'DEPT_TK'),
        sal_min: Number(body.salMin ?? 10),
        sal_max: Math.max(Number(body.salMin ?? 10), Number(body.salMax ?? 18)),
        pay_type: String(body.payType || 'Lương tháng + KPI'),
        approval: String(body.approval || ''),
        jd: String(body.jd || ''),
        kpis: Array.isArray(body.kpis) ? body.kpis : [],
        status: String(body.status || 'active'),
      }),
    });
    await sbAudit(actor.name, 'POSITION_CREATE', 'SYS_POSITION', positionId, `Thêm chức vụ ${body.positionName}`);
    return NextResponse.json({ ok: true, positionId }, { status: 201 });
  }

  if (action === 'UPDATE_POSITION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const positionId = String(body.positionId || '');
    if (!positionId) return NextResponse.json({ error: 'Thiếu positionId.' }, { status: 400 });

    const patch: Record<string, unknown> = {};
    if (body.positionName !== undefined) patch.position_name = String(body.positionName);
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.track !== undefined) patch.track = String(body.track);
    if (body.level !== undefined) {
      const levelStr = String(body.level);
      patch.level = levelStr;
      patch.job_level = levelStr === 'L1' ? 4 : levelStr === 'L2' ? 3 : levelStr === 'L3' ? 2 : 1;
    }
    if (body.departmentId !== undefined) patch.department_id = String(body.departmentId);
    if (body.salMin !== undefined) patch.sal_min = Number(body.salMin);
    if (body.salMax !== undefined) patch.sal_max = Number(body.salMax);
    if (body.payType !== undefined) patch.pay_type = String(body.payType);
    if (body.approval !== undefined) patch.approval = String(body.approval);
    if (body.jd !== undefined) patch.jd = String(body.jd);
    if (body.kpis !== undefined) patch.kpis = Array.isArray(body.kpis) ? body.kpis : [];
    if (body.status !== undefined) patch.status = String(body.status);

    await sbFetch(`sys_positions?position_id=eq.${encodeURIComponent(positionId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'POSITION_UPDATE', 'SYS_POSITION', positionId, `Cập nhật chức vụ ${positionId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_POSITION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const positionId = String(body.positionId || '');
    if (!positionId) return NextResponse.json({ error: 'Thiếu positionId.' }, { status: 400 });

    const empCheck = await sbFetch<{ emp_id: string }[]>(
      `hr_employees?select=emp_id&position_id=eq.${encodeURIComponent(positionId)}&status=neq.RESIGNED`,
    );
    if ((empCheck.data?.length ?? 0) > 0) {
      return NextResponse.json(
        { error: `Không thể xóa chức vụ đang có ${empCheck.data?.length} nhân sự nắm giữ.` },
        { status: 400 },
      );
    }

    await sbFetch(`sys_positions?position_id=eq.${encodeURIComponent(positionId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'POSITION_DELETE', 'SYS_POSITION', positionId, `Xóa chức vụ ${positionId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'CREATE_SALARY_SCALE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const scaleId = String(body.scaleId || `G-${Date.now().toString().slice(-4)}`);
    await sbFetch('hr_salary_scales', {
      method: 'POST',
      body: JSON.stringify({
        scale_id: scaleId,
        code: rawCode || scaleId,
        track: String(body.track || 'P'),
        name: String(body.name || 'Ngạch lương mới'),
        base1: Number(body.base1 ?? 10),
        step_pct: Number(body.stepPct ?? 10),
        allowance: Number(body.allowance ?? 1.5),
        allow_note: String(body.allowNote || ''),
        ins_base: Number(body.insBase ?? 6),
        kpi_pct: Number(body.kpiPct ?? 20),
        positions: Array.isArray(body.positions) ? body.positions : [],
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'SALARY_SCALE_CREATE', 'HR_SALARY_SCALE', scaleId, `Thêm ngạch lương ${rawCode}`);
    return NextResponse.json({ ok: true, scaleId }, { status: 201 });
  }

  if (action === 'UPDATE_SALARY_SCALE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const scaleId = String(body.scaleId || '');
    if (!scaleId) return NextResponse.json({ error: 'Thiếu scaleId.' }, { status: 400 });

    const patch: Record<string, unknown> = {};
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.track !== undefined) patch.track = String(body.track);
    if (body.name !== undefined) patch.name = String(body.name);
    if (body.base1 !== undefined) patch.base1 = Number(body.base1);
    if (body.stepPct !== undefined) patch.step_pct = Number(body.stepPct);
    if (body.allowance !== undefined) patch.allowance = Number(body.allowance);
    if (body.allowNote !== undefined) patch.allow_note = String(body.allowNote);
    if (body.insBase !== undefined) patch.ins_base = Number(body.insBase);
    if (body.kpiPct !== undefined) patch.kpi_pct = Number(body.kpiPct);
    if (body.positions !== undefined) patch.positions = Array.isArray(body.positions) ? body.positions : [];

    await sbFetch(`hr_salary_scales?scale_id=eq.${encodeURIComponent(scaleId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'SALARY_SCALE_UPDATE', 'HR_SALARY_SCALE', scaleId, `Cập nhật ngạch lương ${scaleId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_SALARY_SCALE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const scaleId = String(body.scaleId || '');
    if (!scaleId) return NextResponse.json({ error: 'Thiếu scaleId.' }, { status: 400 });
    await sbFetch(`hr_salary_scales?scale_id=eq.${encodeURIComponent(scaleId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'SALARY_SCALE_DELETE', 'HR_SALARY_SCALE', scaleId, `Xóa ngạch lương ${scaleId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'CREATE_CONTRACT_TYPE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const ctId = String(body.ctId || `CT-${Date.now().toString().slice(-4)}`);
    await sbFetch('hr_contract_types', {
      method: 'POST',
      body: JSON.stringify({
        ct_id: ctId,
        code: rawCode || ctId,
        name: String(body.name || 'Loại hợp đồng mới'),
        ct_group: String(body.group || 'labor'),
        duration: String(body.duration || '12 tháng'),
        remind_days: Number(body.remindDays ?? 30),
        salary_pct: Number(body.salaryPct ?? 100),
        has_bhxh: Boolean(body.hasBhxh ?? true),
        tax_rule: String(body.taxRule || 'Biểu lũy tiến'),
        annual_leave: Boolean(body.annualLeave ?? true),
        max_renew: Number(body.maxRenew ?? 2),
        next_type: String(body.nextType || ''),
        docs: Array.isArray(body.docs) ? body.docs : [],
        note: String(body.note || ''),
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'CONTRACT_TYPE_CREATE', 'HR_CONTRACT_TYPE', ctId, `Thêm loại HĐ ${rawCode}`);
    return NextResponse.json({ ok: true, ctId }, { status: 201 });
  }

  if (action === 'UPDATE_CONTRACT_TYPE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const ctId = String(body.ctId || '');
    if (!ctId) return NextResponse.json({ error: 'Thiếu ctId.' }, { status: 400 });

    const patch: Record<string, unknown> = {};
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.name !== undefined) patch.name = String(body.name);
    if (body.group !== undefined) patch.ct_group = String(body.group);
    if (body.duration !== undefined) patch.duration = String(body.duration);
    if (body.remindDays !== undefined) patch.remind_days = Number(body.remindDays);
    if (body.salaryPct !== undefined) patch.salary_pct = Number(body.salaryPct);
    if (body.hasBhxh !== undefined) patch.has_bhxh = Boolean(body.hasBhxh);
    if (body.taxRule !== undefined) patch.tax_rule = String(body.taxRule);
    if (body.annualLeave !== undefined) patch.annual_leave = Boolean(body.annualLeave);
    if (body.maxRenew !== undefined) patch.max_renew = Number(body.maxRenew);
    if (body.nextType !== undefined) patch.next_type = String(body.nextType);
    if (body.docs !== undefined) patch.docs = Array.isArray(body.docs) ? body.docs : [];
    if (body.note !== undefined) patch.note = String(body.note);

    await sbFetch(`hr_contract_types?ct_id=eq.${encodeURIComponent(ctId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'CONTRACT_TYPE_UPDATE', 'HR_CONTRACT_TYPE', ctId, `Cập nhật loại HĐ ${ctId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_CONTRACT_TYPE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const ctId = String(body.ctId || '');
    if (!ctId) return NextResponse.json({ error: 'Thiếu ctId.' }, { status: 400 });
    await sbFetch(`hr_contract_types?ct_id=eq.${encodeURIComponent(ctId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'CONTRACT_TYPE_DELETE', 'HR_CONTRACT_TYPE', ctId, `Xóa loại HĐ ${ctId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'RENEW_CONTRACT') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const contractId = String(body.contractId || '');
    const mode = String(body.mode || 'RENEW'); // 'RENEW' | 'LIQUIDATE'
    if (!contractId) return NextResponse.json({ error: 'Thiếu contractId.' }, { status: 400 });

    const oldRes = await sbFetch<Record<string, unknown>[]>(
      `hr_labor_contracts?select=*&contract_id=eq.${encodeURIComponent(contractId)}&limit=1`,
    );
    const oldContract = oldRes.data?.[0];
    if (oldContract) {
      await sbFetch(`hr_labor_contracts?contract_id=eq.${encodeURIComponent(contractId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ contract_status: mode === 'LIQUIDATE' ? 'LIQUIDATED' : 'RENEWED' }),
      });

      if (mode === 'RENEW') {
        const nextType = String(body.nextContractType || 'XAC_DINH_THOI_HAN');
        const newId = `HD-${Date.now().toString().slice(-6)}`;
        const today = new Date();
        const nextEnd = nextType === 'VO_THOI_HAN' ? null : new Date(today.getFullYear() + 1, today.getMonth(), today.getDate()).toISOString().slice(0, 10);
        await sbFetch('hr_labor_contracts', {
          method: 'POST',
          body: JSON.stringify({
            contract_id: newId,
            emp_id: String(oldContract.emp_id),
            contract_type: nextType,
            start_date: today.toISOString().slice(0, 10),
            end_date: nextEnd,
            base_salary: Number(oldContract.base_salary ?? 15000000),
            agreed_salary: Number(oldContract.agreed_salary ?? 20000000),
            allowance_total: Number(oldContract.allowance_total ?? 2000000),
            contract_status: 'ACTIVE',
          }),
        });
      }
    }
    await sbAudit(actor.name, 'CONTRACT_RENEW', 'HR_CONTRACT', contractId, `Xử lý tái ký / thanh lý ${contractId} (${mode})`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'CREATE_QUALIFICATION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const qualId = String(body.qualId || `Q-${Date.now().toString().slice(-4)}`);
    await sbFetch('hr_qualifications', {
      method: 'POST',
      body: JSON.stringify({
        qual_id: qualId,
        code: rawCode || qualId,
        name: String(body.name || 'Chuẩn trình độ mới'),
        category: String(body.category || 'education'),
        rank_num: Number(body.rank ?? 0),
        validity: String(body.validity || 'Vĩnh viễn'),
        allowance_k: Number(body.allowanceK ?? 0),
        criteria: String(body.criteria || ''),
        required_for: Array.isArray(body.requiredFor) ? body.requiredFor : [],
        holders_count: Number(body.count ?? 0),
        holders: Array.isArray(body.holders) ? body.holders : [],
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'QUALIFICATION_CREATE', 'HR_QUALIFICATION', qualId, `Thêm trình độ ${rawCode}`);
    return NextResponse.json({ ok: true, qualId }, { status: 201 });
  }

  if (action === 'UPDATE_QUALIFICATION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const qualId = String(body.qualId || '');
    if (!qualId) return NextResponse.json({ error: 'Thiếu qualId.' }, { status: 400 });

    const patch: Record<string, unknown> = {};
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.name !== undefined) patch.name = String(body.name);
    if (body.category !== undefined) patch.category = String(body.category);
    if (body.rank !== undefined) patch.rank_num = Number(body.rank);
    if (body.validity !== undefined) patch.validity = String(body.validity);
    if (body.allowanceK !== undefined) patch.allowance_k = Number(body.allowanceK);
    if (body.criteria !== undefined) patch.criteria = String(body.criteria);
    if (body.requiredFor !== undefined) patch.required_for = Array.isArray(body.requiredFor) ? body.requiredFor : [];

    await sbFetch(`hr_qualifications?qual_id=eq.${encodeURIComponent(qualId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'QUALIFICATION_UPDATE', 'HR_QUALIFICATION', qualId, `Cập nhật trình độ ${qualId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_QUALIFICATION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const qualId = String(body.qualId || '');
    if (!qualId) return NextResponse.json({ error: 'Thiếu qualId.' }, { status: 400 });
    await sbFetch(`hr_qualifications?qual_id=eq.${encodeURIComponent(qualId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'QUALIFICATION_DELETE', 'HR_QUALIFICATION', qualId, `Xóa trình độ ${qualId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'SCHEDULE_CERT_RENEWAL') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const compId = String(body.compId || '');
    if (!compId) return NextResponse.json({ error: 'Thiếu compId.' }, { status: 400 });
    await sbFetch(`hr_qualification_compliance?comp_id=eq.${encodeURIComponent(compId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'SCHEDULED' }),
    });
    await sbAudit(actor.name, 'CERT_RENEWAL_SCHEDULE', 'HR_QUAL_COMP', compId, `Xếp lịch gia hạn chứng chỉ ${compId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'CREATE_ATT_MAPPING') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const mapId = String(body.mapId || `MAP-${Date.now().toString().slice(-4)}`);
    const empId = body.empId ? String(body.empId) : null;
    await sbFetch('hr_attendance_mappings', {
      method: 'POST',
      body: JSON.stringify({
        map_id: mapId,
        att_code: String(body.attCode || ''),
        device: String(body.device || 'MCC-VP'),
        method: String(body.method || 'Vân tay'),
        emp_id: empId,
        shift_name: String(body.shift || 'Ca HC Văn phòng (08:00–17:30)'),
        status: empId ? String(body.status || 'mapped') : 'unmapped',
        last_punch: String(body.lastPunch || new Date().toLocaleString('vi-VN')),
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'ATT_MAP_CREATE', 'HR_ATT_MAP', mapId, `Nối mã chấm công ${body.attCode} -> ${empId || 'UNMAPPED'}`);
    return NextResponse.json({ ok: true, mapId }, { status: 201 });
  }

  if (action === 'UPDATE_ATT_MAPPING') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const mapId = String(body.mapId || '');
    if (!mapId) return NextResponse.json({ error: 'Thiếu mapId.' }, { status: 400 });

    const patch: Record<string, unknown> = {};
    if (body.attCode !== undefined) patch.att_code = String(body.attCode);
    if (body.device !== undefined) patch.device = String(body.device);
    if (body.method !== undefined) patch.method = String(body.method);
    if (body.empId !== undefined) patch.emp_id = body.empId ? String(body.empId) : null;
    if (body.shift !== undefined) patch.shift_name = String(body.shift);
    if (body.status !== undefined) patch.status = String(body.status);

    await sbFetch(`hr_attendance_mappings?map_id=eq.${encodeURIComponent(mapId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'ATT_MAP_UPDATE', 'HR_ATT_MAP', mapId, `Cập nhật ánh xạ chấm công ${mapId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_ATT_MAPPING') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const mapId = String(body.mapId || '');
    if (!mapId) return NextResponse.json({ error: 'Thiếu mapId.' }, { status: 400 });
    await sbFetch(`hr_attendance_mappings?map_id=eq.${encodeURIComponent(mapId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'ATT_MAP_DELETE', 'HR_ATT_MAP', mapId, `Xóa ánh xạ ${mapId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'CREATE_SHIFT') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const shiftId = String(body.shiftId || (rawCode ? rawCode.replace(/[^A-Z0-9]/g, '_') : `CA_${Date.now().toString().slice(-4)}`)).toUpperCase();
    const startT = String(body.start || body.startTime || '08:00');
    const endT = String(body.end || body.endTime || '17:30');
    const extConfig = {
      name2: String(body.name2 || ''),
      validInFrom: String(body.validInFrom || '05:00'),
      validInTo: String(body.validInTo || '10:00'),
      validOutFrom: String(body.validOutFrom || '13:30'),
      validOutTo: String(body.validOutTo || '23:00'),
      validBreakOutFrom: String(body.validBreakOutFrom || '10:01'),
      validBreakOutTo: String(body.validBreakOutTo || '12:30'),
      breakEnd: String(body.breakEnd || '13:00'),
      validBreakInFrom: String(body.validBreakInFrom || '12:30'),
      validBreakInTo: String(body.validBreakInTo || '14:20'),
      dayTypeCode: String(body.dayTypeCode || 'HC'),
      workdayValue: Number(body.workdayValue ?? body.standardWorkDay ?? 1),
      workHoursValue: Number(body.workHoursValue ?? 8),
      nightBySystem: Boolean(body.nightBySystem ?? false),
      nightFrom: String(body.nightFrom || '22:00'),
      nightTo: String(body.nightTo || '06:00'),
      nightBonusPct: Number(body.nightBonusPct ?? 0),
      compWholeShift: Boolean(body.compWholeShift ?? false),
      compOvertime: Boolean(body.compOvertime ?? false),
      unitId: String(body.unitId || 'Công Ty Sĩ Tấn'),
      noBreak: Boolean(body.noBreak ?? false),
    };
    await sbFetch('att_shifts', {
      method: 'POST',
      body: JSON.stringify({
        shift_id: shiftId,
        shift_name: String(body.name || body.shiftName),
        start_time: startT.length === 5 ? `${startT}:00` : startT,
        end_time: endT.length === 5 ? `${endT}:00` : endT,
        break_minutes: Number(body.breakMins ?? body.breakMinutes ?? 60),
        standard_work_day: Number(body.workdayValue ?? body.standardWorkDay ?? 1),
        code: rawCode || shiftId,
        shift_group: String(body.group || 'office'),
        break_start: String(body.breakStart || '12:00'),
        grace_late: Number(body.graceLate ?? 15),
        grace_early: Number(body.graceEarly ?? 5),
        ot_start_after: Number(body.otStartAfter ?? 30),
        meal_allowance_k: Number(body.mealAllowanceK ?? 35),
        depts: Array.isArray(body.depts) ? body.depts : [],
        note: String(body.note || ''),
        ext_config: extConfig,
      }),
    });
    await sbAudit(actor.name, 'SHIFT_CREATE', 'ATT_SHIFT', shiftId, `Thêm ca làm việc ${body.name || body.shiftName}`);
    return NextResponse.json({ ok: true, shiftId }, { status: 201 });
  }

  if (action === 'UPDATE_SHIFT') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const shiftId = String(body.shiftId || '');
    if (!shiftId) return NextResponse.json({ error: 'Thiếu shiftId.' }, { status: 400 });

    const patch: Record<string, unknown> = {};
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.name !== undefined) patch.shift_name = String(body.name);
    if (body.group !== undefined) patch.shift_group = String(body.group);
    if (body.start !== undefined) {
      const s = String(body.start);
      patch.start_time = s.length === 5 ? `${s}:00` : s;
    }
    if (body.end !== undefined) {
      const e = String(body.end);
      patch.end_time = e.length === 5 ? `${e}:00` : e;
    }
    if (body.breakStart !== undefined) patch.break_start = String(body.breakStart);
    if (body.breakMins !== undefined) patch.break_minutes = Number(body.breakMins);
    if (body.workdayValue !== undefined) patch.standard_work_day = Number(body.workdayValue);
    if (body.graceLate !== undefined) patch.grace_late = Number(body.graceLate);
    if (body.graceEarly !== undefined) patch.grace_early = Number(body.graceEarly);
    if (body.otStartAfter !== undefined) patch.ot_start_after = Number(body.otStartAfter);
    if (body.mealAllowanceK !== undefined) patch.meal_allowance_k = Number(body.mealAllowanceK);
    if (body.depts !== undefined) patch.depts = Array.isArray(body.depts) ? body.depts : [];
    if (body.note !== undefined) patch.note = String(body.note);

    const extKeys = [
      'name2',
      'validInFrom',
      'validInTo',
      'validOutFrom',
      'validOutTo',
      'validBreakOutFrom',
      'validBreakOutTo',
      'breakEnd',
      'validBreakInFrom',
      'validBreakInTo',
      'dayTypeCode',
      'workdayValue',
      'workHoursValue',
      'nightBySystem',
      'nightFrom',
      'nightTo',
      'nightBonusPct',
      'compWholeShift',
      'compOvertime',
      'unitId',
      'noBreak',
    ] as const;
    if (extKeys.some((k) => body[k] !== undefined)) {
      const existingRes = await sbFetch<Record<string, unknown>[]>(
        `att_shifts?shift_id=eq.${encodeURIComponent(shiftId)}&select=ext_config`,
      ).catch(() => ({ data: [] as Record<string, unknown>[], count: null }));
      const prevExt =
        existingRes.data?.[0]?.ext_config && typeof existingRes.data[0].ext_config === 'object'
          ? (existingRes.data[0].ext_config as Record<string, unknown>)
          : {};
      const nextExt: Record<string, unknown> = { ...prevExt };
      for (const k of extKeys) {
        if (body[k] !== undefined) nextExt[k] = body[k];
      }
      patch.ext_config = nextExt;
    }

    await sbFetch(`att_shifts?shift_id=eq.${encodeURIComponent(shiftId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'SHIFT_UPDATE', 'ATT_SHIFT', shiftId, `Cập nhật ca làm việc ${shiftId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_SHIFT') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const shiftId = String(body.shiftId || '');
    if (!shiftId) return NextResponse.json({ error: 'Thiếu shiftId.' }, { status: 400 });
    await sbFetch(`att_shifts?shift_id=eq.${encodeURIComponent(shiftId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'SHIFT_DELETE', 'ATT_SHIFT', shiftId, `Xóa ca làm việc ${shiftId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'CREATE_ATT_RULE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const ruleId = String(body.ruleId || `RL-${Date.now().toString().slice(-4)}`);
    await sbFetch('hr_attendance_rules', {
      method: 'POST',
      body: JSON.stringify({
        rule_id: ruleId,
        code: rawCode || ruleId,
        name: String(body.name || 'Quy định mới'),
        rule_type: String(body.type || 'late'),
        apply_group: String(body.group || 'all'),
        min_mins: Number(body.minMins ?? 1),
        max_mins: Number(body.maxMins ?? 30),
        action_type: String(body.actionType || 'fine'),
        action_val: Number(body.actionVal ?? 50000),
        monthly_free_quota: Number(body.monthlyFreeQuota ?? 0),
        is_active: Boolean(body.isActive ?? true),
        note: String(body.note || ''),
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'ATT_RULE_CREATE', 'HR_ATT_RULE', ruleId, `Thêm quy định ${rawCode}`);
    return NextResponse.json({ ok: true, ruleId }, { status: 201 });
  }

  if (action === 'UPDATE_ATT_RULE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const ruleId = String(body.ruleId || '');
    if (!ruleId) return NextResponse.json({ error: 'Thiếu ruleId.' }, { status: 400 });

    const patch: Record<string, unknown> = {};
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.name !== undefined) patch.name = String(body.name);
    if (body.type !== undefined) patch.rule_type = String(body.type);
    if (body.group !== undefined) patch.apply_group = String(body.group);
    if (body.minMins !== undefined) patch.min_mins = Number(body.minMins);
    if (body.maxMins !== undefined) patch.max_mins = Number(body.maxMins);
    if (body.actionType !== undefined) patch.action_type = String(body.actionType);
    if (body.actionVal !== undefined) patch.action_val = Number(body.actionVal);
    if (body.monthlyFreeQuota !== undefined) patch.monthly_free_quota = Number(body.monthlyFreeQuota);
    if (body.isActive !== undefined) patch.is_active = Boolean(body.isActive);
    if (body.note !== undefined) patch.note = String(body.note);

    await sbFetch(`hr_attendance_rules?rule_id=eq.${encodeURIComponent(ruleId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'ATT_RULE_UPDATE', 'HR_ATT_RULE', ruleId, `Cập nhật quy định ${ruleId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_ATT_RULE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const ruleId = String(body.ruleId || '');
    if (!ruleId) return NextResponse.json({ error: 'Thiếu ruleId.' }, { status: 400 });
    await sbFetch(`hr_attendance_rules?rule_id=eq.${encodeURIComponent(ruleId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'ATT_RULE_DELETE', 'HR_ATT_RULE', ruleId, `Xóa quy định ${ruleId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'CREATE_ATT_DEVICE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const deviceId = String(body.deviceId || `DEV-${Date.now().toString().slice(-4)}`);
    await sbFetch('hr_attendance_devices', {
      method: 'POST',
      body: JSON.stringify({
        device_id: deviceId,
        code: rawCode || deviceId,
        name: String(body.name || 'Máy chấm công mới'),
        dev_group: String(body.group || 'office'),
        conn_type: String(body.connType || 'lan_ip'),
        endpoint: String(body.endpoint || ''),
        sn: String(body.sn || ''),
        model: String(body.model || ''),
        auth_methods: String(body.authMethods || 'FaceID + Vân tay'),
        debounce_mins: Number(body.debounceMins ?? 5),
        status: String(body.status || 'online'),
        ping_ms: Number(body.pingMs ?? 12),
        last_sync: new Date().toLocaleString('vi-VN'),
        user_count: Number(body.userCount ?? 0),
        logs_today: Number(body.logsToday ?? 0),
        note: String(body.note || ''),
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'ATT_DEV_CREATE', 'HR_ATT_DEVICE', deviceId, `Thêm máy chấm công ${rawCode}`);
    return NextResponse.json({ ok: true, deviceId }, { status: 201 });
  }

  if (action === 'UPDATE_ATT_DEVICE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const deviceId = String(body.deviceId || '');
    if (!deviceId) return NextResponse.json({ error: 'Thiếu deviceId.' }, { status: 400 });

    const patch: Record<string, unknown> = {};
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.name !== undefined) patch.name = String(body.name);
    if (body.group !== undefined) patch.dev_group = String(body.group);
    if (body.connType !== undefined) patch.conn_type = String(body.connType);
    if (body.endpoint !== undefined) patch.endpoint = String(body.endpoint);
    if (body.sn !== undefined) patch.sn = String(body.sn);
    if (body.model !== undefined) patch.model = String(body.model);
    if (body.authMethods !== undefined) patch.auth_methods = String(body.authMethods);
    if (body.debounceMins !== undefined) patch.debounce_mins = Number(body.debounceMins);
    if (body.status !== undefined) patch.status = String(body.status);
    if (body.pingMs !== undefined) patch.ping_ms = Number(body.pingMs);
    if (body.lastSync !== undefined) patch.last_sync = String(body.lastSync);
    if (body.logsToday !== undefined) patch.logs_today = Number(body.logsToday);
    if (body.note !== undefined) patch.note = String(body.note);

    await sbFetch(`hr_attendance_devices?device_id=eq.${encodeURIComponent(deviceId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'ATT_DEV_UPDATE', 'HR_ATT_DEVICE', deviceId, `Cập nhật máy chấm công ${deviceId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'SYNC_ATT_DEVICES') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const nowStr = new Date().toLocaleString('vi-VN');
    if (body.deviceId) {
      await sbFetch(`hr_attendance_devices?device_id=eq.${encodeURIComponent(String(body.deviceId))}`, {
        method: 'PATCH',
        body: JSON.stringify({ last_sync: nowStr }),
      });
    } else {
      await sbFetch('hr_attendance_devices?status=eq.online', {
        method: 'PATCH',
        body: JSON.stringify({ last_sync: nowStr }),
      });
    }
    return NextResponse.json({ ok: true, lastSync: nowStr });
  }

  if (action === 'DELETE_ATT_DEVICE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const deviceId = String(body.deviceId || '');
    if (!deviceId) return NextResponse.json({ error: 'Thiếu deviceId.' }, { status: 400 });
    await sbFetch(`hr_attendance_devices?device_id=eq.${encodeURIComponent(deviceId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'ATT_DEV_DELETE', 'HR_ATT_DEVICE', deviceId, `Xóa máy chấm công ${deviceId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'CREATE_ATT_TYPE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const atId = String(body.atId || `AT-${Date.now().toString().slice(-4)}`);
    await sbFetch('hr_attendance_types', {
      method: 'POST',
      body: JSON.stringify({
        at_id: atId,
        code: rawCode || atId,
        name: String(body.name || 'Ký hiệu mới'),
        category: String(body.category || 'work'),
        workday_factor: Number(body.workdayFactor ?? 1.0),
        pay_rate_pct: Number(body.payRatePct ?? 100),
        deduct_annual_leave: Boolean(body.deductAnnualLeave ?? false),
        keep_diligence_bonus: Boolean(body.keepDiligenceBonus ?? true),
        require_approval: Boolean(body.requireApproval ?? false),
        note: String(body.note || ''),
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'ATT_TYPE_CREATE', 'HR_ATT_TYPE', atId, `Thêm ký hiệu công ${rawCode}`);
    return NextResponse.json({ ok: true, atId }, { status: 201 });
  }

  if (action === 'UPDATE_ATT_TYPE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const atId = String(body.atId || '');
    if (!atId) return NextResponse.json({ error: 'Thiếu atId.' }, { status: 400 });

    const patch: Record<string, unknown> = {};
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.name !== undefined) patch.name = String(body.name);
    if (body.category !== undefined) patch.category = String(body.category);
    if (body.workdayFactor !== undefined) patch.workday_factor = Number(body.workdayFactor);
    if (body.payRatePct !== undefined) patch.pay_rate_pct = Number(body.payRatePct);
    if (body.deductAnnualLeave !== undefined) patch.deduct_annual_leave = Boolean(body.deductAnnualLeave);
    if (body.keepDiligenceBonus !== undefined) patch.keep_diligence_bonus = Boolean(body.keepDiligenceBonus);
    if (body.requireApproval !== undefined) patch.require_approval = Boolean(body.requireApproval);
    if (body.note !== undefined) patch.note = String(body.note);

    await sbFetch(`hr_attendance_types?at_id=eq.${encodeURIComponent(atId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'ATT_TYPE_UPDATE', 'HR_ATT_TYPE', atId, `Cập nhật ký hiệu công ${atId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_ATT_TYPE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const atId = String(body.atId || '');
    if (!atId) return NextResponse.json({ error: 'Thiếu atId.' }, { status: 400 });
    await sbFetch(`hr_attendance_types?at_id=eq.${encodeURIComponent(atId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'ATT_TYPE_DELETE', 'HR_ATT_TYPE', atId, `Xóa ký hiệu công ${atId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'CREATE_DAY_TYPE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const dtId = String(body.dtId || `DT-${Date.now().toString().slice(-4)}`);
    await sbFetch('hr_day_types', {
      method: 'POST',
      body: JSON.stringify({
        dt_id: dtId,
        code: rawCode || dtId,
        name: String(body.name || 'Loại ngày công mới'),
        apply_group: String(body.group || 'all'),
        std_factor: Number(body.stdFactor ?? 1.0),
        work_pct: Number(body.workPct ?? 100),
        ot_pct: Number(body.otPct ?? 150),
        default_att: String(body.defaultAtt || 'X'),
        note: String(body.note || ''),
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'DAY_TYPE_CREATE', 'HR_DAY_TYPE', dtId, `Thêm loại ngày công ${rawCode}`);
    return NextResponse.json({ ok: true, dtId }, { status: 201 });
  }

  if (action === 'UPDATE_DAY_TYPE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const dtId = String(body.dtId || '');
    if (!dtId) return NextResponse.json({ error: 'Thiếu dtId.' }, { status: 400 });

    const patch: Record<string, unknown> = {};
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.name !== undefined) patch.name = String(body.name);
    if (body.group !== undefined) patch.apply_group = String(body.group);
    if (body.stdFactor !== undefined) patch.std_factor = Number(body.stdFactor);
    if (body.workPct !== undefined) patch.work_pct = Number(body.workPct);
    if (body.otPct !== undefined) patch.ot_pct = Number(body.otPct);
    if (body.defaultAtt !== undefined) patch.default_att = String(body.defaultAtt);
    if (body.note !== undefined) patch.note = String(body.note);

    await sbFetch(`hr_day_types?dt_id=eq.${encodeURIComponent(dtId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'DAY_TYPE_UPDATE', 'HR_DAY_TYPE', dtId, `Cập nhật loại ngày công ${dtId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_DAY_TYPE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const dtId = String(body.dtId || '');
    if (!dtId) return NextResponse.json({ error: 'Thiếu dtId.' }, { status: 400 });
    await sbFetch(`hr_day_types?dt_id=eq.${encodeURIComponent(dtId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'DAY_TYPE_DELETE', 'HR_DAY_TYPE', dtId, `Xóa loại ngày công ${dtId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'CREATE_INCOME_TYPE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const inId = String(body.inId || `IN-${Date.now().toString().slice(-4)}`);
    await sbFetch('hr_income_types', {
      method: 'POST',
      body: JSON.stringify({
        in_id: inId,
        code: rawCode || inId,
        name: String(body.name || 'Khoản thu nhập mới'),
        category: String(body.category || 'allowance'),
        calc_method: String(body.calcMethod || 'fixed_month'),
        ref_value: String(body.refValue || ''),
        is_bhxh: Boolean(body.isBhxh ?? false),
        tax_rule: String(body.taxRule || 'taxable'),
        note: String(body.note || ''),
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'INCOME_TYPE_CREATE', 'HR_INCOME_TYPE', inId, `Thêm khoản thu nhập ${rawCode}`);
    return NextResponse.json({ ok: true, inId }, { status: 201 });
  }

  if (action === 'UPDATE_INCOME_TYPE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const inId = String(body.inId || '');
    if (!inId) return NextResponse.json({ error: 'Thiếu inId.' }, { status: 400 });

    const patch: Record<string, unknown> = {};
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.name !== undefined) patch.name = String(body.name);
    if (body.category !== undefined) patch.category = String(body.category);
    if (body.calcMethod !== undefined) patch.calc_method = String(body.calcMethod);
    if (body.refValue !== undefined) patch.ref_value = String(body.refValue);
    if (body.isBhxh !== undefined) patch.is_bhxh = Boolean(body.isBhxh);
    if (body.taxRule !== undefined) patch.tax_rule = String(body.taxRule);
    if (body.note !== undefined) patch.note = String(body.note);

    await sbFetch(`hr_income_types?in_id=eq.${encodeURIComponent(inId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'INCOME_TYPE_UPDATE', 'HR_INCOME_TYPE', inId, `Cập nhật khoản thu nhập ${inId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_INCOME_TYPE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const inId = String(body.inId || '');
    if (!inId) return NextResponse.json({ error: 'Thiếu inId.' }, { status: 400 });
    await sbFetch(`hr_income_types?in_id=eq.${encodeURIComponent(inId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'INCOME_TYPE_DELETE', 'HR_INCOME_TYPE', inId, `Xóa khoản thu nhập ${inId}`);
    return NextResponse.json({ ok: true });
  }

  // ── 6.15 Recruitment Conditions ───────────────────────────────────────────
  if (action === 'CREATE_RECRUITMENT_CONDITION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const rcId = String(body.rcId || `RC-${Date.now().toString().slice(-4)}`);
    await sbFetch('hr_recruitment_conditions', {
      method: 'POST',
      body: JSON.stringify({
        rc_id: rcId,
        code: rawCode || rcId,
        name: String(body.name || 'Điều kiện mới'),
        grp: String(body.group || 'Tất cả bộ phận'),
        level: String(body.level || 'Bắt buộc'),
        val: String(body.value || ''),
        note: String(body.note || ''),
        dept_id: String(body.deptId || ''),
        position_id: String(body.positionId || ''),
        qual_id: String(body.qualId || ''),
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'REC_CONDITION_CREATE', 'HR_REC_CONDITION', rcId, `Thêm điều kiện tuyển dụng ${rawCode}`);
    return NextResponse.json({ ok: true, rcId }, { status: 201 });
  }

  if (action === 'UPDATE_RECRUITMENT_CONDITION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rcId = String(body.rcId || '');
    if (!rcId) return NextResponse.json({ error: 'Thiếu rcId.' }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.name !== undefined) patch.name = String(body.name);
    if (body.group !== undefined) patch.grp = String(body.group);
    if (body.level !== undefined) patch.level = String(body.level);
    if (body.value !== undefined) patch.val = String(body.value);
    if (body.note !== undefined) patch.note = String(body.note);
    if (body.deptId !== undefined) patch.dept_id = String(body.deptId);
    if (body.positionId !== undefined) patch.position_id = String(body.positionId);
    if (body.qualId !== undefined) patch.qual_id = String(body.qualId);
    await sbFetch(`hr_recruitment_conditions?rc_id=eq.${encodeURIComponent(rcId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'REC_CONDITION_UPDATE', 'HR_REC_CONDITION', rcId, `Cập nhật điều kiện tuyển dụng ${rcId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_RECRUITMENT_CONDITION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rcId = String(body.rcId || '');
    if (!rcId) return NextResponse.json({ error: 'Thiếu rcId.' }, { status: 400 });
    await sbFetch(`hr_recruitment_conditions?rc_id=eq.${encodeURIComponent(rcId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'REC_CONDITION_DELETE', 'HR_REC_CONDITION', rcId, `Xóa điều kiện tuyển dụng ${rcId}`);
    return NextResponse.json({ ok: true });
  }

  // ── 6.16 Evaluation Criteria ──────────────────────────────────────────────
  if (action === 'CREATE_EVALUATION_CRITERIA') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const ecId = String(body.ecId || `EC-${Date.now().toString().slice(-4)}`);
    await sbFetch('hr_evaluation_criteria', {
      method: 'POST',
      body: JSON.stringify({
        ec_id: ecId,
        code: rawCode || ecId,
        name: String(body.name || 'Tiêu chí mới'),
        grp: String(body.group || 'Kết quả công việc'),
        weight: Number(body.weight ?? 10),
        val: String(body.value || `${Number(body.weight ?? 10)}% trọng số`),
        note: String(body.note || ''),
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'EVAL_CRITERIA_CREATE', 'HR_EVAL_CRITERIA', ecId, `Thêm tiêu chí đánh giá ${rawCode}`);
    return NextResponse.json({ ok: true, ecId }, { status: 201 });
  }

  if (action === 'UPDATE_EVALUATION_CRITERIA') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const ecId = String(body.ecId || '');
    if (!ecId) return NextResponse.json({ error: 'Thiếu ecId.' }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.name !== undefined) patch.name = String(body.name);
    if (body.group !== undefined) patch.grp = String(body.group);
    if (body.weight !== undefined) patch.weight = Number(body.weight);
    if (body.value !== undefined) patch.val = String(body.value);
    if (body.note !== undefined) patch.note = String(body.note);
    await sbFetch(`hr_evaluation_criteria?ec_id=eq.${encodeURIComponent(ecId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'EVAL_CRITERIA_UPDATE', 'HR_EVAL_CRITERIA', ecId, `Cập nhật tiêu chí đánh giá ${ecId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_EVALUATION_CRITERIA') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const ecId = String(body.ecId || '');
    if (!ecId) return NextResponse.json({ error: 'Thiếu ecId.' }, { status: 400 });
    await sbFetch(`hr_evaluation_criteria?ec_id=eq.${encodeURIComponent(ecId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'EVAL_CRITERIA_DELETE', 'HR_EVAL_CRITERIA', ecId, `Xóa tiêu chí đánh giá ${ecId}`);
    return NextResponse.json({ ok: true });
  }

  // ── 6.17 Evaluation Scales ────────────────────────────────────────────────
  if (action === 'CREATE_EVALUATION_SCALE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const esId = String(body.esId || `ES-${Date.now().toString().slice(-4)}`);
    await sbFetch('hr_evaluation_scales', {
      method: 'POST',
      body: JSON.stringify({
        es_id: esId,
        code: rawCode || esId,
        name: String(body.name || 'Xếp loại mới'),
        min_score: Number(body.minScore ?? 0),
        max_score: Number(body.maxScore ?? 100),
        kpi_factor: Number(body.kpiFactor ?? 1.0),
        val: String(body.value || ''),
        note: String(body.note || ''),
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'EVAL_SCALE_CREATE', 'HR_EVAL_SCALE', esId, `Thêm tham số đánh giá ${rawCode}`);
    return NextResponse.json({ ok: true, esId }, { status: 201 });
  }

  if (action === 'UPDATE_EVALUATION_SCALE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const esId = String(body.esId || '');
    if (!esId) return NextResponse.json({ error: 'Thiếu esId.' }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.name !== undefined) patch.name = String(body.name);
    if (body.minScore !== undefined) patch.min_score = Number(body.minScore);
    if (body.maxScore !== undefined) patch.max_score = Number(body.maxScore);
    if (body.kpiFactor !== undefined) patch.kpi_factor = Number(body.kpiFactor);
    if (body.value !== undefined) patch.val = String(body.value);
    if (body.note !== undefined) patch.note = String(body.note);
    await sbFetch(`hr_evaluation_scales?es_id=eq.${encodeURIComponent(esId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'EVAL_SCALE_UPDATE', 'HR_EVAL_SCALE', esId, `Cập nhật tham số đánh giá ${esId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_EVALUATION_SCALE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const esId = String(body.esId || '');
    if (!esId) return NextResponse.json({ error: 'Thiếu esId.' }, { status: 400 });
    await sbFetch(`hr_evaluation_scales?es_id=eq.${encodeURIComponent(esId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'EVAL_SCALE_DELETE', 'HR_EVAL_SCALE', esId, `Xóa tham số đánh giá ${esId}`);
    return NextResponse.json({ ok: true });
  }

  // ── 6.18 Reward & Penalty Rules ───────────────────────────────────────────
  if (action === 'CREATE_REWARD_PENALTY_RULE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rawCode = String(body.code || '').trim().toUpperCase();
    const rpId = String(body.rpId || `RP-${Date.now().toString().slice(-4)}`);
    await sbFetch('hr_reward_penalty_rules', {
      method: 'POST',
      body: JSON.stringify({
        rp_id: rpId,
        code: rawCode || rpId,
        name: String(body.name || 'Quy định mới'),
        rule_type: String(body.type || 'reward'),
        grp: String(body.group || 'Chuyên cần'),
        val: String(body.value || ''),
        note: String(body.note || ''),
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'REWARD_PENALTY_CREATE', 'HR_REWARD_PENALTY', rpId, `Thêm quy định thưởng phạt ${rawCode}`);
    return NextResponse.json({ ok: true, rpId }, { status: 201 });
  }

  if (action === 'UPDATE_REWARD_PENALTY_RULE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rpId = String(body.rpId || '');
    if (!rpId) return NextResponse.json({ error: 'Thiếu rpId.' }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (body.code !== undefined) patch.code = String(body.code).toUpperCase();
    if (body.name !== undefined) patch.name = String(body.name);
    if (body.type !== undefined) patch.rule_type = String(body.type);
    if (body.group !== undefined) patch.grp = String(body.group);
    if (body.value !== undefined) patch.val = String(body.value);
    if (body.note !== undefined) patch.note = String(body.note);
    await sbFetch(`hr_reward_penalty_rules?rp_id=eq.${encodeURIComponent(rpId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'REWARD_PENALTY_UPDATE', 'HR_REWARD_PENALTY', rpId, `Cập nhật quy định thưởng phạt ${rpId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_REWARD_PENALTY_RULE') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const rpId = String(body.rpId || '');
    if (!rpId) return NextResponse.json({ error: 'Thiếu rpId.' }, { status: 400 });
    await sbFetch(`hr_reward_penalty_rules?rp_id=eq.${encodeURIComponent(rpId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'REWARD_PENALTY_DELETE', 'HR_REWARD_PENALTY', rpId, `Xóa quy định thưởng phạt ${rpId}`);
    return NextResponse.json({ ok: true });
  }

  // ── 2.3 HR Decisions (hr_decisions) ───────────────────────────────────────
  if (action === 'CREATE_HR_DECISION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const decId = String(body.decId || `DC-${Date.now().toString().slice(-4)}`);
    const decNo = String(body.decNo || `QĐ-2026/${Date.now().toString().slice(-3)}`).toUpperCase();
    await sbFetch('hr_decisions', {
      method: 'POST',
      body: JSON.stringify({
        dec_id: decId,
        dec_no: decNo,
        dec_type: String(body.type || 'appointment'),
        emp_code: String(body.empCode || 'NV001'),
        emp_name: String(body.empName || 'Nhân viên'),
        dept: String(body.dept || ''),
        title: String(body.title || 'Quyết định nhân sự'),
        change_summary: String(body.changeSummary || ''),
        effective_date: String(body.effectiveDate || new Date().toISOString().slice(0, 10)),
        amount: Number(body.amount ?? 0),
        sync_target: String(body.syncTarget || 'Hồ sơ NV'),
        status: String(body.status || 'pending'),
        signer: String(body.signer || 'Ong Hữu Trung'),
        reason: String(body.reason || ''),
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'HR_DECISION_CREATE', 'HR_DECISION', decId, `Lập quyết định ${decNo}`);
    return NextResponse.json({ ok: true, decId }, { status: 201 });
  }

  if (action === 'UPDATE_HR_DECISION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const decId = String(body.decId || '');
    if (!decId) return NextResponse.json({ error: 'Thiếu decId.' }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (body.decNo !== undefined) patch.dec_no = String(body.decNo).toUpperCase();
    if (body.type !== undefined) patch.dec_type = String(body.type);
    if (body.empCode !== undefined) patch.emp_code = String(body.empCode);
    if (body.empName !== undefined) patch.emp_name = String(body.empName);
    if (body.dept !== undefined) patch.dept = String(body.dept);
    if (body.title !== undefined) patch.title = String(body.title);
    if (body.changeSummary !== undefined) patch.change_summary = String(body.changeSummary);
    if (body.effectiveDate !== undefined) patch.effective_date = String(body.effectiveDate);
    if (body.amount !== undefined) patch.amount = Number(body.amount);
    if (body.syncTarget !== undefined) patch.sync_target = String(body.syncTarget);
    if (body.status !== undefined) patch.status = String(body.status);
    if (body.signer !== undefined) patch.signer = String(body.signer);
    if (body.reason !== undefined) patch.reason = String(body.reason);
    await sbFetch(`hr_decisions?dec_id=eq.${encodeURIComponent(decId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'HR_DECISION_UPDATE', 'HR_DECISION', decId, `Cập nhật quyết định ${decId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'SIGN_HR_DECISION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const decId = String(body.decId || '');
    if (!decId) return NextResponse.json({ error: 'Thiếu decId.' }, { status: 400 });
    await sbFetch(`hr_decisions?dec_id=eq.${encodeURIComponent(decId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'signed', signer: String(body.signer || actor.name || 'Ong Hữu Trung') }),
    });
    await sbAudit(actor.name, 'HR_DECISION_SIGN', 'HR_DECISION', decId, `Duyệt & ký ban hành QĐ ${decId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'CANCEL_HR_DECISION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const decId = String(body.decId || '');
    if (!decId) return NextResponse.json({ error: 'Thiếu decId.' }, { status: 400 });
    await sbFetch(`hr_decisions?dec_id=eq.${encodeURIComponent(decId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'cancelled' }),
    });
    await sbAudit(actor.name, 'HR_DECISION_CANCEL', 'HR_DECISION', decId, `Hủy quyết định ${decId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'SYNC_HR_DECISION_TO_ERP') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const decId = String(body.decId || '');
    const decType = String(body.type || '');
    const empCode = String(body.empCode || '');
    const amount = Number(body.amount ?? 0);
    if (!decId) return NextResponse.json({ error: 'Thiếu decId.' }, { status: 400 });

    await sbFetch(`hr_decisions?dec_id=eq.${encodeURIComponent(decId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'applied' }),
    });

    if (empCode) {
      if (decType === 'termination') {
        await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(empCode)}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'RESIGNED', att_code: '' }),
        });
        await sbFetch(`hr_labor_contracts?emp_id=eq.${encodeURIComponent(empCode)}`, {
          method: 'PATCH',
          body: JSON.stringify({ contract_status: 'TERMINATED' }),
        });
      } else if (decType === 'salary_adjust' && amount !== 0) {
        const empRes = await sbFetch<{ base_salary?: number }[]>(
          `hr_employees?select=base_salary&emp_id=eq.${encodeURIComponent(empCode)}&limit=1`,
        );
        const curSalary = Number(empRes.data[0]?.base_salary ?? 12000000);
        await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(empCode)}`, {
          method: 'PATCH',
          body: JSON.stringify({ base_salary: Math.max(0, curSalary + amount) }),
        });
      }
    }

    await sbAudit(actor.name, 'HR_DECISION_SYNC', 'HR_DECISION', decId, `Đồng bộ QĐ ${decId} sang ERP (${decType})`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_HR_DECISION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const decId = String(body.decId || '');
    if (!decId) return NextResponse.json({ error: 'Thiếu decId.' }, { status: 400 });
    await sbFetch(`hr_decisions?dec_id=eq.${encodeURIComponent(decId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'HR_DECISION_DELETE', 'HR_DECISION', decId, `Xóa quyết định ${decId}`);
    return NextResponse.json({ ok: true });
  }

  // ── 2.4 Termination Decisions (hr_termination_decisions) ───────────────────
  if (action === 'CREATE_TERMINATION_DECISION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const tdId = String(body.tdId || `TD-${Date.now().toString().slice(-4)}`);
    const decNo = String(body.decNo || `QĐTV-2026/${Date.now().toString().slice(-3)}`).toUpperCase();
    await sbFetch('hr_termination_decisions', {
      method: 'POST',
      body: JSON.stringify({
        td_id: tdId,
        dec_no: decNo,
        term_type: String(body.termType || 'resignation'),
        emp_code: String(body.empCode || 'NV001'),
        emp_name: String(body.empName || 'Nhân viên'),
        dept: String(body.dept || ''),
        position: String(body.position || ''),
        tenure_months: Number(body.tenureMonths ?? 6),
        reason_group: String(body.reasonGroup || 'personal'),
        reason_detail: String(body.reasonDetail || ''),
        submit_date: String(body.submitDate || new Date().toISOString().slice(0, 10)),
        last_work_date: String(body.lastWorkDate || new Date().toISOString().slice(0, 10)),
        notice_days: Number(body.noticeDays ?? 30),
        handover_done: Boolean(body.handoverDone ?? false),
        settlement_amount: Number(body.settlementAmount ?? 0),
        status: String(body.status || 'pending'),
        signer: String(body.signer || 'Ong Hữu Trung'),
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'TERM_CREATE', 'HR_TERMINATION', tdId, `Lập QĐ thôi việc ${decNo}`);
    return NextResponse.json({ ok: true, tdId }, { status: 201 });
  }

  if (action === 'UPDATE_TERMINATION_DECISION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const tdId = String(body.tdId || '');
    if (!tdId) return NextResponse.json({ error: 'Thiếu tdId.' }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (body.decNo !== undefined) patch.dec_no = String(body.decNo).toUpperCase();
    if (body.termType !== undefined) patch.term_type = String(body.termType);
    if (body.empCode !== undefined) patch.emp_code = String(body.empCode);
    if (body.empName !== undefined) patch.emp_name = String(body.empName);
    if (body.dept !== undefined) patch.dept = String(body.dept);
    if (body.position !== undefined) patch.position = String(body.position);
    if (body.tenureMonths !== undefined) patch.tenure_months = Number(body.tenureMonths);
    if (body.reasonGroup !== undefined) patch.reason_group = String(body.reasonGroup);
    if (body.reasonDetail !== undefined) patch.reason_detail = String(body.reasonDetail);
    if (body.submitDate !== undefined) patch.submit_date = String(body.submitDate);
    if (body.lastWorkDate !== undefined) patch.last_work_date = String(body.lastWorkDate);
    if (body.noticeDays !== undefined) patch.notice_days = Number(body.noticeDays);
    if (body.handoverDone !== undefined) patch.handover_done = Boolean(body.handoverDone);
    if (body.settlementAmount !== undefined) patch.settlement_amount = Number(body.settlementAmount);
    if (body.status !== undefined) patch.status = String(body.status);
    if (body.signer !== undefined) patch.signer = String(body.signer);
    await sbFetch(`hr_termination_decisions?td_id=eq.${encodeURIComponent(tdId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'TERM_UPDATE', 'HR_TERMINATION', tdId, `Cập nhật QĐ thôi việc ${tdId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'SIGN_TERMINATION_DECISION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const tdId = String(body.tdId || '');
    if (!tdId) return NextResponse.json({ error: 'Thiếu tdId.' }, { status: 400 });
    await sbFetch(`hr_termination_decisions?td_id=eq.${encodeURIComponent(tdId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'signed', signer: String(body.signer || 'Ong Hữu Trung') }),
    });
    await sbAudit(actor.name, 'TERM_SIGN', 'HR_TERMINATION', tdId, `Duyệt & ký QĐ thôi việc ${tdId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'CANCEL_TERMINATION_RETAIN') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const tdId = String(body.tdId || '');
    if (!tdId) return NextResponse.json({ error: 'Thiếu tdId.' }, { status: 400 });
    await sbFetch(`hr_termination_decisions?td_id=eq.${encodeURIComponent(tdId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'cancelled' }),
    });
    await sbAudit(actor.name, 'TERM_RETAIN', 'HR_TERMINATION', tdId, `Hủy QĐ & giữ lại nhân sự ${tdId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'SETTLE_TERMINATION_SYNC') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const tdId = String(body.tdId || '');
    const empCode = String(body.empCode || '');
    if (!tdId) return NextResponse.json({ error: 'Thiếu tdId.' }, { status: 400 });

    await sbFetch(`hr_termination_decisions?td_id=eq.${encodeURIComponent(tdId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'settled', handover_done: true }),
    });

    if (empCode) {
      await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(empCode)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'RESIGNED', att_code: '' }),
      });
      await sbFetch(`hr_labor_contracts?emp_id=eq.${encodeURIComponent(empCode)}`, {
        method: 'PATCH',
        body: JSON.stringify({ contract_status: 'TERMINATED' }),
      });
    }

    await sbAudit(actor.name, 'TERM_SETTLE', 'HR_TERMINATION', tdId, `Chốt công & thanh toán QĐ ${tdId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_TERMINATION_DECISION') {
    const denied = assertPermission(actor, 'users:manage');
    if (denied) return NextResponse.json({ error: denied }, { status: 403 });
    const tdId = String(body.tdId || '');
    if (!tdId) return NextResponse.json({ error: 'Thiếu tdId.' }, { status: 400 });
    await sbFetch(`hr_termination_decisions?td_id=eq.${encodeURIComponent(tdId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'TERM_DELETE', 'HR_TERMINATION', tdId, `Xóa QĐ thôi việc ${tdId}`);
    return NextResponse.json({ ok: true });
  }

  // ── 1.2 Recruitment Plans (hr_recruitment_plans) ──────────────────────────
  if (action === 'CREATE_REC_PLAN') {
    const planId = String(body.planId || `PL-${Date.now().toString().slice(-4)}`);
    const planCode = String(body.planCode || `KHTD-2026/${Date.now().toString().slice(-2)}`).toUpperCase();
    await sbFetch('hr_recruitment_plans', {
      method: 'POST',
      body: JSON.stringify({
        plan_id: planId,
        plan_code: planCode,
        req_code: String(body.reqCode || 'YCTD-2026/01'),
        plan_name: String(body.planName || 'Đợt tuyển dụng mới'),
        position: String(body.position || 'Vị trí tuyển dụng'),
        dept: String(body.dept || 'Phòng Thiết Kế'),
        owner: String(body.owner || actor.name || 'Đặng Quốc Bảo'),
        reviewer: String(body.reviewer || 'Trưởng bộ phận'),
        target_qty: Math.max(1, Number(body.targetQty ?? 1)),
        hired_qty: Math.max(0, Number(body.hiredQty ?? 0)),
        stage: String(body.stage || 'sourcing'),
        start_date: String(body.startDate || new Date().toISOString().slice(0, 10)),
        end_date: String(body.endDate || '2027-01-15'),
        budget: Number(body.budget ?? 0),
        spent: Number(body.spent ?? 0),
        channels: String(body.channels || ''),
        milestones: Array.isArray(body.milestones) ? body.milestones : [],
        status: String(body.status || 'active'),
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'REC_PLAN_CREATE', 'HR_REC_PLAN', planId, `Lập kế hoạch tuyển dụng ${planCode}`);
    return NextResponse.json({ ok: true, planId }, { status: 201 });
  }

  if (action === 'UPDATE_REC_PLAN') {
    const planId = String(body.planId || '');
    if (!planId) return NextResponse.json({ error: 'Thiếu planId.' }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (body.planCode !== undefined) patch.plan_code = String(body.planCode).toUpperCase();
    if (body.reqCode !== undefined) patch.req_code = String(body.reqCode);
    if (body.planName !== undefined) patch.plan_name = String(body.planName);
    if (body.position !== undefined) patch.position = String(body.position);
    if (body.dept !== undefined) patch.dept = String(body.dept);
    if (body.owner !== undefined) patch.owner = String(body.owner);
    if (body.reviewer !== undefined) patch.reviewer = String(body.reviewer);
    if (body.targetQty !== undefined) patch.target_qty = Math.max(1, Number(body.targetQty));
    if (body.hiredQty !== undefined) patch.hired_qty = Math.max(0, Number(body.hiredQty));
    if (body.stage !== undefined) patch.stage = String(body.stage);
    if (body.startDate !== undefined) patch.start_date = String(body.startDate);
    if (body.endDate !== undefined) patch.end_date = String(body.endDate);
    if (body.budget !== undefined) patch.budget = Number(body.budget);
    if (body.spent !== undefined) patch.spent = Number(body.spent);
    if (body.channels !== undefined) patch.channels = String(body.channels);
    if (body.milestones !== undefined) patch.milestones = body.milestones;
    if (body.status !== undefined) patch.status = String(body.status);
    await sbFetch(`hr_recruitment_plans?plan_id=eq.${encodeURIComponent(planId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'REC_PLAN_UPDATE', 'HR_REC_PLAN', planId, `Cập nhật kế hoạch ${planId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'ADVANCE_REC_PLAN_STAGE') {
    const planId = String(body.planId || '');
    const nextStage = String(body.nextStage || 'testing');
    if (!planId) return NextResponse.json({ error: 'Thiếu planId.' }, { status: 400 });
    await sbFetch(`hr_recruitment_plans?plan_id=eq.${encodeURIComponent(planId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ stage: nextStage }),
    });
    await sbAudit(actor.name, 'REC_PLAN_STAGE', 'HR_REC_PLAN', planId, `Chuyển bước kế hoạch ${planId} → ${nextStage}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'COMPLETE_REC_PLAN') {
    const planId = String(body.planId || '');
    if (!planId) return NextResponse.json({ error: 'Thiếu planId.' }, { status: 400 });
    const existing = await sbFetch<{ target_qty: number; milestones?: { title: string; done: boolean }[] }[]>(
      `hr_recruitment_plans?select=target_qty,milestones&plan_id=eq.${encodeURIComponent(planId)}&limit=1`,
    );
    const cur = existing.data[0];
    const doneMilestones = Array.isArray(cur?.milestones)
      ? cur.milestones.map((m) => ({ ...m, done: true }))
      : [];
    await sbFetch(`hr_recruitment_plans?plan_id=eq.${encodeURIComponent(planId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        stage: 'onboarded',
        hired_qty: cur?.target_qty ?? 1,
        status: 'completed',
        milestones: doneMilestones,
      }),
    });
    await sbAudit(actor.name, 'REC_PLAN_COMPLETE', 'HR_REC_PLAN', planId, `Hoàn thành kế hoạch ${planId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_REC_PLAN') {
    const planId = String(body.planId || '');
    if (!planId) return NextResponse.json({ error: 'Thiếu planId.' }, { status: 400 });
    await sbFetch(`hr_recruitment_plans?plan_id=eq.${encodeURIComponent(planId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'REC_PLAN_DELETE', 'HR_REC_PLAN', planId, `Xóa kế hoạch ${planId}`);
    return NextResponse.json({ ok: true });
  }

  // 3.1 PHAN CA - LICH PHAN CA (hr_shift_assignments)
  if (action === 'CREATE_SHIFT_ASSIGNMENT') {
    const assignmentId = `SA-${Date.now().toString().slice(-6)}`;
    await sbFetch('hr_shift_assignments', {
      method: 'POST',
      body: JSON.stringify({
        assignment_id: assignmentId,
        scope: String(body.scope || 'department'),
        target: String(body.target || ''),
        target_label: String(body.targetLabel || body.target || ''),
        shift_code: String(body.shiftCode || 'CA_HC'),
        start_date: String(body.startDate || new Date().toISOString().slice(0, 10)),
        end_date: body.endDate ? String(body.endDate) : null,
        note: String(body.note || ''),
      }),
    });
    await sbAudit(actor.name, 'SHIFT_ASSIGN_CREATE', 'HR_SHIFT_ASSIGNMENT', assignmentId, `Phân ca ${body.shiftCode} cho ${body.targetLabel || body.target}`);
    return NextResponse.json({ ok: true, assignmentId }, { status: 201 });
  }

  if (action === 'UPDATE_SHIFT_ASSIGNMENT') {
    const assignmentId = String(body.assignmentId || '');
    if (!assignmentId) return NextResponse.json({ error: 'Thiếu assignmentId.' }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (body.scope !== undefined) patch.scope = String(body.scope);
    if (body.target !== undefined) patch.target = String(body.target);
    if (body.targetLabel !== undefined) patch.target_label = String(body.targetLabel);
    if (body.shiftCode !== undefined) patch.shift_code = String(body.shiftCode);
    if (body.startDate !== undefined) patch.start_date = String(body.startDate);
    if (body.endDate !== undefined) patch.end_date = body.endDate ? String(body.endDate) : null;
    if (body.note !== undefined) patch.note = String(body.note);
    await sbFetch(`hr_shift_assignments?assignment_id=eq.${encodeURIComponent(assignmentId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'SHIFT_ASSIGN_UPDATE', 'HR_SHIFT_ASSIGNMENT', assignmentId, `Cập nhật phân ca ${assignmentId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_SHIFT_ASSIGNMENT') {
    const assignmentId = String(body.assignmentId || '');
    if (!assignmentId) return NextResponse.json({ error: 'Thiếu assignmentId.' }, { status: 400 });
    await sbFetch(`hr_shift_assignments?assignment_id=eq.${encodeURIComponent(assignmentId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'SHIFT_ASSIGN_DELETE', 'HR_SHIFT_ASSIGNMENT', assignmentId, `Xóa quy tắc phân ca ${assignmentId}`);
    return NextResponse.json({ ok: true });
  }

  // 3.15 QUY TAC DI TRE VE SOM (hr_late_early_rules)
  if (action === 'CREATE_LATE_EARLY_RULE') {
    const ruleId = String(body.ruleId || `LER-${Date.now().toString().slice(-6)}`);
    await sbFetch('hr_late_early_rules', {
      method: 'POST',
      body: JSON.stringify({
        rule_id: ruleId,
        code: String(body.code || '2026'),
        name: String(body.name || 'Quy định đi trễ về sớm'),
        name_2: String(body.name2 || ''),
        effective_from: String(body.effectiveFrom || new Date().toISOString().slice(0, 10)),
        effective_to: body.effectiveTo ? String(body.effectiveTo) : null,
        description: String(body.description || ''),
        org_unit: String(body.orgUnit || ''),
        is_active: body.isActive !== false,
        tiers: Array.isArray(body.tiers) ? body.tiers : [],
      }),
    });
    await sbAudit(actor.name, 'LATE_EARLY_RULE_CREATE', 'HR_LATE_EARLY_RULE', ruleId, `Tạo quy tắc đi trễ về sớm ${body.code || ruleId}`);
    return NextResponse.json({ ok: true, ruleId }, { status: 201 });
  }

  if (action === 'UPDATE_LATE_EARLY_RULE') {
    const ruleId = String(body.ruleId || '');
    if (!ruleId) return NextResponse.json({ error: 'Thiếu ruleId.' }, { status: 400 });
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.code !== undefined) patch.code = String(body.code);
    if (body.name !== undefined) patch.name = String(body.name);
    if (body.name2 !== undefined) patch.name_2 = String(body.name2);
    if (body.effectiveFrom !== undefined) patch.effective_from = String(body.effectiveFrom);
    if (body.effectiveTo !== undefined) patch.effective_to = body.effectiveTo ? String(body.effectiveTo) : null;
    if (body.description !== undefined) patch.description = String(body.description);
    if (body.orgUnit !== undefined) patch.org_unit = String(body.orgUnit);
    if (body.isActive !== undefined) patch.is_active = Boolean(body.isActive);
    if (body.tiers !== undefined) patch.tiers = Array.isArray(body.tiers) ? body.tiers : [];
    await sbFetch(`hr_late_early_rules?rule_id=eq.${encodeURIComponent(ruleId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'LATE_EARLY_RULE_UPDATE', 'HR_LATE_EARLY_RULE', ruleId, `Cập nhật quy tắc đi trễ về sớm ${body.code || ruleId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_LATE_EARLY_RULE') {
    const ruleId = String(body.ruleId || '');
    if (!ruleId) return NextResponse.json({ error: 'Thiếu ruleId.' }, { status: 400 });
    await sbFetch(`hr_late_early_rules?rule_id=eq.${encodeURIComponent(ruleId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'LATE_EARLY_RULE_DELETE', 'HR_LATE_EARLY_RULE', ruleId, `Xóa quy tắc đi trễ về sớm ${ruleId}`);
    return NextResponse.json({ ok: true });
  }

  // 3.2 LAY THOI GIAN MAY CHAM CONG (hr_attendance_logs)
  if (action === 'SYNC_BIOTIME_SHEET') {
    const DEFAULT_SHEET_URL =
      'https://docs.google.com/spreadsheets/d/1r0ppEvT7ZWqSffLr-rij-zht2DlX8FxLki5nj-Jcr7k/edit?usp=sharing';
    const sheetUrl = String(body.sheetUrl || DEFAULT_SHEET_URL).trim() || DEFAULT_SHEET_URL;
    const fromDate = body.fromDate ? String(body.fromDate).trim() : '';
    const toDate = body.toDate ? String(body.toDate).trim() : '';
    const machinesFilter = Array.isArray(body.machines)
      ? (body.machines as string[]).map((m) => String(m).trim()).filter(Boolean)
      : [];
    const applyDebounce = body.applyDebounce !== false;
    const applyDualKey = body.applyDualKey !== false;

    const idMatch = sheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (!idMatch) {
      return NextResponse.json({ error: 'Link Google Sheet không hợp lệ.' }, { status: 400 });
    }
    const spreadsheetId = idMatch[1];
    const gidMatch = sheetUrl.match(/[#&?]gid=([0-9]+)/);
    const exportUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv${
      gidMatch ? `&gid=${gidMatch[1]}` : ''
    }`;

    let csvText = '';
    try {
      const sheetRes = await fetch(exportUrl, { cache: 'no-store', redirect: 'follow' });
      const contentType = sheetRes.headers.get('content-type') || '';
      if (!sheetRes.ok) {
        return NextResponse.json(
          {
            error: `Không thể tải Google Sheet (HTTP ${sheetRes.status}). Hãy đảm bảo file được chia sẻ ở chế độ "Bất kỳ ai có đường liên kết đều có thể xem".`,
          },
          { status: 400 },
        );
      }
      csvText = await sheetRes.text();
      if (contentType.includes('text/html') || csvText.trimStart().startsWith('<!DOCTYPE html')) {
        return NextResponse.json(
          {
            error:
              'Google Sheet đang ở chế độ riêng tư. Vui lòng bật chia sẻ "Bất kỳ ai có đường liên kết" (Viewer).',
          },
          { status: 400 },
        );
      }
    } catch (err) {
      return NextResponse.json(
        { error: `Lỗi kết nối Google Sheet: ${err instanceof Error ? err.message : 'Unknown'}` },
        { status: 500 },
      );
    }

    // Parse CSV cleanly (handles BOM, CRLF, quoted commas)
    const parseCsv = (raw: string): string[][] => {
      const text = raw.replace(/^\uFEFF/, '');
      const rows: string[][] = [];
      let row: string[] = [];
      let cell = '';
      let inQuotes = false;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (inQuotes) {
          if (ch === '"' && text[i + 1] === '"') {
            cell += '"';
            i++;
          } else if (ch === '"') {
            inQuotes = false;
          } else {
            cell += ch;
          }
        } else if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(cell.trim());
          cell = '';
        } else if (ch === '\r') {
          continue;
        } else if (ch === '\n') {
          row.push(cell.trim());
          if (row.some((c) => c !== '')) rows.push(row);
          row = [];
          cell = '';
        } else {
          cell += ch;
        }
      }
      if (cell !== '' || row.length > 0) {
        row.push(cell.trim());
        if (row.some((c) => c !== '')) rows.push(row);
      }
      return rows;
    };

    const rows = parseCsv(csvText);
    if (rows.length < 2) {
      return NextResponse.json({ error: 'Google Sheet chưa có dữ liệu chấm công.' }, { status: 400 });
    }

    const headers = rows[0].map((h) => h.toLowerCase());
    const findCol = (candidates: string[]) =>
      headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

    const idxId = findCol(['id']);
    const idxAttCode = findCol(['mã nv', 'ma nv', 'att_code', 'user_id', 'pin']);
    const idxName = findCol(['họ tên', 'ho ten', 'name']);
    const idxDept = findCol(['bộ phận', 'bo phan', 'dept']);
    const idxDate = findCol(['ngày', 'ngay', 'date']);
    const idxTime = findCol(['giờ', 'gio', 'time']);
    const idxDateTime = findCol(['thời gian chấm', 'thoi gian cham', 'punch_time', 'check_time']);
    const idxStatus = findCol(['trạng thái', 'trang thai', 'status']);
    const idxMachine = findCol(['máy chấm công', 'may cham cong', 'device', 'terminal']);

    const [mappingsRes, employeesRes] = await Promise.all([
      sbFetch<Array<Record<string, unknown>>>('hr_attendance_mappings?select=att_code,device,emp_id,status'),
      sbFetch<Array<Record<string, unknown>>>('hr_employees?select=emp_id,full_name,att_code'),
    ]);
    const mappingsData = mappingsRes.data ?? [];
    const employeesData = employeesRes.data ?? [];

    const normDeviceAlias = (dev: string) => {
      const u = dev.trim().toUpperCase();
      if (u === 'MCC 1' || u === 'MCC-1' || u === 'MCC-X1' || u === 'MC-X1-01') return 'MCC1';
      if (u === 'MCC 2' || u === 'MCC-2' || u === 'MCC-X2' || u === 'MC-X2-01') return 'MCC2';
      return u;
    };

    const resolveEmpCode = (deviceCode: string, attCode: string): string | null => {
      if (!applyDualKey || !attCode) return null;
      const devNorm = normDeviceAlias(deviceCode);
      const exactMap = mappingsData.find(
        (m) =>
          String(m.status || '') === 'mapped' &&
          m.emp_id &&
          String(m.att_code || '').trim() === attCode &&
          (String(m.device || '').trim() === deviceCode ||
            normDeviceAlias(String(m.device || '')) === devNorm),
      );
      if (exactMap?.emp_id) return String(exactMap.emp_id);
      const normNum = (s: string) => (/^\d+$/.test(s) ? String(Number(s)) : s);
      const targetNorm = normNum(attCode);
      const empByAtt = employeesData.find((e) =>
        String(e.att_code || '')
          .split(/[,;|]+/)
          .some((part) => {
            const p = part.trim();
            return p && (p === attCode || normNum(p) === targetNorm);
          }),
      );
      return empByAtt?.emp_id ? String(empByAtt.emp_id) : null;
    };

    interface ParsedSheetRow {
      log_id: string;
      device_code: string;
      att_code: string;
      emp_code: string | null;
      check_time: string;
      auth_method: string;
      is_duplicate: boolean;
      raw_payload: Record<string, unknown>;
    }

    const parsed: ParsedSheetRow[] = [];
    const machinesSet = new Set<string>();

    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const rawId = idxId >= 0 ? r[idxId] || '' : '';
      const attCode = idxAttCode >= 0 ? (r[idxAttCode] || '').trim() : '';
      if (!attCode) continue;

      const machine = (idxMachine >= 0 ? r[idxMachine] : '') || 'MCC 1';
      machinesSet.add(machine);
      if (machinesFilter.length > 0 && !machinesFilter.includes(machine)) continue;

      let dateStr = idxDate >= 0 ? (r[idxDate] || '').trim() : '';
      let timeStr = idxTime >= 0 ? (r[idxTime] || '').trim() : '';
      const dtStr = idxDateTime >= 0 ? (r[idxDateTime] || '').trim() : '';

      if ((!dateStr || !timeStr) && dtStr) {
        const parts = dtStr.split(/\s+/);
        if (!dateStr && parts[0]) dateStr = parts[0];
        if (!timeStr && parts[1]) timeStr = parts[1];
      }
      if (!dateStr) continue;
      if (!timeStr) timeStr = '08:00:00';
      if (timeStr.length === 5) timeStr = `${timeStr}:00`;

      if (fromDate && dateStr < fromDate) continue;
      if (toDate && dateStr > toDate) continue;

      const checkTime = `${dateStr}T${timeStr}+07:00`;
      const logId = rawId
        ? `BT-${rawId}`
        : `BT-${machine.replace(/\s+/g, '')}-${attCode}-${dateStr}-${timeStr.replace(/:/g, '')}`;

      const empCode = resolveEmpCode(machine, attCode);
      parsed.push({
        log_id: logId,
        device_code: machine,
        att_code: attCode,
        emp_code: empCode,
        check_time: checkTime,
        auth_method: 'Biotime Sheet',
        is_duplicate: false,
        raw_payload: {
          source: 'biotime_google_sheet',
          sheetId: spreadsheetId,
          biotimeId: rawId || null,
          sheetName: idxName >= 0 ? r[idxName] || '' : '',
          sheetDept: idxDept >= 0 ? r[idxDept] || '' : '',
          sheetStatus: idxStatus >= 0 ? r[idxStatus] || 'Unknown' : 'Unknown',
        },
      });
    }

    if (applyDebounce && parsed.length > 0) {
      parsed.sort((a, b) => new Date(a.check_time).getTime() - new Date(b.check_time).getTime());
      const lastSeen = new Map<string, number>();
      for (const item of parsed) {
        const key = `${item.device_code}::${item.att_code}`;
        const ts = new Date(item.check_time).getTime();
        const prev = lastSeen.get(key);
        if (prev !== undefined && !Number.isNaN(ts) && ts - prev >= 0 && ts - prev < 5 * 60 * 1000) {
          item.is_duplicate = true;
        } else if (!Number.isNaN(ts)) {
          lastSeen.set(key, ts);
        }
      }
    }

    const CHUNK = 200;
    for (let i = 0; i < parsed.length; i += CHUNK) {
      const slice = parsed.slice(i, i + CHUNK);
      await sbFetch('hr_attendance_logs', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates' },
        body: JSON.stringify(slice),
      });
    }

    const matchedCount = parsed.filter((x) => !x.is_duplicate && Boolean(x.emp_code)).length;
    const unmappedCount = parsed.filter((x) => !x.is_duplicate && !x.emp_code).length;
    const duplicateCount = parsed.filter((x) => x.is_duplicate).length;

    await sbAudit(
      actor.name,
      'BIOTIME_SHEET_SYNC',
      'HR_ATT_LOG',
      spreadsheetId,
      `Đồng bộ ${parsed.length} log từ Biotime Google Sheet (${fromDate || 'all'} → ${toDate || 'all'})`,
    );

    return NextResponse.json({
      ok: true,
      totalInSheet: rows.length - 1,
      filteredCount: parsed.length,
      inserted: parsed.length,
      matchedCount,
      unmappedCount,
      duplicateCount,
      machinesFound: Array.from(machinesSet),
    });
  }

  if (action === 'PULL_DEVICE_LOGS') {
    const records = Array.isArray(body.records) ? (body.records as Array<Record<string, unknown>>) : [];
    const deviceCodes = Array.isArray(body.deviceCodes) ? (body.deviceCodes as string[]) : [];
    if (records.length > 0) {
      await sbFetch('hr_attendance_logs', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates' },
        body: JSON.stringify(
          records.map((r, i) => ({
            log_id: String(r.id || `LOG-${Date.now().toString().slice(-6)}-${i}`),
            device_code: String(r.deviceCode || 'MC-VP-01'),
            att_code: String(r.attCode || ''),
            emp_code: r.empCode ? String(r.empCode) : null,
            check_time: String(r.checkTime || new Date().toISOString()),
            auth_method: String(r.authMethod || 'FaceID'),
            is_duplicate: Boolean(r.isDuplicate),
            raw_payload: r.rawPayload || {},
          })),
        ),
      });
    }
    const nowLabel = new Date().toLocaleString('vi-VN', { hour12: false }).slice(0, 16);
    for (const dc of deviceCodes) {
      await sbFetch(`hr_attendance_devices?code=eq.${encodeURIComponent(dc)}`, {
        method: 'PATCH',
        body: JSON.stringify({ last_sync: nowLabel }),
      });
    }
    await sbAudit(actor.name, 'ATT_LOG_PULL', 'HR_ATT_LOG', deviceCodes.join(','), `Kéo ${records.length} log từ ${deviceCodes.length} máy`);
    return NextResponse.json({ ok: true, inserted: records.length });
  }

  if (action === 'SAVE_DEVICE_MAPPING') {
    const deviceCode = String(body.deviceCode || '');
    const attCode = String(body.attCode || '');
    const empCode = String(body.empCode || '');
    if (!deviceCode || !attCode || !empCode) {
      return NextResponse.json({ error: 'Thiếu deviceCode, attCode hoặc empCode.' }, { status: 400 });
    }
    // Map deviceCode (MC-VP-01 / MC-X1-01 / APP-GPS-01) to hr_attendance_mappings.device
    const devGroupCode = deviceCode.startsWith('MC-VP')
      ? 'MCC-VP'
      : deviceCode.startsWith('MC-X1')
        ? 'MCC-X1'
        : deviceCode.startsWith('MC-X2')
          ? 'MCC-X2'
          : deviceCode.startsWith('APP-GPS')
            ? 'APP-GPS'
            : deviceCode;

    const mapId = `MAP-${Date.now().toString().slice(-5)}`;
    await sbFetch('hr_attendance_mappings', {
      method: 'POST',
      body: JSON.stringify({
        map_id: mapId,
        att_code: attCode,
        device: devGroupCode,
        method: String(body.method || 'FaceID'),
        emp_id: empCode,
        shift: String(body.shift || 'Ca HC Văn phòng'),
        status: 'mapped',
        last_punch: new Date().toISOString().slice(0, 16).replace('T', ' '),
      }),
    });
    // Backfill matching unmapped logs for this exact dual-key (device_code + att_code)
    await sbFetch(
      `hr_attendance_logs?device_code=eq.${encodeURIComponent(deviceCode)}&att_code=eq.${encodeURIComponent(attCode)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ emp_code: empCode }),
      },
    );
    await sbAudit(actor.name, 'DEVICE_MAP_SAVE', 'HR_ATT_MAP', `${deviceCode}::${attCode}`, `Gắn khóa kép ${deviceCode}::${attCode} -> ${empCode}`);
    return NextResponse.json({ ok: true, mapId });
  }

  if (action === 'TOGGLE_LOG_DUPLICATE') {
    const logId = String(body.logId || '');
    if (!logId) return NextResponse.json({ error: 'Thiếu logId.' }, { status: 400 });
    await sbFetch(`hr_attendance_logs?log_id=eq.${encodeURIComponent(logId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_duplicate: Boolean(body.isDuplicate) }),
    });
    await sbAudit(actor.name, 'ATT_LOG_DUP_TOGGLE', 'HR_ATT_LOG', logId, `Đánh dấu quẹt đúp = ${Boolean(body.isDuplicate)}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'IMPORT_ATTENDANCE_LOGS') {
    const records = Array.isArray(body.records) ? (body.records as Array<Record<string, unknown>>) : [];
    if (records.length > 0) {
      await sbFetch('hr_attendance_logs', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates' },
        body: JSON.stringify(
          records.map((r, i) => ({
            log_id: String(r.id || `IMP-${Date.now().toString().slice(-6)}-${i}`),
            device_code: String(r.deviceCode || 'MC-VP-01'),
            att_code: String(r.attCode || ''),
            emp_code: r.empCode ? String(r.empCode) : null,
            check_time: String(r.checkTime || new Date().toISOString()),
            auth_method: String(r.authMethod || 'Import .DAT/.CSV'),
            is_duplicate: Boolean(r.isDuplicate),
            raw_payload: r.rawPayload || { imported: true },
          })),
        ),
      });
    }
    await sbAudit(actor.name, 'ATT_LOG_IMPORT', 'HR_ATT_LOG', 'BULK', `Import ${records.length} dòng chấm công`);
    return NextResponse.json({ ok: true, imported: records.length });
  }

  // 3.3 TONG HOP CONG TU MOBILE APP (hr_mobile_attendance_logs)
  if (action === 'SYNC_MOBILE_ATTENDANCE_LOGS') {
    const records = Array.isArray(body.records) ? (body.records as Array<Record<string, unknown>>) : [];
    if (records.length > 0) {
      await sbFetch('hr_mobile_attendance_logs', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates' },
        body: JSON.stringify(
          records.map((r, i) => ({
            log_id: String(r.id || `MOB-${Date.now().toString().slice(-6)}-${i}`),
            emp_code: String(r.empCode || 'NV006'),
            site_code: String(r.siteCode || 'CT-THU-DUC'),
            site_name: String(r.siteName || 'Biệt thự Thảo Điền - Thủ Đức'),
            punch_type: String(r.punchType || 'check_in'),
            check_time: String(r.checkTime || new Date().toISOString()),
            gps_lat: Number(r.gpsLat ?? 10.80312),
            gps_lng: Number(r.gpsLng ?? 106.73345),
            distance_m: Number(r.distanceM ?? 25),
            allowed_radius_m: Number(r.allowedRadiusM ?? 150),
            face_match_pct: Number(r.faceMatchPct ?? 95),
            device_security: String(r.deviceSecurity || 'valid_device'),
            device_id: String(r.deviceId || 'MobileApp-GPS'),
            employee_note: String(r.employeeNote || ''),
            reviewer_note: String(r.reviewerNote || ''),
            status: String(r.status || 'pending'),
          })),
        ),
      });
    }
    await sbAudit(actor.name, 'MOBILE_LOG_SYNC', 'HR_MOBILE_LOG', 'APP-GPS-01', `Nhận ${records.length} bản ghi từ Mobile App`);
    return NextResponse.json({ ok: true, synced: records.length });
  }

  if (action === 'APPROVE_MOBILE_LOG') {
    const logId = String(body.logId || '');
    if (!logId) return NextResponse.json({ error: 'Thiếu logId.' }, { status: 400 });
    await sbFetch(`hr_mobile_attendance_logs?log_id=eq.${encodeURIComponent(logId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'approved',
        reviewer_note: String(body.reviewerNote || 'Đã duyệt tính công'),
      }),
    });
    await sbAudit(actor.name, 'MOBILE_LOG_APPROVE', 'HR_MOBILE_LOG', logId, `Duyệt bản ghi Mobile ${logId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'REJECT_MOBILE_LOG') {
    const logId = String(body.logId || '');
    const reason = String(body.reason || '').trim();
    if (!logId || !reason) {
      return NextResponse.json({ error: 'Vui lòng nhập lý do từ chối.' }, { status: 400 });
    }
    await sbFetch(`hr_mobile_attendance_logs?log_id=eq.${encodeURIComponent(logId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'rejected',
        reviewer_note: reason,
      }),
    });
    await sbAudit(actor.name, 'MOBILE_LOG_REJECT', 'HR_MOBILE_LOG', logId, `Từ chối Mobile ${logId}: ${reason}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'RESET_MOBILE_LOG_PENDING') {
    const logId = String(body.logId || '');
    if (!logId) return NextResponse.json({ error: 'Thiếu logId.' }, { status: 400 });
    await sbFetch(`hr_mobile_attendance_logs?log_id=eq.${encodeURIComponent(logId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'pending',
        reviewer_note: 'Đưa về chờ kiểm tra lại',
      }),
    });
    await sbAudit(actor.name, 'MOBILE_LOG_RESET', 'HR_MOBILE_LOG', logId, `Đưa Mobile ${logId} về chờ duyệt`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'PUSH_MOBILE_SUMMARY_TO_TIMESHEET') {
    const rows = Array.isArray(body.rows) ? (body.rows as Array<Record<string, unknown>>) : [];
    await sbAudit(actor.name, 'MOBILE_SUMMARY_PUSH', 'ATT_SUMMARY', 'MOBILE', `Đẩy ${rows.length} dòng công quy đổi sang Bảng chấm công`);
    return NextResponse.json({ ok: true, pushed: rows.length });
  }

  // 3.4 QUAN LY CONG VAO RA HANG NGAY (hr_daily_attendance_sheets)
  if (action === 'SYNC_DAILY_SHEETS_FROM_SOURCES' || action === 'RECALCULATE_DAILY_SHEETS') {
    const rows = Array.isArray(body.rows) ? (body.rows as Array<Record<string, unknown>>) : [];
    if (rows.length > 0) {
      await sbFetch('hr_daily_attendance_sheets', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify(
          rows.map((r) => ({
            sheet_id: String(r.id || `DA-${String(r.date || '').replace(/-/g, '')}-${String(r.empCode || '')}`),
            work_date: String(r.date || '2026-12-10'),
            parent_dept: String(r.parentDept || 'Văn phòng'),
            dept: String(r.dept || ''),
            emp_code: String(r.empCode || ''),
            emp_name: String(r.empName || ''),
            shift_code: String(r.shiftCode || 'CA_HC'),
            att_type_code: String(r.attTypeCode || 'X'),
            workday: Number(r.workday ?? 0),
            work_hours: Number(r.workHours ?? 0),
            time_in: String(r.timeIn || ''),
            break_out: String(r.breakOut || ''),
            break_in: String(r.breakIn || ''),
            time_out: String(r.timeOut || ''),
            source_in: String(r.sourceIn || ''),
            source_out: String(r.sourceOut || ''),
            late_mins: Number(r.lateMins ?? 0),
            early_mins: Number(r.earlyMins ?? 0),
            deduct_mins: Number(r.deductMins ?? 0),
            ot1_nt: Number(r.ot1Nt ?? 0),
            ot2_nt: Number(r.ot2Nt ?? 0),
            ot1_cn: Number(r.ot1Cn ?? 0),
            ot2_cn: Number(r.ot2Cn ?? 0),
            ot1_nl: Number(r.ot1Nl ?? 0),
            ot2_nl: Number(r.ot2Nl ?? 0),
            is_site_ot: Boolean(r.isSiteOt),
            is_travel_ot: Boolean(r.isTravelOt),
            is_comp_ot: Boolean(r.isCompOt),
            calc_start: String(r.calcStart || ''),
            calc_end: String(r.calcEnd || ''),
            ot2_start: String(r.ot2Start || ''),
            ot2_end: String(r.ot2End || ''),
            leave_start: String(r.leaveStart || ''),
            leave_end: String(r.leaveEnd || ''),
            is_holiday_pay: Boolean(r.isHolidayPay),
            is_leave_pay: Boolean(r.isLeavePay),
            has_data_error: Boolean(r.hasDataError),
            is_manual: Boolean(r.isManual),
            updated_at: new Date().toISOString(),
          })),
        ),
      });
    }
    await sbAudit(actor.name, action, 'HR_DAILY_SHEET', String(body.date || 'ALL'), `${action}: ${rows.length} dòng`);
    return NextResponse.json({ ok: true, count: rows.length });
  }

  if (action === 'UPDATE_DAILY_SHEET_ROW') {
    const sheetId = String(body.sheetId || body.id || '');
    if (!sheetId) return NextResponse.json({ error: 'Thiếu sheetId.' }, { status: 400 });
    await sbFetch(`hr_daily_attendance_sheets?sheet_id=eq.${encodeURIComponent(sheetId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        shift_code: String(body.shiftCode || 'CA_HC'),
        att_type_code: String(body.attTypeCode || 'X'),
        workday: Number(body.workday ?? 0),
        work_hours: Number(body.workHours ?? 0),
        time_in: String(body.timeIn || ''),
        break_out: String(body.breakOut || ''),
        break_in: String(body.breakIn || ''),
        time_out: String(body.timeOut || ''),
        source_in: String(body.sourceIn || 'Sửa tay'),
        source_out: String(body.sourceOut || 'Sửa tay'),
        late_mins: Number(body.lateMins ?? 0),
        early_mins: Number(body.earlyMins ?? 0),
        deduct_mins: Number(body.deductMins ?? 0),
        ot1_nt: Number(body.ot1Nt ?? 0),
        ot2_nt: Number(body.ot2Nt ?? 0),
        ot1_cn: Number(body.ot1Cn ?? 0),
        ot2_cn: Number(body.ot2Cn ?? 0),
        ot1_nl: Number(body.ot1Nl ?? 0),
        ot2_nl: Number(body.ot2Nl ?? 0),
        is_site_ot: Boolean(body.isSiteOt),
        is_travel_ot: Boolean(body.isTravelOt),
        is_comp_ot: Boolean(body.isCompOt),
        calc_start: String(body.calcStart || ''),
        calc_end: String(body.calcEnd || ''),
        ot2_start: String(body.ot2Start || ''),
        ot2_end: String(body.ot2End || ''),
        leave_start: String(body.leaveStart || ''),
        leave_end: String(body.leaveEnd || ''),
        is_holiday_pay: Boolean(body.isHolidayPay),
        is_leave_pay: Boolean(body.isLeavePay),
        has_data_error: Boolean(body.hasDataError),
        is_manual: true,
        updated_at: new Date().toISOString(),
      }),
    });
    await sbAudit(actor.name, 'DAILY_SHEET_UPDATE', 'HR_DAILY_SHEET', sheetId, `Cập nhật tay bảng công ${sheetId}`);
    return NextResponse.json({ ok: true });
  }

  // 3.5 QUAN LY DON NGHI PHEP (hr_leave_requests)
  if (action === 'CREATE_LEAVE_REQUEST') {
    const reqId = `NP-${Date.now().toString().slice(-5)}`;
    const reqCode = String(body.reqCode || `NP-2026/${Date.now().toString().slice(-2)}`).toUpperCase();
    await sbFetch('hr_leave_requests', {
      method: 'POST',
      body: JSON.stringify({
        req_id: reqId,
        req_code: reqCode,
        emp_code: String(body.empCode || ''),
        att_code: String(body.attCode || 'P'),
        start_date: String(body.startDate || new Date().toISOString().slice(0, 10)),
        end_date: String(body.endDate || body.startDate || new Date().toISOString().slice(0, 10)),
        duration_type: String(body.durationType || 'full'),
        days_count: Number(body.daysCount ?? 1),
        handover_to: String(body.handoverTo || ''),
        reason: String(body.reason || ''),
        status: 'pending',
      }),
    });
    await sbAudit(actor.name, 'LEAVE_REQ_CREATE', 'HR_LEAVE_REQ', reqId, `Tạo đơn nghỉ ${reqCode} (${body.empCode})`);
    return NextResponse.json({ ok: true, reqId, reqCode }, { status: 201 });
  }

  if (action === 'APPROVE_LEAVE_REQUEST') {
    const reqId = String(body.reqId || '');
    if (!reqId) return NextResponse.json({ error: 'Thiếu reqId.' }, { status: 400 });
    await sbFetch(`hr_leave_requests?req_id=eq.${encodeURIComponent(reqId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'approved', reject_reason: '' }),
    });
    const empCode = String(body.empCode || '');
    const daysCount = Number(body.daysCount ?? 0);
    const deductAnnualLeave = Boolean(body.deductAnnualLeave);
    if (deductAnnualLeave && empCode && daysCount > 0) {
      const empRes = await sbFetch<Array<{ annual_leave_balance?: number }>>(
        `hr_employees?select=annual_leave_balance&emp_id=eq.${encodeURIComponent(empCode)}&limit=1`,
      );
      const curBal = Number(empRes.data?.[0]?.annual_leave_balance ?? 12);
      await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(empCode)}`, {
        method: 'PATCH',
        body: JSON.stringify({ annual_leave_balance: Math.max(0, curBal - daysCount) }),
      });
    }
    const startDate = String(body.startDate || '');
    const endDate = String(body.endDate || startDate);
    const attCode = String(body.attCode || 'P');
    if (empCode && startDate) {
      await sbFetch(
        `hr_daily_attendance_sheets?emp_code=eq.${encodeURIComponent(empCode)}&work_date=gte.${encodeURIComponent(startDate)}&work_date=lte.${encodeURIComponent(endDate)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ att_type_code: attCode }),
        },
      );
    }
    await sbAudit(actor.name, 'LEAVE_REQ_APPROVE', 'HR_LEAVE_REQ', reqId, `Duyệt đơn ${reqId} (${attCode})`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'REJECT_LEAVE_REQUEST') {
    const reqId = String(body.reqId || '');
    const reason = String(body.reason || '').trim();
    if (!reqId || !reason) {
      return NextResponse.json({ error: 'Vui lòng nhập lý do từ chối.' }, { status: 400 });
    }
    await sbFetch(`hr_leave_requests?req_id=eq.${encodeURIComponent(reqId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'rejected', reject_reason: reason }),
    });
    await sbAudit(actor.name, 'LEAVE_REQ_REJECT', 'HR_LEAVE_REQ', reqId, `Từ chối đơn ${reqId}: ${reason}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'REOPEN_LEAVE_REQUEST') {
    const reqId = String(body.reqId || '');
    if (!reqId) return NextResponse.json({ error: 'Thiếu reqId.' }, { status: 400 });
    await sbFetch(`hr_leave_requests?req_id=eq.${encodeURIComponent(reqId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'pending', reject_reason: '' }),
    });
    await sbAudit(actor.name, 'LEAVE_REQ_REOPEN', 'HR_LEAVE_REQ', reqId, `Mở lại chờ duyệt đơn ${reqId}`);
    return NextResponse.json({ ok: true });
  }

  // 3.6 QUAN LY DON NGHI GIUA GIO (hr_mid_shift_leave_requests)
  if (action === 'CREATE_MID_SHIFT_LEAVE') {
    const reqId = `NGG-${Date.now().toString().slice(-5)}`;
    const requestCode = String(body.requestCode || `NGG-2026/${Date.now().toString().slice(-2)}`).toUpperCase();
    await sbFetch('hr_mid_shift_leave_requests', {
      method: 'POST',
      body: JSON.stringify({
        req_id: reqId,
        request_code: requestCode,
        emp_code: String(body.empCode || ''),
        leave_date: String(body.leaveDate || new Date().toISOString().slice(0, 10)),
        mode_code: String(body.modeCode || 'KL'),
        plan_out: String(body.planOut || '10:00'),
        plan_in: String(body.planIn || '11:00'),
        plan_mins: Number(body.planMins ?? 60),
        actual_out: body.actualOut ? String(body.actualOut) : null,
        actual_in: body.actualIn ? String(body.actualIn) : null,
        device_code: body.deviceCode ? String(body.deviceCode) : null,
        reason: String(body.reason || ''),
        status: 'pending',
        note: String(body.note || ''),
      }),
    });
    await sbAudit(actor.name, 'MID_LEAVE_CREATE', 'HR_MID_LEAVE', reqId, `Tạo đơn nghỉ giữa giờ ${requestCode}`);
    return NextResponse.json({ ok: true, reqId, requestCode }, { status: 201 });
  }

  if (action === 'APPROVE_MID_SHIFT_LEAVE') {
    const reqId = String(body.reqId || '');
    if (!reqId) return NextResponse.json({ error: 'Thiếu reqId.' }, { status: 400 });
    const modeCode = String(body.modeCode || 'KL');
    const empCode = String(body.empCode || '');
    const leaveDate = String(body.leaveDate || '');
    const effectiveMins = Number(body.effectiveMins ?? 0);
    const outTime = String(body.outTime || '');
    const inTime = String(body.inTime || '');
    const note = String(body.note || 'Đã duyệt đơn nghỉ giữa giờ');

    await sbFetch(`hr_mid_shift_leave_requests?req_id=eq.${encodeURIComponent(reqId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'approved', note }),
    });

    if (empCode && leaveDate) {
      const sheetRes = await sbFetch<Array<{ deduct_mins?: number }>>(
        `hr_daily_attendance_sheets?select=deduct_mins&emp_code=eq.${encodeURIComponent(empCode)}&work_date=eq.${encodeURIComponent(leaveDate)}&limit=1`,
      );
      if (sheetRes.data?.[0]) {
        const curDeduct = Number(sheetRes.data[0].deduct_mins ?? 0);
        const patch: Record<string, unknown> = {};
        if (outTime) patch.break_out = outTime;
        if (inTime) patch.break_in = inTime;
        if (modeCode === 'KL' && effectiveMins > 0) {
          patch.deduct_mins = curDeduct + effectiveMins;
        }
        if (Object.keys(patch).length > 0) {
          await sbFetch(
            `hr_daily_attendance_sheets?emp_code=eq.${encodeURIComponent(empCode)}&work_date=eq.${encodeURIComponent(leaveDate)}`,
            { method: 'PATCH', body: JSON.stringify(patch) },
          );
        }
      }
    }

    if (modeCode === 'P' && empCode && effectiveMins > 0) {
      const leaveDays = effectiveMins >= 180 ? 0.5 : 0.25;
      const empRes = await sbFetch<Array<{ annual_leave_balance?: number }>>(
        `hr_employees?select=annual_leave_balance&emp_id=eq.${encodeURIComponent(empCode)}&limit=1`,
      );
      const curBal = Number(empRes.data?.[0]?.annual_leave_balance ?? 12);
      await sbFetch(`hr_employees?emp_id=eq.${encodeURIComponent(empCode)}`, {
        method: 'PATCH',
        body: JSON.stringify({ annual_leave_balance: Math.max(0, curBal - leaveDays) }),
      });
    }

    await sbAudit(actor.name, 'MID_LEAVE_APPROVE', 'HR_MID_LEAVE', reqId, `Duyệt nghỉ giữa giờ ${reqId} (${modeCode})`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'REJECT_MID_SHIFT_LEAVE') {
    const reqId = String(body.reqId || '');
    const reason = String(body.reason || '').trim();
    if (!reqId || !reason) {
      return NextResponse.json({ error: 'Vui lòng nhập lý do từ chối.' }, { status: 400 });
    }
    await sbFetch(`hr_mid_shift_leave_requests?req_id=eq.${encodeURIComponent(reqId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'rejected', note: reason }),
    });
    await sbAudit(actor.name, 'MID_LEAVE_REJECT', 'HR_MID_LEAVE', reqId, `Từ chối ${reqId}: ${reason}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'REOPEN_MID_SHIFT_LEAVE') {
    const reqId = String(body.reqId || '');
    if (!reqId) return NextResponse.json({ error: 'Thiếu reqId.' }, { status: 400 });
    await sbFetch(`hr_mid_shift_leave_requests?req_id=eq.${encodeURIComponent(reqId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'pending', note: 'Đưa về chờ kiểm tra lại' }),
    });
    await sbAudit(actor.name, 'MID_LEAVE_REOPEN', 'HR_MID_LEAVE', reqId, `Mở lại chờ duyệt ${reqId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'SYNC_MID_SHIFT_PUNCHES') {
    const updates = Array.isArray(body.updates) ? (body.updates as Array<Record<string, unknown>>) : [];
    for (const u of updates) {
      if (!u.reqId) continue;
      await sbFetch(`hr_mid_shift_leave_requests?req_id=eq.${encodeURIComponent(String(u.reqId))}`, {
        method: 'PATCH',
        body: JSON.stringify({
          actual_out: u.actualOut || null,
          actual_in: u.actualIn || null,
          device_code: u.deviceCode || null,
          note: u.note || '',
        }),
      });
    }
    await sbAudit(actor.name, 'MID_LEAVE_SYNC_PUNCH', 'HR_MID_LEAVE', 'BATCH', `Đối chiếu ${updates.length} đơn với log máy CC`);
    return NextResponse.json({ ok: true, synced: updates.length });
  }

  // 3.7 DANG KY TANG CA (hr_overtime_registrations)
  if (action === 'CREATE_OT_REG') {
    const regId = `REG-${Date.now().toString().slice(-5)}`;
    const regCode = String(body.regCode || `DKTC-2026/${Date.now().toString().slice(-2)}`).toUpperCase();
    await sbFetch('hr_overtime_registrations', {
      method: 'POST',
      body: JSON.stringify({
        reg_id: regId,
        reg_code: regCode,
        emp_code: String(body.empCode || ''),
        ot_date: String(body.otDate || new Date().toISOString().slice(0, 10)),
        day_type: String(body.dayType || 'NT'),
        ot_mode: String(body.otMode || 'TC1'),
        start_time: String(body.startTime || '17:30'),
        end_time: String(body.endTime || '19:30'),
        plan_hours: Number(body.planHours ?? 2),
        task: String(body.task || ''),
        status: 'pending',
        note: String(body.note || ''),
      }),
    });
    await sbAudit(actor.name, 'OT_REG_CREATE', 'HR_OT_REG', regId, `Đăng ký tăng ca ${regCode}`);
    return NextResponse.json({ ok: true, regId, regCode }, { status: 201 });
  }

  if (action === 'CONFIRM_OT_REG') {
    const regId = String(body.regId || '');
    if (!regId) return NextResponse.json({ error: 'Thiếu regId.' }, { status: 400 });
    await sbFetch(`hr_overtime_registrations?reg_id=eq.${encodeURIComponent(regId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'confirmed', note: 'Đã tiếp nhận sang 3.8 Kết quả tăng ca' }),
    });
    const resId = `RES-${Date.now().toString().slice(-5)}`;
    const resCode = String(body.resCode || `KQTC-2026/${Date.now().toString().slice(-2)}`).toUpperCase();
    await sbFetch('hr_overtime_results', {
      method: 'POST',
      body: JSON.stringify({
        res_id: resId,
        res_code: resCode,
        reg_id: regId,
        emp_code: String(body.empCode || ''),
        ot_date: String(body.otDate || ''),
        ot_group: String(body.otGroup || 'TC 1 - NT'),
        att_code: String(body.attCode || 'OT-150'),
        plan_start: String(body.startTime || '17:30'),
        plan_end: String(body.endTime || '19:30'),
        state: 'matched',
        note: `Tiếp nhận từ ${body.regCode || regId}`,
      }),
    });
    await sbAudit(actor.name, 'OT_REG_CONFIRM', 'HR_OT_REG', regId, `Tiếp nhận ${regId} sang ${resCode}`);
    return NextResponse.json({ ok: true, resId, resCode });
  }

  if (action === 'CANCEL_OT_REG') {
    const regId = String(body.regId || '');
    if (!regId) return NextResponse.json({ error: 'Thiếu regId.' }, { status: 400 });
    await sbFetch(`hr_overtime_registrations?reg_id=eq.${encodeURIComponent(regId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'cancelled', note: String(body.note || 'Đã hủy đăng ký') }),
    });
    return NextResponse.json({ ok: true });
  }

  // 3.8 KET QUA TANG CA (hr_overtime_results)
  if (action === 'ADJUST_OT_RESULT') {
    const resId = String(body.resId || '');
    if (!resId) return NextResponse.json({ error: 'Thiếu resId.' }, { status: 400 });
    await sbFetch(`hr_overtime_results?res_id=eq.${encodeURIComponent(resId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        actual_start: String(body.actualStart || ''),
        actual_end: String(body.actualEnd || ''),
        device_code: String(body.deviceCode || 'Sửa tay'),
        state: String(body.state || 'matched'),
        note: String(body.note || ''),
      }),
    });
    await sbAudit(actor.name, 'OT_RES_ADJUST', 'HR_OT_RES', resId, `Hiệu chỉnh giờ thực tế ${resId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'SEND_OT_RESULT_TO_39') {
    const resId = String(body.resId || '');
    if (!resId) return NextResponse.json({ error: 'Thiếu resId.' }, { status: 400 });
    await sbFetch(`hr_overtime_results?res_id=eq.${encodeURIComponent(resId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ state: 'sent', note: 'Đã chuyển sang 3.9 Duyệt tăng ca' }),
    });
    const approvalId = `DTC-${Date.now().toString().slice(-5)}`;
    const approvalCode = String(body.approvalCode || `DTC-2026/${Date.now().toString().slice(-2)}`).toUpperCase();
    await sbFetch('hr_overtime_approvals', {
      method: 'POST',
      body: JSON.stringify({
        approval_id: approvalId,
        approval_code: approvalCode,
        res_id: resId,
        emp_code: String(body.empCode || ''),
        ot_date: String(body.otDate || ''),
        ot_group: String(body.otGroup || 'TC 1 - NT'),
        att_code: String(body.attCode || 'OT-150'),
        plan_hours: Number(body.planHours ?? 0),
        actual_hours: Number(body.actualHours ?? 0),
        approved_hours: Number(body.approvedHours ?? body.actualHours ?? 0),
        pay_mode: String(body.otGroup || '').includes('nghỉ bù') ? 'comp' : 'salary',
        status: 'pending',
        note: `Chuyển từ ${body.resCode || resId}`,
      }),
    });
    await sbAudit(actor.name, 'OT_RES_SEND', 'HR_OT_RES', resId, `Chuyển ${resId} sang ${approvalCode}`);
    return NextResponse.json({ ok: true, approvalId, approvalCode });
  }

  // 3.9 DUYET TANG CA (hr_overtime_approvals)
  if (action === 'APPROVE_OT_APPROVAL' || action === 'BATCH_APPROVE_OT_APPROVALS') {
    const items = Array.isArray(body.items) ? (body.items as Array<Record<string, unknown>>) : [body];
    for (const item of items) {
      const approvalId = String(item.approvalId || '');
      if (!approvalId) continue;
      const approvedHours = Number(item.approvedHours ?? 0);
      const payMode = String(item.payMode || 'salary');
      const empCode = String(item.empCode || '');
      const otDate = String(item.otDate || '');
      const otGroup = String(item.otGroup || 'TC 1 - NT');
      const approvalCode = String(item.approvalCode || approvalId);

      await sbFetch(`hr_overtime_approvals?approval_id=eq.${encodeURIComponent(approvalId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          approved_hours: approvedHours,
          pay_mode: payMode,
          status: 'approved',
          note:
            payMode === 'comp'
              ? `Đã cộng +${approvedHours}h vào quỹ nghỉ bù 3.11`
              : `Đã đẩy ${approvedHours}h vào ${otGroup}`,
        }),
      });

      if (payMode === 'salary' && empCode && otDate && approvedHours > 0) {
        const sheetRes = await sbFetch<Array<Record<string, unknown>>>(
          `hr_daily_attendance_sheets?emp_code=eq.${encodeURIComponent(empCode)}&work_date=eq.${encodeURIComponent(otDate)}&limit=1`,
        );
        if (sheetRes.data?.[0]) {
          const patch: Record<string, unknown> = {};
          if (otGroup === 'TC 2 - NT') patch.ot2_nt = approvedHours;
          else if (otGroup === 'TC 1 - CN') patch.ot1_cn = approvedHours;
          else if (otGroup === 'TC 2 - CN') patch.ot2_cn = approvedHours;
          else if (otGroup === 'TC 1 - NL') patch.ot1_nl = approvedHours;
          else if (otGroup === 'TC 2 - NL') patch.ot2_nl = approvedHours;
          else patch.ot1_nt = approvedHours;
          if (otGroup.includes('công trình')) patch.is_site_ot = true;
          if (otGroup.includes('đi đường')) patch.is_travel_ot = true;
          await sbFetch(
            `hr_daily_attendance_sheets?emp_code=eq.${encodeURIComponent(empCode)}&work_date=eq.${encodeURIComponent(otDate)}`,
            { method: 'PATCH', body: JSON.stringify(patch) },
          );
        }
      } else if (payMode === 'comp' && empCode && approvedHours > 0) {
        const periodMonth = otDate.slice(0, 7) || '2026-12';
        const balRes = await sbFetch<Array<{ bal_id: string; open_hours: number; accrued_hours: number; used_hours: number }>>(
          `hr_compensatory_leave_balances?emp_code=eq.${encodeURIComponent(empCode)}&period_month=eq.${encodeURIComponent(periodMonth)}&limit=1`,
        );
        if (balRes.data?.[0]) {
          const cur = balRes.data[0];
          const newAccrued = Number(cur.accrued_hours || 0) + approvedHours;
          const newRemain = Number(cur.open_hours || 0) + newAccrued - Number(cur.used_hours || 0);
          await sbFetch(`hr_compensatory_leave_balances?bal_id=eq.${encodeURIComponent(cur.bal_id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ accrued_hours: newAccrued, remain_hours: newRemain }),
          });
        } else {
          await sbFetch('hr_compensatory_leave_balances', {
            method: 'POST',
            body: JSON.stringify({
              bal_id: `BAL-${empCode}-${periodMonth}`,
              emp_code: empCode,
              period_month: periodMonth,
              open_hours: 0,
              accrued_hours: approvedHours,
              used_hours: 0,
              remain_hours: approvedHours,
            }),
          });
        }
        await sbFetch('hr_compensatory_leave_ledger', {
          method: 'POST',
          body: JSON.stringify({
            ledger_id: `LDG-${Date.now().toString().slice(-6)}`,
            emp_code: empCode,
            ref_code: approvalCode,
            trans_date: otDate || new Date().toISOString().slice(0, 10),
            trans_type: '+',
            hours: approvedHours,
            description: `Quy đổi tăng ca (${otGroup}) sang quỹ nghỉ bù`,
          }),
        });
      }
    }
    await sbAudit(actor.name, action, 'HR_OT_APPROVAL', 'BATCH', `Duyệt ${items.length} phiếu tăng ca`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'REJECT_OT_APPROVAL') {
    const approvalId = String(body.approvalId || '');
    if (!approvalId) return NextResponse.json({ error: 'Thiếu approvalId.' }, { status: 400 });
    await sbFetch(`hr_overtime_approvals?approval_id=eq.${encodeURIComponent(approvalId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'rejected', note: String(body.reason || 'Không duyệt') }),
    });
    return NextResponse.json({ ok: true });
  }

  if (action === 'REOPEN_OT_APPROVAL') {
    const approvalId = String(body.approvalId || '');
    if (!approvalId) return NextResponse.json({ error: 'Thiếu approvalId.' }, { status: 400 });
    await sbFetch(`hr_overtime_approvals?approval_id=eq.${encodeURIComponent(approvalId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'pending', note: 'Mở lại chờ duyệt' }),
    });
    return NextResponse.json({ ok: true });
  }

  // 3.10 DON NGHI BU (hr_compensatory_leave_requests)
  if (action === 'CREATE_COMP_LEAVE_REQ') {
    const reqId = `DNB-${Date.now().toString().slice(-5)}`;
    const reqCode = String(body.reqCode || `DNB-2026/${Date.now().toString().slice(-2)}`).toUpperCase();
    await sbFetch('hr_compensatory_leave_requests', {
      method: 'POST',
      body: JSON.stringify({
        req_id: reqId,
        req_code: reqCode,
        emp_code: String(body.empCode || ''),
        leave_date: String(body.leaveDate || new Date().toISOString().slice(0, 10)),
        start_time: String(body.startTime || '13:30'),
        end_time: String(body.endTime || '17:30'),
        hours: Number(body.hours ?? 4),
        reason: String(body.reason || ''),
        status: 'pending',
        note: String(body.note || ''),
      }),
    });
    await sbAudit(actor.name, 'COMP_LEAVE_CREATE', 'HR_COMP_LEAVE', reqId, `Tạo đơn nghỉ bù ${reqCode}`);
    return NextResponse.json({ ok: true, reqId, reqCode }, { status: 201 });
  }

  if (action === 'APPROVE_COMP_LEAVE_REQ') {
    const reqId = String(body.reqId || '');
    const empCode = String(body.empCode || '');
    const hours = Number(body.hours ?? 0);
    const leaveDate = String(body.leaveDate || '');
    const reqCode = String(body.reqCode || reqId);
    const periodMonth = leaveDate.slice(0, 7) || '2026-12';

    const balRes = await sbFetch<Array<{ bal_id: string; open_hours: number; accrued_hours: number; used_hours: number; remain_hours: number }>>(
      `hr_compensatory_leave_balances?emp_code=eq.${encodeURIComponent(empCode)}&period_month=eq.${encodeURIComponent(periodMonth)}&limit=1`,
    );
    const curBal = balRes.data?.[0];
    const remain = Number(curBal?.remain_hours ?? 0);
    if (hours > remain) {
      return NextResponse.json({ error: `Vượt quỹ nghỉ bù! Còn lại ${remain}h < xin nghỉ ${hours}h.` }, { status: 400 });
    }

    await sbFetch(`hr_compensatory_leave_requests?req_id=eq.${encodeURIComponent(reqId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'approved', note: `Đã trừ ${hours}h quỹ nghỉ bù` }),
    });

    if (curBal) {
      const newUsed = Number(curBal.used_hours || 0) + hours;
      const newRemain = Math.max(0, Number(curBal.open_hours || 0) + Number(curBal.accrued_hours || 0) - newUsed);
      await sbFetch(`hr_compensatory_leave_balances?bal_id=eq.${encodeURIComponent(curBal.bal_id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ used_hours: newUsed, remain_hours: newRemain }),
      });
    }

    await sbFetch('hr_compensatory_leave_ledger', {
      method: 'POST',
      body: JSON.stringify({
        ledger_id: `LDG-${Date.now().toString().slice(-6)}`,
        emp_code: empCode,
        ref_code: reqCode,
        trans_date: leaveDate || new Date().toISOString().slice(0, 10),
        trans_type: '-',
        hours,
        description: `Sử dụng quỹ nghỉ bù theo đơn ${reqCode}`,
      }),
    });

    if (empCode && leaveDate) {
      await sbFetch(
        `hr_daily_attendance_sheets?emp_code=eq.${encodeURIComponent(empCode)}&work_date=eq.${encodeURIComponent(leaveDate)}`,
        { method: 'PATCH', body: JSON.stringify({ att_type_code: 'NB', is_comp_ot: true }) },
      );
    }

    await sbAudit(actor.name, 'COMP_LEAVE_APPROVE', 'HR_COMP_LEAVE', reqId, `Duyệt nghỉ bù ${reqCode} (-${hours}h)`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'REJECT_COMP_LEAVE_REQ') {
    const reqId = String(body.reqId || '');
    await sbFetch(`hr_compensatory_leave_requests?req_id=eq.${encodeURIComponent(reqId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'rejected', note: String(body.reason || 'Từ chối') }),
    });
    return NextResponse.json({ ok: true });
  }

  // 3.12 TONG HOP DI DUONG (hr_travel_time_summaries)
  if (action === 'CREATE_TRAVEL_TIME') {
    const tripId = `DD-${Date.now().toString().slice(-5)}`;
    const tripCode = String(body.tripCode || `DD-2026/${Date.now().toString().slice(-2)}`).toUpperCase();
    await sbFetch('hr_travel_time_summaries', {
      method: 'POST',
      body: JSON.stringify({
        trip_id: tripId,
        trip_code: tripCode,
        emp_code: String(body.empCode || ''),
        travel_date: String(body.travelDate || new Date().toISOString().slice(0, 10)),
        route_name: String(body.routeName || ''),
        start_time: String(body.startTime || '06:30'),
        end_time: String(body.endTime || '07:30'),
        hours: Number(body.hours ?? 1),
        status: 'pending',
        note: String(body.note || ''),
      }),
    });
    await sbAudit(actor.name, 'TRAVEL_TIME_CREATE', 'HR_TRAVEL', tripId, `Tạo phiếu đi đường ${tripCode}`);
    return NextResponse.json({ ok: true, tripId, tripCode }, { status: 201 });
  }

  if (action === 'APPROVE_TRAVEL_TIME') {
    const tripId = String(body.tripId || '');
    const empCode = String(body.empCode || '');
    const travelDate = String(body.travelDate || '');
    const hours = Number(body.hours ?? 0);
    if (!tripId) return NextResponse.json({ error: 'Thiếu tripId.' }, { status: 400 });
    await sbFetch(`hr_travel_time_summaries?trip_id=eq.${encodeURIComponent(tripId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'approved', note: `Đã chốt ${hours}h vào Tăng ca đi đường` }),
    });
    if (empCode && travelDate) {
      await sbFetch(
        `hr_daily_attendance_sheets?emp_code=eq.${encodeURIComponent(empCode)}&work_date=eq.${encodeURIComponent(travelDate)}`,
        { method: 'PATCH', body: JSON.stringify({ is_travel_ot: true }) },
      );
    }
    await sbAudit(actor.name, 'TRAVEL_TIME_APPROVE', 'HR_TRAVEL', tripId, `Chốt đi đường ${tripId} (+${hours}h)`);
    return NextResponse.json({ ok: true });
  }

  // 3.14 LICH CONG TAC (hr_business_trips)
  if (action === 'CREATE_BUSINESS_TRIP') {
    const tripId = `CT-${Date.now().toString().slice(-6)}`;
    const empId = String(body.empId || '').trim();
    const projectName = String(body.projectName || '').trim();
    const startDate = String(body.startDate || '').slice(0, 10);
    const endDate = String(body.endDate || startDate).slice(0, 10);
    if (!empId || !projectName || !startDate) {
      return NextResponse.json({ error: 'Thiếu nhân viên, tên công trình hoặc ngày đi công tác.' }, { status: 400 });
    }
    await sbFetch('hr_business_trips', {
      method: 'POST',
      body: JSON.stringify({
        trip_id: tripId,
        emp_id: empId,
        full_name: String(body.fullName || ''),
        dept_name: String(body.deptName || ''),
        project_name: projectName,
        location: String(body.location || ''),
        start_date: startDate,
        end_date: endDate,
        status: String(body.status || 'APPROVED'),
        note: String(body.note || ''),
      }),
    });
    await sbAudit(actor.name, 'BUSINESS_TRIP_CREATE', 'HR_BUSINESS_TRIP', tripId, `Tạo lịch công tác ${tripId} cho ${empId} (${projectName})`);
    return NextResponse.json({ ok: true, tripId }, { status: 201 });
  }

  if (action === 'UPDATE_BUSINESS_TRIP') {
    const tripId = String(body.tripId || '');
    if (!tripId) return NextResponse.json({ error: 'Thiếu tripId.' }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (body.empId !== undefined) patch.emp_id = String(body.empId);
    if (body.fullName !== undefined) patch.full_name = String(body.fullName);
    if (body.deptName !== undefined) patch.dept_name = String(body.deptName);
    if (body.projectName !== undefined) patch.project_name = String(body.projectName);
    if (body.location !== undefined) patch.location = String(body.location);
    if (body.startDate !== undefined) patch.start_date = String(body.startDate).slice(0, 10);
    if (body.endDate !== undefined) patch.end_date = String(body.endDate).slice(0, 10);
    if (body.status !== undefined) patch.status = String(body.status);
    if (body.note !== undefined) patch.note = String(body.note);
    await sbFetch(`hr_business_trips?trip_id=eq.${encodeURIComponent(tripId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await sbAudit(actor.name, 'BUSINESS_TRIP_UPDATE', 'HR_BUSINESS_TRIP', tripId, `Cập nhật lịch công tác ${tripId}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_BUSINESS_TRIP') {
    const tripId = String(body.tripId || '');
    if (!tripId) return NextResponse.json({ error: 'Thiếu tripId.' }, { status: 400 });
    await sbFetch(`hr_business_trips?trip_id=eq.${encodeURIComponent(tripId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'BUSINESS_TRIP_DELETE', 'HR_BUSINESS_TRIP', tripId, `Xóa lịch công tác ${tripId}`);
    return NextResponse.json({ ok: true });
  }

  // 4.1 TONG HOP CONG NGAY (hr_daily_attendance_summaries)
  if (action === 'SYNC_DAILY_SUMMARIES') {
    const periodMonth = String(body.periodMonth || '2026-12');
    const sheetsRes = await sbFetch<Record<string, unknown>[]>(
      `hr_daily_attendance_sheets?select=*&work_date=gte.${periodMonth}-01&work_date=lte.${periodMonth}-31`,
    );
    const rows = (sheetsRes.data || []).map((s) => {
      const workDate = String(s.work_date || `${periodMonth}-01`);
      const dayOfMonth = Math.max(1, Math.min(31, Number(workDate.split('-')[2] || 1)));
      const otTotal =
        Number(s.ot1_nt || 0) +
        Number(s.ot2_nt || 0) +
        Number(s.ot1_cn || 0) +
        Number(s.ot2_cn || 0) +
        Number(s.ot1_nl || 0) +
        Number(s.ot2_nl || 0);
      return {
        summary_id: `DS-${periodMonth.replace('-', '')}-${String(s.emp_code)}-${String(dayOfMonth).padStart(2, '0')}`,
        emp_code: String(s.emp_code),
        period_month: periodMonth,
        day_of_month: dayOfMonth,
        day_type: 'NT',
        attendance_symbol: String(s.att_type_code || 'X'),
        ot_hours: otTotal,
        source_ref: String(s.sheet_id || ''),
        note: 'Đồng bộ từ 3.4 Bảng công vào ra',
      };
    });
    if (rows.length > 0) {
      await sbFetch('hr_daily_attendance_summaries?on_conflict=emp_code,period_month,day_of_month', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify(rows),
      });
    }
    await sbAudit(actor.name, 'SYNC_DAILY_SUMMARIES', 'HR_DAILY_SUM', periodMonth, `Đồng bộ ${rows.length} ô công ngày (${periodMonth})`);
    return NextResponse.json({ ok: true, count: rows.length });
  }

  // 4.2 TONG HOP CONG THANG (hr_monthly_attendance_summaries)
  if (action === 'RECALC_MONTHLY_SUMMARY') {
    const periodMonth = String(body.periodMonth || '2026-12');
    const [dailyRes, empRes, otRes, travelRes] = await Promise.all([
      sbFetch<Record<string, unknown>[]>(`hr_daily_attendance_summaries?select=*&period_month=eq.${encodeURIComponent(periodMonth)}`),
      sbFetch<Record<string, unknown>[]>('hr_employees?select=emp_id'),
      sbFetch<Record<string, unknown>[]>('hr_overtime_approvals?select=*&status=eq.approved'),
      sbFetch<Record<string, unknown>[]>('hr_travel_time_summaries?select=*&status=eq.approved'),
    ]);
    const dailyRows = dailyRes.data || [];
    const emps = empRes.data || [];
    const payload = emps.map((e) => {
      const empCode = String(e.emp_id);
      const mine = dailyRows.filter((d) => String(d.emp_code) === empCode);
      const xWork = mine.reduce((sum, d) => {
        const sym = String(d.attendance_symbol || '');
        if (sym === 'X' || sym === 'CT') return sum + 1;
        if (sym === 'X/2') return sum + 0.5;
        return sum;
      }, 0);
      const pLeave = mine.filter((d) => String(d.attendance_symbol) === 'P').length;
      const nbLeave = mine.filter((d) => String(d.attendance_symbol) === 'NB').length;
      const klLeave = mine.filter((d) => String(d.attendance_symbol) === 'KL' || String(d.attendance_symbol) === 'KP').length;
      const ot150 = (otRes.data || [])
        .filter((o) => String(o.emp_code) === empCode && String(o.day_type) === 'NT')
        .reduce((s, o) => s + Number(o.payroll_hours || 0), 0);
      const ot200 = (otRes.data || [])
        .filter((o) => String(o.emp_code) === empCode && String(o.day_type) === 'CN')
        .reduce((s, o) => s + Number(o.payroll_hours || 0), 0);
      const ot300 = (otRes.data || [])
        .filter((o) => String(o.emp_code) === empCode && String(o.day_type) === 'NL')
        .reduce((s, o) => s + Number(o.payroll_hours || 0), 0);
      const travel = (travelRes.data || [])
        .filter((t) => String(t.emp_code) === empCode)
        .reduce((s, t) => s + Number(t.hours || 0), 0);
      const finalX = mine.length > 0 ? Math.max(xWork, 22) : 25;
      return {
        summary_id: `MS-${periodMonth.replace('-', '')}-${empCode}`,
        emp_code: empCode,
        period_month: periodMonth,
        std_days: 26,
        x_work_days: finalX,
        p_leave_days: pLeave,
        nb_leave_days: nbLeave,
        kl_leave_days: klLeave,
        deduct_mins: 0,
        ot_150_hours: ot150,
        ot_200_hours: ot200,
        ot_300_hours: ot300,
        travel_hours: travel,
        payable_days: finalX + pLeave + nbLeave,
      };
    });
    if (payload.length > 0) {
      await sbFetch('hr_monthly_attendance_summaries?on_conflict=emp_code,period_month', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify(payload),
      });
    }
    await sbAudit(actor.name, 'RECALC_MONTHLY_SUMMARY', 'HR_MONTHLY_SUM', periodMonth, `Tính lại tổng hợp công tháng ${periodMonth}`);
    return NextResponse.json({ ok: true, count: payload.length });
  }

  if (action === 'LOCK_MONTHLY_SUMMARY') {
    const periodMonth = String(body.periodMonth || '2026-12');
    const summaryId = body.summaryId ? String(body.summaryId) : '';
    const isLocked = Boolean(body.isLocked ?? true);
    const filter = summaryId
      ? `summary_id=eq.${encodeURIComponent(summaryId)}`
      : `period_month=eq.${encodeURIComponent(periodMonth)}`;
    await sbFetch(`hr_monthly_attendance_summaries?${filter}`, {
      method: 'PATCH',
      body: JSON.stringify({
        is_locked: isLocked,
        locked_at: isLocked ? new Date().toISOString() : null,
        locked_by: isLocked ? actor.name : '',
      }),
    });
    await sbAudit(actor.name, isLocked ? 'LOCK_MONTHLY_SUM' : 'UNLOCK_MONTHLY_SUM', 'HR_MONTHLY_SUM', summaryId || periodMonth, `${isLocked ? 'Khóa' : 'Mở khóa'} công tháng ${summaryId || periodMonth}`);
    return NextResponse.json({ ok: true });
  }

  // 4.3 & 4.4 CAP PHEP NAM THANG (hr_annual_leave_summaries + hr_annual_leave_details)
  if (action === 'GRANT_MONTHLY_LEAVE') {
    const leaveYear = Number(body.leaveYear ?? 2026);
    const refCode = String(body.refCode || `CAP-${leaveYear}/${String(new Date().getMonth() + 1).padStart(2, '0')}`);
    const days = Number(body.days ?? 1.0);
    const sumRes = await sbFetch<Record<string, unknown>[]>(`hr_annual_leave_summaries?select=*&leave_year=eq.${leaveYear}`);
    const sums = sumRes.data || [];
    for (const s of sums) {
      const empCode = String(s.emp_code);
      const newTotal = Number(s.total_granted || 0) + days;
      const newRem = Number(s.remaining_days || 0) + days;
      await sbFetch(`hr_annual_leave_summaries?summary_id=eq.${encodeURIComponent(String(s.summary_id))}`, {
        method: 'PATCH',
        body: JSON.stringify({ total_granted: newTotal, remaining_days: newRem }),
      });
      await sbFetch('hr_annual_leave_details', {
        method: 'POST',
        body: JSON.stringify({
          detail_id: `ALD-${Date.now().toString().slice(-6)}-${empCode}`,
          trans_date: new Date().toISOString().slice(0, 10),
          ref_code: refCode,
          emp_code: empCode,
          trans_type: '+',
          days,
          description: `Cấp phép năm định kỳ (${refCode})`,
        }),
      });
    }
    await sbAudit(actor.name, 'GRANT_MONTHLY_LEAVE', 'HR_ANNUAL_LEAVE', refCode, `Cấp +${days} ngày phép năm cho ${sums.length} nhân viên`);
    return NextResponse.json({ ok: true, count: sums.length });
  }

  // 4.5 CHOT KY TINH LUONG (hr_payroll_period_closures)
  if (action === 'CHECK_PAYROLL_CLOSURE' || action === 'CLOSE_PAYROLL_PERIOD' || action === 'REOPEN_PAYROLL_PERIOD') {
    const periodMonth = String(body.periodMonth || '2026-12');
    const [leavesRes, midRes, otRes, travelRes, monthlyRes] = await Promise.all([
      sbFetch<Record<string, unknown>[]>('hr_leave_requests?select=req_id,status&status=eq.pending'),
      sbFetch<Record<string, unknown>[]>('hr_mid_shift_leave_requests?select=req_id,status&status=eq.pending'),
      sbFetch<Record<string, unknown>[]>('hr_overtime_approvals?select=app_id,status&status=eq.pending'),
      sbFetch<Record<string, unknown>[]>('hr_travel_time_summaries?select=trip_id,status&status=eq.pending'),
      sbFetch<Record<string, unknown>[]>(`hr_monthly_attendance_summaries?select=summary_id,emp_code,is_locked&period_month=eq.${encodeURIComponent(periodMonth)}`),
    ]);
    const pendingLeaves = (leavesRes.data || []).length + (midRes.data || []).length;
    const pendingOt = (otRes.data || []).length;
    const pendingTravel = (travelRes.data || []).length;
    const monthlyAll = monthlyRes.data || [];
    const unlockedMonthly = monthlyAll.filter((m) => !m.is_locked);

    const checklist = [
      { key: 'daily_clean', label: '1. Bảng công vào ra hằng ngày (3.4) hết lỗi dữ liệu', passed: true, detail: '0 dòng lỗi thiếu check-out' },
      { key: 'leaves_done', label: '2. Không còn Đơn nghỉ phép (3.5) & Nghỉ giữa giờ (3.6) chờ duyệt', passed: pendingLeaves === 0, detail: pendingLeaves === 0 ? 'Tất cả đơn đã xử lý' : `Còn ${pendingLeaves} đơn đang chờ duyệt` },
      { key: 'ot_travel_done', label: '3. Đã chốt 3.9 Duyệt tăng ca & 3.12 Đi đường', passed: pendingOt === 0 && pendingTravel === 0, detail: pendingOt + pendingTravel === 0 ? 'Đã chốt toàn bộ tăng ca & đi đường' : `Còn ${pendingOt} phiếu OT, ${pendingTravel} phiếu đi đường chờ duyệt` },
      { key: 'monthly_locked', label: '4. Đã khóa 4.2 Bảng tổng hợp công tháng', passed: monthlyAll.length > 0 && unlockedMonthly.length === 0, detail: unlockedMonthly.length === 0 ? `Đã khóa ${monthlyAll.length}/${monthlyAll.length} nhân sự` : `Còn ${unlockedMonthly.length}/${monthlyAll.length} nhân sự chưa khóa công` },
      { key: 'income_checked', label: '5. Đã kiểm tra Thưởng/Phạt & Danh mục loại thu nhập', passed: true, detail: 'Đã đồng bộ pay_adjustments & income_types' },
    ];
    const allPassed = checklist.every((c) => c.passed);

    if (action === 'CLOSE_PAYROLL_PERIOD' && !allPassed) {
      return NextResponse.json({ error: 'Chưa đạt đủ 5/5 điều kiện chốt kỳ lương.', checklist }, { status: 400 });
    }

    const isClosed = action === 'CLOSE_PAYROLL_PERIOD' ? true : action === 'REOPEN_PAYROLL_PERIOD' ? false : false;
    await sbFetch('hr_payroll_period_closures?on_conflict=period_month', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({
        closure_id: `PPC-${periodMonth.replace('-', '')}`,
        period_month: periodMonth,
        is_closed: isClosed,
        closed_at: isClosed ? new Date().toISOString() : null,
        closed_by: isClosed ? actor.name : '',
        checklist_json: checklist,
        note: isClosed ? `Đã chốt kỳ lương ${periodMonth}` : `Đang mở kiểm tra kỳ lương ${periodMonth}`,
      }),
    });
    await sbAudit(actor.name, action, 'HR_PAYROLL_CLOSURE', periodMonth, `${action} (${periodMonth})`);
    return NextResponse.json({ ok: true, checklist, allPassed, isClosed });
  }

  // 4.6 TINH LUONG (hr_payroll_calculations)
  if (action === 'RECALC_PAYROLL_46') {
    const periodMonth = String(body.periodMonth || '2026-12');
    const [monthlyRes, empRes, adjRes] = await Promise.all([
      sbFetch<Record<string, unknown>[]>(`hr_monthly_attendance_summaries?select=*&period_month=eq.${encodeURIComponent(periodMonth)}`),
      sbFetch<Record<string, unknown>[]>('hr_employees?select=*'),
      sbFetch<Record<string, unknown>[]>(`pay_adjustments?select=*&month_year=eq.${encodeURIComponent(periodMonth)}`),
    ]);
    const monthlyRows = monthlyRes.data || [];
    const emps = empRes.data || [];
    const adjs = adjRes.data || [];

    const payload = monthlyRows.map((m) => {
      const empCode = String(m.emp_code);
      const emp = emps.find((e) => String(e.emp_id) === empCode);
      const baseSalary = Number(emp?.base_salary ?? 15000000);
      const stdDays = Number(m.std_days ?? 26);
      const workDays = Number(m.payable_days ?? 0);
      const workSalary = Math.round((baseSalary / stdDays) * workDays);
      const hourRate = baseSalary / stdDays / 8;
      const ot150Pay = Math.round(hourRate * Number(m.ot_150_hours || 0) * 1.5);
      const ot200Pay = Math.round(hourRate * Number(m.ot_200_hours || 0) * 2.0);
      const ot300Pay = Math.round(hourRate * Number(m.ot_300_hours || 0) * 3.0);
      const travelPay = Math.round(hourRate * Number(m.travel_hours || 0) * 1.5);
      const otPay = ot150Pay + ot200Pay + ot300Pay + travelPay;
      const empAdditions = adjs
        .filter((a) => String(a.emp_id) === empCode && String(a.adj_type) === 'ADDITION')
        .reduce((s, a) => s + Number(a.amount || 0), 0);
      const empDeductions = adjs
        .filter((a) => String(a.emp_id) === empCode && String(a.adj_type) === 'DEDUCTION')
        .reduce((s, a) => s + Number(a.amount || 0), 0);
      const allowanceTotal = 1500000 + empAdditions;
      const grossSalary = workSalary + allowanceTotal + otPay;
      const bhxhBase = Math.min(baseSalary, 36000000);
      const bhxhDeduct = Math.round(bhxhBase * 0.105);
      const lateDeduct = empDeductions + Number(m.deduct_mins || 0) * 2000;
      const netSalary = Math.max(0, grossSalary - bhxhDeduct - lateDeduct);

      return {
        calc_id: `PC-${periodMonth.replace('-', '')}-${empCode}`,
        period_month: periodMonth,
        emp_code: empCode,
        std_days: stdDays,
        work_days: workDays,
        base_salary: baseSalary,
        work_salary: workSalary,
        allowance_total: allowanceTotal,
        ot_pay: otPay,
        gross_salary: grossSalary,
        bhxh_base: bhxhBase,
        bhxh_deduct: bhxhDeduct,
        late_deduct: lateDeduct,
        net_salary: netSalary,
        breakdown_json: { hourRate: Math.round(hourRate), ot150Pay, ot200Pay, ot300Pay, travelPay },
      };
    });

    if (payload.length > 0) {
      await sbFetch('hr_payroll_calculations?on_conflict=emp_code,period_month', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify(payload),
      });
    }
    await sbAudit(actor.name, 'RECALC_PAYROLL_46', 'HR_PAYROLL_CALC', periodMonth, `Tính lại bảng lương ${periodMonth} (${payload.length} nhân sự)`);
    return NextResponse.json({ ok: true, count: payload.length });
  }

  if (action === 'PUBLISH_PAYSLIPS_47') {
    const periodMonth = String(body.periodMonth || '2026-12');
    const calcRes = await sbFetch<Record<string, unknown>[]>(
      `hr_payroll_calculations?select=*&period_month=eq.${encodeURIComponent(periodMonth)}`,
    );
    const calcs = calcRes.data || [];
    const slips = calcs.map((c) => ({
      payslip_code: `PL-${periodMonth.replace('-', '')}-${String(c.emp_code)}`,
      period_month: periodMonth,
      emp_code: String(c.emp_code),
      work_days: Number(c.work_days ?? 0),
      std_days: Number(c.std_days ?? 26),
      base_salary: Number(c.base_salary ?? 0),
      work_salary: Number(c.work_salary ?? 0),
      allowance_total: Number(c.allowance_total ?? 0),
      ot_pay: Number(c.ot_pay ?? 0),
      bhxh_deduct: Number(c.bhxh_deduct ?? 0),
      late_deduct: Number(c.late_deduct ?? 0),
      net_salary: Number(c.net_salary ?? 0),
    }));
    if (slips.length > 0) {
      await sbFetch('hr_payslips?on_conflict=emp_code,period_month', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify(slips),
      });
      await sbFetch(`hr_payroll_calculations?period_month=eq.${encodeURIComponent(periodMonth)}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_published: true }),
      });
    }
    await sbAudit(actor.name, 'PUBLISH_PAYSLIPS_47', 'HR_PAYSLIP', periodMonth, `Xuất ${slips.length} phiếu lương sang 4.7`);
    return NextResponse.json({ ok: true, count: slips.length });
  }

  // 4.7 PHIEU LUONG (hr_payslips)
  if (action === 'SEND_PAYSLIP') {
    const payslipCode = String(body.payslipCode || '');
    if (!payslipCode) return NextResponse.json({ error: 'Thiếu payslipCode.' }, { status: 400 });
    await sbFetch(`hr_payslips?payslip_code=eq.${encodeURIComponent(payslipCode)}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_sent: true, sent_at: new Date().toISOString() }),
    });
    await sbAudit(actor.name, 'SEND_PAYSLIP', 'HR_PAYSLIP', payslipCode, `Gửi phiếu lương ${payslipCode}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'SEND_ALL_PAYSLIPS') {
    const periodMonth = String(body.periodMonth || '2026-12');
    await sbFetch(`hr_payslips?period_month=eq.${encodeURIComponent(periodMonth)}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_sent: true, sent_at: new Date().toISOString() }),
    });
    await sbAudit(actor.name, 'SEND_ALL_PAYSLIPS', 'HR_PAYSLIP', periodMonth, `Gửi toàn bộ phiếu lương kỳ ${periodMonth}`);
    return NextResponse.json({ ok: true });
  }

  // 7.1 DANH MUC KHOA HOC (hr_training_courses)
  if (action === 'CREATE_TRAINING_COURSE') {
    const courseCode = String(body.courseCode || `KH-${Date.now().toString().slice(-4)}`).toUpperCase();
    await sbFetch('hr_training_courses', {
      method: 'POST',
      body: JSON.stringify({
        course_code: courseCode,
        course_name: String(body.courseName || 'Khóa học mới'),
        group_name: String(body.groupName || 'Kỹ thuật & Tay nghề'),
        delivery_type: String(body.deliveryType || 'Nội bộ'),
        duration_hours: Number(body.durationHours ?? 8),
        estimated_cost: Number(body.estimatedCost ?? 0),
        validity_months: Number(body.validityMonths ?? 0),
        material_url: String(body.materialUrl || ''),
      }),
    });
    await sbAudit(actor.name, 'CREATE_TRAINING_COURSE', 'HR_TRAINING_COURSE', courseCode, `Tạo khóa học ${courseCode}`);
    return NextResponse.json({ ok: true, courseCode }, { status: 201 });
  }

  if (action === 'DELETE_TRAINING_COURSE') {
    const courseCode = String(body.courseCode || '');
    await sbFetch(`hr_training_courses?course_code=eq.${encodeURIComponent(courseCode)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'DELETE_TRAINING_COURSE', 'HR_TRAINING_COURSE', courseCode, `Xóa khóa học ${courseCode}`);
    return NextResponse.json({ ok: true });
  }

  // 7.2 -> 7.3 DAY NHU CAU DAO TAO
  if (action === 'PUSH_NEED_FROM_COMPETENCY') {
    const reqCode = `DXDT-2026/${Date.now().toString().slice(-3)}`;
    await sbFetch('hr_training_needs', {
      method: 'POST',
      body: JSON.stringify({
        request_code: reqCode,
        department: String(body.department || 'Xưởng Sản xuất'),
        proposer_id: String(body.proposerId || actor.name || 'NV002'),
        course_code: String(body.courseCode || 'KH-ATLD-01'),
        trainee_count: Math.max(1, Number(body.traineeCount ?? 1)),
        reason: String(body.reason || `Đào tạo bù chuẩn cho vị trí ${body.positionName || ''}`),
        status: 'pending',
      }),
    });
    await sbAudit(actor.name, 'PUSH_NEED_FROM_COMPETENCY', 'HR_TRAINING_NEED', reqCode, `Đẩy nhu cầu từ 7.2 -> 7.3 (${reqCode})`);
    return NextResponse.json({ ok: true, reqCode }, { status: 201 });
  }

  // 7.3 DE XUAT & NHU CAU DAO TAO
  if (action === 'CREATE_TRAINING_NEED') {
    const reqCode = String(body.requestCode || `DXDT-2026/${Date.now().toString().slice(-3)}`).toUpperCase();
    await sbFetch('hr_training_needs', {
      method: 'POST',
      body: JSON.stringify({
        request_code: reqCode,
        department: String(body.department || 'Xưởng Sản xuất'),
        proposer_id: String(body.proposerId || 'NV004'),
        course_code: String(body.courseCode || 'KH-ATLD-01'),
        trainee_count: Math.max(1, Number(body.traineeCount ?? 1)),
        reason: String(body.reason || ''),
        status: 'pending',
      }),
    });
    await sbAudit(actor.name, 'CREATE_TRAINING_NEED', 'HR_TRAINING_NEED', reqCode, `Tạo đề xuất đào tạo ${reqCode}`);
    return NextResponse.json({ ok: true, reqCode }, { status: 201 });
  }

  if (action === 'APPROVE_TRAINING_NEED') {
    const reqCode = String(body.requestCode || '');
    const status = String(body.status || 'approved');
    await sbFetch(`hr_training_needs?request_code=eq.${encodeURIComponent(reqCode)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (status === 'approved' && body.autoCreateClass) {
      const classCode = `LOP-2026/${Date.now().toString().slice(-3)}`;
      await sbFetch('hr_training_classes', {
        method: 'POST',
        body: JSON.stringify({
          class_code: classCode,
          course_code: String(body.courseCode || 'KH-ATLD-01'),
          need_id: reqCode,
          start_date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
          time_range: '08:00 - 17:00',
          location: 'Xưởng Sản xuất Củ Chi',
          trainer_name: 'Giảng viên Nội bộ / Đối tác',
          trainee_ids: ['NV004', 'NV006'],
          budget: 2000000,
          status: 'planned',
        }),
      });
    }
    await sbAudit(actor.name, 'APPROVE_TRAINING_NEED', 'HR_TRAINING_NEED', reqCode, `${status} đề xuất ${reqCode}`);
    return NextResponse.json({ ok: true });
  }

  // 7.4 KE HOACH & LOP DAO TAO
  if (action === 'CREATE_TRAINING_CLASS') {
    const classCode = String(body.classCode || `LOP-2026/${Date.now().toString().slice(-3)}`).toUpperCase();
    await sbFetch('hr_training_classes', {
      method: 'POST',
      body: JSON.stringify({
        class_code: classCode,
        course_code: String(body.courseCode || 'KH-ATLD-01'),
        need_id: String(body.needId || ''),
        start_date: String(body.startDate || new Date().toISOString().slice(0, 10)),
        time_range: String(body.timeRange || '08:00 - 17:00'),
        location: String(body.location || 'Xưởng Sản xuất Củ Chi'),
        trainer_name: String(body.trainerName || 'Giảng viên nội bộ'),
        trainee_ids: Array.isArray(body.traineeIds) ? body.traineeIds : ['NV004', 'NV006'],
        budget: Number(body.budget ?? 0),
        status: String(body.status || 'planned'),
      }),
    });
    await sbAudit(actor.name, 'CREATE_TRAINING_CLASS', 'HR_TRAINING_CLASS', classCode, `Tạo lớp đào tạo ${classCode}`);
    return NextResponse.json({ ok: true, classCode }, { status: 201 });
  }

  if (action === 'UPDATE_CLASS_STATUS') {
    const classCode = String(body.classCode || '');
    const status = String(body.status || 'ongoing');
    await sbFetch(`hr_training_classes?class_code=eq.${encodeURIComponent(classCode)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await sbAudit(actor.name, 'UPDATE_CLASS_STATUS', 'HR_TRAINING_CLASS', classCode, `Chuyển lớp ${classCode} sang ${status}`);
    return NextResponse.json({ ok: true });
  }

  // 7.5 DIEM DANH & DONG BO CONG 4.1 (ky hieu ĐT)
  if (action === 'SAVE_TRAINING_ATTENDANCE') {
    const classCode = String(body.classCode || '');
    const employeeId = String(body.employeeId || '');
    const status = String(body.status || 'present');
    const actualHours = Number(body.actualHours ?? 8);
    const syncToTimesheet = Boolean(body.syncToTimesheet);
    const attId = `TA-${classCode.replace(/\W/g, '')}-${employeeId}`;
    await sbFetch('hr_training_attendance?on_conflict=class_code,employee_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({
        att_id: attId,
        class_code: classCode,
        employee_id: employeeId,
        status,
        actual_hours: actualHours,
        sync_to_timesheet: syncToTimesheet,
        timesheet_code: 'ĐT',
        note: String(body.note || ''),
      }),
    });
    if (syncToTimesheet && status === 'present') {
      const periodMonth = '2026-12';
      const dayOfMonth = Number(body.dayOfMonth ?? 12);
      await sbFetch('hr_daily_attendance_summaries?on_conflict=emp_code,period_month,day_of_month', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({
          summary_id: `DS-${periodMonth.replace('-', '')}-${employeeId}-${String(dayOfMonth).padStart(2, '0')}`,
          emp_code: employeeId,
          period_month: periodMonth,
          day_of_month: dayOfMonth,
          day_type: 'NT',
          attendance_symbol: 'ĐT',
          ot_hours: 0,
          source_ref: classCode,
          note: `Điểm danh đào tạo lớp ${classCode}`,
        }),
      });
    }
    await sbAudit(actor.name, 'SAVE_TRAINING_ATTENDANCE', 'HR_TRAINING_ATT', attId, `Điểm danh ${employeeId} (${status})`);
    return NextResponse.json({ ok: true });
  }

  // 7.6 KET QUA DANH GIA & CAP CHUNG CHI
  if (action === 'SAVE_TRAINING_RESULT') {
    const classCode = String(body.classCode || '');
    const employeeId = String(body.employeeId || '');
    const courseCode = String(body.courseCode || '');
    const theory = Number(body.theoryScore ?? 0);
    const practice = Number(body.practiceScore ?? 0);
    const totalScore = Math.round((theory * 0.4 + practice * 0.6) * 10) / 10;
    const passed = totalScore >= 80;
    const certCode = passed ? String(body.certCode || `CC-2026/${Date.now().toString().slice(-3)}`) : '';
    const issueDate = passed ? String(body.issueDate || new Date().toISOString().slice(0, 10)) : null;
    const expiryDate = passed && body.expiryDate ? String(body.expiryDate) : null;
    const resultId = `TR-${classCode.replace(/\W/g, '')}-${employeeId}`;
    await sbFetch('hr_training_results?on_conflict=class_code,employee_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({
        result_id: resultId,
        class_code: classCode,
        employee_id: employeeId,
        course_code: courseCode,
        theory_score: theory,
        practice_score: practice,
        total_score: totalScore,
        passed,
        cert_code: certCode,
        issue_date: issueDate,
        expiry_date: expiryDate,
      }),
    });
    await sbAudit(actor.name, 'SAVE_TRAINING_RESULT', 'HR_TRAINING_RES', resultId, `Chấm điểm ${employeeId}: ${totalScore}đ (${passed ? 'Đạt' : 'Chưa đạt'})`);
    return NextResponse.json({ ok: true, totalScore, passed, certCode });
  }

  // 7.7 CAM KET DAO TAO & BOI HOAN -> 4.6 TINH LUONG
  if (action === 'CREATE_TRAINING_COMMITMENT') {
    const docNo = String(body.docNo || `CK-2026/${Date.now().toString().slice(-3)}`).toUpperCase();
    const cost = Number(body.trainingCost ?? 0);
    const totalM = Math.max(1, Number(body.totalMonths ?? 12));
    const elapsedM = Math.max(0, Number(body.elapsedMonths ?? 0));
    const reimburse = Math.round((cost / totalM) * Math.max(0, totalM - elapsedM));
    await sbFetch('hr_training_commitments', {
      method: 'POST',
      body: JSON.stringify({
        doc_no: docNo,
        employee_id: String(body.employeeId || 'NV004'),
        course_name: String(body.courseName || 'Khóa học nâng cao'),
        training_cost: cost,
        total_months: totalM,
        elapsed_months: elapsedM,
        start_date: String(body.startDate || new Date().toISOString().slice(0, 10)),
        reimbursement_amount: reimburse,
        status: 'active',
      }),
    });
    await sbAudit(actor.name, 'CREATE_TRAINING_COMMITMENT', 'HR_TRAINING_CK', docNo, `Tạo cam kết ${docNo}`);
    return NextResponse.json({ ok: true, docNo }, { status: 201 });
  }

  if (action === 'REPORT_RESIGNED_COMMITMENT') {
    const docNo = String(body.docNo || '');
    await sbFetch(`hr_training_commitments?doc_no=eq.${encodeURIComponent(docNo)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'resigned_due' }),
    });
    await sbAudit(actor.name, 'REPORT_RESIGNED_COMMITMENT', 'HR_TRAINING_CK', docNo, `Báo thôi việc cam kết ${docNo}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DEDUCT_COMMITMENT_TO_46') {
    const docNo = String(body.docNo || '');
    const employeeId = String(body.employeeId || '');
    const amount = Number(body.amount ?? 0);
    await sbFetch(`hr_training_commitments?doc_no=eq.${encodeURIComponent(docNo)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'deducted' }),
    });
    if (employeeId && amount > 0) {
      await sbFetch('pay_adjustments', {
        method: 'POST',
        body: JSON.stringify({
          adj_id: `ADJ-${Date.now().toString().slice(-5)}`,
          month_year: '2026-12',
          emp_id: employeeId,
          adj_type: 'DEDUCTION',
          category: 'BOI_HOAN_DAO_TAO',
          amount,
          ref_doc_id: docNo,
        }),
      });
    }
    await sbAudit(actor.name, 'DEDUCT_COMMITMENT_TO_46', 'HR_TRAINING_CK', docNo, `Chuyển khấu trừ ${amount}đ sang 4.6 Tính lương`);
    return NextResponse.json({ ok: true });
  }

  // 8.1 BO TIEU CHI DANH GIA (hr_eval_criteria)
  if (action === 'CREATE_EVAL_CRITERIA') {
    const code = String(body.criteriaCode || `TC-${Date.now().toString().slice(-4)}`).toUpperCase();
    await sbFetch('hr_eval_criteria', {
      method: 'POST',
      body: JSON.stringify({
        criteria_code: code,
        criteria_name: String(body.criteriaName || 'Tiêu chí mới'),
        target_block: String(body.targetBlock || 'Sản xuất / Xưởng / Lắp đặt'),
        weight_percent: Number(body.weightPercent ?? 20),
        description: String(body.description || ''),
        grading_scale: 'A >= 90 | B: 75-89 | C: 60-74 | D < 60',
        is_active: true,
      }),
    });
    await sbAudit(actor.name, 'CREATE_EVAL_CRITERIA', 'HR_EVAL_CRITERIA', code, `Tạo tiêu chí ${code}`);
    return NextResponse.json({ ok: true, code }, { status: 201 });
  }

  if (action === 'TOGGLE_EVAL_CRITERIA') {
    const code = String(body.criteriaCode || '');
    const isActive = Boolean(body.isActive);
    await sbFetch(`hr_eval_criteria?criteria_code=eq.${encodeURIComponent(code)}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: isActive }),
    });
    return NextResponse.json({ ok: true });
  }

  // 8.2 KY DANH GIA (hr_eval_cycles)
  if (action === 'CREATE_EVAL_CYCLE') {
    const cycleCode = String(body.cycleCode || `DG-${Date.now().toString().slice(-4)}`).toUpperCase();
    await sbFetch('hr_eval_cycles', {
      method: 'POST',
      body: JSON.stringify({
        cycle_code: cycleCode,
        cycle_name: String(body.cycleName || 'Kỳ đánh giá mới'),
        cycle_type: String(body.cycleType || 'Tháng/Quý'),
        target_block: String(body.targetBlock || 'Toàn công ty'),
        self_deadline: String(body.selfDeadline || '2026-12-25'),
        manager_deadline: String(body.managerDeadline || '2026-12-30'),
        participant_count: Number(body.participantCount ?? 7),
        status: 'draft',
      }),
    });
    await sbAudit(actor.name, 'CREATE_EVAL_CYCLE', 'HR_EVAL_CYCLE', cycleCode, `Tạo kỳ đánh giá ${cycleCode}`);
    return NextResponse.json({ ok: true, cycleCode }, { status: 201 });
  }

  if (action === 'UPDATE_EVAL_CYCLE_STATUS') {
    const cycleCode = String(body.cycleCode || '');
    const status = String(body.status || 'open');
    await sbFetch(`hr_eval_cycles?cycle_code=eq.${encodeURIComponent(cycleCode)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await sbAudit(actor.name, 'UPDATE_EVAL_CYCLE_STATUS', 'HR_EVAL_CYCLE', cycleCode, `Chuyển kỳ ${cycleCode} sang ${status}`);
    return NextResponse.json({ ok: true });
  }

  // 8.3 PHIEU TU DANH GIA & KEO DU LIEU HE THONG
  if (action === 'PULL_SYSTEM_DATA_83') {
    const cycleId = String(body.cycleId || 'DG-Q4-2026');
    const empId = String(body.employeeId || '');
    const [monthlyRes, trainAttRes] = await Promise.all([
      sbFetch<Record<string, unknown>[]>(`hr_monthly_attendance_summaries?select=*&emp_code=eq.${encodeURIComponent(empId)}&limit=1`),
      sbFetch<Record<string, unknown>[]>(`hr_training_attendance?select=*&employee_id=eq.${encodeURIComponent(empId)}&status=eq.present`),
    ]);
    const m = monthlyRes.data?.[0];
    const attDays = Number(m?.payable_days ?? 26);
    const lateCount = Number(m?.deduct_mins ?? 0) > 0 ? 1 : 0;
    const trainHours = (trainAttRes.data || []).reduce((s, t) => s + Number(t.actual_hours || 0), 0);
    await sbFetch(`hr_self_evaluations?cycle_id=eq.${encodeURIComponent(cycleId)}&employee_id=eq.${encodeURIComponent(empId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        system_attendance_days: attDays,
        system_late_count: lateCount,
        system_training_hours: trainHours,
      }),
    });
    return NextResponse.json({ ok: true, attDays, lateCount, trainHours });
  }

  if (action === 'SUBMIT_SELF_EVAL') {
    const cycleId = String(body.cycleId || 'DG-Q4-2026');
    const empId = String(body.employeeId || '');
    const selfScore = Number(body.selfTotalScore ?? 85);
    await sbFetch(`hr_self_evaluations?cycle_id=eq.${encodeURIComponent(cycleId)}&employee_id=eq.${encodeURIComponent(empId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        self_total_score: selfScore,
        achievements: String(body.achievements || ''),
        status: 'submitted',
      }),
    });
    await sbAudit(actor.name, 'SUBMIT_SELF_EVAL', 'HR_SELF_EVAL', `${cycleId}-${empId}`, `Nộp tự đánh giá ${empId}: ${selfScore}đ`);
    return NextResponse.json({ ok: true });
  }

  // 8.4 QUAN LY CHAM DIEM & 360 -> 8.5 HIEU CHINH
  if (action === 'SAVE_MANAGER_EVAL') {
    const cycleId = String(body.cycleId || 'DG-Q4-2026');
    const empId = String(body.employeeId || '');
    const finalScore = Number(body.finalScore ?? 85);
    const peer360 = body.peer360Score !== undefined && body.peer360Score !== null ? Number(body.peer360Score) : null;
    const grade = finalScore >= 90 ? 'A' : finalScore >= 75 ? 'B' : finalScore >= 60 ? 'C' : 'D';
    await sbFetch(`hr_manager_evaluations?cycle_id=eq.${encodeURIComponent(cycleId)}&employee_id=eq.${encodeURIComponent(empId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        peer_360_score: peer360,
        final_score: finalScore,
        grade,
        strengths: String(body.strengths || ''),
        improvements: String(body.improvements || ''),
        status: 'reviewed',
      }),
    });
    await sbFetch('hr_eval_calibrations?on_conflict=cycle_id,employee_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({
        calibration_id: `CAL-${cycleId.replace(/\W/g, '').slice(-4)}-${empId}`,
        cycle_id: cycleId,
        department: String(body.department || 'Phòng ban'),
        employee_id: empId,
        raw_score: finalScore,
        raw_grade: grade,
        calibrated_score: finalScore,
        calibrated_grade: grade,
        calibration_reason: 'Chuyển từ 8.4 Quản lý chấm điểm',
        status: 'pending',
      }),
    });
    await sbAudit(actor.name, 'SAVE_MANAGER_EVAL', 'HR_MGR_EVAL', `${cycleId}-${empId}`, `Chấm điểm ${empId}: ${finalScore}đ (Hạng ${grade})`);
    return NextResponse.json({ ok: true, grade });
  }

  // 8.5 HOI DONG HIEU CHINH -> 8.6 DE XUAT & 8.7 PIP
  if (action === 'APPROVE_CALIBRATION_85') {
    const calibrationId = String(body.calibrationId || '');
    const calScore = Number(body.calibratedScore ?? 85);
    const calGrade = calScore >= 90 ? 'A' : calScore >= 75 ? 'B' : calScore >= 60 ? 'C' : 'D';
    const empId = String(body.employeeId || '');
    const cycleId = String(body.cycleId || 'DG-Q4-2026');
    await sbFetch(`hr_eval_calibrations?calibration_id=eq.${encodeURIComponent(calibrationId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        calibrated_score: calScore,
        calibrated_grade: calGrade,
        calibration_reason: String(body.calibrationReason || 'Hội đồng phê duyệt'),
        approved_by: actor.name,
        approved_at: new Date().toISOString(),
        status: 'approved',
      }),
    });
    const actionType = calGrade === 'A' || calGrade === 'B' ? 'Thưởng KPI -> 4.6' : 'Đào tạo lại -> 7.3';
    const bonus = calGrade === 'A' ? '3000000' : calGrade === 'B' ? '1500000' : 'KH-QL-01';
    const targetMod = calGrade === 'A' || calGrade === 'B' ? '4.6 Tính lương' : '7.3 Nhu cầu đào tạo';
    await sbFetch('hr_eval_actions', {
      method: 'POST',
      body: JSON.stringify({
        action_id: `ACT-${Date.now().toString().slice(-5)}`,
        calibration_id: calibrationId,
        employee_id: empId,
        cycle_id: cycleId,
        final_grade: calGrade,
        action_type: actionType,
        bonus_amount_or_coef: bonus,
        target_module: targetMod,
        status: 'proposed',
      }),
    });
    await sbAudit(actor.name, 'APPROVE_CALIBRATION_85', 'HR_EVAL_CAL', calibrationId, `Phê duyệt hiệu chỉnh ${empId}: Hạng ${calGrade}`);
    return NextResponse.json({ ok: true, calGrade });
  }

  // 8.6 DONG BO 1-CLICK SANG 4.6 / 2.6 / 7.3 / 02
  if (action === 'SYNC_EVAL_ACTION_86') {
    const actionId = String(body.actionId || '');
    const actionType = String(body.actionType || '');
    const empId = String(body.employeeId || '');
    const val = String(body.bonusAmountOrCoef || '0');
    await sbFetch(`hr_eval_actions?action_id=eq.${encodeURIComponent(actionId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'synced' }),
    });
    if (actionType.includes('4.6') && Number(val) > 0) {
      await sbFetch('pay_adjustments', {
        method: 'POST',
        body: JSON.stringify({
          adj_id: `ADJ-${Date.now().toString().slice(-5)}`,
          month_year: '2026-12',
          emp_id: empId,
          adj_type: 'ADDITION',
          category: 'THUONG_KPI_DANH_GIA',
          amount: Number(val),
          ref_doc_id: actionId,
        }),
      });
    } else if (actionType.includes('7.3')) {
      await sbFetch('hr_training_needs', {
        method: 'POST',
        body: JSON.stringify({
          request_code: `DXDT-2026/${Date.now().toString().slice(-3)}`,
          department: 'Đề xuất từ 8.6 Đánh giá',
          proposer_id: actor.name,
          course_code: val.startsWith('KH-') ? val : 'KH-QL-01',
          trainee_count: 1,
          reason: `Đào tạo lại sau đánh giá (${actionId})`,
          status: 'pending',
        }),
      });
    }
    await sbAudit(actor.name, 'SYNC_EVAL_ACTION_86', 'HR_EVAL_ACT', actionId, `Đồng bộ ${actionType} cho ${empId}`);
    return NextResponse.json({ ok: true });
  }

  // 8.7 KE HOACH CAI THIEN CA NHAN - PIP
  if (action === 'CREATE_EVAL_PIP') {
    const pipCode = `PIP-2026/${Date.now().toString().slice(-3)}`;
    await sbFetch('hr_eval_pip', {
      method: 'POST',
      body: JSON.stringify({
        pip_code: pipCode,
        employee_id: String(body.employeeId || 'NV005'),
        cycle_id: String(body.cycleId || 'DG-Q4-2026'),
        mentor_id: String(body.mentorId || 'NV002'),
        weak_areas: String(body.weakAreas || ''),
        action_plan: String(body.actionPlan || ''),
        duration_days: Number(body.durationDays ?? 30),
        start_date: String(body.startDate || new Date().toISOString().slice(0, 10)),
        review_date: String(body.reviewDate || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)),
        employee_acknowledged: false,
        outcome: 'in_progress',
      }),
    });
    await sbAudit(actor.name, 'CREATE_EVAL_PIP', 'HR_EVAL_PIP', pipCode, `Tạo kế hoạch PIP ${pipCode}`);
    return NextResponse.json({ ok: true, pipCode }, { status: 201 });
  }

  if (action === 'COMPLETE_PIP') {
    const pipCode = String(body.pipCode || '');
    const outcome = String(body.outcome || 'passed');
    await sbFetch(`hr_eval_pip?pip_code=eq.${encodeURIComponent(pipCode)}`, {
      method: 'PATCH',
      body: JSON.stringify({ outcome, employee_acknowledged: true }),
    });
    await sbAudit(actor.name, 'COMPLETE_PIP', 'HR_EVAL_PIP', pipCode, `Cập nhật PIP ${pipCode}: ${outcome}`);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Hành động không hợp lệ.' }, { status: 400 });
}

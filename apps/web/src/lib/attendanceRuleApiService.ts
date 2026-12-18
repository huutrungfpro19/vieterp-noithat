import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export const USE_MOCK_DATA = false;

export type RuleType = 'late' | 'early' | 'missing_punch';
export type RuleGroup = 'all' | 'office' | 'factory' | 'site';
export type RuleActionType = 'exempt' | 'fine' | 'deduct_day';

export interface AttendanceRuleRecord {
  id: string;
  code: string;
  name: string;
  type: RuleType;
  group: RuleGroup;
  minMins: number;
  maxMins: number;
  actionType: RuleActionType;
  actionVal: number;
  monthlyFreeQuota: number;
  isActive: boolean;
  note: string;
}

export const RULE_TYPE_META: Record<RuleType, { label: string; bg: string; color: string }> = {
  late: { label: 'Đi trễ', bg: '#fef3c7', color: '#92400e' },
  early: { label: 'Về sớm', bg: '#e0f2fe', color: '#075985' },
  missing_punch: { label: 'Quên chấm công', bg: '#ede9fe', color: '#5b21b6' },
};

export const RULE_GROUP_META: Record<RuleGroup, { label: string; graceMins: number; quota: number }> = {
  all: { label: 'Toàn công ty', graceMins: 10, quota: 2 },
  office: { label: 'Văn phòng', graceMins: 15, quota: 3 },
  factory: { label: 'Xưởng sản xuất', graceMins: 10, quota: 2 },
  site: { label: 'Thi công công trình', graceMins: 20, quota: 3 },
};

export const ACTION_TYPE_META: Record<RuleActionType, { label: string; bg: string; color: string }> = {
  exempt: { label: 'Miễn phạt', bg: '#dcfce7', color: '#166534' },
  fine: { label: 'Phạt tiền', bg: '#fef3c7', color: '#92400e' },
  deduct_day: { label: 'Trừ ngày công', bg: '#fee2e2', color: '#b91c1c' },
};

export const MOCK_ATT_RULES: AttendanceRuleRecord[] = [
  { id: 'RL-01', code: 'LT-00-VP', name: 'Miễn trừ dung sai Văn phòng', type: 'late', group: 'office', minMins: 1, maxMins: 15, actionType: 'exempt', actionVal: 0, monthlyFreeQuota: 3, isActive: true, note: 'Khối Văn phòng miễn đi trễ đến 15 phút, tối đa 3 lần/tháng.' },
  { id: 'RL-02', code: 'LT-00-XS', name: 'Miễn trừ dung sai Xưởng sản xuất', type: 'late', group: 'factory', minMins: 1, maxMins: 10, actionType: 'exempt', actionVal: 0, monthlyFreeQuota: 2, isActive: true, note: 'Khối Xưởng miễn đi trễ đến 10 phút, tối đa 2 lần/tháng.' },
  { id: 'RL-03', code: 'LT-01', name: 'Đi trễ Mức 1 (Vượt dung sai – 30p)', type: 'late', group: 'all', minMins: 11, maxMins: 30, actionType: 'fine', actionVal: 50000, monthlyFreeQuota: 0, isActive: true, note: 'Phạt 50.000 đ khi vượt dung sai hoặc vượt quota tháng.' },
  { id: 'RL-04', code: 'LT-02', name: 'Đi trễ Mức 2 (31 – 60 phút)', type: 'late', group: 'all', minMins: 31, maxMins: 60, actionType: 'fine', actionVal: 100000, monthlyFreeQuota: 0, isActive: true, note: 'Phạt hành chính 100.000 đ/lần.' },
  { id: 'RL-05', code: 'LT-03', name: 'Đi trễ Mức 3 (61 – 120 phút)', type: 'late', group: 'all', minMins: 61, maxMins: 120, actionType: 'deduct_day', actionVal: 0.5, monthlyFreeQuota: 0, isActive: true, note: 'Trừ 0.5 công (chống phạt kép: không phạt tiền thêm).' },
  { id: 'RL-06', code: 'LT-04', name: 'Trễ quá 120 phút (Nghỉ không phép)', type: 'late', group: 'all', minMins: 121, maxMins: 480, actionType: 'deduct_day', actionVal: 1.0, monthlyFreeQuota: 0, isActive: true, note: 'Trừ 1.0 công cả ngày.' },
  { id: 'RL-07', code: 'ER-01', name: 'Về sớm Mức 1 (6 – 30 phút)', type: 'early', group: 'all', minMins: 6, maxMins: 30, actionType: 'fine', actionVal: 50000, monthlyFreeQuota: 1, isActive: true, note: 'Miễn 1 lần/tháng; từ lần 2 phạt 50.000 đ.' },
  { id: 'RL-08', code: 'ER-02', name: 'Về sớm Mức 2 (31 – 120 phút)', type: 'early', group: 'all', minMins: 31, maxMins: 120, actionType: 'deduct_day', actionVal: 0.5, monthlyFreeQuota: 0, isActive: true, note: 'Trừ 0.5 công.' },
  { id: 'RL-09', code: 'MP-01', name: 'Quên chấm công thiếu VÀO/RA', type: 'missing_punch', group: 'all', minMins: 0, maxMins: 0, actionType: 'fine', actionVal: 50000, monthlyFreeQuota: 2, isActive: true, note: 'Miễn 2 lần/tháng nếu có đơn xác nhận được duyệt.' },
];

export function simulatePenaltyCalculation(
  group: RuleGroup,
  type: RuleType,
  mins: number,
  monthlyCount: number,
  hasApprovedLeave: boolean,
) {
  const cfg = RULE_GROUP_META[group];
  const grace = type === 'early' ? 5 : cfg.graceMins;
  const quota = cfg.quota;

  if (type === 'missing_punch') {
    if (!hasApprovedLeave) {
      return {
        matchedCode: 'MP-01 (Tạm treo)',
        deductDay: 0.5,
        fineVnd: 0,
        statusLabel: 'Tạm treo 0.5 công',
        statusType: 'danger' as const,
        quotaDiag: `Lần ${monthlyCount}/2 trong tháng — Chưa có đơn xác nhận`,
        tierDiag: 'Thiếu dữ liệu quét VÀO hoặc RA trên máy chấm công',
        payrollDiag: 'Tạm trừ 0.5 công chờ nhân sự bổ sung đơn giải trình',
      };
    }
    if (monthlyCount <= 2) {
      return {
        matchedCode: 'MP-01 (Miễn trừ)',
        deductDay: 0,
        fineVnd: 0,
        statusLabel: 'Miễn phạt (Hợp lệ)',
        statusType: 'success' as const,
        quotaDiag: `Lần ${monthlyCount}/2 trong hạn mức miễn/tháng`,
        tierDiag: 'Đã có đơn xác nhận được Quản đốc / Trưởng phòng duyệt',
        payrollDiag: 'Ghi nhận đủ công, không phạt tiền',
      };
    }
    return {
      matchedCode: 'MP-01',
      deductDay: 0,
      fineVnd: 50000,
      statusLabel: 'Vượt quota quên chấm công',
      statusType: 'warning' as const,
      quotaDiag: `Lần ${monthlyCount} vượt quota 2 lần/tháng`,
      tierDiag: 'Có đơn xác nhận nhưng vượt số lần miễn trừ cho phép',
      payrollDiag: 'Phạt hành chính 50.000 đ vào kỳ lương tháng',
    };
  }

  if (hasApprovedLeave) {
    return {
      matchedCode: 'ĐƠN-PHÉP',
      deductDay: mins > 60 ? 0.5 : 0,
      fineVnd: 0,
      statusLabel: 'Có đơn phép được duyệt',
      statusType: 'success' as const,
      quotaDiag: `Không tính vào quota vi phạm (lần ${monthlyCount})`,
      tierDiag: `Đã có đơn xin phép ${mins} phút được duyệt`,
      payrollDiag: mins > 60 ? 'Trừ quỹ phép / 0.5 công, miễn phạt tiền' : 'Miễn phạt tiền & giữ nguyên công',
    };
  }

  // Trong dung sai
  if (mins <= grace) {
    if (monthlyCount <= quota) {
      return {
        matchedCode: group === 'office' ? 'LT-00-VP' : group === 'factory' ? 'LT-00-XS' : 'LT-00',
        deductDay: 0,
        fineVnd: 0,
        statusLabel: 'Trong dung sai (Miễn phạt)',
        statusType: 'success' as const,
        quotaDiag: `Lần ${monthlyCount}/${quota} trong hạn mức miễn/tháng`,
        tierDiag: `${mins} phút ≤ dung sai chuẩn ${grace} phút (${cfg.label})`,
        payrollDiag: 'Miễn phạt, tính đủ ngày công',
      };
    }
    return {
      matchedCode: type === 'early' ? 'ER-01' : 'LT-01',
      deductDay: 0,
      fineVnd: 50000,
      statusLabel: 'Vượt quota miễn trừ tháng',
      statusType: 'warning' as const,
      quotaDiag: `Lần ${monthlyCount} vượt quota ${quota} lần/tháng`,
      tierDiag: `Dù ${mins}p ≤ dung sai ${grace}p nhưng đã hết lượt miễn`,
      payrollDiag: 'Áp dụng mức phạt tối thiểu 50.000 đ',
    };
  }

  // Ngoài dung sai
  if (mins <= 30) {
    return {
      matchedCode: type === 'early' ? 'ER-01' : 'LT-01',
      deductDay: 0,
      fineVnd: 50000,
      statusLabel: 'Vi phạm Mức 1 (Phạt tiền)',
      statusType: 'warning' as const,
      quotaDiag: `Lần ${monthlyCount} — Vượt dung sai ${grace}p`,
      tierDiag: `Nấc 2: ${mins} phút (trong khoảng ${grace + 1}–30 phút)`,
      payrollDiag: 'Khấu trừ 50.000 đ vi phạm nội quy',
    };
  }

  if (mins <= 60) {
    if (type === 'early') {
      return {
        matchedCode: 'ER-02',
        deductDay: 0.5,
        fineVnd: 0,
        statusLabel: 'Về sớm Mức 2 (Trừ 0.5 công)',
        statusType: 'danger' as const,
        quotaDiag: `Lần ${monthlyCount} — Không có đơn phép`,
        tierDiag: `Về sớm ${mins} phút (31–120 phút)`,
        payrollDiag: 'Trừ 0.5 ngày công (chống phạt kép)',
      };
    }
    return {
      matchedCode: 'LT-02',
      deductDay: 0,
      fineVnd: 100000,
      statusLabel: 'Vi phạm Mức 2 (Phạt tiền)',
      statusType: 'warning' as const,
      quotaDiag: `Lần ${monthlyCount} — Vượt 30 phút`,
      tierDiag: `Nấc 3: ${mins} phút (31–60 phút)`,
      payrollDiag: 'Khấu trừ 100.000 đ vi phạm nội quy',
    };
  }

  if (mins <= 120) {
    return {
      matchedCode: type === 'early' ? 'ER-02' : 'LT-03',
      deductDay: 0.5,
      fineVnd: 0,
      statusLabel: 'Vi phạm Mức 3 (Trừ 0.5 công)',
      statusType: 'danger' as const,
      quotaDiag: `Lần ${monthlyCount} — Vượt 60 phút`,
      tierDiag: `Nấc 4: ${mins} phút (61–120 phút)`,
      payrollDiag: 'Trừ 0.5 ngày công — Miễn phạt tiền (chống phạt kép)',
    };
  }

  return {
    matchedCode: 'LT-04',
    deductDay: 1.0,
    fineVnd: 0,
    statusLabel: 'Trễ > 120 phút (Trừ 1.0 công)',
    statusType: 'danger' as const,
    quotaDiag: `Lần ${monthlyCount} — Nghỉ không phép`,
    tierDiag: `Nấc 5: ${mins} phút (> 120 phút)`,
    payrollDiag: 'Trừ 1.0 ngày công — Miễn phạt tiền (chống phạt kép)',
  };
}

export const AttendanceRuleApiService = {
  list(specData: HrSpecData): AttendanceRuleRecord[] {
    if (USE_MOCK_DATA || !specData.attendanceRules || specData.attendanceRules.length === 0) {
      return MOCK_ATT_RULES;
    }
    return specData.attendanceRules.map((r) => ({
      id: r.rule_id,
      code: r.code,
      name: r.name,
      type: (r.rule_type === 'early' || r.rule_type === 'missing_punch' || r.rule_type === 'late' ? r.rule_type : 'late') as RuleType,
      group: (r.apply_group === 'office' || r.apply_group === 'factory' || r.apply_group === 'site' || r.apply_group === 'all' ? r.apply_group : 'all') as RuleGroup,
      minMins: Number(r.min_mins ?? 0),
      maxMins: Number(r.max_mins ?? 0),
      actionType: (r.action_type === 'exempt' || r.action_type === 'deduct_day' || r.action_type === 'fine' ? r.action_type : 'fine') as RuleActionType,
      actionVal: Number(r.action_val ?? 0),
      monthlyFreeQuota: Number(r.monthly_free_quota ?? 0),
      isActive: Boolean(r.is_active),
      note: r.note || '',
    }));
  },

  async create(payload: Omit<AttendanceRuleRecord, 'id'>, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction(
      { action: 'CREATE_ATT_RULE', ...payload },
      `Đã thêm quy định ${payload.code} (${payload.name}).`,
    );
  },

  async update(ruleId: string, patch: Partial<Omit<AttendanceRuleRecord, 'id'>>, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction(
      { action: 'UPDATE_ATT_RULE', ruleId, ...patch },
      `Đã cập nhật quy định ${ruleId}.`,
    );
  },

  async remove(ruleId: string, code: string, onSuiteAction: SuiteActionFn): Promise<void> {
    await onSuiteAction(
      { action: 'DELETE_ATT_RULE', ruleId },
      `Đã xóa quy định ${code}.`,
    );
  },
};

import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from './orgApiService';

export interface LateEarlyTier {
  fromMin: number;
  toMin: number;
  deductMin: number;
  note?: string;
}

export interface LateEarlyRuleRecord {
  id: string;
  code: string;
  name: string;
  name2: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  description: string;
  orgUnit: string;
  isActive: boolean;
  tiers: LateEarlyTier[];
}

export const DEFAULT_LATE_EARLY_TIERS_2026: LateEarlyTier[] = [
  { fromMin: 1, toMin: 5, deductMin: 0, note: '' },
  { fromMin: 6, toMin: 15, deductMin: 15, note: '' },
  { fromMin: 16, toMin: 30, deductMin: 30, note: '' },
  { fromMin: 31, toMin: 45, deductMin: 45, note: '' },
  { fromMin: 46, toMin: 60, deductMin: 60, note: '' },
  { fromMin: 61, toMin: 75, deductMin: 75, note: '' },
  { fromMin: 76, toMin: 90, deductMin: 90, note: '' },
  { fromMin: 91, toMin: 105, deductMin: 105, note: '' },
  { fromMin: 106, toMin: 120, deductMin: 120, note: '' },
  { fromMin: 121, toMin: 135, deductMin: 135, note: '' },
  { fromMin: 136, toMin: 150, deductMin: 150, note: '' },
  { fromMin: 151, toMin: 165, deductMin: 165, note: '' },
  { fromMin: 166, toMin: 180, deductMin: 180, note: '' },
  { fromMin: 181, toMin: 195, deductMin: 195, note: '' },
];

export const DEFAULT_LATE_EARLY_RULE_2026: LateEarlyRuleRecord = {
  id: 'LER-2026',
  code: '2026',
  name: 'Quy định đi trễ về sớm',
  name2: '',
  effectiveFrom: '2026-01-01',
  effectiveTo: '2026-12-31',
  description: 'Quy định đi trễ về sớm áp dụng cho năm 2026',
  orgUnit: 'A01: CÔNG TY TNHH SĨ TẤN',
  isActive: true,
  tiers: DEFAULT_LATE_EARLY_TIERS_2026,
};

export function resolveLateEarlyRuleForDate(
  dateStr: string,
  rules: LateEarlyRuleRecord[],
): LateEarlyRuleRecord {
  const active = rules.filter((r) => r.isActive !== false);
  const matched = active.find(
    (r) =>
      (!r.effectiveFrom || dateStr >= r.effectiveFrom) &&
      (!r.effectiveTo || dateStr <= r.effectiveTo),
  );
  if (matched) return matched;
  if (active.length > 0) return active[0];
  if (rules.length > 0) return rules[0];
  return DEFAULT_LATE_EARLY_RULE_2026;
}

export function calculateDeductByTiers(
  minutes: number,
  rule?: LateEarlyRuleRecord | null,
): number {
  const mins = Math.max(0, Math.round(minutes));
  if (mins <= 0) return 0;

  const tiers = rule?.tiers?.length ? rule.tiers : DEFAULT_LATE_EARLY_TIERS_2026;
  const sorted = [...tiers].sort((a, b) => a.fromMin - b.fromMin);

  const matched = sorted.find((t) => mins >= t.fromMin && mins <= t.toMin);
  if (matched) return Math.max(0, Number(matched.deductMin || 0));

  const first = sorted[0];
  if (first && mins < first.fromMin) return 0;

  // If minutes exceed the last configured tier, continue 15-minute block rounding
  return Math.ceil(mins / 15) * 15;
}

export class LateEarlyRuleApiService {
  static list(specData?: HrSpecData | null): LateEarlyRuleRecord[] {
    const raw = (specData as unknown as { lateEarlyRules?: Array<Record<string, unknown>> })
      ?.lateEarlyRules;
    if (!raw || !raw.length) return [DEFAULT_LATE_EARLY_RULE_2026];
    return raw.map((r, idx) => ({
      id: String(r.rule_id || `LER-${idx + 1}`),
      code: String(r.code || '2026'),
      name: String(r.name || 'Quy định đi trễ về sớm'),
      name2: String(r.name_2 || ''),
      effectiveFrom: r.effective_from ? String(r.effective_from).slice(0, 10) : '2026-01-01',
      effectiveTo: r.effective_to ? String(r.effective_to).slice(0, 10) : null,
      description: String(r.description || ''),
      orgUnit: String(r.org_unit || ''),
      isActive: r.is_active !== false,
      tiers: Array.isArray(r.tiers)
        ? (r.tiers as Array<Record<string, unknown>>).map((t) => ({
            fromMin: Number(t.fromMin ?? t.from_min ?? 0),
            toMin: Number(t.toMin ?? t.to_min ?? 0),
            deductMin: Number(t.deductMin ?? t.deduct_min ?? 0),
            note: String(t.note || ''),
          }))
        : [...DEFAULT_LATE_EARLY_TIERS_2026],
    }));
  }

  static async create(
    payload: Omit<LateEarlyRuleRecord, 'id'>,
    onSuiteAction?: SuiteActionFn,
  ): Promise<LateEarlyRuleRecord> {
    const created: LateEarlyRuleRecord = {
      ...payload,
      id: `LER-${payload.code || Date.now().toString().slice(-6)}`,
    };
    if (onSuiteAction) {
      await onSuiteAction(
        { action: 'CREATE_LATE_EARLY_RULE', ruleId: created.id, ...payload },
        `Đã tạo quy tắc đi trễ về sớm ${payload.code}`,
      );
    }
    return created;
  }

  static async update(
    id: string,
    payload: Partial<LateEarlyRuleRecord>,
    onSuiteAction?: SuiteActionFn,
  ): Promise<void> {
    if (onSuiteAction) {
      await onSuiteAction(
        { action: 'UPDATE_LATE_EARLY_RULE', ruleId: id, ...payload },
        `Đã cập nhật quy tắc đi trễ về sớm ${payload.code || id}`,
      );
    }
  }

  static async destroy(id: string, onSuiteAction?: SuiteActionFn): Promise<void> {
    if (onSuiteAction) {
      await onSuiteAction(
        { action: 'DELETE_LATE_EARLY_RULE', ruleId: id },
        `Đã xóa quy tắc đi trễ về sớm ${id}`,
      );
    }
  }
}

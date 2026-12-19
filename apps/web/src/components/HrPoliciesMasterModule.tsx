'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  UserCheck,
  Target,
  Award,
  Scale,
  Search,
  X,
  Copy,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Edit3,
  Trash2,
  Sliders,
} from 'lucide-react';
import type { HrSpecData, HrSubKey } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  HrPolicyApiService,
  PolicyTabKey,
  RecruitmentConditionRecord,
  EvaluationCriteriaRecord,
  EvaluationScaleRecord,
  RewardPenaltyRuleRecord,
  MOCK_RECRUITMENT_CONDITIONS,
  MOCK_EVALUATION_CRITERIA,
  MOCK_EVALUATION_SCALES,
  MOCK_REWARD_PENALTY_RULES,
  USE_MOCK_DATA,
} from '@/lib/hrPolicyApiService';

interface Props {
  activeSub: HrSubKey;
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

function subToTab(sub: HrSubKey): PolicyTabKey {
  if (sub === '06_tieu_chi_dg') return 'criteria';
  if (sub === '06_tham_so_dg') return 'scales';
  if (sub === '06_thuong_phat') return 'reward_penalty';
  return 'recruitment';
}

const TAB_META: Record<
  PolicyTabKey,
  {
    title: string;
    subtitle: string;
    shortLabel: string;
    addLabel: string;
    color: string;
    bg: string;
  }
> = {
  recruitment: {
    title: '6.15 Danh mục Điều kiện tuyển dụng',
    subtitle: 'Tiêu chuẩn tuyển dụng bắt buộc & ưu tiên theo từng khối phòng ban',
    shortLabel: 'Điều kiện tuyển dụng',
    addLabel: 'Thêm điều kiện',
    color: '#2563EB',
    bg: '#EFF6FF',
  },
  criteria: {
    title: '6.16 Danh mục Tiêu chí đánh giá',
    subtitle: 'Bộ tiêu chí & tỷ trọng % chấm điểm KPI hàng tháng',
    shortLabel: 'Tiêu chí đánh giá',
    addLabel: 'Thêm tiêu chí',
    color: '#059669',
    bg: '#ECFDF5',
  },
  scales: {
    title: '6.17 Danh mục Tham số đánh giá',
    subtitle: 'Thang điểm xếp loại S–D, hệ số thưởng KPI & giả lập chấm điểm',
    shortLabel: 'Tham số đánh giá',
    addLabel: 'Thêm xếp loại',
    color: '#7C3AED',
    bg: '#F5F3FF',
  },
  reward_penalty: {
    title: '6.18 Quy định Thưởng phạt',
    subtitle: 'Quy chế khen thưởng chuyên cần, sáng kiến & xử lý vi phạm kỷ luật',
    shortLabel: 'Quy định thưởng phạt',
    addLabel: 'Thêm quy định',
    color: '#D97706',
    bg: '#FFFBEB',
  },
};

export default function HrPoliciesMasterModule({ activeSub, specData, onSuiteAction }: Props) {
  const api = useMemo(() => new HrPolicyApiService({ specData, suiteAction: onSuiteAction }), [specData, onSuiteAction]);

  const [activeTab, setActiveTab] = useState<PolicyTabKey>(() => subToTab(activeSub));
  useEffect(() => {
    setActiveTab(subToTab(activeSub));
    setSelectedRow(null);
  }, [activeSub]);

  const [conditions, setConditions] = useState<RecruitmentConditionRecord[]>(() =>
    !USE_MOCK_DATA && (specData?.recruitmentConditions?.length || 0) > 0
      ? specData.recruitmentConditions!.map((r) => ({
          id: r.rc_id,
          code: r.code,
          name: r.name,
          group: r.grp || 'Tất cả bộ phận',
          deptId: r.dept_id || '',
          positionId: r.position_id || '',
          qualId: r.qual_id || '',
          level: (r.level as RecruitmentConditionRecord['level']) || 'Bắt buộc',
          value: r.val || '',
          note: r.note || '',
        }))
      : [...MOCK_RECRUITMENT_CONDITIONS],
  );

  const [criteria, setCriteria] = useState<EvaluationCriteriaRecord[]>(() =>
    !USE_MOCK_DATA && (specData?.evaluationCriteria?.length || 0) > 0
      ? specData.evaluationCriteria!.map((r) => ({
          id: r.ec_id,
          code: r.code,
          name: r.name,
          group: (r.grp as EvaluationCriteriaRecord['group']) || 'Kết quả công việc',
          weight: Number(r.weight ?? 10),
          value: r.val || `${Number(r.weight ?? 10)}% trọng số`,
          note: r.note || '',
        }))
      : [...MOCK_EVALUATION_CRITERIA],
  );

  const [scales, setScales] = useState<EvaluationScaleRecord[]>(() =>
    !USE_MOCK_DATA && (specData?.evaluationScales?.length || 0) > 0
      ? specData.evaluationScales!.map((r) => ({
          id: r.es_id,
          code: r.code,
          name: r.name,
          minScore: Number(r.min_score ?? 0),
          maxScore: Number(r.max_score ?? 100),
          kpiFactor: Number(r.kpi_factor ?? 1.0),
          value: r.val || '',
          note: r.note || '',
        }))
      : [...MOCK_EVALUATION_SCALES],
  );

  const [rules, setRules] = useState<RewardPenaltyRuleRecord[]>(() =>
    !USE_MOCK_DATA && (specData?.rewardPenaltyRules?.length || 0) > 0
      ? specData.rewardPenaltyRules!.map((r) => ({
          id: r.rp_id,
          code: r.code,
          name: r.name,
          type: (r.rule_type as 'reward' | 'penalty') || 'reward',
          group: (r.grp as RewardPenaltyRuleRecord['group']) || 'Chuyên cần',
          value: r.val || '',
          note: r.note || '',
        }))
      : [...MOCK_REWARD_PENALTY_RULES],
  );

  useEffect(() => {
    let mounted = true;
    api.listAll().then((data) => {
      if (!mounted) return;
      setConditions(data.recruitment);
      setCriteria(data.criteria);
      setScales(data.scales);
      setRules(data.rewardPenalty);
    });
    return () => {
      mounted = false;
    };
  }, [api]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRow, setSelectedRow] = useState<{
    tab: PolicyTabKey;
    item: RecruitmentConditionRecord | EvaluationCriteriaRecord | EvaluationScaleRecord | RewardPenaltyRuleRecord;
  } | null>(null);

  // Simulator scores for Tab 3 (default 85 for each criteria)
  const [simScores, setSimScores] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    MOCK_EVALUATION_CRITERIA.forEach((c, idx) => {
      init[c.code] = [88, 84, 90, 85, 80, 86][idx] ?? 80;
    });
    return init;
  });

  // Add/Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fCode, setFCode] = useState('');
  const [fName, setFName] = useState('');
  const [fGroup, setFGroup] = useState('');
  const [fDeptId, setFDeptId] = useState('');
  const [fPositionId, setFPositionId] = useState('');
  const [fQualId, setFQualId] = useState('');
  const [fLevel, setFLevel] = useState<'Bắt buộc' | 'Ưu tiên'>('Bắt buộc');
  const [fWeight, setFWeight] = useState<number>(10);
  const [fMinScore, setFMinScore] = useState<number>(65);
  const [fMaxScore, setFMaxScore] = useState<number>(79);
  const [fKpiFactor, setFKpiFactor] = useState<number>(1.0);
  const [fRuleType, setFRuleType] = useState<'reward' | 'penalty'>('reward');
  const [fValue, setFValue] = useState('');
  const [fNote, setFNote] = useState('');
  const [saving, setSaving] = useState(false);

  const buildRecruitmentScopeLabel = (deptId?: string, positionId?: string, qualId?: string, fallback?: string) => {
    const parts: string[] = [];
    if (deptId) {
      const d = (specData?.departments || []).find((x) => x.dept_id === deptId);
      parts.push(d?.dept_name || deptId);
    }
    if (positionId) {
      const p = (specData?.positions || []).find((x) => x.position_id === positionId);
      parts.push(p?.position_name || positionId);
    }
    if (qualId) {
      const qObj = (specData?.qualifications || []).find((x) => x.qual_id === qualId);
      parts.push(qObj?.name || qualId);
    }
    return parts.length > 0 ? parts.join(' • ') : fallback || 'Tất cả bộ phận';
  };

  const [deleteTarget, setDeleteTarget] = useState<{ tab: PolicyTabKey; id: string; code: string; name: string } | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  // Filtered lists
  const q = searchTerm.trim().toLowerCase();
  const filteredConditions = useMemo(
    () =>
      conditions.filter(
        (c) =>
          !q ||
          c.code.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.group.toLowerCase().includes(q) ||
          c.note.toLowerCase().includes(q),
      ),
    [conditions, q],
  );
  const filteredCriteria = useMemo(
    () =>
      criteria.filter(
        (c) =>
          !q ||
          c.code.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.group.toLowerCase().includes(q) ||
          c.note.toLowerCase().includes(q),
      ),
    [criteria, q],
  );
  const filteredScales = useMemo(
    () =>
      scales.filter(
        (s) =>
          !q ||
          s.code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.value.toLowerCase().includes(q) ||
          s.note.toLowerCase().includes(q),
      ),
    [scales, q],
  );
  const filteredRules = useMemo(
    () =>
      rules.filter(
        (r) =>
          !q ||
          r.code.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q) ||
          r.group.toLowerCase().includes(q) ||
          r.note.toLowerCase().includes(q),
      ),
    [rules, q],
  );

  // KPI calculations
  const totalWeight = useMemo(() => criteria.reduce((s, c) => s + Number(c.weight || 0), 0), [criteria]);
  const workResultWeight = useMemo(
    () => criteria.filter((c) => c.group === 'Kết quả công việc').reduce((s, c) => s + Number(c.weight || 0), 0),
    [criteria],
  );
  const otherWeight = Math.max(0, totalWeight - workResultWeight);

  // Tab 3 Simulator Result
  const simResult = useMemo(() => {
    const denominator = totalWeight > 0 ? totalWeight : 100;
    const weightedSum = criteria.reduce((sum, c) => {
      const score = simScores[c.code] ?? 80;
      return sum + (score * Number(c.weight || 0)) / denominator;
    }, 0);
    const totalScore = Math.round(weightedSum * 10) / 10;
    const matchedScale =
      scales.find((s) => totalScore >= s.minScore && totalScore <= s.maxScore) ||
      scales[scales.length - 1] ||
      MOCK_EVALUATION_SCALES[2];
    return { totalScore, matchedScale };
  }, [criteria, scales, simScores, totalWeight]);

  const handleCopyJson = async () => {
    try {
      const payload = {
        recruitment_conditions: conditions,
        evaluation_criteria: criteria,
        evaluation_scales: scales,
        reward_penalty_rules: rules,
      };
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      showToast('Đã copy JSON toàn bộ 4 bảng danh mục HR & Vận hành');
    } catch {
      showToast('Không thể truy cập clipboard', 'error');
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setFCode('');
    setFName('');
    setFValue('');
    setFNote('');
    if (activeTab === 'recruitment') {
      setFDeptId('');
      setFPositionId('');
      setFQualId('');
      setFGroup('Tất cả bộ phận');
      setFLevel('Bắt buộc');
    } else if (activeTab === 'criteria') {
      setFGroup('Kết quả công việc');
      setFWeight(10);
    } else if (activeTab === 'scales') {
      setFMinScore(65);
      setFMaxScore(79);
      setFKpiFactor(1.0);
    } else {
      setFRuleType('reward');
      setFGroup('Chuyên cần');
    }
    setModalOpen(true);
  };

  const openEditModal = (
    tab: PolicyTabKey,
    item: RecruitmentConditionRecord | EvaluationCriteriaRecord | EvaluationScaleRecord | RewardPenaltyRuleRecord,
  ) => {
    setActiveTab(tab);
    setEditingId(item.id);
    setFCode(item.code);
    setFName(item.name);
    setFValue(item.value);
    setFNote(item.note);

    if (tab === 'recruitment') {
      const c = item as RecruitmentConditionRecord;
      setFDeptId(c.deptId || '');
      setFPositionId(c.positionId || '');
      setFQualId(c.qualId || '');
      setFGroup(c.group);
      setFLevel(c.level);
    } else if (tab === 'criteria') {
      const c = item as EvaluationCriteriaRecord;
      setFGroup(c.group);
      setFWeight(c.weight);
    } else if (tab === 'scales') {
      const s = item as EvaluationScaleRecord;
      setFMinScore(s.minScore);
      setFMaxScore(s.maxScore);
      setFKpiFactor(s.kpiFactor);
    } else {
      const r = item as RewardPenaltyRuleRecord;
      setFRuleType(r.type);
      setFGroup(r.group);
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = fCode.trim().toUpperCase();
    const name = fName.trim();
    if (!code || !name) {
      showToast('Vui lòng nhập đầy đủ Mã và Tên mục', 'error');
      return;
    }

    setSaving(true);
    try {
      if (activeTab === 'recruitment') {
        const scopeLabel = buildRecruitmentScopeLabel(fDeptId, fPositionId, fQualId, 'Tất cả bộ phận');
        const payload: Omit<RecruitmentConditionRecord, 'id'> = {
          code,
          name,
          group: scopeLabel,
          deptId: fDeptId,
          positionId: fPositionId,
          qualId: fQualId,
          level: fLevel,
          value: fValue.trim() || 'Theo quy chuẩn',
          note: fNote.trim(),
        };
        if (editingId) {
          await api.updateCondition(editingId, payload);
          setConditions((prev) => prev.map((it) => (it.id === editingId ? { ...it, ...payload } : it)));
        } else {
          await api.createCondition(payload);
          setConditions((prev) => [...prev, { id: `RC-${Date.now().toString().slice(-3)}`, ...payload }]);
        }
      } else if (activeTab === 'criteria') {
        const weight = Math.max(0, Math.min(100, Number(fWeight) || 0));
        const payload: Omit<EvaluationCriteriaRecord, 'id'> = {
          code,
          name,
          group: (fGroup as EvaluationCriteriaRecord['group']) || 'Kết quả công việc',
          weight,
          value: fValue.trim() || `${weight}% trọng số`,
          note: fNote.trim(),
        };
        if (editingId) {
          await api.updateCriteria(editingId, payload);
          setCriteria((prev) => prev.map((it) => (it.id === editingId ? { ...it, ...payload } : it)));
        } else {
          await api.createCriteria(payload);
          setCriteria((prev) => [...prev, { id: `EC-${Date.now().toString().slice(-3)}`, ...payload }]);
        }
      } else if (activeTab === 'scales') {
        const payload: Omit<EvaluationScaleRecord, 'id'> = {
          code,
          name,
          minScore: Number(fMinScore) || 0,
          maxScore: Number(fMaxScore) || 100,
          kpiFactor: Number(fKpiFactor) || 0,
          value: fValue.trim() || `${fMinScore}–${fMaxScore}đ • Hệ số ${fKpiFactor}x`,
          note: fNote.trim(),
        };
        if (editingId) {
          await api.updateScale(editingId, payload);
          setScales((prev) => prev.map((it) => (it.id === editingId ? { ...it, ...payload } : it)));
        } else {
          await api.createScale(payload);
          setScales((prev) => [...prev, { id: `ES-${Date.now().toString().slice(-3)}`, ...payload }]);
        }
      } else {
        const payload: Omit<RewardPenaltyRuleRecord, 'id'> = {
          code,
          name,
          type: fRuleType,
          group: (fGroup as RewardPenaltyRuleRecord['group']) || 'Chuyên cần',
          value: fValue.trim() || 'Theo quy định',
          note: fNote.trim(),
        };
        if (editingId) {
          await api.updateRule(editingId, payload);
          setRules((prev) => prev.map((it) => (it.id === editingId ? { ...it, ...payload } : it)));
        } else {
          await api.createRule(payload);
          setRules((prev) => [...prev, { id: `RP-${Date.now().toString().slice(-3)}`, ...payload }]);
        }
      }
      showToast(editingId ? `Đã cập nhật ${code}` : `Đã thêm mới ${code}`);
      setSelectedRow(null);
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu dữ liệu', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      if (deleteTarget.tab === 'recruitment') {
        await api.removeCondition(deleteTarget.id, deleteTarget.code);
        setConditions((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      } else if (deleteTarget.tab === 'criteria') {
        await api.removeCriteria(deleteTarget.id, deleteTarget.code);
        setCriteria((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      } else if (deleteTarget.tab === 'scales') {
        await api.removeScale(deleteTarget.id, deleteTarget.code);
        setScales((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      } else {
        await api.removeRule(deleteTarget.id, deleteTarget.code);
        setRules((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      }
      showToast(`Đã xóa ${deleteTarget.code}`);
      setSelectedRow(null);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa mục này', 'error');
    } finally {
      setSaving(false);
    }
  };

  const meta = TAB_META[activeTab];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, position: 'relative' }}>
      {/* Toast */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 22,
            right: 22,
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 10,
            background: toast.type === 'error' ? '#991B1B' : '#065F46',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 500,
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.2)',
          }}
        >
          {toast.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 12,
          padding: '10px 14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: meta.bg,
              color: meta.color,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {activeTab === 'recruitment' && <UserCheck size={17} />}
            {activeTab === 'criteria' && <Target size={17} />}
            {activeTab === 'scales' && <Award size={17} />}
            {activeTab === 'reward_penalty' && <Scale size={17} />}
          </div>
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0F172A', lineHeight: 1.25 }}>{meta.title}</div>
            <div style={{ fontSize: 12, color: '#64748B', marginTop: 1 }}>{meta.subtitle}</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <div style={{ position: 'relative', width: 190, minWidth: 150 }}>
            <Search
              size={13}
              style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm mã, tên, nhóm..."
              className="input"
              style={{ height: 30, paddingLeft: 27, paddingRight: searchTerm ? 24 : 8, fontSize: 12, borderRadius: 7 }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                style={{
                  position: 'absolute',
                  right: 6,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  padding: 2,
                  display: 'flex',
                }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopyJson}
            style={{
              height: 30,
              padding: '0 10px',
              borderRadius: 7,
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              color: '#334155',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Copy size={13} />
            <span>Copy JSON</span>
          </button>

          <button
            type="button"
            onClick={openAddModal}
            style={{
              height: 30,
              padding: '0 12px',
              borderRadius: 7,
              border: 'none',
              background: meta.color,
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Plus size={14} />
            <span>{meta.addLabel}</span>
          </button>
        </div>
      </div>

      {/* Dynamic KPI Strip per Tab */}
      {activeTab === 'recruitment' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Tổng điều kiện</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>{conditions.length} tiêu chuẩn</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
              Bắt buộc: {conditions.filter((c) => c.level === 'Bắt buộc').length} • Ưu tiên:{' '}
              {conditions.filter((c) => c.level === 'Ưu tiên').length}
            </div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Khối Xưởng sản xuất</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#2563EB', marginTop: 4 }}>Test tay nghề</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>CNC / Cưa bàn trượt & Sơn PU trực tiếp</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Khối Công trình</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#D97706', marginTop: 4 }}>Thẻ ATLĐ Nhóm 3</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>Bắt buộc khi lắp đặt cao tầng & điện</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Đồng bộ hồ sơ</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#059669', marginTop: 4 }}>7 ngày đầu</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>CCCD, Sơ yếu lý lịch & Cam kết bảo mật</div>
          </div>
        </div>
      )}

      {activeTab === 'criteria' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Tổng tiêu chí</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>{criteria.length} tiêu chí</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>Đánh giá KPI định kỳ hàng tháng</div>
          </div>
          <div
            style={{
              background: totalWeight !== 100 ? '#FEF2F2' : '#FFFFFF',
              border: `1px solid ${totalWeight !== 100 ? '#FECACA' : '#E2E8F0'}`,
              borderRadius: 12,
              padding: '12px 14px',
            }}
          >
            <div style={{ fontSize: 12, color: totalWeight !== 100 ? '#B91C1C' : '#64748B' }}>Tổng trọng số hiện tại</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: totalWeight !== 100 ? '#DC2626' : '#059669', marginTop: 4 }}>
              {totalWeight}%
            </div>
            <div style={{ fontSize: 11.5, color: totalWeight !== 100 ? '#B91C1C' : '#64748B', marginTop: 2 }}>
              {totalWeight === 100 ? 'Đạt chuẩn 100%' : 'Cảnh báo: Tổng trọng số phải bằng 100%!'}
            </div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Nhóm Kết quả công việc</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#2563EB', marginTop: 4 }}>{workResultWeight}%</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>Tiến độ, Chất lượng & Hao hụt VT</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Kỷ luật / ATLĐ / Phối hợp</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#7C3AED', marginTop: 4 }}>{otherWeight}%</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>Giờ giấc, 5S, Học hỏi & Phối hợp</div>
          </div>
        </div>
      )}

      {activeTab === 'scales' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Thang xếp loại</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>{scales.length} mức (S–D)</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>Quy đổi từ tổng điểm KPI 0–100đ</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Mức thưởng tối đa</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#7C3AED', marginTop: 4 }}>1.3x</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>Áp dụng cho HẠNG S (90–100 điểm)</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Ngưỡng đạt chuẩn</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#059669', marginTop: 4 }}>&gt;= 65đ</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>Từ HẠNG B trở lên hưởng 100%+ KPI</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Ngưỡng cảnh báo</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#DC2626', marginTop: 4 }}>&lt; 50đ</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>HẠNG D: Hệ số 0.0x & lập biên bản</div>
          </div>
        </div>
      )}

      {activeTab === 'reward_penalty' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Tổng quy định</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>{rules.length} quy định</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
              Khen thưởng: {rules.filter((r) => r.type === 'reward').length} • Kỷ luật:{' '}
              {rules.filter((r) => r.type === 'penalty').length}
            </div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Thưởng chuyên cần</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#059669', marginTop: 4 }}>+500.000 đ</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>Đủ công tháng & không có ngày KP</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Thưởng tiến độ / sáng kiến</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#2563EB', marginTop: 4 }}>Đến 2.0 triệu</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>Tiết kiệm vật tư & hoàn thành 0 lỗi</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#64748B' }}>Trần khấu trừ vật tư</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: '#DC2626', marginTop: 4 }}>&lt;= 30% lương</div>
            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>Tuân thủ giới hạn Luật Lao động</div>
          </div>
        </div>
      )}

      {/* Table Section */}
      <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569' }}>
                <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Mã & Nội dung</th>
                <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>
                  {activeTab === 'scales'
                    ? 'Khoảng điểm'
                    : activeTab === 'recruitment'
                      ? 'Phạm vi áp dụng (Bộ phận • Chức vụ • Chuyên môn)'
                      : 'Phân nhóm'}
                </th>
                <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>
                  {activeTab === 'recruitment'
                    ? 'Mức độ'
                    : activeTab === 'criteria'
                      ? 'Trọng số (%)'
                      : activeTab === 'scales'
                        ? 'Hệ số KPI'
                        : 'Loại'}
                </th>
                <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Chuẩn áp dụng</th>
                <th style={{ textAlign: 'right', padding: '9px 12px', fontWeight: 600 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {activeTab === 'recruitment' &&
                filteredConditions.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedRow({ tab: 'recruitment', item: c })}
                    style={{ borderBottom: '1px solid #F1F5F9', cursor: 'pointer' }}
                  >
                    <td style={{ padding: '9px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontFamily: 'monospace', fontSize: 11.5, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: '#EFF6FF', color: '#1D4ED8' }}>
                          {c.code}
                        </span>
                        <div>
                          <div style={{ fontWeight: 600, color: '#0F172A' }}>{c.name}</div>
                          <div style={{ fontSize: 11.5, color: '#64748B' }}>{c.note}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '9px 12px', color: '#334155', fontWeight: 500 }}>
                      {buildRecruitmentScopeLabel(c.deptId, c.positionId, c.qualId, c.group)}
                    </td>
                    <td style={{ padding: '9px 12px' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          fontSize: 11.5,
                          fontWeight: 600,
                          background: c.level === 'Bắt buộc' ? '#FEF2F2' : '#FFFBEB',
                          color: c.level === 'Bắt buộc' ? '#B91C1C' : '#B45309',
                        }}
                      >
                        {c.level}
                      </span>
                    </td>
                    <td style={{ padding: '9px 12px', fontWeight: 600, color: '#0F172A' }}>{c.value}</td>
                    <td style={{ padding: '9px 12px', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal('recruitment', c);
                        }}
                        style={{ height: 26, padding: '0 9px', borderRadius: 6, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 11.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <Edit3 size={12} /> Sửa
                      </button>
                    </td>
                  </tr>
                ))}

              {activeTab === 'criteria' &&
                filteredCriteria.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedRow({ tab: 'criteria', item: c })}
                    style={{ borderBottom: '1px solid #F1F5F9', cursor: 'pointer' }}
                  >
                    <td style={{ padding: '9px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontFamily: 'monospace', fontSize: 11.5, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: '#ECFDF5', color: '#047857' }}>
                          {c.code}
                        </span>
                        <div>
                          <div style={{ fontWeight: 600, color: '#0F172A' }}>{c.name}</div>
                          <div style={{ fontSize: 11.5, color: '#64748B' }}>{c.note}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '9px 12px', color: '#334155', fontWeight: 500 }}>{c.group}</td>
                    <td style={{ padding: '9px 12px', minWidth: 160 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ flex: 1, height: 7, background: '#E2E8F0', borderRadius: 999, overflow: 'hidden' }}>
                          <div style={{ width: `${Math.min(100, c.weight * 2)}%`, height: '100%', background: '#059669', borderRadius: 999 }} />
                        </div>
                        <span style={{ fontWeight: 700, color: '#059669', width: 34 }}>{c.weight}%</span>
                      </div>
                    </td>
                    <td style={{ padding: '9px 12px', fontWeight: 600, color: '#0F172A' }}>{c.value}</td>
                    <td style={{ padding: '9px 12px', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal('criteria', c);
                        }}
                        style={{ height: 26, padding: '0 9px', borderRadius: 6, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 11.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <Edit3 size={12} /> Sửa
                      </button>
                    </td>
                  </tr>
                ))}

              {activeTab === 'scales' &&
                filteredScales.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => setSelectedRow({ tab: 'scales', item: s })}
                    style={{ borderBottom: '1px solid #F1F5F9', cursor: 'pointer' }}
                  >
                    <td style={{ padding: '9px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontFamily: 'monospace', fontSize: 11.5, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: '#F5F3FF', color: '#6D28D9' }}>
                          {s.code}
                        </span>
                        <div>
                          <div style={{ fontWeight: 600, color: '#0F172A' }}>{s.name}</div>
                          <div style={{ fontSize: 11.5, color: '#64748B' }}>{s.note}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '9px 12px', fontWeight: 600, color: '#334155' }}>
                      {s.minScore} – {s.maxScore} điểm
                    </td>
                    <td style={{ padding: '9px 12px' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11.5, fontWeight: 700, background: s.kpiFactor >= 1 ? '#ECFDF5' : '#FEF2F2', color: s.kpiFactor >= 1 ? '#047857' : '#B91C1C' }}>
                        {s.kpiFactor.toFixed(1)}x
                      </span>
                    </td>
                    <td style={{ padding: '9px 12px', fontWeight: 600, color: '#0F172A' }}>{s.value}</td>
                    <td style={{ padding: '9px 12px', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal('scales', s);
                        }}
                        style={{ height: 26, padding: '0 9px', borderRadius: 6, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 11.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <Edit3 size={12} /> Sửa
                      </button>
                    </td>
                  </tr>
                ))}

              {activeTab === 'reward_penalty' &&
                filteredRules.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedRow({ tab: 'reward_penalty', item: r })}
                    style={{ borderBottom: '1px solid #F1F5F9', cursor: 'pointer' }}
                  >
                    <td style={{ padding: '9px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontSize: 11.5,
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: 6,
                            background: r.type === 'reward' ? '#ECFDF5' : '#FEF2F2',
                            color: r.type === 'reward' ? '#047857' : '#B91C1C',
                          }}
                        >
                          {r.code}
                        </span>
                        <div>
                          <div style={{ fontWeight: 600, color: '#0F172A' }}>{r.name}</div>
                          <div style={{ fontSize: 11.5, color: '#64748B' }}>{r.note}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '9px 12px', color: '#334155', fontWeight: 500 }}>{r.group}</td>
                    <td style={{ padding: '9px 12px' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          fontSize: 11.5,
                          fontWeight: 600,
                          background: r.type === 'reward' ? '#ECFDF5' : '#FEF2F2',
                          color: r.type === 'reward' ? '#047857' : '#B91C1C',
                        }}
                      >
                        {r.type === 'reward' ? 'Khen thưởng' : 'Kỷ luật / Phạt'}
                      </span>
                    </td>
                    <td style={{ padding: '9px 12px', fontWeight: 700, color: r.type === 'reward' ? '#059669' : '#B91C1C' }}>{r.value}</td>
                    <td style={{ padding: '9px 12px', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal('reward_penalty', r);
                        }}
                        style={{ height: 26, padding: '0 9px', borderRadius: 6, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 11.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <Edit3 size={12} /> Sửa
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tab 3 Interactive KPI Score Simulator */}
      {activeTab === 'scales' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13.5, fontWeight: 700, color: '#0F172A' }}>
              <Sliders size={16} color="#7C3AED" />
              <span>Bộ giả lập chấm điểm theo tiêu chí (TC-01..TC-06)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ padding: '5px 12px', borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: 12.5 }}>
                Tổng điểm: <strong style={{ color: '#0F172A' }}>{simResult.totalScore} đ</strong>
              </div>
              <div style={{ padding: '5px 12px', borderRadius: 8, background: '#F5F3FF', border: '1px solid #DDD6FE', fontSize: 12.5, color: '#6D28D9', fontWeight: 700 }}>
                {simResult.matchedScale.code} • Hệ số {simResult.matchedScale.kpiFactor.toFixed(1)}x
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            {criteria.map((c) => {
              const score = simScores[c.code] ?? 80;
              return (
                <div key={c.id} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: '9px 11px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, color: '#0F172A', marginBottom: 5 }}>
                    <span>
                      {c.code} ({c.weight}%): {c.name}
                    </span>
                    <span style={{ color: '#7C3AED' }}>{score}đ</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={score}
                    onChange={(e) => setSimScores((prev) => ({ ...prev, [c.code]: Number(e.target.value) }))}
                    style={{ width: '100%', accentColor: '#7C3AED' }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Right Detail Drawer */}
      {selectedRow && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 900, background: 'rgba(15,23,42,0.35)', display: 'flex', justifyContent: 'flex-end' }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedRow(null); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 410, height: '100%', background: '#FFFFFF', display: 'flex', flexDirection: 'column', boxShadow: '-10px 0 30px rgba(15,23,42,0.15)' }}
          >
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#F1F5F9', color: '#0F172A' }}>
                  {selectedRow.item.code}
                </span>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', marginTop: 5 }}>{selectedRow.item.name}</div>
              </div>
              <button type="button" onClick={() => setSelectedRow(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 11 }}>
                <div style={{ fontSize: 11.5, color: '#64748B' }}>Chuẩn áp dụng</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A', marginTop: 3 }}>{selectedRow.item.value}</div>
              </div>
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 11 }}>
                <div style={{ fontSize: 11.5, color: '#64748B' }}>Chi tiết quy định & Ghi chú</div>
                <div style={{ fontSize: 13, color: '#334155', lineHeight: 1.5, marginTop: 4 }}>{selectedRow.item.note || '—'}</div>
              </div>
            </div>

            <div style={{ padding: '12px 16px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <button
                type="button"
                onClick={() =>
                  setDeleteTarget({
                    tab: selectedRow.tab,
                    id: selectedRow.item.id,
                    code: selectedRow.item.code,
                    name: selectedRow.item.name,
                  })
                }
                style={{ height: 34, padding: '0 12px', borderRadius: 8, border: '1px solid #FECACA', background: '#FEF2F2', color: '#B91C1C', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Trash2 size={14} /> Xóa
              </button>
              <button
                type="button"
                onClick={() => openEditModal(selectedRow.tab, selectedRow.item)}
                style={{ height: 34, padding: '0 14px', borderRadius: 8, border: 'none', background: meta.color, color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Edit3 size={14} /> Chỉnh sửa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setModalOpen(false); }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
            style={{ width: '100%', maxWidth: 500, background: '#FFFFFF', borderRadius: 14, overflow: 'hidden', boxShadow: '0 20px 45px rgba(15,23,42,0.2)' }}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                {editingId ? `Cập nhật ${meta.shortLabel}` : `${meta.addLabel} (${meta.shortLabel})`}
              </div>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 11, maxHeight: '75vh', overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mã *</label>
                  <input type="text" value={fCode} onChange={(e) => setFCode(e.target.value.toUpperCase())} className="input" required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Tên *</label>
                  <input type="text" value={fName} onChange={(e) => setFName(e.target.value)} className="input" required />
                </div>
              </div>

              {activeTab === 'recruitment' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Bộ phận áp dụng</label>
                    <select
                      value={fDeptId}
                      onChange={(e) => {
                        const nextDept = e.target.value;
                        setFDeptId(nextDept);
                        if (nextDept && fPositionId) {
                          const pos = (specData?.positions || []).find((p) => p.position_id === fPositionId);
                          if (pos && pos.department_id && pos.department_id !== nextDept) {
                            setFPositionId('');
                          }
                        }
                      }}
                      className="input"
                    >
                      <option value="">Tất cả bộ phận</option>
                      {(specData?.departments || [])
                        .filter((d) => d.status !== 'INACTIVE')
                        .map((d) => (
                          <option key={d.dept_id} value={d.dept_id}>
                            {d.dept_name}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Chức vụ áp dụng</label>
                    <select value={fPositionId} onChange={(e) => setFPositionId(e.target.value)} className="input">
                      <option value="">Tất cả chức vụ</option>
                      {(specData?.positions || [])
                        .filter((p) => p.status !== 'inactive' && (!fDeptId || !p.department_id || p.department_id === fDeptId))
                        .map((p) => (
                          <option key={p.position_id} value={p.position_id}>
                            {p.position_name}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Chuyên môn / Trình độ</label>
                    <select value={fQualId} onChange={(e) => setFQualId(e.target.value)} className="input">
                      <option value="">Tất cả chuyên môn</option>
                      {(specData?.qualifications || []).map((qItem) => (
                        <option key={qItem.qual_id} value={qItem.qual_id}>
                          {qItem.code ? `[${qItem.code}] ` : ''}{qItem.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mức độ</label>
                    <select value={fLevel} onChange={(e) => setFLevel(e.target.value as 'Bắt buộc' | 'Ưu tiên')} className="input">
                      <option value="Bắt buộc">Bắt buộc</option>
                      <option value="Ưu tiên">Ưu tiên</option>
                    </select>
                  </div>
                </div>
              )}

              {activeTab === 'criteria' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 10 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Nhóm tiêu chí</label>
                    <select value={fGroup} onChange={(e) => setFGroup(e.target.value)} className="input">
                      <option value="Kết quả công việc">Kết quả công việc</option>
                      <option value="Kỷ luật lao động">Kỷ luật lao động</option>
                      <option value="An toàn & 5S">An toàn & 5S</option>
                      <option value="Năng lực chuyên môn">Năng lực chuyên môn</option>
                      <option value="Thái độ & Phối hợp">Thái độ & Phối hợp</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Trọng số (%)</label>
                    <input type="number" min={0} max={100} value={fWeight} onChange={(e) => setFWeight(Number(e.target.value))} className="input" />
                  </div>
                </div>
              )}

              {activeTab === 'scales' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Điểm từ</label>
                    <input type="number" min={0} max={100} value={fMinScore} onChange={(e) => setFMinScore(Number(e.target.value))} className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Điểm đến</label>
                    <input type="number" min={0} max={100} value={fMaxScore} onChange={(e) => setFMaxScore(Number(e.target.value))} className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Hệ số KPI</label>
                    <input type="number" step="0.1" min={0} max={3} value={fKpiFactor} onChange={(e) => setFKpiFactor(Number(e.target.value))} className="input" />
                  </div>
                </div>
              )}

              {activeTab === 'reward_penalty' && (
                <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 10 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Loại</label>
                    <select value={fRuleType} onChange={(e) => setFRuleType(e.target.value as 'reward' | 'penalty')} className="input">
                      <option value="reward">Khen thưởng</option>
                      <option value="penalty">Kỷ luật / Phạt</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Nhóm quy định</label>
                    <select value={fGroup} onChange={(e) => setFGroup(e.target.value)} className="input">
                      <option value="Chuyên cần">Chuyên cần</option>
                      <option value="Sáng kiến & SX">Sáng kiến & SX</option>
                      <option value="Công trình">Công trình</option>
                      <option value="Thi đua Quý">Thi đua Quý</option>
                      <option value="An toàn & 5S">An toàn & 5S</option>
                      <option value="Chất lượng SX">Chất lượng SX</option>
                      <option value="PCCC Nghiêm trọng">PCCC Nghiêm trọng</option>
                      <option value="Kỷ luật nặng">Kỷ luật nặng</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Giá trị / Chuẩn áp dụng</label>
                <input type="text" value={fValue} onChange={(e) => setFValue(e.target.value)} placeholder="VD: >= 1 năm, +500.000 đ..." className="input" />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ghi chú chi tiết</label>
                <textarea rows={3} value={fNote} onChange={(e) => setFNote(e.target.value)} className="input" style={{ height: 'auto', padding: 9 }} />
              </div>
            </div>

            <div style={{ padding: '12px 18px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end', gap: 8, background: '#F8FAFC' }}>
              <button type="button" disabled={saving} onClick={() => setModalOpen(false)} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Hủy
              </button>
              <button type="submit" disabled={saving} style={{ height: 34, padding: '0 16px', borderRadius: 8, border: 'none', background: meta.color, color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                {saving ? 'Đang lưu...' : 'Lưu lại'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Modal */}
      {deleteTarget && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setDeleteTarget(null); }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 400, background: '#FFFFFF', borderRadius: 14, padding: 18 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>Xác nhận xóa</div>
            <div style={{ fontSize: 13, color: '#475569', marginBottom: 16 }}>
              Bạn có chắc muốn xóa <strong>{deleteTarget.code} — {deleteTarget.name}</strong> không?
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" disabled={saving} onClick={() => setDeleteTarget(null)} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Hủy
              </button>
              <button type="button" disabled={saving} onClick={handleConfirmDelete} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: 'none', background: '#DC2626', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                {saving ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

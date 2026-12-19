'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarRange,
  Search,
  X,
  Plus,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Columns3,
  List,
  TrendingUp,
  Wallet,
  ArrowRight,
  CheckCheck,
  Edit3,
  Trash2,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import type { RecruitmentRequestRecord } from '@/lib/recruitmentRequestApiService';
import {
  RecruitmentPlanApiService,
  RecruitmentPlanRecord,
  PlanStage,
  PlanStatus,
  PLAN_STAGE_ORDER,
  PLAN_STAGE_META,
  PLAN_STATUS_META,
  MOCK_RECRUITMENT_PLANS,
} from '@/lib/recruitmentPlanApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

type ViewMode = 'table' | 'kanban';

export default function RecruitmentPlansMasterModule({ specData, onSuiteAction }: Props) {
  const api = useMemo(
    () => new RecruitmentPlanApiService({ specData, suiteAction: onSuiteAction }),
    [specData, onSuiteAction],
  );

  const [plans, setPlans] = useState<RecruitmentPlanRecord[]>(() => [...MOCK_RECRUITMENT_PLANS]);
  const [approvedReqs, setApprovedReqs] = useState<RecruitmentRequestRecord[]>([]);

  useEffect(() => {
    let mounted = true;
    api.list().then((rows) => {
      if (mounted && rows.length > 0) setPlans(rows);
    });
    api.listApprovedRequests().then((reqs) => {
      if (mounted) setApprovedReqs(reqs);
    });
    return () => {
      mounted = false;
    };
  }, [api]);

  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState<'all' | PlanStage>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PlanStatus>('all');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedPlan = useMemo(() => plans.find((p) => p.id === selectedId) || null, [plans, selectedId]);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<RecruitmentPlanRecord | null>(null);
  const [fPlanCode, setFPlanCode] = useState('');
  const [fReqCode, setFReqCode] = useState('');
  const [fPlanName, setFPlanName] = useState('');
  const [fPosition, setFPosition] = useState('');
  const [fDept, setFDept] = useState('Phòng Thiết Kế');
  const [fOwner, setFOwner] = useState('');
  const [fReviewer, setFReviewer] = useState('');
  const [fTargetQty, setFTargetQty] = useState<number>(1);
  const [fHiredQty, setFHiredQty] = useState<number>(0);
  const [fStartDate, setFStartDate] = useState('2026-12-10');
  const [fEndDate, setFEndDate] = useState('2027-01-15');
  const [fBudget, setFBudget] = useState<number>(8000000);
  const [fSpent, setFSpent] = useState<number>(0);
  const [fChannels, setFChannels] = useState('TopCV • Facebook Nhóm thợ');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<RecruitmentPlanRecord | null>(null);

  // Toast
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  const deptOptions = useMemo(() => {
    const set = new Set<string>([
      'Xưởng Sản Xuất',
      'Thi công Công trình',
      'Kinh doanh & Sales Admin',
      'Kế toán - Hành chính',
      'Phòng Thiết Kế',
    ]);
    plans.forEach((p) => {
      if (p.dept) set.add(p.dept);
    });
    return Array.from(set);
  }, [plans]);

  const filteredPlans = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return plans.filter((p) => {
      if (deptFilter !== 'all' && p.dept !== deptFilter) return false;
      if (stageFilter !== 'all' && p.stage !== stageFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.planCode.toLowerCase().includes(q) ||
        p.planName.toLowerCase().includes(q) ||
        p.reqCode.toLowerCase().includes(q) ||
        p.position.toLowerCase().includes(q) ||
        p.owner.toLowerCase().includes(q)
      );
    });
  }, [plans, searchTerm, deptFilter, stageFilter, statusFilter]);

  const stats = useMemo(() => {
    const total = plans.length;
    const running = plans.filter((p) => p.status === 'active' || p.status === 'overdue').length;
    const overdue = plans.filter((p) => p.status === 'overdue').length;
    const totalTarget = plans.reduce((s, p) => s + p.targetQty, 0);
    const totalHired = plans.reduce((s, p) => s + p.hiredQty, 0);
    const hirePct = totalTarget > 0 ? Math.round((totalHired / totalTarget) * 100) : 0;
    const totalBudget = plans.reduce((s, p) => s + p.budget, 0);
    const totalSpent = plans.reduce((s, p) => s + p.spent, 0);
    const budgetPct = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
    return { total, running, overdue, totalTarget, totalHired, hirePct, totalBudget, totalSpent, budgetPct };
  }, [plans]);

  const handleSelectReqCode = (code: string) => {
    setFReqCode(code);
    const matched = approvedReqs.find((r) => r.reqCode === code);
    if (matched) {
      setFPosition(matched.position);
      setFPlanName(`Đợt tuyển ${matched.position}`);
      setFDept(matched.dept);
      setFTargetQty(matched.quantity);
      setFEndDate(matched.deadline || '2027-01-15');
      setFChannels(matched.channels || 'TopCV • Facebook');
    }
  };

  const openAddModal = () => {
    setEditingPlan(null);
    const firstReq = approvedReqs[0];
    setFPlanCode(`KHTD-2026/${String(plans.length + 1).padStart(2, '0')}`);
    if (firstReq) {
      setFReqCode(firstReq.reqCode);
      setFPosition(firstReq.position);
      setFPlanName(`Đợt tuyển ${firstReq.position}`);
      setFDept(firstReq.dept);
      setFTargetQty(firstReq.quantity);
      setFEndDate(firstReq.deadline || '2027-01-15');
      setFChannels(firstReq.channels || 'TopCV • Facebook');
    } else {
      setFReqCode('YCTD-2026/01');
      setFPosition('');
      setFPlanName('');
      setFDept('Phòng Thiết Kế');
      setFTargetQty(1);
      setFEndDate('2027-01-15');
      setFChannels('TopCV • Facebook');
    }
    const firstEmpName = (specData?.employees || []).find((e) => (e.status || '').toUpperCase() !== 'RESIGNED')?.full_name || '';
    setFOwner(firstEmpName);
    setFReviewer('');
    setFHiredQty(0);
    setFStartDate('2026-12-10');
    setFBudget(8000000);
    setFSpent(0);
    setModalOpen(true);
  };

  const openEditModal = (p: RecruitmentPlanRecord) => {
    setEditingPlan(p);
    setFPlanCode(p.planCode);
    setFReqCode(p.reqCode);
    setFPlanName(p.planName);
    setFPosition(p.position);
    setFDept(p.dept);
    setFOwner(p.owner);
    setFReviewer(p.reviewer);
    setFTargetQty(p.targetQty);
    setFHiredQty(p.hiredQty);
    setFStartDate(p.startDate);
    setFEndDate(p.endDate);
    setFBudget(p.budget);
    setFSpent(p.spent);
    setFChannels(p.channels);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const planCode = fPlanCode.trim().toUpperCase();
    if (!planCode || !fPlanName.trim() || !fPosition.trim()) {
      showToast('Vui lòng nhập đầy đủ Mã kế hoạch, Tên chiến dịch và Vị trí tuyển', 'error');
      return;
    }

    setSaving(true);
    try {
      const defaultMilestones = [
        { title: 'Đăng tin & lọc hồ sơ', done: true },
        { title: 'Phỏng vấn & Test tay nghề', done: false },
        { title: 'Gửi Offer nhận việc', done: false },
        { title: 'Onboarding & Thử việc', done: false },
      ];
      const payload: Omit<RecruitmentPlanRecord, 'id'> = {
        planCode,
        reqCode: fReqCode || 'YCTD-2026/01',
        planName: fPlanName.trim(),
        position: fPosition.trim(),
        dept: fDept,
        owner: fOwner.trim(),
        reviewer: fReviewer.trim(),
        targetQty: Math.max(1, Number(fTargetQty) || 1),
        hiredQty: Math.max(0, Number(fHiredQty) || 0),
        stage: editingPlan ? editingPlan.stage : 'sourcing',
        startDate: fStartDate,
        endDate: fEndDate,
        budget: Number(fBudget) || 0,
        spent: Number(fSpent) || 0,
        channels: fChannels.trim(),
        milestones: editingPlan ? editingPlan.milestones : defaultMilestones,
        status: editingPlan ? editingPlan.status : 'active',
      };

      if (editingPlan) {
        await api.update(editingPlan.id, payload);
        setPlans((prev) => prev.map((x) => (x.id === editingPlan.id ? { ...x, ...payload } : x)));
        showToast(`Đã cập nhật kế hoạch ${planCode}`);
      } else {
        await api.create(payload);
        setPlans((prev) => [{ id: `PL-${Date.now().toString().slice(-4)}`, ...payload }, ...prev]);
        showToast(`Đã lập kế hoạch ${planCode}`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu kế hoạch', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMilestone = async (plan: RecruitmentPlanRecord, idx: number) => {
    const nextMilestones = plan.milestones.map((m, i) => (i === idx ? { ...m, done: !m.done } : m));
    setPlans((prev) => prev.map((p) => (p.id === plan.id ? { ...p, milestones: nextMilestones } : p)));
    try {
      await api.update(plan.id, { milestones: nextMilestones });
      showToast('Đã cập nhật mốc triển khai');
    } catch {
      showToast('Lỗi cập nhật mốc', 'error');
    }
  };

  const handleAdvanceStage = async (plan: RecruitmentPlanRecord) => {
    const curIdx = PLAN_STAGE_ORDER.indexOf(plan.stage);
    if (curIdx < 0 || curIdx >= PLAN_STAGE_ORDER.length - 1) return;
    const nextStage = PLAN_STAGE_ORDER[curIdx + 1];
    setSaving(true);
    try {
      await api.advanceStage(plan.id, nextStage);
      setPlans((prev) => prev.map((p) => (p.id === plan.id ? { ...p, stage: nextStage } : p)));
      showToast(`Đã chuyển ${plan.planCode} sang bước ${PLAN_STAGE_META[nextStage].shortLabel}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi chuyển bước', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCompletePlan = async (plan: RecruitmentPlanRecord) => {
    setSaving(true);
    try {
      await api.completePlan(plan.id);
      setPlans((prev) =>
        prev.map((p) =>
          p.id === plan.id
            ? {
                ...p,
                stage: 'onboarded',
                hiredQty: p.targetQty,
                status: 'completed',
                milestones: p.milestones.map((m) => ({ ...m, done: true })),
              }
            : p,
        ),
      );
      showToast(`Đã hoàn thành kế hoạch ${plan.planCode}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi hoàn thành', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.destroy(deleteTarget.id, deleteTarget.planCode);
      setPlans((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      if (selectedId === deleteTarget.id) setSelectedId(null);
      showToast(`Đã xóa kế hoạch ${deleteTarget.planCode}`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filteredPlans, null, 2));
      showToast(`Đã copy JSON (${filteredPlans.length} kế hoạch tuyển dụng)`);
    } catch {
      showToast('Không thể truy cập clipboard', 'error');
    }
  };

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
              background: '#ECFDF5',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CalendarRange size={17} />
          </div>
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0F172A', lineHeight: 1.25 }}>
              1.2 Quản lý Kế hoạch Tuyển dụng
            </div>
            <div style={{ fontSize: 12, color: '#64748B', marginTop: 1 }}>
              {stats.total} kế hoạch tuyển dụng • {stats.running} đang chạy • đã tuyển {stats.totalHired}/{stats.totalTarget} nhân sự
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <div style={{ position: 'relative', width: 155, minWidth: 135 }}>
            <Search
              size={13}
              style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm mã KH, đợt, YCTD..."
              className="input"
              style={{ height: 30, paddingLeft: 27, paddingRight: searchTerm ? 24 : 8, fontSize: 12, borderRadius: 7 }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 2, display: 'flex' }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả bộ phận</option>
            {deptOptions.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as 'all' | PlanStage)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả giai đoạn</option>
            {PLAN_STAGE_ORDER.map((s) => (
              <option key={s} value={s}>{PLAN_STAGE_META[s].label}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | PlanStatus)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang triển khai</option>
            <option value="planned">Chuẩn bị mở</option>
            <option value="overdue">Sắp trễ / Cần thúc đẩy</option>
            <option value="completed">Hoàn thành</option>
          </select>

          <div
            style={{
              display: 'inline-flex',
              background: '#F1F5F9',
              padding: 2,
              borderRadius: 8,
              border: '1px solid #E2E8F0',
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('table')}
              style={{
                height: 26,
                padding: '0 10px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: viewMode === 'table' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'table' ? '#0F172A' : '#64748B',
              }}
            >
              <List size={13} /> Bảng kế hoạch
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              style={{
                height: 26,
                padding: '0 10px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: viewMode === 'kanban' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'kanban' ? '#0F172A' : '#64748B',
              }}
            >
              <Columns3 size={13} /> Lộ trình triển khai
            </button>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            style={{
              height: 30,
              padding: '0 12px',
              borderRadius: 7,
              border: 'none',
              background: '#059669',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Plus size={14} /> Lập kế hoạch từ YCTD
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Kế hoạch đang chạy</span>
            <CalendarRange size={15} color="#059669" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>{stats.running} / {stats.total} đợt</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Tổng chỉ tiêu: {stats.totalTarget} nhân sự</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Tiến độ nhận việc</span>
            <TrendingUp size={15} color="#2563EB" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#2563EB', marginTop: 4 }}>
            {stats.hirePct}% ({stats.totalHired}/{stats.totalTarget})
          </div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Tính trên tất cả các đợt tuyển</div>
        </div>

        <div style={{ background: stats.overdue > 0 ? '#FEF2F2' : '#FFFFFF', border: `1px solid ${stats.overdue > 0 ? '#FECACA' : '#E2E8F0'}`, borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#B91C1C', fontWeight: 600 }}>Cần thúc đẩy / Trễ hạn</span>
            <AlertTriangle size={15} color="#DC2626" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#DC2626', marginTop: 4 }}>{stats.overdue} đợt</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Cần bổ sung kênh &amp; đẩy nhanh test nghề</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Ngân sách tuyển dụng</span>
            <Wallet size={15} color="#7C3AED" />
          </div>
          <div style={{ fontSize: 21, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>
            {(stats.totalSpent / 1000000).toFixed(1)}tr / {(stats.totalBudget / 1000000).toFixed(1)}tr
          </div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Đã sử dụng {stats.budgetPct}% ngân sách</div>
        </div>
      </div>

      {/* View 1: Table */}
      {viewMode === 'table' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ padding: '10px 14px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>
              Bảng kế hoạch tuyển dụng ({filteredPlans.length}/{plans.length})
            </div>
            <button
              type="button"
              onClick={handleCopyJson}
              style={{ height: 28, padding: '0 10px', borderRadius: 6, border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#334155', fontSize: 12, fontWeight: 500, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Copy size={13} /> Copy JSON (NocoBase)
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569' }}>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Mã KH &amp; YCTD gốc</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Tên đợt tuyển &amp; Phụ trách</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Giai đoạn &amp; Chỉ tiêu</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Thời gian triển khai</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Ngân sách / Thực chi</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filteredPlans.map((p) => {
                  const stMeta = PLAN_STAGE_META[p.stage];
                  const sMeta = PLAN_STATUS_META[p.status];
                  const doneCount = p.milestones.filter((m) => m.done).length;
                  const bPct = p.budget > 0 ? Math.min(100, Math.round((p.spent / p.budget) * 100)) : 0;
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedId(p.id)}
                      style={{ borderBottom: '1px solid #F1F5F9', cursor: 'pointer', background: selectedId === p.id ? '#ECFDF5' : '#FFFFFF' }}
                    >
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0F172A' }}>{p.planCode}</div>
                        <div style={{ fontSize: 11.5, color: '#2563EB', fontWeight: 600 }}>Từ {p.reqCode}</div>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{p.planName}</div>
                        <div style={{ fontSize: 11.5, color: '#64748B' }}>
                          {p.dept} • HR: {p.owner}
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: stMeta.bg, color: stMeta.text }}>
                          {stMeta.label}
                        </span>
                        <div style={{ fontSize: 11.5, color: '#334155', marginTop: 3 }}>
                          Đạt <strong>{p.hiredQty}/{p.targetQty}</strong> • Mốc: {doneCount}/{p.milestones.length}
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px', fontWeight: 500, color: '#334155' }}>
                        {p.startDate} → {p.endDate}
                      </td>
                      <td style={{ padding: '9px 12px', minWidth: 145 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#0F172A' }}>
                          {(p.spent / 1000000).toFixed(1)}tr / {(p.budget / 1000000).toFixed(1)}tr
                        </div>
                        <div style={{ height: 6, background: '#E2E8F0', borderRadius: 999, overflow: 'hidden', marginTop: 4 }}>
                          <div style={{ width: `${bPct}%`, height: '100%', background: '#7C3AED', borderRadius: 999 }} />
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <span style={{ display: 'inline-block', padding: '2px 9px', borderRadius: 999, fontSize: 11.5, fontWeight: 600, background: sMeta.bg, color: sMeta.text, border: `1px solid ${sMeta.border}` }}>
                          {sMeta.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View 2: Kanban 4 stages */}
      {viewMode === 'kanban' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, alignItems: 'start' }}>
          {PLAN_STAGE_ORDER.map((stageKey) => {
            const stMeta = PLAN_STAGE_META[stageKey];
            const colPlans = filteredPlans.filter((p) => p.stage === stageKey);
            return (
              <div key={stageKey} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2px 4px' }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: stMeta.text }}>{stMeta.label}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '1px 7px', borderRadius: 999, background: stMeta.bg, color: stMeta.text }}>
                    {colPlans.length}
                  </span>
                </div>
                {colPlans.map((p) => {
                  const sMeta = PLAN_STATUS_META[p.status];
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedId(p.id)}
                      style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 10, padding: 11, cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6 }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontFamily: 'monospace', fontSize: 11.5, fontWeight: 700, color: '#0F172A' }}>{p.planCode}</span>
                        <span style={{ fontSize: 10.5, fontWeight: 600, padding: '1px 6px', borderRadius: 999, background: sMeta.bg, color: sMeta.text }}>
                          {sMeta.label}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>{p.planName}</div>
                      <div style={{ fontSize: 11.5, color: '#64748B' }}>YCTD: {p.reqCode} • Hạn: {p.endDate}</div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#059669' }}>
                        Nhận việc: {p.hiredQty} / {p.targetQty}
                      </div>
                    </div>
                  );
                })}
                {colPlans.length === 0 && (
                  <div style={{ fontSize: 12, color: '#94A3B8', textAlign: 'center', padding: 16 }}>Chưa có đợt tuyển</div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Right Detail Drawer */}
      {selectedPlan && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 900, background: 'rgba(15,23,42,0.35)', display: 'flex', justifyContent: 'flex-end' }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 460, height: '100%', background: '#FFFFFF', display: 'flex', flexDirection: 'column', boxShadow: '-10px 0 30px rgba(15,23,42,0.15)' }}
          >
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#ECFDF5', color: '#047857' }}>
                    {selectedPlan.planCode}
                  </span>
                  <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: PLAN_STATUS_META[selectedPlan.status].bg, color: PLAN_STATUS_META[selectedPlan.status].text }}>
                    {PLAN_STATUS_META[selectedPlan.status].label}
                  </span>
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', marginTop: 5 }}>{selectedPlan.planName}</div>
                <div style={{ fontSize: 12, color: '#64748B' }}>
                  {selectedPlan.position} • Từ {selectedPlan.reqCode}
                </div>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Tiến độ nhận việc</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#059669', marginTop: 2 }}>
                    {selectedPlan.hiredQty} / {selectedPlan.targetQty} nhân sự
                  </div>
                </div>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Hội đồng test nghề</div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A', marginTop: 3 }}>{selectedPlan.reviewer}</div>
                </div>
              </div>

              {/* Interactive Milestones Checklist */}
              <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A', marginBottom: 8 }}>
                  Checklist 4 mốc triển khai ({selectedPlan.milestones.filter((m) => m.done).length}/{selectedPlan.milestones.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {selectedPlan.milestones.map((m, idx) => (
                    <label
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '7px 9px',
                        borderRadius: 7,
                        background: m.done ? '#ECFDF5' : '#F8FAFC',
                        border: `1px solid ${m.done ? '#A7F3D0' : '#E2E8F0'}`,
                        cursor: 'pointer',
                        fontSize: 12.5,
                        color: m.done ? '#047857' : '#334155',
                        fontWeight: m.done ? 600 : 500,
                      }}
                    >
                      <input type="checkbox" checked={m.done} onChange={() => handleToggleMilestone(selectedPlan, idx)} />
                      <span style={{ textDecoration: m.done ? 'line-through' : 'none' }}>{m.title}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#0F172A', marginBottom: 4 }}>Kênh &amp; Ngân sách chiến dịch</div>
                <div style={{ fontSize: 12.5, color: '#334155' }}>Kênh: {selectedPlan.channels}</div>
                <div style={{ fontSize: 12.5, color: '#334155', marginTop: 4 }}>
                  Thực chi: <strong>{selectedPlan.spent.toLocaleString('vi-VN')} đ</strong> / Dự kiến{' '}
                  <strong>{selectedPlan.budget.toLocaleString('vi-VN')} đ</strong>
                </div>
              </div>
            </div>

            <div style={{ padding: '12px 16px', borderTop: '1px solid #E2E8F0', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedPlan)}
                style={{ height: 34, padding: '0 11px', borderRadius: 8, border: '1px solid #FECACA', background: '#FEF2F2', color: '#B91C1C', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <Trash2 size={14} /> Xóa
              </button>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                <button
                  type="button"
                  onClick={() => openEditModal(selectedPlan)}
                  style={{ height: 34, padding: '0 11px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <Edit3 size={13} /> Sửa
                </button>
                {selectedPlan.stage !== 'onboarded' && selectedPlan.status !== 'completed' && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleAdvanceStage(selectedPlan)}
                    style={{ height: 34, padding: '0 12px', borderRadius: 8, border: 'none', background: '#2563EB', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <ArrowRight size={14} /> Chuyển bước tiếp theo
                  </button>
                )}
                {selectedPlan.status !== 'completed' && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleCompletePlan(selectedPlan)}
                    style={{ height: 34, padding: '0 13px', borderRadius: 8, border: 'none', background: '#059669', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <CheckCheck size={14} /> Hoàn thành
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setModalOpen(false); }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
            style={{ width: '100%', maxWidth: 600, background: '#FFFFFF', borderRadius: 14, overflow: 'hidden', boxShadow: '0 20px 45px rgba(15,23,42,0.2)' }}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 700 }}>
                {editingPlan ? `Cập nhật kế hoạch (${editingPlan.planCode})` : 'Lập kế hoạch tuyển dụng từ YCTD'}
              </div>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, maxHeight: '75vh', overflowY: 'auto' }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mã kế hoạch *</label>
                <input type="text" value={fPlanCode} onChange={(e) => setFPlanCode(e.target.value.toUpperCase())} className="input" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Yêu cầu tuyển đã duyệt</label>
                <select value={fReqCode} onChange={(e) => handleSelectReqCode(e.target.value)} className="input">
                  {approvedReqs.map((r) => (
                    <option key={r.id} value={r.reqCode}>
                      {r.reqCode} — {r.position}
                    </option>
                  ))}
                  {approvedReqs.length === 0 && <option value="YCTD-2026/01">YCTD-2026/01</option>}
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Tên chiến dịch / đợt tuyển *</label>
                <input type="text" value={fPlanName} onChange={(e) => setFPlanName(e.target.value)} className="input" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vị trí tuyển *</label>
                <input type="text" value={fPosition} onChange={(e) => setFPosition(e.target.value)} className="input" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Bộ phận</label>
                <select value={fDept} onChange={(e) => setFDept(e.target.value)} className="input">
                  {deptOptions.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>HR phụ trách</label>
                <select value={fOwner} onChange={(e) => setFOwner(e.target.value)} className="input">
                  <option value="">-- Chọn nhân viên --</option>
                  {(specData?.employees || [])
                    .filter((e) => (e.status || '').toUpperCase() !== 'RESIGNED')
                    .map((e) => (
                      <option key={e.emp_id} value={e.full_name}>
                        {e.emp_id} — {e.full_name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Hội đồng test nghề</label>
                <select value={fReviewer} onChange={(e) => setFReviewer(e.target.value)} className="input">
                  <option value="">-- Chọn nhân viên --</option>
                  {(specData?.employees || [])
                    .filter((e) => (e.status || '').toUpperCase() !== 'RESIGNED')
                    .map((e) => (
                      <option key={e.emp_id} value={e.full_name}>
                        {e.emp_id} — {e.full_name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Chỉ tiêu đợt</label>
                <input type="number" min={1} value={fTargetQty} onChange={(e) => setFTargetQty(Number(e.target.value))} className="input" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Đã nhận việc</label>
                <input type="number" min={0} value={fHiredQty} onChange={(e) => setFHiredQty(Number(e.target.value))} className="input" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ngày bắt đầu</label>
                <input type="date" value={fStartDate} onChange={(e) => setFStartDate(e.target.value)} className="input" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Hạn hoàn thành</label>
                <input type="date" value={fEndDate} onChange={(e) => setFEndDate(e.target.value)} className="input" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ngân sách dự kiến (VNĐ)</label>
                <input type="number" min={0} value={fBudget} onChange={(e) => setFBudget(Number(e.target.value))} className="input" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Thực chi (VNĐ)</label>
                <input type="number" min={0} value={fSpent} onChange={(e) => setFSpent(Number(e.target.value))} className="input" />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Kênh triển khai</label>
                <input type="text" value={fChannels} onChange={(e) => setFChannels(e.target.value)} className="input" />
              </div>
            </div>

            <div style={{ padding: '12px 18px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end', gap: 8, background: '#F8FAFC' }}>
              <button type="button" disabled={saving} onClick={() => setModalOpen(false)} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Hủy
              </button>
              <button type="submit" disabled={saving} style={{ height: 34, padding: '0 16px', borderRadius: 8, border: 'none', background: '#059669', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                {saving ? 'Đang lưu...' : 'Lưu kế hoạch'}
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
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Xác nhận xóa kế hoạch</div>
            <div style={{ fontSize: 13, color: '#475569', marginBottom: 16 }}>
              Bạn có chắc muốn xóa kế hoạch <strong>{deleteTarget.planCode}</strong> không?
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setDeleteTarget(null)} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Hủy
              </button>
              <button type="button" disabled={saving} onClick={handleConfirmDelete} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: 'none', background: '#DC2626', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Edit3,
  FileText,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  calcOverallScore,
  getSampleQuestionsForPosition,
  INTERVIEW_CRITERIA,
  INTERVIEW_STATUS_META,
  InterviewApiService,
  type InterviewRecommendation,
  type InterviewRecord,
  type InterviewRoundType,
  type InterviewStatus,
  RECOMMENDATION_META,
  ROUND_META,
} from '@/lib/interviewApiService';

interface Props {
  specData: HrSpecData | null;
  onSuiteAction?: SuiteActionFn;
}

type ViewMode = 'schedule' | 'minutes';

interface InterviewFormState {
  intCode: string;
  candCode: string;
  candName: string;
  position: string;
  roundType: InterviewRoundType;
  date: string;
  timeSlot: string;
  location: string;
  interviewer: string;
  status: InterviewStatus;
  questionsAndNotes: string;
}

const EMPTY_FORM: InterviewFormState = {
  intCode: '',
  candCode: '',
  candName: '',
  position: '',
  roundType: 'skill_test',
  date: new Date().toISOString().slice(0, 10),
  timeSlot: '09:00 - 10:30',
  location: 'Xưởng SX Củ Chi',
  interviewer: 'Trần Văn Hùng (Quản đốc)',
  status: 'scheduled',
  questionsAndNotes: '',
};

const ROUND_STYLE: Record<InterviewRoundType, { bg: string; color: string; border: string }> = {
  skill_test: { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
  hr_interview: { bg: '#F0F9FF', color: '#0369A1', border: '#BAE6FD' },
  director_final: { bg: '#F5F3FF', color: '#6D28D9', border: '#DDD6FE' },
  online: { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' },
};

const STATUS_STYLE: Record<
  InterviewStatus,
  { bg: string; color: string; border: string; dot: string }
> = {
  scheduled: { bg: '#F0F9FF', color: '#0369A1', border: '#BAE6FD', dot: '#0EA5E9' },
  confirmed: { bg: '#EEF2FF', color: '#4338CA', border: '#C7D2FE', dot: '#6366F1' },
  completed: { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0', dot: '#10B981' },
  no_show: { bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3', dot: '#F43F5E' },
};

const REC_STYLE: Record<InterviewRecommendation, { bg: string; color: string; border: string }> = {
  pending: { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' },
  pass_offer: { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' },
  next_round: { bg: '#F0F9FF', color: '#0369A1', border: '#BAE6FD' },
  hold: { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
  fail: { bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' },
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '7px 10px',
  borderRadius: 8,
  border: '1px solid #CBD5E1',
  fontSize: 12.5,
  color: '#0F172A',
  background: '#FFFFFF',
  outline: 'none',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11.5,
  fontWeight: 600,
  color: '#475569',
  marginBottom: 4,
};

export default function InterviewsMasterModule({ specData, onSuiteAction }: Props) {
  const [items, setItems] = useState<InterviewRecord[]>(() => InterviewApiService.list(specData));
  const [search, setSearch] = useState('');
  const [roundFilter, setRoundFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('schedule');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerNotes, setDrawerNotes] = useState('');
  const [drawerScores, setDrawerScores] = useState<[number, number, number, number]>([0, 0, 0, 0]);
  const [drawerRecommendation, setDrawerRecommendation] =
    useState<InterviewRecommendation>('pending');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InterviewRecord | null>(null);
  const [form, setForm] = useState<InterviewFormState>(EMPTY_FORM);

  const [deleteTarget, setDeleteTarget] = useState<InterviewRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );

  useEffect(() => {
    setItems(InterviewApiService.list(specData));
  }, [specData]);

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) || null,
    [items, selectedId]
  );

  const openDrawer = (item: InterviewRecord) => {
    setSelectedId(item.id);
    setDrawerNotes(item.questionsAndNotes || '');
    setDrawerScores([...item.scores] as [number, number, number, number]);
    setDrawerRecommendation(item.recommendation || 'pending');
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (roundFilter !== 'all' && item.roundType !== roundFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q) {
        const hay =
          `${item.intCode} ${item.candCode} ${item.candName} ${item.position} ${item.interviewer}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, roundFilter, statusFilter]);

  const stats = useMemo(() => {
    const total = items.length;
    const upcomingItems = items.filter((i) => i.status === 'scheduled' || i.status === 'confirmed');
    const confirmedCount = items.filter((i) => i.status === 'confirmed').length;
    const completedItems = items.filter((i) => i.status === 'completed');
    const passedCount = completedItems.filter(
      (i) => i.recommendation === 'pass_offer' || i.recommendation === 'next_round'
    ).length;
    const passRate =
      completedItems.length > 0 ? Math.round((passedCount / completedItems.length) * 100) : 0;
    const scoredItems = items.filter((i) => i.overallScore !== null && i.overallScore > 0);
    const avgScore =
      scoredItems.length > 0
        ? (
            scoredItems.reduce((acc, cur) => acc + (cur.overallScore || 0), 0) /
            scoredItems.length
          ).toFixed(1)
        : '—';

    return {
      total,
      upcoming: upcomingItems.length,
      confirmedCount,
      completed: completedItems.length,
      passedCount,
      passRate,
      avgScore,
      scoredCount: scoredItems.length,
    };
  }, [items]);

  const candidateOptions = useMemo(() => {
    const raw = (specData?.recCandidates as Array<Record<string, unknown>> | undefined) ?? [];
    return raw.map((c, idx) => ({
      id: String(c.candidate_id || ''),
      candCode: String(c.cand_code || `UV-2026/${String(idx + 1).padStart(2, '0')}`),
      fullName: String(c.full_name || ''),
      position: String(c.position_title || ''),
    }));
  }, [specData]);

  const openCreateModal = () => {
    const nextNum = items.length + 1;
    setEditingItem(null);
    setForm({
      ...EMPTY_FORM,
      intCode: `PV-2026/${String(nextNum).padStart(2, '0')}`,
      date: new Date().toISOString().slice(0, 10),
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: InterviewRecord) => {
    setEditingItem(item);
    setForm({
      intCode: item.intCode,
      candCode: item.candCode,
      candName: item.candName,
      position: item.position,
      roundType: item.roundType,
      date: item.date,
      timeSlot: item.timeSlot,
      location: item.location,
      interviewer: item.interviewer,
      status: item.status,
      questionsAndNotes: item.questionsAndNotes,
    });
    setIsModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.intCode.trim() || !form.candName.trim() || !form.position.trim()) {
      showToast('Vui lòng nhập đầy đủ Mã lịch PV, Tên ứng viên và Vị trí', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const matchedCand = candidateOptions.find(
        (c) => c.candCode === form.candCode || c.fullName === form.candName
      );
      if (editingItem) {
        await InterviewApiService.update(editingItem.id, form, onSuiteAction);
        setItems((prev) =>
          prev.map((it) => (it.id === editingItem.id ? { ...it, ...form } : it))
        );
        showToast(`Đã cập nhật lịch phỏng vấn ${form.intCode}`);
      } else {
        const created = await InterviewApiService.create(
          {
            ...form,
            candidateId: matchedCand?.id,
            scores: [0, 0, 0, 0],
            recommendation: 'pending',
          },
          onSuiteAction
        );
        setItems((prev) => [created, ...prev]);
        showToast(`Đã đặt lịch phỏng vấn ${form.intCode}`);
      }
      setIsModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu lịch phỏng vấn', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await InterviewApiService.destroy(deleteTarget.id, onSuiteAction);
      setItems((prev) => prev.filter((it) => it.id !== deleteTarget.id));
      if (selectedId === deleteTarget.id) setSelectedId(null);
      showToast(`Đã xóa lịch phỏng vấn ${deleteTarget.intCode}`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi xóa lịch phỏng vấn', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInsertSampleQuestions = () => {
    if (!selectedItem) return;
    const template = getSampleQuestionsForPosition(selectedItem.position);
    setDrawerNotes((prev) => (prev.trim() ? `${prev.trim()}\n\n${template}` : template));
    showToast('Đã chèn 3 câu hỏi mẫu theo vị trí', 'info');
  };

  const handleSaveMinutes = async () => {
    if (!selectedItem) return;
    const overall = calcOverallScore(drawerScores);
    setSubmitting(true);
    try {
      await InterviewApiService.saveMinutesAndResult(
        selectedItem,
        {
          scores: drawerScores,
          overallScore: overall,
          questionsAndNotes: drawerNotes,
          recommendation: drawerRecommendation,
        },
        onSuiteAction
      );
      setItems((prev) =>
        prev.map((it) =>
          it.id === selectedItem.id
            ? {
                ...it,
                scores: [...drawerScores] as [number, number, number, number],
                overallScore: overall,
                questionsAndNotes: drawerNotes,
                recommendation: drawerRecommendation,
                status: 'completed',
              }
            : it
        )
      );
      showToast(`Đã lưu biên bản & chốt kết quả ${selectedItem.intCode}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu biên bản', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmSchedule = async (item: InterviewRecord) => {
    setSubmitting(true);
    try {
      await InterviewApiService.confirmSchedule(item, onSuiteAction);
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status: 'confirmed' } : it))
      );
      showToast(`Ứng viên đã xác nhận lịch ${item.intCode}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi xác nhận lịch', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkNoShow = async (item: InterviewRecord) => {
    setSubmitting(true);
    try {
      await InterviewApiService.markNoShow(item, onSuiteAction);
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status: 'no_show' } : it))
      );
      showToast(`Đã đánh dấu vắng / hủy lịch ${item.intCode}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật trạng thái', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filteredItems, null, 2));
      showToast(`Đã copy ${filteredItems.length} lịch phỏng vấn (JSON chuẩn NocoBase)`, 'info');
    } catch {
      showToast('Không thể copy vào clipboard', 'error');
    }
  };

  const liveOverall = calcOverallScore(drawerScores);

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
            background:
              toast.type === 'error'
                ? '#991B1B'
                : toast.type === 'info'
                ? '#1E40AF'
                : '#065F46',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 500,
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.2)',
          }}
        >
          <CheckCircle2 size={16} />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Top Header */}
      <div
        className="panel"
        style={{
          padding: '14px 18px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: '#EEF2FF',
              color: '#4F46E5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <CalendarClock size={20} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
              1.4 Lịch &amp; Nội dung phỏng vấn
            </h1>
            <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>
              {stats.total} lịch PV • {stats.upcoming} sắp diễn ra • {stats.completed} đã hoàn
              thành biên bản
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          {/* Search */}
          <div style={{ position: 'relative', minWidth: 210 }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94A3B8',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã PV, ứng viên, người PV..."
              style={{
                ...inputStyle,
                paddingLeft: 30,
                paddingRight: 26,
                background: '#F8FAFC',
                width: 220,
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                title="Xóa tìm kiếm"
                style={{
                  position: 'absolute',
                  right: 7,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#94A3B8',
                  padding: 2,
                  display: 'flex',
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <select
            value={roundFilter}
            onChange={(e) => setRoundFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto' }}
          >
            <option value="all">Tất cả hình thức PV</option>
            <option value="skill_test">Test tay nghề tại xưởng</option>
            <option value="hr_interview">Phỏng vấn HR &amp; Văn hóa</option>
            <option value="director_final">Phỏng vấn Giám đốc</option>
            <option value="online">Phỏng vấn Online</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ ...inputStyle, width: 'auto' }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="scheduled">Đã xếp lịch</option>
            <option value="confirmed">UV đã xác nhận</option>
            <option value="completed">Đã hoàn thành PV</option>
            <option value="no_show">Vắng / Hủy lịch</option>
          </select>

          {/* View Switcher */}
          <div
            style={{
              display: 'inline-flex',
              background: '#F1F5F9',
              padding: 3,
              borderRadius: 8,
              border: '1px solid #E2E8F0',
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('schedule')}
              style={{
                padding: '5px 10px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                background: viewMode === 'schedule' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'schedule' ? '#4F46E5' : '#475569',
                boxShadow: viewMode === 'schedule' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              Lịch phỏng vấn
            </button>
            <button
              type="button"
              onClick={() => setViewMode('minutes')}
              style={{
                padding: '5px 10px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                background: viewMode === 'minutes' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'minutes' ? '#4F46E5' : '#475569',
                boxShadow: viewMode === 'minutes' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              Biên bản &amp; Kết quả
            </button>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="btn btn-primary btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Plus size={14} /> Đặt lịch PV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 12,
        }}
      >
        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Tổng buổi phỏng vấn
            </span>
            <CalendarClock size={16} color="#4F46E5" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#0F172A' }}>{stats.total}</span>
            <span style={{ fontSize: 12, color: '#64748B' }}>lịch đã tạo</span>
          </div>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Lịch sắp diễn ra
            </span>
            <Clock size={16} color="#0284C7" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#0284C7' }}>
              {stats.upcoming}
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>
              ({stats.confirmedCount} UV đã xác nhận)
            </span>
          </div>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Tỷ lệ Đạt phỏng vấn
            </span>
            <ClipboardCheck size={16} color="#059669" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#059669' }}>
              {stats.passRate}%
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>
              {stats.passedCount}/{stats.completed} buổi đạt
            </span>
          </div>
        </div>

        <div className="panel" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Điểm đánh giá TB
            </span>
            <Star size={16} color="#D97706" />
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#D97706' }}>
              {stats.avgScore}
            </span>
            <span style={{ fontSize: 12, color: '#64748B' }}>
              /10 ({stats.scoredCount} đã chấm)
            </span>
          </div>
        </div>
      </div>

      {/* View 1: Schedule Table */}
      {viewMode === 'schedule' && (
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div
            className="panel-header"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 16px',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
              Danh sách lịch phỏng vấn &amp; Test tay nghề ({filteredItems.length})
            </span>
            <button
              type="button"
              onClick={handleCopyJson}
              className="btn btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}
            >
              <Copy size={12} /> Copy JSON (NocoBase)
            </button>
          </div>

          <div className="table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Thời gian &amp; Hình thức</th>
                  <th>Ứng viên &amp; Vị trí</th>
                  <th>Người PV &amp; Địa điểm</th>
                  <th>Điểm &amp; Kết luận</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const round = ROUND_META[item.roundType];
                  const rSt = ROUND_STYLE[item.roundType];
                  const st = INTERVIEW_STATUS_META[item.status];
                  const sSt = STATUS_STYLE[item.status];
                  const rec = RECOMMENDATION_META[item.recommendation];
                  const recSt = REC_STYLE[item.recommendation];
                  const isActive = selectedId === item.id;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => openDrawer(item)}
                      style={{
                        cursor: 'pointer',
                        background: isActive ? '#EEF2FF' : undefined,
                      }}
                    >
                      <td>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>
                          {item.date} • {item.timeSlot}
                        </div>
                        <div
                          style={{
                            marginTop: 4,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <span className="mono" style={{ fontSize: 11, color: '#64748B' }}>
                            {item.intCode}
                          </span>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '1px 7px',
                              borderRadius: 5,
                              fontSize: 10.5,
                              fontWeight: 600,
                              background: rSt.bg,
                              color: rSt.color,
                              border: `1px solid ${rSt.border}`,
                            }}
                          >
                            {round.short}
                          </span>
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{item.candName}</div>
                        <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                          <span className="mono">{item.candCode || '—'}</span> • {item.position}
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 500, color: '#1E293B' }}>{item.interviewer}</div>
                        <div
                          style={{
                            marginTop: 2,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11.5,
                            color: '#64748B',
                          }}
                        >
                          <MapPin size={12} color="#94A3B8" />
                          <span>{item.location}</span>
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>
                          {item.overallScore !== null ? `${item.overallScore}/10` : 'Chưa chấm'}
                        </div>
                        <div style={{ marginTop: 4 }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '1px 7px',
                              borderRadius: 5,
                              fontSize: 10.5,
                              fontWeight: 600,
                              background: recSt.bg,
                              color: recSt.color,
                              border: `1px solid ${recSt.border}`,
                            }}
                          >
                            {rec.label}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '2px 9px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                            background: sSt.bg,
                            color: sSt.color,
                            border: `1px solid ${sSt.border}`,
                          }}
                        >
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: sSt.dot,
                            }}
                          />
                          {st.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {filteredItems.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      style={{ textAlign: 'center', color: '#94A3B8', padding: '28px 16px' }}
                    >
                      Không tìm thấy lịch phỏng vấn phù hợp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View 2: Minutes & Results Cards */}
      {viewMode === 'minutes' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
            gap: 14,
          }}
        >
          {filteredItems.map((item) => {
            const round = ROUND_META[item.roundType];
            const rSt = ROUND_STYLE[item.roundType];
            const rec = RECOMMENDATION_META[item.recommendation];
            const recSt = REC_STYLE[item.recommendation];
            return (
              <div
                key={item.id}
                onClick={() => openDrawer(item)}
                className="panel"
                style={{
                  padding: 16,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          className="mono"
                          style={{ fontSize: 12, fontWeight: 700, color: '#4F46E5' }}
                        >
                          {item.intCode}
                        </span>
                        <span
                          style={{
                            padding: '1px 7px',
                            borderRadius: 5,
                            fontSize: 10.5,
                            fontWeight: 600,
                            background: rSt.bg,
                            color: rSt.color,
                            border: `1px solid ${rSt.border}`,
                          }}
                        >
                          {round.short}
                        </span>
                      </div>
                      <h3
                        style={{
                          margin: '6px 0 0',
                          fontSize: 14,
                          fontWeight: 700,
                          color: '#0F172A',
                        }}
                      >
                        {item.candName} — {item.position}
                      </h3>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontSize: 18, fontWeight: 700, color: '#D97706' }}>
                        {item.overallScore !== null ? `${item.overallScore}/10` : '—'}
                      </div>
                      <span
                        style={{
                          display: 'inline-block',
                          marginTop: 2,
                          padding: '1px 7px',
                          borderRadius: 5,
                          fontSize: 10.5,
                          fontWeight: 600,
                          background: recSt.bg,
                          color: recSt.color,
                          border: `1px solid ${recSt.border}`,
                        }}
                      >
                        {rec.label}
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: 12,
                      padding: 12,
                      borderRadius: 8,
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: '#475569',
                        marginBottom: 6,
                      }}
                    >
                      <FileText size={13} color="#64748B" />
                      <span>Nội dung hỏi-đáp &amp; Biên bản PV</span>
                    </div>
                    <p
                      style={{
                        margin: 0,
                        whiteSpace: 'pre-line',
                        fontSize: 12.5,
                        lineHeight: 1.55,
                        color: '#334155',
                      }}
                    >
                      {item.questionsAndNotes || 'Chưa có ghi chép nội dung phỏng vấn.'}
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    borderTop: '1px solid #F1F5F9',
                    paddingTop: 10,
                    fontSize: 11.5,
                    color: '#64748B',
                  }}
                >
                  <span>Người PV: {item.interviewer}</span>
                  <span>
                    {item.date} • {item.timeSlot}
                  </span>
                </div>
              </div>
            );
          })}
          {filteredItems.length === 0 && (
            <div
              className="panel"
              style={{ padding: 32, textAlign: 'center', color: '#94A3B8', gridColumn: '1 / -1' }}
            >
              Không có biên bản phỏng vấn nào khớp bộ lọc.
            </div>
          )}
        </div>
      )}

      {/* Right Detail Drawer */}
      {selectedItem && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 900,
            display: 'flex',
            justifyContent: 'flex-end',
            background: 'rgba(15, 23, 42, 0.35)',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 560,
              height: '100%',
              background: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-10px 0 30px rgba(15, 23, 42, 0.15)',
            }}
          >
            {/* Drawer Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                padding: '16px 20px',
                borderBottom: '1px solid #E2E8F0',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    className="mono"
                    style={{ fontSize: 12.5, fontWeight: 700, color: '#4F46E5' }}
                  >
                    {selectedItem.intCode}
                  </span>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 600,
                      background: STATUS_STYLE[selectedItem.status].bg,
                      color: STATUS_STYLE[selectedItem.status].color,
                      border: `1px solid ${STATUS_STYLE[selectedItem.status].border}`,
                    }}
                  >
                    {INTERVIEW_STATUS_META[selectedItem.status].label}
                  </span>
                </div>
                <h2 style={{ margin: '6px 0 2px', fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
                  {selectedItem.candName}
                </h2>
                <div style={{ fontSize: 12, color: '#64748B' }}>
                  {selectedItem.position} • {selectedItem.date} ({selectedItem.timeSlot}) •{' '}
                  {selectedItem.location}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Đóng chi tiết"
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 6,
                  color: '#64748B',
                  borderRadius: 6,
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Drawer Body */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '16px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}
            >
              {/* Questions & Notes */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 6,
                  }}
                >
                  <label style={{ fontSize: 12.5, fontWeight: 700, color: '#1E293B' }}>
                    Nội dung hỏi đáp &amp; Ghi chép PV
                  </label>
                  <button
                    type="button"
                    onClick={handleInsertSampleQuestions}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '4px 10px',
                      borderRadius: 6,
                      border: '1px solid #C7D2FE',
                      background: '#EEF2FF',
                      color: '#4338CA',
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <Sparkles size={12} /> + Chèn câu hỏi mẫu
                  </button>
                </div>
                <textarea
                  rows={6}
                  value={drawerNotes}
                  onChange={(e) => setDrawerNotes(e.target.value)}
                  placeholder="Ghi nhận câu hỏi chuyên môn, kết quả test thực hành tại xưởng và ý thức an toàn..."
                  style={{
                    ...inputStyle,
                    background: '#F8FAFC',
                    lineHeight: 1.55,
                    resize: 'vertical',
                  }}
                />
              </div>

              {/* 4-Criteria Scoring Table */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                  background: '#F8FAFC',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 10,
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: '#1E293B' }}>
                    Bảng chấm điểm 4 tiêu chí (thang 10)
                  </span>
                  <span
                    style={{
                      padding: '2px 9px',
                      borderRadius: 6,
                      background: '#FEF3C7',
                      color: '#92400E',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    Điểm TB: {liveOverall !== null ? `${liveOverall}/10` : '—'}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {INTERVIEW_CRITERIA.map((label, idx) => (
                    <div
                      key={label}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        padding: '8px 12px',
                        borderRadius: 8,
                        background: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                      }}
                    >
                      <span style={{ fontSize: 12.5, color: '#334155' }}>{label}</span>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        step={0.5}
                        value={drawerScores[idx]}
                        onChange={(e) => {
                          const val = Math.min(10, Math.max(0, Number(e.target.value) || 0));
                          const next = [...drawerScores] as [number, number, number, number];
                          next[idx] = val;
                          setDrawerScores(next);
                        }}
                        style={{
                          ...inputStyle,
                          width: 78,
                          textAlign: 'right',
                          fontWeight: 700,
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommendation + Save Minutes */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid #C7D2FE',
                  background: '#EEF2FF',
                }}
              >
                <label style={{ ...labelStyle, color: '#1E293B', marginBottom: 8 }}>
                  Kết luận &amp; Đề xuất sau phỏng vấn
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <select
                    value={drawerRecommendation}
                    onChange={(e) =>
                      setDrawerRecommendation(e.target.value as InterviewRecommendation)
                    }
                    style={{ ...inputStyle, flex: 1, minWidth: 180 }}
                  >
                    <option value="pending">Chưa kết luận</option>
                    <option value="pass_offer">Đạt — Đề xuất Offer</option>
                    <option value="next_round">Đạt — Chuyển vòng tiếp theo</option>
                    <option value="hold">Cân nhắc / Dự phòng</option>
                    <option value="fail">Không đạt</option>
                  </select>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSaveMinutes}
                    className="btn btn-primary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <ClipboardCheck size={14} /> Lưu biên bản &amp; Chốt kết quả PV
                  </button>
                </div>
              </div>
            </div>

            {/* Drawer Footer */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
                padding: '12px 20px',
                borderTop: '1px solid #E2E8F0',
                background: '#F8FAFC',
              }}
            >
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleConfirmSchedule(selectedItem)}
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#4338CA' }}
                >
                  <UserCheck size={14} /> UV đã xác nhận
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleMarkNoShow(selectedItem)}
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#BE123C' }}
                >
                  <UserX size={14} /> Báo vắng / Hủy
                </button>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => openEditModal(selectedItem)}
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  <Edit3 size={14} /> Sửa lịch
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(selectedItem)}
                  className="btn btn-secondary btn-sm"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    color: '#BE123C',
                    background: '#FFF1F2',
                    borderColor: '#FECDD3',
                  }}
                >
                  <Trash2 size={14} /> Xóa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(15, 23, 42, 0.45)',
            padding: 16,
          }}
        >
          <form
            onSubmit={handleSaveModal}
            style={{
              width: '100%',
              maxWidth: 540,
              background: '#FFFFFF',
              borderRadius: 12,
              border: '1px solid #E2E8F0',
              boxShadow: '0 20px 40px rgba(15, 23, 42, 0.2)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 18px',
                borderBottom: '1px solid #E2E8F0',
              }}
            >
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                {editingItem ? `Sửa lịch PV (${editingItem.intCode})` : 'Đặt lịch phỏng vấn mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#64748B',
                  padding: 4,
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                padding: 18,
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 12,
              }}
            >
              <div>
                <label style={labelStyle}>Mã lịch PV *</label>
                <input
                  type="text"
                  required
                  value={form.intCode}
                  onChange={(e) => setForm({ ...form, intCode: e.target.value.toUpperCase() })}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Chọn ứng viên từ Hồ sơ</label>
                <select
                  value={form.candCode}
                  onChange={(e) => {
                    const c = candidateOptions.find((x) => x.candCode === e.target.value);
                    setForm({
                      ...form,
                      candCode: e.target.value,
                      candName: c ? c.fullName : form.candName,
                      position: c && c.position ? c.position : form.position,
                    });
                  }}
                  style={inputStyle}
                >
                  <option value="">-- Nhập tay hoặc chọn --</option>
                  {candidateOptions.map((c) => (
                    <option key={c.candCode} value={c.candCode}>
                      {c.candCode} — {c.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>Họ và tên ứng viên *</label>
                <input
                  type="text"
                  required
                  value={form.candName}
                  onChange={(e) => setForm({ ...form, candName: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Vị trí ứng tuyển *</label>
                <input
                  type="text"
                  required
                  value={form.position}
                  onChange={(e) => setForm({ ...form, position: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Hình thức PV</label>
                <select
                  value={form.roundType}
                  onChange={(e) =>
                    setForm({ ...form, roundType: e.target.value as InterviewRoundType })
                  }
                  style={inputStyle}
                >
                  <option value="skill_test">Test tay nghề tại xưởng</option>
                  <option value="hr_interview">Phỏng vấn HR &amp; Văn hóa</option>
                  <option value="director_final">Phỏng vấn Giám đốc (Vòng cuối)</option>
                  <option value="online">Phỏng vấn Online</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>Ngày phỏng vấn *</label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Khung giờ *</label>
                <input
                  type="text"
                  required
                  value={form.timeSlot}
                  onChange={(e) => setForm({ ...form, timeSlot: e.target.value })}
                  placeholder="09:00 - 10:30"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Địa điểm *</label>
                <input
                  type="text"
                  required
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Người phỏng vấn / Hội đồng *</label>
                <input
                  type="text"
                  required
                  value={form.interviewer}
                  onChange={(e) => setForm({ ...form, interviewer: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Câu hỏi chuẩn bị / Ghi chú</label>
                <textarea
                  rows={3}
                  value={form.questionsAndNotes}
                  onChange={(e) => setForm({ ...form, questionsAndNotes: e.target.value })}
                  style={inputStyle}
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                padding: '12px 18px',
                borderTop: '1px solid #E2E8F0',
                background: '#F8FAFC',
              }}
            >
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="btn btn-secondary btn-sm"
              >
                Hủy
              </button>
              <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
                {editingItem ? 'Lưu thay đổi' : 'Xác nhận đặt lịch'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(15, 23, 42, 0.45)',
            padding: 16,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 380,
              background: '#FFFFFF',
              borderRadius: 12,
              border: '1px solid #E2E8F0',
              padding: 20,
              boxShadow: '0 20px 40px rgba(15, 23, 42, 0.2)',
            }}
          >
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
              Xác nhận xóa lịch phỏng vấn
            </h3>
            <p style={{ marginTop: 8, fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
              Bạn có chắc chắn muốn xóa lịch{' '}
              <strong style={{ color: '#0F172A' }}>{deleteTarget.intCode}</strong> của ứng viên{' '}
              <strong style={{ color: '#0F172A' }}>{deleteTarget.candName}</strong>?
            </p>
            <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="btn btn-secondary btn-sm"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDelete}
                className="btn btn-sm"
                style={{ background: '#DC2626', color: '#FFFFFF', borderColor: '#DC2626' }}
              >
                Xóa lịch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

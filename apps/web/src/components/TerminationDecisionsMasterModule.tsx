'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  UserMinus,
  Search,
  X,
  Plus,
  Copy,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  List,
  Clock,
  FileSignature,
  UserCheck,
  DollarSign,
  Edit3,
  Trash2,
  ClipboardCheck,
} from 'lucide-react';
import Chart from 'chart.js/auto';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  TerminationDecisionApiService,
  TerminationDecisionRecord,
  TerminationType,
  ReasonGroup,
  TerminationStatus,
  TERM_TYPE_META,
  REASON_GROUP_META,
  TERM_STATUS_META,
  MOCK_TERMINATION_DECISIONS,
} from '@/lib/terminationDecisionApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

type ViewMode = 'table' | 'analytics';

export default function TerminationDecisionsMasterModule({ specData, onSuiteAction }: Props) {
  const api = useMemo(
    () => new TerminationDecisionApiService({ specData, suiteAction: onSuiteAction }),
    [specData, onSuiteAction],
  );

  const [items, setItems] = useState<TerminationDecisionRecord[]>(() => [...MOCK_TERMINATION_DECISIONS]);
  useEffect(() => {
    let mounted = true;
    api.list().then((rows) => {
      if (mounted && rows.length > 0) setItems(rows);
    });
    return () => {
      mounted = false;
    };
  }, [api]);

  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [reasonFilter, setReasonFilter] = useState<'all' | ReasonGroup>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TerminationStatus>('all');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedItem = useMemo(() => items.find((i) => i.id === selectedId) || null, [items, selectedId]);

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TerminationDecisionRecord | null>(null);
  const [fDecNo, setFDecNo] = useState('');
  const [fTermType, setFTermType] = useState<TerminationType>('resignation');
  const [fEmpCode, setFEmpCode] = useState('NV007');
  const [fEmpName, setFEmpName] = useState('');
  const [fDept, setFDept] = useState('Phòng Thiết Kế');
  const [fPosition, setFPosition] = useState('Kiến trúc sư 3D');
  const [fTenureMonths, setFTenureMonths] = useState<number>(6);
  const [fReasonGroup, setFReasonGroup] = useState<ReasonGroup>('personal');
  const [fReasonDetail, setFReasonDetail] = useState('');
  const [fSubmitDate, setFSubmitDate] = useState('2026-12-10');
  const [fLastWorkDate, setFLastWorkDate] = useState('2026-12-31');
  const [fNoticeDays, setFNoticeDays] = useState<number>(21);
  const [fHandoverDone, setFHandoverDone] = useState(false);
  const [fSettlementAmount, setFSettlementAmount] = useState<number>(0);
  const [fSigner, setFSigner] = useState('Ong Hữu Trung');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<TerminationDecisionRecord | null>(null);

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
    items.forEach((i) => {
      if (i.dept) set.add(i.dept);
    });
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((i) => {
      if (deptFilter !== 'all' && i.dept !== deptFilter) return false;
      if (reasonFilter !== 'all' && i.reasonGroup !== reasonFilter) return false;
      if (statusFilter !== 'all' && i.status !== statusFilter) return false;
      if (!q) return true;
      return (
        i.decNo.toLowerCase().includes(q) ||
        i.empCode.toLowerCase().includes(q) ||
        i.empName.toLowerCase().includes(q) ||
        i.reasonDetail.toLowerCase().includes(q)
      );
    });
  }, [items, searchTerm, deptFilter, reasonFilter, statusFilter]);

  // Active items (exclude cancelled) for KPI & Analytics
  const effectiveItems = useMemo(
    () => filteredItems.filter((i) => i.status !== 'cancelled'),
    [filteredItems],
  );

  const stats = useMemo(() => {
    const total = effectiveItems.length;
    const pending = effectiveItems.filter((i) => i.status === 'pending').length;
    const settled = effectiveItems.filter((i) => i.status === 'settled').length;
    const shortNotice = effectiveItems.filter((i) => i.termType === 'resignation' && i.noticeDays < 30).length;

    const avgTenure =
      total > 0 ? Math.round((effectiveItems.reduce((s, i) => s + i.tenureMonths, 0) / total) * 10) / 10 : 0;
    const earlyCount = effectiveItems.filter((i) => i.tenureMonths < 6).length;
    const earlyPct = total > 0 ? Math.round((earlyCount / total) * 100) : 0;

    // Top reason group
    const reasonCounts: Record<ReasonGroup, number> = {
      compensation: 0,
      environment: 0,
      personal: 0,
      career: 0,
      performance: 0,
    };
    effectiveItems.forEach((i) => {
      reasonCounts[i.reasonGroup] = (reasonCounts[i.reasonGroup] || 0) + 1;
    });
    let topReason: ReasonGroup = 'compensation';
    let topCount = -1;
    (Object.keys(reasonCounts) as ReasonGroup[]).forEach((k) => {
      if (reasonCounts[k] > topCount) {
        topCount = reasonCounts[k];
        topReason = k;
      }
    });
    const topPct = total > 0 ? Math.round((topCount / total) * 100) : 0;

    // Top dept
    const deptCounts: Record<string, number> = {};
    effectiveItems.forEach((i) => {
      deptCounts[i.dept] = (deptCounts[i.dept] || 0) + 1;
    });
    let topDept = '—';
    let topDeptCount = 0;
    Object.entries(deptCounts).forEach(([d, c]) => {
      if (c > topDeptCount) {
        topDeptCount = c;
        topDept = d;
      }
    });

    const pendingHandover = effectiveItems.filter((i) => !i.handoverDone && i.status !== 'settled').length;

    return {
      total,
      pending,
      settled,
      shortNotice,
      avgTenure,
      earlyCount,
      earlyPct,
      topReasonLabel: REASON_GROUP_META[topReason].label,
      topPct,
      topDept,
      topDeptCount,
      pendingHandover,
      reasonCounts,
    };
  }, [effectiveItems]);

  // Chart.js Refs
  const doughnutRef = useRef<HTMLCanvasElement | null>(null);
  const barRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (viewMode !== 'analytics') return;
    let doughnutChart: Chart | null = null;
    let barChart: Chart | null = null;

    if (doughnutRef.current) {
      const keys = Object.keys(REASON_GROUP_META) as ReasonGroup[];
      doughnutChart = new Chart(doughnutRef.current, {
        type: 'doughnut',
        data: {
          labels: keys.map((k) => REASON_GROUP_META[k].label),
          datasets: [
            {
              data: keys.map((k) => stats.reasonCounts[k] || 0),
              backgroundColor: keys.map((k) => REASON_GROUP_META[k].color),
              borderWidth: 2,
              borderColor: '#FFFFFF',
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'right', labels: { boxWidth: 12, font: { size: 11 } } },
          },
        },
      });
    }

    if (barRef.current) {
      const depts = Array.from(new Set(effectiveItems.map((i) => i.dept)));
      const lt6 = depts.map((d) => effectiveItems.filter((i) => i.dept === d && i.tenureMonths < 6).length);
      const m6to18 = depts.map(
        (d) => effectiveItems.filter((i) => i.dept === d && i.tenureMonths >= 6 && i.tenureMonths <= 18).length,
      );
      const gt18 = depts.map((d) => effectiveItems.filter((i) => i.dept === d && i.tenureMonths > 18).length);

      barChart = new Chart(barRef.current, {
        type: 'bar',
        data: {
          labels: depts,
          datasets: [
            { label: '< 6 tháng (Nghỉ sớm)', data: lt6, backgroundColor: '#EF4444' },
            { label: '6 – 18 tháng', data: m6to18, backgroundColor: '#F59E0B' },
            { label: '> 18 tháng', data: gt18, backgroundColor: '#3B82F6' },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { stacked: true },
            y: { stacked: true, beginAtZero: true, ticks: { stepSize: 1 } },
          },
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
          },
        },
      });
    }

    return () => {
      if (doughnutChart) doughnutChart.destroy();
      if (barChart) barChart.destroy();
    };
  }, [viewMode, effectiveItems, stats.reasonCounts]);

  const reasonTableRows = useMemo(() => {
    const keys = Object.keys(REASON_GROUP_META) as ReasonGroup[];
    return keys.map((k) => {
      const groupItems = effectiveItems.filter((i) => i.reasonGroup === k);
      const count = groupItems.length;
      const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
      const avgT = count > 0 ? Math.round((groupItems.reduce((s, x) => s + x.tenureMonths, 0) / count) * 10) / 10 : 0;
      return { key: k, meta: REASON_GROUP_META[k], count, pct, avgT };
    });
  }, [effectiveItems, stats.total]);

  const openAddModal = () => {
    setEditingItem(null);
    setFDecNo(`QĐTV-2026/${String(items.length + 1).padStart(2, '0')}`);
    setFTermType('resignation');
    setFEmpCode('NV007');
    setFEmpName('Nguyễn Thảo Vy');
    setFDept('Phòng Thiết Kế');
    setFPosition('Kiến trúc sư 3D');
    setFTenureMonths(6);
    setFReasonGroup('personal');
    setFReasonDetail('');
    setFSubmitDate('2026-12-10');
    setFLastWorkDate('2026-12-31');
    setFNoticeDays(21);
    setFHandoverDone(false);
    setFSettlementAmount(0);
    setFSigner('Ong Hữu Trung');
    setModalOpen(true);
  };

  const openEditModal = (it: TerminationDecisionRecord) => {
    setEditingItem(it);
    setFDecNo(it.decNo);
    setFTermType(it.termType);
    setFEmpCode(it.empCode);
    setFEmpName(it.empName);
    setFDept(it.dept);
    setFPosition(it.position);
    setFTenureMonths(it.tenureMonths);
    setFReasonGroup(it.reasonGroup);
    setFReasonDetail(it.reasonDetail);
    setFSubmitDate(it.submitDate);
    setFLastWorkDate(it.lastWorkDate);
    setFNoticeDays(it.noticeDays);
    setFHandoverDone(it.handoverDone);
    setFSettlementAmount(it.settlementAmount);
    setFSigner(it.signer);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const decNo = fDecNo.trim().toUpperCase();
    if (!decNo || !fEmpName.trim() || !fReasonDetail.trim()) {
      showToast('Vui lòng nhập đầy đủ Số QĐ, Tên nhân viên và Lý do chi tiết', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload: Omit<TerminationDecisionRecord, 'id'> = {
        decNo,
        termType: fTermType,
        empCode: fEmpCode.trim().toUpperCase(),
        empName: fEmpName.trim(),
        dept: fDept,
        position: fPosition.trim() || 'Nhân viên',
        tenureMonths: Number(fTenureMonths) || 0,
        reasonGroup: fReasonGroup,
        reasonDetail: fReasonDetail.trim(),
        submitDate: fSubmitDate,
        lastWorkDate: fLastWorkDate,
        noticeDays: Number(fNoticeDays) || 0,
        handoverDone: fHandoverDone,
        settlementAmount: Number(fSettlementAmount) || 0,
        status: editingItem ? editingItem.status : 'pending',
        signer: fSigner.trim() || 'Ong Hữu Trung',
      };

      if (editingItem) {
        await api.update(editingItem.id, payload);
        setItems((prev) => prev.map((x) => (x.id === editingItem.id ? { ...x, ...payload } : x)));
        showToast(`Đã cập nhật QĐ ${decNo}`);
      } else {
        await api.create(payload);
        setItems((prev) => [{ id: `TD-${Date.now().toString().slice(-4)}`, ...payload }, ...prev]);
        showToast(`Đã lập QĐ thôi việc ${decNo}`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu quyết định', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSign = async (it: TerminationDecisionRecord) => {
    setSaving(true);
    try {
      await api.approveAndSign(it.id, it.signer);
      setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, status: 'signed' } : x)));
      showToast(`Đã duyệt & ký ban hành ${it.decNo}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi duyệt ký', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelRetain = async (it: TerminationDecisionRecord) => {
    setSaving(true);
    try {
      await api.cancelAndRetain(it.id);
      setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, status: 'cancelled' } : x)));
      showToast(`Đã hủy QĐ ${it.decNo} — Giữ lại nhân sự ${it.empName}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSettleAndSync = async (it: TerminationDecisionRecord) => {
    setSaving(true);
    try {
      await api.settleAndSync(it);
      setItems((prev) =>
        prev.map((x) => (x.id === it.id ? { ...x, status: 'settled', handoverDone: true } : x)),
      );
      showToast(`Đã chốt công, thanh toán & đồng bộ ERP cho ${it.empName}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi chốt thanh lý', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.destroy(deleteTarget.id, deleteTarget.decNo);
      setItems((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      if (selectedId === deleteTarget.id) setSelectedId(null);
      showToast(`Đã xóa QĐ ${deleteTarget.decNo}`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filteredItems, null, 2));
      showToast(`Đã copy JSON (${filteredItems.length} hồ sơ thôi việc)`);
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
              background: '#FEF2F2',
              color: '#DC2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <UserMinus size={17} />
          </div>
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0F172A', lineHeight: 1.25 }}>
              2.4 Quản lý Quyết định Thôi việc &amp; Phân tích Lý do
            </div>
            <div style={{ fontSize: 12, color: '#64748B', marginTop: 1 }}>
              {stats.total} quyết định hiệu lực • {stats.pending} chờ duyệt ký • {stats.settled} đã chốt thanh lý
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
              placeholder="Tìm số QĐ, NV, lý do..."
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
            value={reasonFilter}
            onChange={(e) => setReasonFilter(e.target.value as 'all' | ReasonGroup)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả nhóm lý do</option>
            {(Object.keys(REASON_GROUP_META) as ReasonGroup[]).map((k) => (
              <option key={k} value={k}>{REASON_GROUP_META[k].label}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | TerminationStatus)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ duyệt ký</option>
            <option value="signed">Đã ký ban hành</option>
            <option value="settled">Đã chốt &amp; thanh toán</option>
            <option value="cancelled">Đã hủy - Giữ lại</option>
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
              <List size={13} /> Danh sách QĐ
            </button>
            <button
              type="button"
              onClick={() => setViewMode('analytics')}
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
                background: viewMode === 'analytics' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'analytics' ? '#0F172A' : '#64748B',
              }}
            >
              <BarChart3 size={13} /> Thống kê &amp; Lý do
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
              background: '#DC2626',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Plus size={14} /> Lập QĐ thôi việc
          </button>
        </div>
      </div>

      {/* 4 KPI Cards (excluding cancelled) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Tổng hồ sơ thôi việc</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>{stats.total} hồ sơ</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            Chờ ký: {stats.pending} • Đã chốt: {stats.settled}
          </div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Chờ Giám đốc duyệt ký</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#B45309', marginTop: 4 }}>{stats.pending} hồ sơ</div>
          <div style={{ fontSize: 11.5, color: stats.shortNotice > 0 ? '#DC2626' : '#64748B', marginTop: 3, fontWeight: stats.shortNotice > 0 ? 600 : 400 }}>
            {stats.shortNotice > 0 ? `⚠ ${stats.shortNotice} trường hợp báo trước < 30 ngày` : 'Tuân thủ đủ 30 ngày báo trước'}
          </div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Nguyên nhân hàng đầu</div>
          <div style={{ fontSize: 16.5, fontWeight: 700, color: '#2563EB', marginTop: 6 }}>{stats.topReasonLabel}</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            Chiếm tỷ trọng <strong>{stats.topPct}%</strong> hồ sơ nghỉ việc
          </div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Thâm niên TB khi nghỉ</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>{stats.avgTenure} tháng</div>
          <div style={{ fontSize: 11.5, color: '#DC2626', marginTop: 3, fontWeight: 600 }}>
            Nghỉ sớm (&lt; 6T): {stats.earlyCount} NV ({stats.earlyPct}%)
          </div>
        </div>
      </div>

      {/* View 1: Table */}
      {viewMode === 'table' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, overflow: 'hidden' }}>
          <div
            style={{
              padding: '10px 14px',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#F8FAFC',
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>
              Sổ quyết định thôi việc ({filteredItems.length}/{items.length})
            </div>
            <button
              type="button"
              onClick={handleCopyJson}
              style={{
                height: 28,
                padding: '0 10px',
                borderRadius: 6,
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
              <Copy size={13} /> Copy JSON (NocoBase)
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569' }}>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Số QĐ &amp; Hình thức</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Nhân sự &amp; Thâm niên</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Nhóm lý do &amp; Chi tiết</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Ngày nghỉ &amp; Báo trước</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Bàn giao &amp; Quyết toán</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((it) => {
                  const tMeta = TERM_TYPE_META[it.termType];
                  const rMeta = REASON_GROUP_META[it.reasonGroup];
                  const sMeta = TERM_STATUS_META[it.status];
                  const shortNotice = it.termType === 'resignation' && it.noticeDays < 30;
                  return (
                    <tr
                      key={it.id}
                      onClick={() => setSelectedId(it.id)}
                      style={{
                        borderBottom: '1px solid #F1F5F9',
                        cursor: 'pointer',
                        background: selectedId === it.id ? '#FEF2F2' : '#FFFFFF',
                      }}
                    >
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0F172A' }}>{it.decNo}</div>
                        <span style={{ display: 'inline-block', marginTop: 3, padding: '1px 7px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: tMeta.bg, color: tMeta.text }}>
                          {tMeta.label}
                        </span>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>
                          {it.empName} <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#64748B' }}>({it.empCode})</span>
                        </div>
                        <div style={{ fontSize: 11.5, color: '#64748B' }}>
                          {it.dept} • Thâm niên:{' '}
                          <strong style={{ color: it.tenureMonths < 6 ? '#DC2626' : '#0F172A' }}>
                            {it.tenureMonths} tháng
                          </strong>
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px', maxWidth: 280 }}>
                        <div style={{ fontWeight: 600, color: rMeta.color }}>{rMeta.label}</div>
                        <div style={{ fontSize: 11.5, color: '#475569', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {it.reasonDetail}
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{it.lastWorkDate}</div>
                        <div style={{ fontSize: 11.5, fontWeight: 600, color: shortNotice ? '#DC2626' : '#64748B' }}>
                          Báo trước {it.noticeDays} ngày {shortNotice && '⚠'}
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: it.handoverDone ? '#059669' : '#B45309' }}>
                          {it.handoverDone ? '✓ Đã bàn giao' : 'Chưa bàn giao'}
                        </div>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: '#0F172A' }}>
                          {it.settlementAmount.toLocaleString('vi-VN')} đ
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

      {/* View 2: Analytics & Charts */}
      {viewMode === 'analytics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* 3 Insight Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
            <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 12, padding: 13 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#991B1B' }}>Điểm nóng biến động nhân sự</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#B91C1C', marginTop: 4 }}>{stats.topDept}</div>
              <div style={{ fontSize: 12, color: '#7F1D1D', marginTop: 2 }}>
                {stats.topDeptCount} hồ sơ nghỉ việc trong kỳ theo dõi
              </div>
            </div>

            <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 12, padding: 13 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#92400E' }}>Tỷ lệ nghỉ sớm (&lt; 6 tháng)</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#B45309', marginTop: 4 }}>
                {stats.earlyPct}% ({stats.earlyCount} / {stats.total} NV)
              </div>
              <div style={{ fontSize: 12, color: '#78350F', marginTop: 2 }}>
                Cần tăng cường phỏng vấn thử việc &amp; kèm cặp tuần đầu
              </div>
            </div>

            <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 12, padding: 13 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#1E40AF' }}>Chưa hoàn tất bàn giao trước thanh toán</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#1D4ED8', marginTop: 4 }}>
                {stats.pendingHandover} hồ sơ
              </div>
              <div style={{ fontSize: 12, color: '#1E3A8A', marginTop: 2 }}>
                Yêu cầu xác nhận trả đồ nghề / tài liệu trước khi chốt lương
              </div>
            </div>
          </div>

          {/* 2 Charts */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 14 }}>
            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 14 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A', marginBottom: 10 }}>
                Cơ cấu nhóm lý do thôi việc (Exit Interview)
              </div>
              <div className="h-64" style={{ height: 256, position: 'relative' }}>
                <canvas ref={doughnutRef} />
              </div>
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 14 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A', marginBottom: 10 }}>
                Nghỉ việc theo Bộ phận &amp; Thâm niên
              </div>
              <div className="h-64" style={{ height: 256, position: 'relative' }}>
                <canvas ref={barRef} />
              </div>
            </div>
          </div>

          {/* Detailed Reason Analysis Table */}
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '10px 14px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
              Phân tích chi tiết theo Nhóm lý do &amp; Đề xuất giữ người
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569' }}>
                    <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Nhóm lý do</th>
                    <th style={{ textAlign: 'center', padding: '9px 12px', fontWeight: 600 }}>Số NV</th>
                    <th style={{ textAlign: 'center', padding: '9px 12px', fontWeight: 600 }}>Tỷ trọng</th>
                    <th style={{ textAlign: 'center', padding: '9px 12px', fontWeight: 600 }}>Thâm niên TB</th>
                    <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Khuyến nghị hành động giữ người</th>
                  </tr>
                </thead>
                <tbody>
                  {reasonTableRows.map((row) => (
                    <tr key={row.key} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '9px 12px', fontWeight: 700, color: row.meta.color }}>{row.meta.label}</td>
                      <td style={{ padding: '9px 12px', textAlign: 'center', fontWeight: 700 }}>{row.count}</td>
                      <td style={{ padding: '9px 12px', textAlign: 'center', fontWeight: 600 }}>{row.pct}%</td>
                      <td style={{ padding: '9px 12px', textAlign: 'center' }}>{row.avgT} tháng</td>
                      <td style={{ padding: '9px 12px', color: '#334155' }}>{row.meta.recommendation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Right Detail Drawer */}
      {selectedItem && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 900, background: 'rgba(15,23,42,0.35)', display: 'flex', justifyContent: 'flex-end' }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 470, height: '100%', background: '#FFFFFF', display: 'flex', flexDirection: 'column', boxShadow: '-10px 0 30px rgba(15,23,42,0.15)' }}
          >
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontFamily: 'monospace', fontSize: 12.5, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#FEF2F2', color: '#DC2626' }}>
                  {selectedItem.decNo}
                </span>
                <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: TERM_STATUS_META[selectedItem.status].bg, color: TERM_STATUS_META[selectedItem.status].text }}>
                  {TERM_STATUS_META[selectedItem.status].label}
                </span>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* Official Document Preview */}
              <div style={{ border: '1px solid #CBD5E1', borderRadius: 10, padding: 14, background: '#FFFDF9' }}>
                <div style={{ textAlign: 'center', borderBottom: '1px dashed #CBD5E1', paddingBottom: 8, marginBottom: 10 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase' }}>CÔNG TY TNHH XD NỘI THẤT SĨ TẤN</div>
                  <div style={{ fontSize: 14, fontWeight: 800, marginTop: 6 }}>QUYẾT ĐỊNH CHẤM DỨT HĐLĐ</div>
                  <div style={{ fontSize: 12, color: '#64748B' }}>Số: {selectedItem.decNo}</div>
                </div>
                <div style={{ fontSize: 12.5, lineHeight: 1.6, color: '#334155' }}>
                  <div>
                    <strong>Nhân sự:</strong> {selectedItem.empName} ({selectedItem.empCode}) — {selectedItem.position}, {selectedItem.dept}.
                  </div>
                  <div>
                    <strong>Hình thức:</strong> {TERM_TYPE_META[selectedItem.termType].label}
                  </div>
                  <div>
                    <strong>Ngày làm việc cuối cùng:</strong> {selectedItem.lastWorkDate} (Báo trước {selectedItem.noticeDays} ngày)
                  </div>
                  <div style={{ marginTop: 6 }}>
                    <strong>Exit Interview ({REASON_GROUP_META[selectedItem.reasonGroup].label}):</strong>{' '}
                    {selectedItem.reasonDetail}
                  </div>
                </div>
              </div>

              {/* Checklist */}
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <ClipboardCheck size={15} color="#059669" /> Checklist thanh lý &amp; Đồng bộ ERP
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5 }}>
                  <div>• Bàn giao đồ nghề / hồ sơ: <strong>{selectedItem.handoverDone ? 'Đã hoàn tất' : 'Chưa bàn giao'}</strong></div>
                  <div>• Quyết toán lương &amp; phép tồn: <strong>{selectedItem.settlementAmount.toLocaleString('vi-VN')} đ</strong></div>
                  <div>• Khóa mã chấm công &amp; thanh lý HĐLĐ: <strong>{selectedItem.status === 'settled' ? 'Đã đồng bộ' : 'Chờ chốt thanh toán'}</strong></div>
                </div>
              </div>
            </div>

            <div style={{ padding: '12px 16px', borderTop: '1px solid #E2E8F0', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedItem)}
                style={{ height: 34, padding: '0 11px', borderRadius: 8, border: '1px solid #FECACA', background: '#FEF2F2', color: '#B91C1C', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <Trash2 size={14} /> Xóa
              </button>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                <button
                  type="button"
                  onClick={() => openEditModal(selectedItem)}
                  style={{ height: 34, padding: '0 11px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <Edit3 size={13} /> Sửa
                </button>
                {selectedItem.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleCancelRetain(selectedItem)}
                      style={{ height: 34, padding: '0 11px', borderRadius: 8, border: '1px solid #A7F3D0', background: '#ECFDF5', color: '#047857', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <UserCheck size={14} /> Giữ lại (Hủy QĐ)
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSign(selectedItem)}
                      style={{ height: 34, padding: '0 13px', borderRadius: 8, border: 'none', background: '#2563EB', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <FileSignature size={14} /> Duyệt &amp; Ký
                    </button>
                  </>
                )}
                {selectedItem.status === 'signed' && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSettleAndSync(selectedItem)}
                    style={{ height: 34, padding: '0 13px', borderRadius: 8, border: 'none', background: '#059669', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <DollarSign size={14} /> Chốt công &amp; Thanh toán
                  </button>
                )}
              </div>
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
            style={{ width: '100%', maxWidth: 600, background: '#FFFFFF', borderRadius: 14, overflow: 'hidden', boxShadow: '0 20px 45px rgba(15,23,42,0.2)' }}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 700 }}>
                {editingItem ? `Cập nhật QĐ thôi việc (${editingItem.decNo})` : 'Lập quyết định thôi việc mới'}
              </div>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, maxHeight: '75vh', overflowY: 'auto' }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Số QĐ *</label>
                <input type="text" value={fDecNo} onChange={(e) => setFDecNo(e.target.value.toUpperCase())} className="input" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Hình thức</label>
                <select value={fTermType} onChange={(e) => setFTermType(e.target.value as TerminationType)} className="input">
                  {(Object.keys(TERM_TYPE_META) as TerminationType[]).map((k) => (
                    <option key={k} value={k}>{TERM_TYPE_META[k].label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mã nhân viên *</label>
                <input type="text" value={fEmpCode} onChange={(e) => setFEmpCode(e.target.value.toUpperCase())} className="input" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Họ và tên *</label>
                <input type="text" value={fEmpName} onChange={(e) => setFEmpName(e.target.value)} className="input" required />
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
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Thâm niên (tháng)</label>
                <input type="number" min={0} value={fTenureMonths} onChange={(e) => setFTenureMonths(Number(e.target.value))} className="input" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Nhóm lý do Exit Interview</label>
                <select value={fReasonGroup} onChange={(e) => setFReasonGroup(e.target.value as ReasonGroup)} className="input">
                  {(Object.keys(REASON_GROUP_META) as ReasonGroup[]).map((k) => (
                    <option key={k} value={k}>{REASON_GROUP_META[k].label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ngày làm việc cuối *</label>
                <input type="date" value={fLastWorkDate} onChange={(e) => setFLastWorkDate(e.target.value)} className="input" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Số ngày báo trước</label>
                <input type="number" min={0} value={fNoticeDays} onChange={(e) => setFNoticeDays(Number(e.target.value))} className="input" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Quyết toán cuối kỳ (VNĐ)</label>
                <input type="number" min={0} value={fSettlementAmount} onChange={(e) => setFSettlementAmount(Number(e.target.value))} className="input" />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Chi tiết lý do &amp; Exit Interview *</label>
                <textarea rows={3} value={fReasonDetail} onChange={(e) => setFReasonDetail(e.target.value)} className="input" style={{ height: 'auto', padding: 9 }} required />
              </div>
            </div>

            <div style={{ padding: '12px 18px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end', gap: 8, background: '#F8FAFC' }}>
              <button type="button" disabled={saving} onClick={() => setModalOpen(false)} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Hủy
              </button>
              <button type="submit" disabled={saving} style={{ height: 34, padding: '0 16px', borderRadius: 8, border: 'none', background: '#DC2626', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                {saving ? 'Đang lưu...' : 'Lưu quyết định'}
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
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Xác nhận xóa QĐ thôi việc</div>
            <div style={{ fontSize: 13, color: '#475569', marginBottom: 16 }}>
              Bạn có chắc muốn xóa quyết định <strong>{deleteTarget.decNo}</strong> không?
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

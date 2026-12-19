'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  UserPlus,
  Search,
  X,
  Plus,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Flame,
  TrendingUp,
  Edit3,
  Trash2,
  PauseCircle,
  CheckCheck,
  Users,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  RecruitmentRequestApiService,
  RecruitmentRequestRecord,
  RecruitmentReason,
  RecruitmentPriority,
  RecruitmentRequestStatus,
  REC_REASON_META,
  REC_PRIORITY_META,
  REC_STATUS_META,
} from '@/lib/recruitmentRequestApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
  currentUserId?: string;
  currentUserName?: string;
}

type ViewMode = 'table' | 'progress';

function normalizeViText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export default function RecruitmentRequestsMasterModule({
  specData,
  onSuiteAction,
  currentUserId,
  currentUserName,
}: Props) {
  const api = useMemo(
    () => new RecruitmentRequestApiService({ specData, suiteAction: onSuiteAction }),
    [specData, onSuiteAction],
  );

  const [requests, setRequests] = useState<RecruitmentRequestRecord[]>(() => api.listSync());
  useEffect(() => {
    setRequests(api.listSync());
  }, [api]);

  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | RecruitmentPriority>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | RecruitmentRequestStatus>('all');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedReq = useMemo(() => requests.find((r) => r.id === selectedId) || null, [requests, selectedId]);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReq, setEditingReq] = useState<RecruitmentRequestRecord | null>(null);
  const [fReqCode, setFReqCode] = useState('');
  const [fPosition, setFPosition] = useState('');
  const [fQualId, setFQualId] = useState('');
  const [fDept, setFDept] = useState('Xưởng Sản Xuất');
  const [fRequester, setFRequester] = useState('');
  const [fReason, setFReason] = useState<RecruitmentReason>('new_headcount');
  const [fQuantity, setFQuantity] = useState<number>(1);
  const [fFilledCount, setFFilledCount] = useState<number>(0);
  const [fPriority, setFPriority] = useState<RecruitmentPriority>('high');
  const [fSalaryRange, setFSalaryRange] = useState('');
  const [fDeadline, setFDeadline] = useState('2027-01-15');
  const [fChannels, setFChannels] = useState('TopCV, Facebook Nhóm thợ');
  const [fConditions, setFConditions] = useState('');
  const [requesterOpen, setRequesterOpen] = useState(false);
  const [showNewPosForm, setShowNewPosForm] = useState(false);
  const [newPosName, setNewPosName] = useState('');
  const [newPosCode, setNewPosCode] = useState('');
  const [creatingPos, setCreatingPos] = useState(false);
  const [extraPositions, setExtraPositions] = useState<
    { position_id: string; position_name: string; code?: string; department_id?: string; status?: string }[]
  >([]);

  const [condPickerOpen, setCondPickerOpen] = useState(false);
  const [condSearch, setCondSearch] = useState('');
  const [showNewCondForm, setShowNewCondForm] = useState(false);
  const [newCondName, setNewCondName] = useState('');
  const [newCondVal, setNewCondVal] = useState('');
  const [newCondDeptId, setNewCondDeptId] = useState('');
  const [newCondPositionId, setNewCondPositionId] = useState('');
  const [newCondQualId, setNewCondQualId] = useState('');
  const [newCondLevel, setNewCondLevel] = useState('Bắt buộc');
  const [creatingCond, setCreatingCond] = useState(false);
  const [extraConditions, setExtraConditions] = useState<
    {
      rc_id: string;
      code: string;
      name: string;
      grp: string;
      level: string;
      val: string;
      dept_id?: string;
      position_id?: string;
      qual_id?: string;
    }[]
  >([]);

  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<RecruitmentRequestRecord | null>(null);

  // Toast
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  const deptMapById = useMemo(() => {
    const map = new Map<string, string>();
    (specData?.departments || []).forEach((d) => {
      if (d.dept_id && d.dept_name) map.set(d.dept_id, d.dept_name);
    });
    return map;
  }, [specData?.departments]);

  const deptIdByName = useMemo(() => {
    const map = new Map<string, string>();
    (specData?.departments || []).forEach((d) => {
      if (d.dept_id && d.dept_name) map.set(d.dept_name, d.dept_id);
    });
    return map;
  }, [specData?.departments]);

  const deptOptions = useMemo(() => {
    const set = new Set<string>();
    const catalogDepts = (specData?.departments || []).filter((d) => d.status !== 'INACTIVE');
    catalogDepts.forEach((d) => {
      if (d.dept_name) set.add(d.dept_name);
    });
    if (set.size === 0) {
      [
        'Xưởng Sản Xuất',
        'Thi công Công trình',
        'Kinh doanh & Sales Admin',
        'Kế toán - Hành chính',
        'Phòng Thiết Kế',
      ].forEach((d) => set.add(d));
    }
    requests.forEach((r) => {
      if (r.dept) set.add(r.dept);
    });
    return Array.from(set);
  }, [specData?.departments, requests]);

  const selectedDeptId = useMemo(() => deptIdByName.get(fDept) || '', [deptIdByName, fDept]);

  const getPositionsForDept = (deptName: string) => {
    const dId = deptIdByName.get(deptName) || '';
    const all = [...(specData?.positions || []), ...extraPositions];
    const seen = new Set<string>();
    const list: { position_id: string; position_name: string }[] = [];
    for (const p of all) {
      if (p.status === 'inactive') continue;
      if (dId && p.department_id && p.department_id !== dId) continue;
      if (!p.position_name || seen.has(p.position_name)) continue;
      seen.add(p.position_name);
      list.push({ position_id: p.position_id, position_name: p.position_name });
    }
    return list;
  };

  const positionsForSelectedDept = useMemo(() => {
    const list = getPositionsForDept(fDept);
    if (fPosition && !list.some((p) => p.position_name === fPosition)) {
      return [{ position_id: 'CUSTOM', position_name: fPosition }, ...list];
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specData?.positions, extraPositions, fDept, deptIdByName, fPosition]);

  const selectedPositionId = useMemo(() => {
    if (!fPosition) return '';
    const allPos = [...(specData?.positions || []), ...extraPositions];
    const exact = selectedDeptId
      ? allPos.find((p) => p.position_name === fPosition && p.department_id === selectedDeptId)
      : undefined;
    const anyMatch = allPos.find((p) => p.position_name === fPosition);
    return (exact || anyMatch)?.position_id || '';
  }, [specData?.positions, extraPositions, fPosition, selectedDeptId]);

  const allConditionCatalog = useMemo(() => {
    const combined = [...(specData?.recruitmentConditions || []), ...extraConditions];
    const seen = new Set<string>();
    return combined.filter((c) => {
      const key = `${c.code}:${c.name}`;
      if (seen.has(key)) return false;
      seen.add(key);
      if (c.dept_id && selectedDeptId && c.dept_id !== selectedDeptId) return false;
      if (c.position_id && selectedPositionId && c.position_id !== selectedPositionId) return false;
      if (c.qual_id && fQualId && c.qual_id !== fQualId) return false;
      return true;
    });
  }, [specData?.recruitmentConditions, extraConditions, selectedDeptId, selectedPositionId, fQualId]);

  const employeeOptions = useMemo(() => {
    return (specData?.employees || [])
      .filter((e) => e.full_name && (e.status || '').toUpperCase() !== 'RESIGNED')
      .map((e) => ({
        empId: e.emp_id,
        fullName: e.full_name,
        deptName: deptMapById.get(e.dept_id) || e.dept_id || '',
      }));
  }, [specData?.employees, deptMapById]);

  const currentEmp = useMemo(() => {
    if (currentUserId) {
      const byId = employeeOptions.find((e) => e.empId === currentUserId);
      if (byId) return byId;
    }
    if (currentUserName) {
      const norm = normalizeViText(currentUserName);
      const byName = employeeOptions.find((e) => normalizeViText(e.fullName) === norm);
      if (byName) return byName;
    }
    return null;
  }, [employeeOptions, currentUserId, currentUserName]);

  const filteredEmployees = useMemo(() => {
    const q = normalizeViText(fRequester);
    if (!q) return employeeOptions.slice(0, 12);
    return employeeOptions
      .filter(
        (e) =>
          normalizeViText(e.fullName).includes(q) ||
          normalizeViText(e.empId).includes(q) ||
          normalizeViText(e.deptName).includes(q),
      )
      .slice(0, 12);
  }, [employeeOptions, fRequester]);

  const filteredRequests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return requests.filter((r) => {
      if (deptFilter !== 'all' && r.dept !== deptFilter) return false;
      if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.reqCode.toLowerCase().includes(q) ||
        r.position.toLowerCase().includes(q) ||
        r.requester.toLowerCase().includes(q) ||
        r.conditions.toLowerCase().includes(q)
      );
    });
  }, [requests, searchTerm, deptFilter, priorityFilter, statusFilter]);

  const activeRequests = useMemo(() => requests.filter((r) => r.status !== 'paused'), [requests]);
  const pendingList = useMemo(() => requests.filter((r) => r.status === 'pending'), [requests]);
  const recruitingList = useMemo(() => requests.filter((r) => r.status === 'recruiting'), [requests]);

  const stats = useMemo(() => {
    const totalCount = activeRequests.length;
    const totalQty = activeRequests.reduce((s, r) => s + r.quantity, 0);
    const totalFilled = activeRequests.reduce((s, r) => s + r.filledCount, 0);
    const pendingCount = activeRequests.filter((r) => r.status === 'pending').length;
    const recruitingCount = activeRequests.filter((r) => r.status === 'recruiting').length;
    const urgentCount = activeRequests.filter((r) => r.status === 'recruiting' && r.priority === 'urgent').length;
    const fillPct = totalQty > 0 ? Math.round((totalFilled / totalQty) * 100) : 0;
    const totalCv = activeRequests.reduce((s, r) => s + r.candidatesCount, 0);
    return { totalCount, totalQty, totalFilled, pendingCount, recruitingCount, urgentCount, fillPct, totalCv };
  }, [activeRequests]);

  const openAddModal = () => {
    setEditingReq(null);
    setFReqCode(`YCTD-2026/${String(requests.length + 1).padStart(2, '0')}`);
    const defaultDept =
      currentEmp?.deptName && deptOptions.includes(currentEmp.deptName)
        ? currentEmp.deptName
        : deptOptions[0] || '';
    const defaultPositions = getPositionsForDept(defaultDept);
    setFDept(defaultDept);
    setFPosition(defaultPositions[0]?.position_name || '');
    setFQualId('');
    setFRequester(currentEmp?.fullName || currentUserName || '');
    setRequesterOpen(false);
    setShowNewPosForm(false);
    setNewPosName('');
    setNewPosCode('');
    setShowNewCondForm(false);
    setCondPickerOpen(false);
    setCondSearch('');
    setNewCondName('');
    setNewCondVal('');
    setFReason('new_headcount');
    setFQuantity(1);
    setFFilledCount(0);
    setFPriority('high');
    setFSalaryRange('14 - 18 triệu');
    setFDeadline('2027-01-15');
    setFChannels('TopCV, Facebook Nhóm thợ');
    setFConditions('');
    setModalOpen(true);
  };

  const openEditModal = (r: RecruitmentRequestRecord) => {
    setEditingReq(r);
    setFReqCode(r.reqCode);
    setFPosition(r.position);
    setFQualId(r.qualId || '');
    setFDept(r.dept);
    setFRequester(r.requester);
    setRequesterOpen(false);
    setShowNewPosForm(false);
    setNewPosName('');
    setNewPosCode('');
    setShowNewCondForm(false);
    setCondPickerOpen(false);
    setCondSearch('');
    setNewCondName('');
    setNewCondVal('');
    setFReason(r.reason);
    setFQuantity(r.quantity);
    setFFilledCount(r.filledCount);
    setFPriority(r.priority);
    setFSalaryRange(r.salaryRange);
    setFDeadline(r.deadline);
    setFChannels(r.channels);
    setFConditions(r.conditions);
    setModalOpen(true);
  };

  const getAutoPositionCode = (deptName: string) => {
    const deptObj = (specData?.departments || []).find((d) => d.dept_name === deptName);
    const prefix = (
      deptObj?.code ||
      deptObj?.dept_id?.replace(/^DEPT_/, '').replace(/_/g, '-') ||
      'VT'
    )
      .trim()
      .toUpperCase();
    const dId = deptObj?.dept_id || '';
    const allPos = [...(specData?.positions || []), ...extraPositions];
    const usedCodes = new Set(allPos.map((p) => (p.code || '').toUpperCase()).filter(Boolean));
    const deptCount = allPos.filter((p) => !dId || p.department_id === dId).length;
    let seq = deptCount + 1;
    let candidate = `${prefix}-${String(seq).padStart(2, '0')}`;
    while (usedCodes.has(candidate)) {
      seq += 1;
      candidate = `${prefix}-${String(seq).padStart(2, '0')}`;
    }
    return candidate;
  };

  const handleDeptChange = (nextDept: string) => {
    setFDept(nextDept);
    const nextPositions = getPositionsForDept(nextDept);
    if (!editingReq) {
      setFPosition(nextPositions[0]?.position_name || '');
    } else if (nextPositions.length > 0 && !nextPositions.some((p) => p.position_name === fPosition)) {
      setFPosition(nextPositions[0].position_name);
    }
    if (showNewPosForm) {
      setNewPosCode(getAutoPositionCode(nextDept));
    }
  };

  const handleQuickCreatePosition = async () => {
    const posName = newPosName.trim();
    if (!posName) {
      showToast('Vui lòng nhập tên vị trí mới', 'error');
      return;
    }
    const rawCode = (newPosCode.trim() || getAutoPositionCode(fDept)).toUpperCase();
    const positionId = `POS_${rawCode.replace(/[^A-Z0-9]/g, '_')}`;
    const dId = selectedDeptId || 'DEPT_TK';

    setCreatingPos(true);
    try {
      await onSuiteAction(
        {
          action: 'CREATE_POSITION',
          positionId,
          code: rawCode,
          positionName: posName,
          departmentId: dId,
        },
        `Đã thêm vị trí "${posName}" vào danh mục`,
      );
      setExtraPositions((prev) => [
        ...prev,
        { position_id: positionId, position_name: posName, code: rawCode, department_id: dId, status: 'active' },
      ]);
      setFPosition(posName);
      setNewPosName('');
      setNewPosCode('');
      setShowNewPosForm(false);
      showToast(`Đã thêm vị trí "${posName}" vào danh mục`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tạo vị trí mới', 'error');
    } finally {
      setCreatingPos(false);
    }
  };

  const formatConditionLine = (c: { name: string; val: string }) =>
    c.val ? `- ${c.name}: ${c.val}` : `- ${c.name}`;

  const isConditionSelected = (c: { name: string; val: string }) => {
    const line = formatConditionLine(c);
    return fConditions.includes(line) || fConditions.includes(c.name);
  };

  const handleToggleConditionChip = (c: { name: string; val: string }) => {
    const line = formatConditionLine(c);
    if (fConditions.includes(line)) {
      const next = fConditions
        .split('\n')
        .filter((l) => l.trim() !== line)
        .join('\n')
        .trim();
      setFConditions(next);
    } else {
      setFConditions((prev) => (prev.trim() ? `${prev.trim()}\n${line}` : line));
    }
  };

  const handleQuickCreateCondition = async () => {
    const name = newCondName.trim();
    const val = newCondVal.trim();
    if (!name || !val) {
      showToast('Vui lòng nhập Tên điều kiện và Tiêu chuẩn / Mô tả', 'error');
      return;
    }
    const code = `TD-${String((specData?.recruitmentConditions?.length || 0) + extraConditions.length + 1).padStart(2, '0')}`;
    const rcId = `RC-${Date.now().toString().slice(-4)}`;
    const scopeParts: string[] = [];
    if (newCondDeptId) scopeParts.push(deptMapById.get(newCondDeptId) || newCondDeptId);
    if (newCondPositionId) {
      const posObj = [...(specData?.positions || []), ...extraPositions].find((p) => p.position_id === newCondPositionId);
      scopeParts.push(posObj?.position_name || newCondPositionId);
    }
    if (newCondQualId) {
      const qObj = (specData?.qualifications || []).find((qItem) => qItem.qual_id === newCondQualId);
      scopeParts.push(qObj?.name || newCondQualId);
    }
    const groupLabel = scopeParts.length > 0 ? scopeParts.join(' • ') : 'Tất cả bộ phận';

    setCreatingCond(true);
    try {
      await onSuiteAction(
        {
          action: 'CREATE_RECRUITMENT_CONDITION',
          rcId,
          code,
          name,
          value: val,
          group: groupLabel,
          deptId: newCondDeptId,
          positionId: newCondPositionId,
          qualId: newCondQualId,
          level: newCondLevel,
        },
        `Đã thêm điều kiện "${name}" vào danh mục`,
      );
      const created = {
        rc_id: rcId,
        code,
        name,
        grp: groupLabel,
        level: newCondLevel,
        val,
        dept_id: newCondDeptId,
        position_id: newCondPositionId,
        qual_id: newCondQualId,
      };
      setExtraConditions((prev) => [...prev, created]);
      const line = formatConditionLine(created);
      setFConditions((prev) => (prev.trim() ? `${prev.trim()}\n${line}` : line));
      setNewCondName('');
      setNewCondVal('');
      setShowNewCondForm(false);
      showToast(`Đã thêm điều kiện "${name}" vào danh mục`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tạo điều kiện mới', 'error');
    } finally {
      setCreatingCond(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const reqCode = fReqCode.trim().toUpperCase();
    const qty = Math.max(1, Number(fQuantity) || 1);
    const filled = Math.max(0, Number(fFilledCount) || 0);
    if (!reqCode || !fPosition.trim() || !fConditions.trim()) {
      showToast('Vui lòng nhập đầy đủ Mã YC, Vị trí cần tuyển và Điều kiện tuyển dụng', 'error');
      return;
    }
    if (filled > qty) {
      showToast('Số lượng đã tuyển không được lớn hơn chỉ tiêu cần tuyển', 'error');
      return;
    }

    setSaving(true);
    try {
      const qualObj = (specData?.qualifications || []).find((qItem) => qItem.qual_id === fQualId);
      const payload: Omit<RecruitmentRequestRecord, 'id'> = {
        reqCode,
        position: fPosition.trim(),
        qualId: fQualId,
        qualification: qualObj?.name || '',
        dept: fDept,
        requester: fRequester.trim() || 'Trưởng bộ phận',
        reason: fReason,
        quantity: qty,
        filledCount: filled,
        priority: fPriority,
        salaryRange: fSalaryRange.trim() || 'Thỏa thuận',
        deadline: fDeadline,
        candidatesCount: editingReq?.candidatesCount ?? 0,
        interviewCount: editingReq?.interviewCount ?? 0,
        channels: fChannels.trim(),
        conditions: fConditions.trim(),
        status: editingReq ? (filled >= qty ? 'completed' : editingReq.status) : 'pending',
      };

      if (editingReq) {
        await api.update(editingReq.id, payload);
        setRequests((prev) => prev.map((x) => (x.id === editingReq.id ? { ...x, ...payload } : x)));
        showToast(`Đã cập nhật yêu cầu ${reqCode}`);
      } else {
        await api.create(payload);
        setRequests((prev) => [{ id: `REQ-${Date.now().toString().slice(-6)}`, ...payload }, ...prev]);
        showToast(`Đã tạo yêu cầu ${reqCode}`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu yêu cầu', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (r: RecruitmentRequestRecord) => {
    setSaving(true);
    try {
      await api.approveAndOpen(r.id);
      setRequests((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: 'recruiting' } : x)));
      showToast(`Đã duyệt & mở tuyển dụng ${r.reqCode}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi phê duyệt', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePause = async (r: RecruitmentRequestRecord) => {
    setSaving(true);
    try {
      await api.pauseRequest(r.id);
      setRequests((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: 'paused' } : x)));
      showToast(`Đã tạm hoãn yêu cầu ${r.reqCode}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tạm hoãn', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleIncrementFilled = async (r: RecruitmentRequestRecord) => {
    setSaving(true);
    try {
      await api.incrementFilled(r.id);
      const nextFilled = Math.min(r.quantity, r.filledCount + 1);
      const nextStatus: RecruitmentRequestStatus = nextFilled >= r.quantity ? 'completed' : 'recruiting';
      setRequests((prev) =>
        prev.map((x) => (x.id === r.id ? { ...x, filledCount: nextFilled, status: nextStatus } : x)),
      );
      showToast(
        nextStatus === 'completed'
          ? `Đã tuyển đủ ${nextFilled}/${r.quantity} cho ${r.reqCode} (Hoàn thành)`
          : `Đã cập nhật nhận việc ${nextFilled}/${r.quantity} cho ${r.reqCode}`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async (r: RecruitmentRequestRecord) => {
    setSaving(true);
    try {
      await api.completeRequest(r.id);
      setRequests((prev) =>
        prev.map((x) => (x.id === r.id ? { ...x, filledCount: x.quantity, status: 'completed' } : x)),
      );
      showToast(`Đã chốt tuyển đủ cho ${r.reqCode}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi chốt tuyển đủ', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const prevRequests = requests;
    const prevSelectedId = selectedId;

    setSaving(true);
    setDeleteTarget(null);
    setRequests((prev) => prev.filter((x) => x.id !== target.id));
    if (selectedId === target.id) setSelectedId(null);

    try {
      await api.destroy(target.id, target.reqCode);
      showToast(`Đã xóa yêu cầu ${target.reqCode}`);
    } catch (err) {
      setRequests(prevRequests);
      setSelectedId(prevSelectedId);
      showToast(err instanceof Error ? err.message : 'Không thể xóa', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filteredRequests, null, 2));
      showToast(`Đã copy JSON (${filteredRequests.length} yêu cầu tuyển dụng)`);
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
              background: '#EFF6FF',
              color: '#2563EB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <UserPlus size={17} />
          </div>
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0F172A', lineHeight: 1.25 }}>
              1.1 Quản lý Yêu cầu Tuyển dụng
            </div>
            <div style={{ fontSize: 12, color: '#64748B', marginTop: 1 }}>
              {stats.totalCount} yêu cầu hiệu lực • cần tuyển {stats.totalQty} nhân sự • đã tuyển {stats.totalFilled}/{stats.totalQty}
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
              placeholder="Tìm mã YC, vị trí..."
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
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | RecruitmentPriority)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả ưu tiên</option>
            <option value="urgent">Khẩn cấp</option>
            <option value="high">Ưu tiên cao</option>
            <option value="normal">Bình thường</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | RecruitmentRequestStatus)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ duyệt định biên</option>
            <option value="recruiting">Đang tuyển dụng</option>
            <option value="completed">Đã tuyển đủ</option>
            <option value="paused">Tạm hoãn / Hủy</option>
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
                background: viewMode === 'table' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'table' ? '#0F172A' : '#64748B',
              }}
            >
              Yêu cầu tuyển
            </button>
            <button
              type="button"
              onClick={() => setViewMode('progress')}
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
                gap: 5,
                background: viewMode === 'progress' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'progress' ? '#0F172A' : '#64748B',
              }}
            >
              <span>Duyệt &amp; Tiến độ</span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '0 6px',
                  borderRadius: 999,
                  background: pendingList.length > 0 ? '#FEF3C7' : '#E2E8F0',
                  color: pendingList.length > 0 ? '#B45309' : '#475569',
                }}
              >
                {pendingList.length}
              </span>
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
              background: '#2563EB',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Plus size={14} /> Tạo yêu cầu tuyển
          </button>
        </div>
      </div>

      {/* 4 KPI Cards (excluding paused) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Tổng chỉ tiêu tuyển dụng</span>
            <Users size={15} color="#2563EB" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>{stats.totalQty} nhân sự</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            Đang mở: {stats.recruitingCount} phiếu • Chờ duyệt: {stats.pendingCount} phiếu
          </div>
        </div>

        <div
          onClick={() => setViewMode('progress')}
          style={{
            background: stats.pendingCount > 0 ? '#FFFBEB' : '#FFFFFF',
            border: `1px solid ${stats.pendingCount > 0 ? '#FDE68A' : '#E2E8F0'}`,
            borderRadius: 12,
            padding: '12px 14px',
            cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#B45309', fontWeight: 600 }}>Chờ Giám đốc duyệt</span>
            <Clock size={15} color="#D97706" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#B45309', marginTop: 4 }}>{stats.pendingCount} phiếu</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Bấm để duyệt &amp; mở tuyển →</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Đang tuyển (Khẩn cấp)</span>
            <Flame size={15} color="#DC2626" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#DC2626', marginTop: 4 }}>
            {stats.recruitingCount} phiếu ({stats.urgentCount} khẩn)
          </div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Ưu tiên chạy tin &amp; test tay nghề</div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Tiến độ đáp ứng nhân sự</span>
            <TrendingUp size={15} color="#059669" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#059669', marginTop: 4 }}>
            {stats.fillPct}% ({stats.totalFilled}/{stats.totalQty})
          </div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            Tổng {stats.totalCv} CV đang xử lý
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
              Danh sách yêu cầu tuyển dụng ({filteredRequests.length}/{requests.length})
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
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Mã YC &amp; Ưu tiên</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Vị trí &amp; Bộ phận</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Chỉ tiêu (Đạt / Cần)</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Khung lương &amp; Hạn cần</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Phễu ứng viên</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((r) => {
                  const pMeta = REC_PRIORITY_META[r.priority];
                  const sMeta = REC_STATUS_META[r.status];
                  const pct = r.quantity > 0 ? Math.min(100, Math.round((r.filledCount / r.quantity) * 100)) : 0;
                  return (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedId(r.id)}
                      style={{
                        borderBottom: '1px solid #F1F5F9',
                        cursor: 'pointer',
                        background: selectedId === r.id ? '#EFF6FF' : '#FFFFFF',
                      }}
                    >
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0F172A' }}>{r.reqCode}</div>
                        <span style={{ display: 'inline-block', marginTop: 3, padding: '1px 7px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: pMeta.bg, color: pMeta.text, border: `1px solid ${pMeta.border}` }}>
                          {pMeta.label}
                        </span>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{r.position}</div>
                        <div style={{ fontSize: 11.5, color: '#64748B' }}>
                          {r.dept} • Đề xuất: {r.requester}
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px', minWidth: 150 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ flex: 1, height: 7, background: '#E2E8F0', borderRadius: 999, overflow: 'hidden' }}>
                            <div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? '#059669' : '#2563EB', borderRadius: 999 }} />
                          </div>
                          <span style={{ fontWeight: 700, color: '#0F172A', fontSize: 12 }}>
                            {r.filledCount} / {r.quantity}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#059669' }}>{r.salaryRange}</div>
                        <div style={{ fontSize: 11.5, color: '#64748B' }}>Hạn: {r.deadline}</div>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{r.candidatesCount} CV tiếp nhận</div>
                        <div style={{ fontSize: 11.5, color: '#6D28D9' }}>{r.interviewCount} đang PV / Test</div>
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

      {/* View 2: Approve & Progress */}
      {viewMode === 'progress' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Pending Section */}
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A', marginBottom: 8 }}>
              1. Phiếu chờ Giám đốc duyệt định biên ({pendingList.length})
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 12 }}>
              {pendingList.map((r) => (
                <div
                  key={r.id}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #FDE68A',
                    borderTop: '4px solid #F59E0B',
                    borderRadius: 12,
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
                        {r.reqCode} • {r.position}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748B' }}>
                        {r.dept} • Cần {r.quantity} người • Hạn: {r.deadline}
                      </div>
                    </div>
                    <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: '#FEF3C7', color: '#B45309' }}>
                      {r.salaryRange}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#475569', background: '#F8FAFC', padding: 8, borderRadius: 8 }}>
                    {r.conditions}
                  </div>
                  <div style={{ display: 'flex', gap: 7 }}>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleApprove(r)}
                      style={{ height: 30, padding: '0 12px', borderRadius: 7, border: 'none', background: '#059669', color: '#FFFFFF', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                    >
                      Duyệt &amp; Mở tuyển
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handlePause(r)}
                      style={{ height: 30, padding: '0 11px', borderRadius: 7, border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                    >
                      Tạm hoãn
                    </button>
                  </div>
                </div>
              ))}
              {pendingList.length === 0 && (
                <div style={{ gridColumn: '1 / -1', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 18, color: '#059669', fontWeight: 600 }}>
                  Không còn phiếu nào chờ duyệt định biên.
                </div>
              )}
            </div>
          </div>

          {/* Recruiting Progress Section */}
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A', marginBottom: 8 }}>
              2. Theo dõi tiến độ các vị trí đang tuyển ({recruitingList.length})
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 12 }}>
              {recruitingList.map((r) => {
                const pct = r.quantity > 0 ? Math.min(100, Math.round((r.filledCount / r.quantity) * 100)) : 0;
                return (
                  <div
                    key={r.id}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #BFDBFE',
                      borderTop: '4px solid #2563EB',
                      borderRadius: 12,
                      padding: 14,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
                        {r.reqCode} • {r.position}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748B' }}>
                        {r.dept} • Hạn nhận việc: {r.deadline}
                      </div>
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                        <span>Tiến độ nhận việc</span>
                        <span style={{ color: '#2563EB' }}>{r.filledCount} / {r.quantity} ({pct}%)</span>
                      </div>
                      <div style={{ height: 8, background: '#E2E8F0', borderRadius: 999, overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: '#2563EB', borderRadius: 999 }} />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 7 }}>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleIncrementFilled(r)}
                        style={{ height: 30, padding: '0 12px', borderRadius: 7, border: 'none', background: '#2563EB', color: '#FFFFFF', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                      >
                        +1 Đã tuyển
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedId(r.id)}
                        style={{ height: 30, padding: '0 11px', borderRadius: 7, border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#334155', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                      >
                        Xem chi tiết
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Right Detail Drawer */}
      {selectedReq && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 900, background: 'rgba(15,23,42,0.35)', display: 'flex', justifyContent: 'flex-end' }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 450, height: '100%', background: '#FFFFFF', display: 'flex', flexDirection: 'column', boxShadow: '-10px 0 30px rgba(15,23,42,0.15)' }}
          >
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: '#EFF6FF', color: '#1D4ED8' }}>
                    {selectedReq.reqCode}
                  </span>
                  <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: REC_STATUS_META[selectedReq.status].bg, color: REC_STATUS_META[selectedReq.status].text }}>
                    {REC_STATUS_META[selectedReq.status].label}
                  </span>
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', marginTop: 5 }}>{selectedReq.position}</div>
                <div style={{ fontSize: 12, color: '#64748B' }}>{selectedReq.dept} • Đề xuất: {selectedReq.requester}</div>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 10, padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 11.5, color: '#1E40AF' }}>Tiến độ tuyển dụng</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: '#1D4ED8' }}>
                    {selectedReq.filledCount} / {selectedReq.quantity} nhân sự
                  </div>
                </div>
                {selectedReq.status === 'recruiting' && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleIncrementFilled(selectedReq)}
                    style={{ height: 32, padding: '0 12px', borderRadius: 7, border: 'none', background: '#2563EB', color: '#FFFFFF', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                  >
                    +1 Nhận việc
                  </button>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Lý do tuyển</div>
                  <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>{REC_REASON_META[selectedReq.reason]}</div>
                </div>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Khung lương dự kiến</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#059669', marginTop: 3 }}>{selectedReq.salaryRange}</div>
                </div>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Hạn cần nhận việc</div>
                  <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>{selectedReq.deadline}</div>
                </div>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Kênh đăng tuyển</div>
                  <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 3 }}>{selectedReq.channels}</div>
                </div>
                {selectedReq.qualification && (
                  <div style={{ gridColumn: '1 / -1', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                    <div style={{ fontSize: 11, color: '#64748B' }}>Chuyên môn yêu cầu</div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 3 }}>{selectedReq.qualification}</div>
                  </div>
                )}
              </div>

              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#0F172A', marginBottom: 4 }}>
                  Điều kiện tuyển dụng &amp; Tiêu chí test tay nghề
                </div>
                <div style={{ fontSize: 13, color: '#334155', lineHeight: 1.5 }}>{selectedReq.conditions || '—'}</div>
              </div>
            </div>

            <div style={{ padding: '12px 16px', borderTop: '1px solid #E2E8F0', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedReq)}
                style={{ height: 34, padding: '0 11px', borderRadius: 8, border: '1px solid #FECACA', background: '#FEF2F2', color: '#B91C1C', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <Trash2 size={14} /> Xóa
              </button>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                <button
                  type="button"
                  onClick={() => openEditModal(selectedReq)}
                  style={{ height: 34, padding: '0 11px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <Edit3 size={13} /> Sửa
                </button>
                {selectedReq.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handlePause(selectedReq)}
                      style={{ height: 34, padding: '0 11px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <PauseCircle size={14} /> Tạm hoãn
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleApprove(selectedReq)}
                      style={{ height: 34, padding: '0 13px', borderRadius: 8, border: 'none', background: '#059669', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
                    >
                      Duyệt &amp; Mở tuyển
                    </button>
                  </>
                )}
                {selectedReq.status === 'recruiting' && (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handlePause(selectedReq)}
                      style={{ height: 34, padding: '0 11px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
                    >
                      Tạm hoãn
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleComplete(selectedReq)}
                      style={{ height: 34, padding: '0 13px', borderRadius: 8, border: 'none', background: '#059669', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <CheckCheck size={14} /> Chốt đã tuyển đủ
                    </button>
                  </>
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
                {editingReq ? `Cập nhật yêu cầu (${editingReq.reqCode})` : 'Tạo yêu cầu tuyển dụng mới'}
              </div>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, maxHeight: '75vh', overflowY: 'auto' }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mã phiếu YC *</label>
                <input type="text" value={fReqCode} onChange={(e) => setFReqCode(e.target.value.toUpperCase())} className="input" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Bộ phận yêu cầu</label>
                <select value={fDept} onChange={(e) => handleDeptChange(e.target.value)} className="input">
                  {deptOptions.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Vị trí cần tuyển *</label>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !showNewPosForm;
                      setShowNewPosForm(next);
                      if (next) setNewPosCode(getAutoPositionCode(fDept));
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: '#2563EB',
                      cursor: 'pointer',
                    }}
                  >
                    {showNewPosForm ? 'Đóng tạo mới' : '+ Tạo vị trí mới'}
                  </button>
                </div>
                <select
                  value={fPosition}
                  onChange={(e) => setFPosition(e.target.value)}
                  className="input"
                  required
                >
                  {positionsForSelectedDept.length === 0 ? (
                    <option value="">-- Bộ phận này chưa có vị trí (bấm + Tạo vị trí mới) --</option>
                  ) : (
                    <>
                      <option value="">-- Chọn vị trí từ danh mục --</option>
                      {positionsForSelectedDept.map((p) => (
                        <option key={p.position_id} value={p.position_name}>
                          {p.position_name}
                        </option>
                      ))}
                    </>
                  )}
                </select>
                {showNewPosForm && (
                  <div
                    style={{
                      marginTop: 8,
                      padding: 10,
                      borderRadius: 10,
                      background: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                      display: 'grid',
                      gridTemplateColumns: '1fr 130px auto',
                      gap: 8,
                      alignItems: 'center',
                    }}
                  >
                    <input
                      type="text"
                      value={newPosName}
                      onChange={(e) => setNewPosName(e.target.value)}
                      placeholder={`Tên vị trí mới (${fDept || 'bộ phận'}) *`}
                      className="input"
                    />
                    <input
                      type="text"
                      value={newPosCode}
                      onChange={(e) => setNewPosCode(e.target.value.toUpperCase())}
                      placeholder="Mã vị trí tự động"
                      className="input"
                    />
                    <button
                      type="button"
                      disabled={creatingPos}
                      onClick={handleQuickCreatePosition}
                      style={{
                        height: 34,
                        padding: '0 12px',
                        borderRadius: 8,
                        border: 'none',
                        background: '#059669',
                        color: '#FFFFFF',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: creatingPos ? 'not-allowed' : 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {creatingPos ? 'Đang lưu...' : 'Lưu vị trí'}
                    </button>
                  </div>
                )}
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Chuyên môn (Danh mục chuyên môn)</label>
                <select value={fQualId} onChange={(e) => setFQualId(e.target.value)} className="input">
                  <option value="">-- Không yêu cầu cụ thể / Chọn chuyên môn --</option>
                  {(specData?.qualifications || []).map((qItem) => (
                    <option key={qItem.qual_id} value={qItem.qual_id}>
                      {qItem.code ? `[${qItem.code}] ` : ''}{qItem.name}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ position: 'relative' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Người đề xuất</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    value={fRequester}
                    placeholder="Gõ tên hoặc mã NV để tìm..."
                    onFocus={() => setRequesterOpen(true)}
                    onBlur={() => setTimeout(() => setRequesterOpen(false), 120)}
                    onChange={(e) => {
                      setFRequester(e.target.value);
                      setRequesterOpen(true);
                    }}
                    className="input"
                    style={{ paddingRight: fRequester ? 28 : undefined }}
                  />
                  {fRequester && (
                    <button
                      type="button"
                      title="Xóa để tìm nhân viên khác"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setFRequester('');
                        setRequesterOpen(true);
                      }}
                      style={{
                        position: 'absolute',
                        right: 6,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#94A3B8',
                        display: 'inline-flex',
                        padding: 2,
                      }}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
                {requesterOpen && employeeOptions.length > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      marginTop: 4,
                      maxHeight: 210,
                      overflowY: 'auto',
                      background: '#FFFFFF',
                      border: '1px solid #CBD5E1',
                      borderRadius: 10,
                      boxShadow: '0 10px 25px rgba(15,23,42,0.12)',
                      zIndex: 40,
                    }}
                  >
                    {filteredEmployees.length === 0 ? (
                      <div style={{ padding: '8px 10px', fontSize: 12, color: '#64748B' }}>
                        Không tìm thấy nhân viên khớp (vẫn có thể giữ tên tự nhập)
                      </div>
                    ) : (
                      filteredEmployees.map((emp) => (
                        <button
                          key={emp.empId}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setFRequester(emp.fullName);
                            setRequesterOpen(false);
                          }}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            padding: '7px 10px',
                            border: 'none',
                            borderBottom: '1px solid #F1F5F9',
                            background: emp.fullName === fRequester ? '#EFF6FF' : '#FFFFFF',
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <span style={{ fontSize: 12.5, fontWeight: 600, color: '#0F172A' }}>{emp.fullName}</span>
                          <span style={{ fontSize: 11, color: '#64748B', whiteSpace: 'nowrap' }}>
                            {emp.empId}
                            {emp.deptName ? ` • ${emp.deptName}` : ''}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Lý do tuyển</label>
                <select value={fReason} onChange={(e) => setFReason(e.target.value as RecruitmentReason)} className="input">
                  <option value="replacement">Thay thế nhân sự nghỉ</option>
                  <option value="new_headcount">Tăng cường sản lượng</option>
                  <option value="project">Phục vụ công trình mới</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Chỉ tiêu số lượng *</label>
                <input type="number" min={1} value={fQuantity} onChange={(e) => setFQuantity(Number(e.target.value))} className="input" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Đã tuyển nhận việc</label>
                <input type="number" min={0} value={fFilledCount} onChange={(e) => setFFilledCount(Number(e.target.value))} className="input" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mức độ ưu tiên</label>
                <select value={fPriority} onChange={(e) => setFPriority(e.target.value as RecruitmentPriority)} className="input">
                  <option value="urgent">Khẩn cấp</option>
                  <option value="high">Ưu tiên cao</option>
                  <option value="normal">Bình thường</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Khung lương dự kiến</label>
                <input type="text" value={fSalaryRange} onChange={(e) => setFSalaryRange(e.target.value)} className="input" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Hạn cần nhận việc *</label>
                <input type="date" value={fDeadline} onChange={(e) => setFDeadline(e.target.value)} className="input" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Kênh đăng tuyển</label>
                <input type="text" value={fChannels} onChange={(e) => setFChannels(e.target.value)} className="input" />
              </div>
              <div style={{ gridColumn: '1 / -1', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8, flexWrap: 'wrap' }}>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Điều kiện tuyển dụng &amp; Tiêu chí test *</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => {
                        setCondPickerOpen((v) => !v);
                        setShowNewCondForm(false);
                      }}
                      style={{
                        height: 26,
                        padding: '0 10px',
                        borderRadius: 7,
                        border: '1px solid #BFDBFE',
                        background: condPickerOpen ? '#2563EB' : '#EFF6FF',
                        color: condPickerOpen ? '#FFFFFF' : '#1D4ED8',
                        fontSize: 11.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {condPickerOpen ? 'Đóng danh sách ĐK' : `+ Thêm điều kiện tuyển dụng (${allConditionCatalog.length})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !showNewCondForm;
                        setShowNewCondForm(next);
                        setCondPickerOpen(false);
                        if (next) {
                          setNewCondDeptId(selectedDeptId);
                          setNewCondPositionId(selectedPositionId);
                          setNewCondQualId(fQualId);
                        }
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: '#2563EB',
                        cursor: 'pointer',
                      }}
                    >
                      {showNewCondForm ? 'Đóng tạo mới' : '+ Tạo ĐK mới'}
                    </button>
                  </div>
                </div>
                {condPickerOpen && (
                  <div
                    style={{
                      marginBottom: 8,
                      borderRadius: 10,
                      background: '#FFFFFF',
                      border: '1px solid #CBD5E1',
                      boxShadow: '0 10px 25px rgba(15,23,42,0.12)',
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ padding: '8px 10px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', gap: 8, alignItems: 'center' }}>
                      <input
                        type="text"
                        value={condSearch}
                        onChange={(e) => setCondSearch(e.target.value)}
                        placeholder="Tìm điều kiện theo mã, tên hoặc tiêu chuẩn..."
                        className="input"
                        style={{ height: 30, fontSize: 12 }}
                      />
                      <button
                        type="button"
                        onClick={() => setCondPickerOpen(false)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', display: 'inline-flex', padding: 4 }}
                        title="Đóng"
                      >
                        <X size={15} />
                      </button>
                    </div>
                    <div style={{ maxHeight: 210, overflowY: 'auto' }}>
                      {(() => {
                        const qCond = normalizeViText(condSearch);
                        const visible = allConditionCatalog.filter((c) => {
                          if (!qCond) return true;
                          return (
                            normalizeViText(c.code || '').includes(qCond) ||
                            normalizeViText(c.name || '').includes(qCond) ||
                            normalizeViText(c.val || '').includes(qCond)
                          );
                        });
                        if (visible.length === 0) {
                          return (
                            <div style={{ padding: '12px 14px', fontSize: 12, color: '#64748B', textAlign: 'center' }}>
                              Không có điều kiện phù hợp với chức vụ / chuyên môn đang chọn.
                            </div>
                          );
                        }
                        return visible.map((c) => {
                          const active = isConditionSelected(c);
                          return (
                            <button
                              key={c.rc_id}
                              type="button"
                              onClick={() => handleToggleConditionChip(c)}
                              style={{
                                width: '100%',
                                textAlign: 'left',
                                padding: '8px 12px',
                                border: 'none',
                                borderBottom: '1px solid #F1F5F9',
                                background: active ? '#EFF6FF' : '#FFFFFF',
                                cursor: 'pointer',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 10,
                              }}
                            >
                              <div>
                                <div style={{ fontSize: 12.5, fontWeight: 600, color: active ? '#1D4ED8' : '#0F172A' }}>
                                  {active ? '✓ ' : '+ '}
                                  {c.code ? `[${c.code}] ` : ''}
                                  {c.name}
                                </div>
                                {c.val && (
                                  <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 1 }}>{c.val}</div>
                                )}
                              </div>
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 600,
                                  padding: '2px 7px',
                                  borderRadius: 999,
                                  background: c.level === 'Bắt buộc' ? '#FEF2F2' : '#FFFBEB',
                                  color: c.level === 'Bắt buộc' ? '#B91C1C' : '#B45309',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {c.level || 'Bắt buộc'}
                              </span>
                            </button>
                          );
                        });
                      })()}
                    </div>
                  </div>
                )}
                {showNewCondForm && (
                  <div
                    style={{
                      marginBottom: 8,
                      padding: 10,
                      borderRadius: 10,
                      background: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 8,
                    }}
                  >
                    <input
                      type="text"
                      value={newCondName}
                      onChange={(e) => setNewCondName(e.target.value)}
                      placeholder="Tên điều kiện mới *"
                      className="input"
                    />
                    <input
                      type="text"
                      value={newCondVal}
                      onChange={(e) => setNewCondVal(e.target.value)}
                      placeholder="Tiêu chuẩn / Mô tả chi tiết *"
                      className="input"
                    />
                    <select
                      value={newCondDeptId}
                      onChange={(e) => {
                        const nextD = e.target.value;
                        setNewCondDeptId(nextD);
                        if (nextD && newCondPositionId) {
                          const pos = [...(specData?.positions || []), ...extraPositions].find((p) => p.position_id === newCondPositionId);
                          if (pos && pos.department_id && pos.department_id !== nextD) {
                            setNewCondPositionId('');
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
                    <select value={newCondPositionId} onChange={(e) => setNewCondPositionId(e.target.value)} className="input">
                      <option value="">Tất cả chức vụ</option>
                      {[...(specData?.positions || []), ...extraPositions]
                        .filter((p) => p.status !== 'inactive' && (!newCondDeptId || !p.department_id || p.department_id === newCondDeptId))
                        .map((p) => (
                          <option key={p.position_id} value={p.position_id}>
                            {p.position_name}
                          </option>
                        ))}
                    </select>
                    <select value={newCondQualId} onChange={(e) => setNewCondQualId(e.target.value)} className="input">
                      <option value="">Tất cả chuyên môn</option>
                      {(specData?.qualifications || []).map((qItem) => (
                        <option key={qItem.qual_id} value={qItem.qual_id}>
                          {qItem.code ? `[${qItem.code}] ` : ''}{qItem.name}
                        </option>
                      ))}
                    </select>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <select value={newCondLevel} onChange={(e) => setNewCondLevel(e.target.value)} className="input" style={{ flex: 1 }}>
                        <option value="Bắt buộc">Bắt buộc</option>
                        <option value="Ưu tiên">Ưu tiên</option>
                      </select>
                      <button
                        type="button"
                        disabled={creatingCond}
                        onClick={handleQuickCreateCondition}
                        style={{
                          height: 34,
                          padding: '0 12px',
                          borderRadius: 8,
                          border: 'none',
                          background: '#059669',
                          color: '#FFFFFF',
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: creatingCond ? 'not-allowed' : 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {creatingCond ? 'Đang lưu...' : 'Lưu ĐK'}
                      </button>
                    </div>
                  </div>
                )}
                <textarea rows={3} value={fConditions} onChange={(e) => setFConditions(e.target.value)} className="input" style={{ height: 'auto', padding: 9 }} placeholder="Chọn nhanh từ danh mục phía trên hoặc nhập thêm tiêu chí test..." required />
              </div>
            </div>

            <div style={{ padding: '12px 18px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end', gap: 8, background: '#F8FAFC' }}>
              <button type="button" disabled={saving} onClick={() => setModalOpen(false)} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Hủy
              </button>
              <button type="submit" disabled={saving} style={{ height: 34, padding: '0 16px', borderRadius: 8, border: 'none', background: '#2563EB', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                {saving ? 'Đang lưu...' : 'Lưu yêu cầu'}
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
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Xác nhận xóa yêu cầu</div>
            <div style={{ fontSize: 13, color: '#475569', marginBottom: 16 }}>
              Bạn có chắc muốn xóa yêu cầu <strong>{deleteTarget.reqCode}</strong> không?
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setDeleteTarget(null)} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Hủy
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmDelete}
                style={{
                  height: 34,
                  padding: '0 14px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#DC2626',
                  color: '#FFFFFF',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: saving ? 'not-allowed' : 'pointer',
                  opacity: saving ? 0.65 : 1,
                }}
              >
                {saving ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Search,
  X,
  Plus,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Columns3,
  List,
  Mail,
  FileUp,
  Sparkles,
  Award,
  ArrowRight,
  UserCheck,
  Ban,
  Edit3,
  Trash2,
  Phone,
  MapPin,
  Link2,
  ExternalLink,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  CandidateApiService,
  CandidateRecord,
  CandidateStage,
  EmailTemplateType,
  CANDIDATE_KANBAN_STAGES,
  CANDIDATE_STAGE_META,
  MOCK_CANDIDATES,
  buildCandidateUpdateUrl,
  buildEmailTemplate,
  generateUpdateToken,
  parseCvTextRegex,
} from '@/lib/candidateApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
}

type ViewMode = 'table' | 'kanban';

export default function CandidatesMasterModule({ specData, onSuiteAction }: Props) {
  const api = useMemo(
    () => new CandidateApiService({ specData, suiteAction: onSuiteAction }),
    [specData, onSuiteAction],
  );

  const [candidates, setCandidates] = useState<CandidateRecord[]>(() => [...MOCK_CANDIDATES]);
  useEffect(() => {
    let mounted = true;
    api.list().then((rows) => {
      if (mounted && rows.length > 0) setCandidates(rows);
    });
    return () => {
      mounted = false;
    };
  }, [api]);

  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState<'all' | CandidateStage>('all');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedCand = useMemo(
    () => candidates.find((c) => c.id === selectedId) || null,
    [candidates, selectedId],
  );

  // Drawer Eval state
  const [evalScore, setEvalScore] = useState<string>('');
  const [evalNotes, setEvalNotes] = useState<string>('');
  useEffect(() => {
    if (selectedCand) {
      setEvalScore(selectedCand.skillScore !== null ? String(selectedCand.skillScore) : '');
      setEvalNotes(selectedCand.notes || '');
    }
  }, [selectedCand]);

  // Add/Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCand, setEditingCand] = useState<CandidateRecord | null>(null);
  const [fCandCode, setFCandCode] = useState('');
  const [fFullName, setFFullName] = useState('');
  const [fPhone, setFPhone] = useState('');
  const [fEmail, setFEmail] = useState('');
  const [fBirthYear, setFBirthYear] = useState<number>(1996);
  const [fAddress, setFAddress] = useState('Củ Chi, TP.HCM');
  const [fPlanCode, setFPlanCode] = useState('KHTD-2026/12-A');
  const [fPosition, setFPosition] = useState('Kiến trúc sư 3D / BOQ Nội thất');
  const [fDept, setFDept] = useState('Phòng Thiết Kế');
  const [fSource, setFSource] = useState('Facebook Nhóm thợ');
  const [fExpYears, setFExpYears] = useState<number>(2);
  const [fExpectedSalary, setFExpectedSalary] = useState<number>(15000000);
  const [fInterviewDate, setFInterviewDate] = useState('');
  const [fReviewer, setFReviewer] = useState('');
  const [fNotes, setFNotes] = useState('');
  const [fUpdateToken, setFUpdateToken] = useState('');
  const [pdfStatus, setPdfStatus] = useState<{ type: 'idle' | 'ok' | 'warn'; text: string }>({
    type: 'idle',
    text: '',
  });
  const [saving, setSaving] = useState(false);

  // Email Composer Modal
  const [emailModalCand, setEmailModalCand] = useState<CandidateRecord | null>(null);
  const [emailTo, setEmailTo] = useState('');
  const [emailTemplateType, setEmailTemplateType] = useState<EmailTemplateType>('invite');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<CandidateRecord | null>(null);

  // Toast
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  const planOptions = useMemo(() => {
    const set = new Set<string>(['KHTD-2026/12-A', 'KHTD-2026/12-B', 'KHTD-2026/12-C', 'KHTD-2026/11-D']);
    candidates.forEach((c) => {
      if (c.planCode) set.add(c.planCode);
    });
    return Array.from(set);
  }, [candidates]);

  const sourceOptions = useMemo(() => {
    const set = new Set<string>(['Facebook Nhóm thợ', 'TopCV', 'Giới thiệu nội bộ', 'Chợ Tốt']);
    candidates.forEach((c) => {
      if (c.source) set.add(c.source);
    });
    return Array.from(set);
  }, [candidates]);

  const filteredCandidates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return candidates.filter((c) => {
      if (planFilter !== 'all' && c.planCode !== planFilter) return false;
      if (sourceFilter !== 'all' && c.source !== sourceFilter) return false;
      if (stageFilter !== 'all' && c.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        c.candCode.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.position.toLowerCase().includes(q) ||
        c.planCode.toLowerCase().includes(q)
      );
    });
  }, [candidates, searchTerm, planFilter, sourceFilter, stageFilter]);

  const stats = useMemo(() => {
    const total = candidates.length;
    const pvWait = candidates.filter((c) => c.stage === 'screening' || c.stage === 'testing').length;
    const readyOffer = candidates.filter((c) => c.stage === 'evaluated' || c.stage === 'offer').length;
    const hired = candidates.filter((c) => c.stage === 'hired').length;
    const convPct = total > 0 ? Math.round((hired / total) * 100) : 0;

    const srcCount: Record<string, number> = {};
    candidates.forEach((c) => {
      srcCount[c.source] = (srcCount[c.source] || 0) + 1;
    });
    let topSource = 'TopCV';
    let topSrcVal = 0;
    Object.entries(srcCount).forEach(([k, v]) => {
      if (v > topSrcVal) {
        topSrcVal = v;
        topSource = k;
      }
    });

    return { total, pvWait, readyOffer, hired, convPct, topSource };
  }, [candidates]);

  const openAddModal = () => {
    const nextCode = `UV-2026/${String(candidates.length + 1).padStart(2, '0')}`;
    setEditingCand(null);
    setFCandCode(nextCode);
    setFFullName('');
    setFPhone('');
    setFEmail('');
    setFBirthYear(1996);
    setFAddress('Củ Chi, TP.HCM');
    setFPlanCode('KHTD-2026/12-A');
    setFPosition('Kiến trúc sư 3D / BOQ Nội thất');
    setFDept('Phòng Thiết Kế');
    setFSource('Facebook Nhóm thợ');
    setFExpYears(2);
    setFExpectedSalary(15000000);
    setFInterviewDate('');
    setFReviewer((specData?.employees || []).find((e) => (e.status || '').toUpperCase() !== 'RESIGNED')?.full_name || '');
    setFNotes('');
    setFUpdateToken(generateUpdateToken(nextCode));
    setPdfStatus({ type: 'idle', text: '' });
    setModalOpen(true);
  };

  const openEditModal = (c: CandidateRecord) => {
    setEditingCand(c);
    setFCandCode(c.candCode);
    setFFullName(c.fullName);
    setFPhone(c.phone);
    setFEmail(c.email);
    setFBirthYear(c.birthYear);
    setFAddress(c.address);
    setFPlanCode(c.planCode);
    setFPosition(c.position);
    setFDept(c.dept);
    setFSource(c.source);
    setFExpYears(c.expYears);
    setFExpectedSalary(c.expectedSalary);
    setFInterviewDate(c.interviewDate);
    setFReviewer(c.reviewer);
    setFNotes(c.notes);
    setFUpdateToken(c.updateToken || generateUpdateToken(c.candCode));
    setPdfStatus({ type: 'idle', text: '' });
    setModalOpen(true);
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    import('@/lib/fileStorageService')
      .then(({ uploadHeavyFile }) =>
        uploadHeavyFile(file, {
          module: 'hrm',
          entityType: 'candidate_cv',
          entityId: fCandCode || 'new',
          folder: 'HRM_CANDIDATES',
        }),
      )
      .then((meta) => {
        if (meta.storageProvider === 'gdrive' && meta.viewUrl) {
          setFNotes((prev) =>
            prev.includes(meta.viewUrl) ? prev : `${prev ? prev + '\n' : ''}CV Drive: ${meta.viewUrl}`,
          );
        }
      })
      .catch(() => undefined);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
      const buf = await file.arrayBuffer();
      const doc = await pdfjsLib.getDocument({ data: buf }).promise;
      const maxPages = Math.min(3, doc.numPages);
      let fullText = '';
      for (let i = 1; i <= maxPages; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const strings = content.items.map((item) => ('str' in item ? item.str : '')).join(' ');
        fullText += strings + '\n';
      }

      if (fullText.trim().length < 25) {
        setPdfStatus({
          type: 'warn',
          text: 'File PDF là ảnh scan không có lớp text. Vui lòng nhập tay thông tin ứng viên.',
        });
        return;
      }

      const parsed = parseCvTextRegex(fullText);
      if (parsed.fullName) setFFullName(parsed.fullName);
      if (parsed.phone) setFPhone(parsed.phone);
      if (parsed.email) setFEmail(parsed.email);
      if (parsed.birthYear) setFBirthYear(parsed.birthYear);
      if (parsed.expYears !== undefined) setFExpYears(parsed.expYears);
      if (parsed.address) setFAddress(parsed.address);
      if (parsed.notes) setFNotes(parsed.notes);
      setPdfStatus({
        type: 'ok',
        text: `Đã trích xuất tự động từ "${file.name}" (${maxPages} trang). Vui lòng kiểm tra lại.`,
      });
    } catch {
      setPdfStatus({
        type: 'warn',
        text: 'Không đọc được lớp text từ PDF này. Vui lòng nhập tay hoặc dùng Thử mẫu CV.',
      });
    }
  };

  const handleTrySampleCv = () => {
    const sampleText = `Họ và tên: Lê Hoàng Phúc
Số điện thoại: 0909887766
Email: phuc.lh.noithat@gmail.com
Năm sinh: 1995
Địa chỉ: Tân Phú Trung, Củ Chi, TP.HCM
Kinh nghiệm: 4 năm kinh nghiệm vận hành máy CNC Nesting, đọc bản vẽ AutoCAD và bóc tách BOQ nội thất gỗ công nghiệp.`;
    const parsed = parseCvTextRegex(sampleText);
    if (parsed.fullName) setFFullName(parsed.fullName);
    if (parsed.phone) setFPhone(parsed.phone);
    if (parsed.email) setFEmail(parsed.email);
    if (parsed.birthYear) setFBirthYear(parsed.birthYear);
    if (parsed.expYears !== undefined) setFExpYears(parsed.expYears);
    if (parsed.address) setFAddress(parsed.address);
    if (parsed.notes) setFNotes(parsed.notes);
    setPdfStatus({
      type: 'ok',
      text: 'Đã điền tự động từ mẫu CV chuẩn (Lê Hoàng Phúc — 4 năm CNC Nesting & BOQ).',
    });
  };

  const handleSaveCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    const candCode = fCandCode.trim().toUpperCase();
    if (!candCode || !fFullName.trim() || !fPhone.trim()) {
      showToast('Vui lòng nhập đầy đủ Mã UV, Họ tên và SĐT', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload: Omit<CandidateRecord, 'id'> = {
        candCode,
        fullName: fFullName.trim(),
        phone: fPhone.trim(),
        email: fEmail.trim(),
        birthYear: Number(fBirthYear) || 1996,
        address: fAddress.trim(),
        planCode: fPlanCode,
        position: fPosition.trim(),
        dept: fDept.trim(),
        source: fSource,
        expYears: Number(fExpYears) || 0,
        expectedSalary: Number(fExpectedSalary) || 0,
        interviewDate: fInterviewDate.trim(),
        skillScore: editingCand ? editingCand.skillScore : null,
        reviewer: fReviewer.trim(),
        stage: editingCand ? editingCand.stage : 'screening',
        convertedToEmp: editingCand ? editingCand.convertedToEmp : false,
        emailLogs: editingCand ? editingCand.emailLogs : [],
        notes: fNotes.trim(),
        updateToken: fUpdateToken.trim() || generateUpdateToken(candCode),
        facePhoto: editingCand ? editingCand.facePhoto : null,
        profileUpdatedAt: editingCand ? editingCand.profileUpdatedAt : null,
      };

      if (editingCand) {
        await api.update(editingCand.id, payload);
        setCandidates((prev) => prev.map((x) => (x.id === editingCand.id ? { ...x, ...payload } : x)));
        showToast(`Đã cập nhật hồ sơ ${fFullName.trim()}`);
      } else {
        await api.create(payload);
        setCandidates((prev) => [{ id: `CAND-${Date.now().toString().slice(-5)}`, ...payload }, ...prev]);
        showToast(`Đã tiếp nhận ứng viên ${fFullName.trim()}`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu ứng viên', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEvaluation = async () => {
    if (!selectedCand) return;
    const score = Number(evalScore);
    if (Number.isNaN(score) || score < 0 || score > 10) {
      showToast('Điểm test tay nghề phải từ 0 đến 10', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.saveEvaluation(selectedCand.id, { skillScore: score, notes: evalNotes.trim() });
      setCandidates((prev) =>
        prev.map((c) =>
          c.id === selectedCand.id ? { ...c, skillScore: score, notes: evalNotes.trim() } : c,
        ),
      );
      showToast(`Đã lưu điểm test nghề (${score}/10) cho ${selectedCand.fullName}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu điểm', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openEmailComposer = (cand: CandidateRecord, defaultType: EmailTemplateType) => {
    const tpl = buildEmailTemplate(cand, defaultType);
    setEmailModalCand(cand);
    setEmailTo(cand.email || '');
    setEmailTemplateType(defaultType);
    setEmailSubject(tpl.subject);
    setEmailBody(tpl.body);
  };

  const handleSwitchEmailTemplate = (newType: EmailTemplateType) => {
    setEmailTemplateType(newType);
    if (emailModalCand) {
      const tpl = buildEmailTemplate(emailModalCand, newType);
      setEmailSubject(tpl.subject);
      setEmailBody(tpl.body);
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailModalCand || !emailTo.trim()) {
      showToast('Vui lòng nhập email người nhận', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.sendEmail(emailModalCand.id, {
        to: emailTo.trim(),
        templateType: emailTemplateType,
        subject: emailSubject.trim(),
        body: emailBody.trim(),
      });
      const newLog = {
        date: new Date().toISOString().slice(0, 16).replace('T', ' '),
        templateType: emailTemplateType,
        subject: emailSubject.trim(),
      };
      const nextStage: CandidateStage =
        emailTemplateType === 'invite' && emailModalCand.stage === 'screening'
          ? 'testing'
          : emailModalCand.stage;
      setCandidates((prev) =>
        prev.map((c) =>
          c.id === emailModalCand.id
            ? { ...c, stage: nextStage, emailLogs: [newLog, ...c.emailLogs] }
            : c,
        ),
      );
      showToast(`Đã gửi email tới ${emailTo.trim()}`);
      setEmailModalCand(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi gửi email', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAdvanceStage = async (c: CandidateRecord) => {
    const idx = CANDIDATE_KANBAN_STAGES.indexOf(c.stage);
    if (idx < 0 || idx >= CANDIDATE_KANBAN_STAGES.length - 1) return;
    const nextStage = CANDIDATE_KANBAN_STAGES[idx + 1];
    setSaving(true);
    try {
      await api.update(c.id, { stage: nextStage });
      setCandidates((prev) => prev.map((x) => (x.id === c.id ? { ...x, stage: nextStage } : x)));
      showToast(`Đã chuyển ${c.fullName} sang ${CANDIDATE_STAGE_META[nextStage].shortLabel}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi chuyển bước', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReject = async (c: CandidateRecord) => {
    setSaving(true);
    try {
      await api.update(c.id, { stage: 'rejected' });
      setCandidates((prev) => prev.map((x) => (x.id === c.id ? { ...x, stage: 'rejected' } : x)));
      showToast(`Đã chuyển ${c.fullName} sang Không đạt`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConvertToEmp = async (c: CandidateRecord) => {
    setSaving(true);
    try {
      await api.convertToEmployee(c);
      setCandidates((prev) =>
        prev.map((x) => (x.id === c.id ? { ...x, convertedToEmp: true, stage: 'hired' } : x)),
      );
      showToast(`Đã tạo hồ sơ nhân viên thử việc cho ${c.fullName}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi chuyển nhân viên', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.destroy(deleteTarget.id, deleteTarget.fullName);
      setCandidates((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      if (selectedId === deleteTarget.id) setSelectedId(null);
      showToast(`Đã xóa ứng viên ${deleteTarget.fullName}`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filteredCandidates, null, 2));
      showToast(`Đã copy JSON (${filteredCandidates.length} ứng viên)`);
    } catch {
      showToast('Không thể truy cập clipboard', 'error');
    }
  };

  const handleCopyUpdateLink = async (token: string, name?: string) => {
    const url = buildCandidateUpdateUrl(token);
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Đã copy link tự cập nhật cho ${name || 'ứng viên'}`);
    } catch {
      showToast('Không thể copy link vào clipboard', 'error');
    }
  };

  const initials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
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
          <div style={{ width: 32, height: 32, borderRadius: 8, background: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users size={17} />
          </div>
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0F172A', lineHeight: 1.25 }}>
              1.3 Quản lý Hồ sơ Ứng viên
            </div>
            <div style={{ fontSize: 12, color: '#64748B', marginTop: 1 }}>
              {stats.total} ứng viên • {stats.pvWait} chờ PV/Test • {stats.readyOffer} sẵn sàng Offer
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <div style={{ position: 'relative', width: 155, minWidth: 135 }}>
            <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm mã UV, tên, SĐT..."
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

          <select value={planFilter} onChange={(e) => setPlanFilter(e.target.value)} className="input" style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}>
            <option value="all">Tất cả kế hoạch</option>
            {planOptions.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="input" style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}>
            <option value="all">Tất cả nguồn UV</option>
            {sourceOptions.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value as 'all' | CandidateStage)} className="input" style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}>
            <option value="all">Tất cả giai đoạn</option>
            {CANDIDATE_KANBAN_STAGES.map((st) => (
              <option key={st} value={st}>{CANDIDATE_STAGE_META[st].label}</option>
            ))}
            <option value="rejected">Không đạt / Từ chối</option>
          </select>

          <div style={{ display: 'inline-flex', background: '#F1F5F9', padding: 2, borderRadius: 8, border: '1px solid #E2E8F0' }}>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              style={{ height: 26, padding: '0 10px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, background: viewMode === 'table' ? '#FFFFFF' : 'transparent', color: viewMode === 'table' ? '#0F172A' : '#64748B' }}
            >
              <List size={13} /> Danh sách UV
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              style={{ height: 26, padding: '0 10px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, background: viewMode === 'kanban' ? '#FFFFFF' : 'transparent', color: viewMode === 'kanban' ? '#0F172A' : '#64748B' }}
            >
              <Columns3 size={13} /> Phễu tuyển dụng
            </button>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            style={{ height: 30, padding: '0 12px', borderRadius: 7, border: 'none', background: '#2563EB', color: '#FFFFFF', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Plus size={14} /> Tiếp nhận ứng viên
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Tổng hồ sơ ứng viên</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>{stats.total} ứng viên</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Nguồn hiệu quả nhất: <strong>{stats.topSource}</strong></div>
        </div>
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Lịch PV &amp; Test tay nghề</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#B45309', marginTop: 4 }}>{stats.pvWait} ứng viên</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Đang sàng lọc &amp; hẹn test nghề</div>
        </div>
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Đã chấm đạt / Gửi Offer</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#6D28D9', marginTop: 4 }}>{stats.readyOffer} ứng viên</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Sẵn sàng chốt nhận việc</div>
        </div>
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Nhận việc &amp; Chuyển NV</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#059669', marginTop: 4 }}>
            {stats.hired} NV ({stats.convPct}%)
          </div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>Tỷ lệ chuyển đổi thành nhân viên</div>
        </div>
      </div>

      {/* View 1: Table */}
      {viewMode === 'table' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ padding: '10px 14px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>
              Danh sách ứng viên ({filteredCandidates.length}/{candidates.length})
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
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Ứng viên</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Vị trí &amp; Kế hoạch</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Kinh nghiệm &amp; Lương</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Test tay nghề</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Nguồn</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Giai đoạn</th>
                </tr>
              </thead>
              <tbody>
                {filteredCandidates.map((c) => {
                  const stMeta = CANDIDATE_STAGE_META[c.stage];
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      style={{ borderBottom: '1px solid #F1F5F9', cursor: 'pointer', background: selectedId === c.id ? '#EFF6FF' : '#FFFFFF' }}
                    >
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#EFF6FF', color: '#1D4ED8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 11.5, flexShrink: 0, overflow: 'hidden', border: c.facePhoto ? '1px solid #BFDBFE' : 'none' }}>
                            {c.facePhoto ? (
                              <img src={c.facePhoto} alt={c.fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              initials(c.fullName)
                            )}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span>{c.fullName}</span>
                              {c.profileUpdatedAt && (
                                <span style={{ padding: '1px 6px', borderRadius: 999, fontSize: 10, fontWeight: 600, background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' }}>
                                  UV đã tự cập nhật
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 11.5, color: '#64748B' }}>
                              <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{c.candCode}</span> • {c.phone}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{c.position}</div>
                        <div style={{ fontSize: 11.5, color: '#2563EB' }}>{c.planCode} • {c.dept}</div>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600 }}>{c.expYears} năm KN</div>
                        <div style={{ fontSize: 11.5, color: '#059669', fontWeight: 600 }}>
                          {c.expectedSalary.toLocaleString('vi-VN')} đ
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        {c.skillScore !== null ? (
                          <span style={{ fontWeight: 700, color: '#059669' }}>{c.skillScore}/10</span>
                        ) : (
                          <span style={{ color: '#94A3B8', fontSize: 12 }}>Chưa chấm</span>
                        )}
                      </td>
                      <td style={{ padding: '9px 12px', color: '#334155' }}>{c.source}</td>
                      <td style={{ padding: '9px 12px' }}>
                        <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: stMeta.bg, color: stMeta.text, border: `1px solid ${stMeta.border}` }}>
                          {stMeta.label}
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

      {/* View 2: Kanban 5 stages */}
      {viewMode === 'kanban' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10, alignItems: 'start' }}>
          {CANDIDATE_KANBAN_STAGES.map((stageKey) => {
            const stMeta = CANDIDATE_STAGE_META[stageKey];
            const colCands = filteredCandidates.filter((c) => c.stage === stageKey);
            return (
              <div key={stageKey} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: stMeta.text }}>{stMeta.label}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '1px 7px', borderRadius: 999, background: stMeta.bg, color: stMeta.text }}>
                    {colCands.length}
                  </span>
                </div>
                {colCands.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10, cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4 }}
                  >
                    <div style={{ fontFamily: 'monospace', fontSize: 11, fontWeight: 700, color: '#2563EB' }}>{c.candCode}</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>{c.fullName}</div>
                    <div style={{ fontSize: 11.5, color: '#64748B' }}>{c.position}</div>
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: '#059669' }}>
                      {c.expYears} năm • {c.skillScore !== null ? `Test: ${c.skillScore}/10` : c.source}
                    </div>
                  </div>
                ))}
                {colCands.length === 0 && (
                  <div style={{ fontSize: 12, color: '#94A3B8', textAlign: 'center', padding: 14 }}>Trống</div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Right Detail Drawer */}
      {selectedCand && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 900, background: 'rgba(15,23,42,0.35)', display: 'flex', justifyContent: 'flex-end' }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 460, height: '100%', background: '#FFFFFF', display: 'flex', flexDirection: 'column', boxShadow: '-10px 0 30px rgba(15,23,42,0.15)' }}
          >
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 42, height: 42, borderRadius: '50%', background: '#EFF6FF', color: '#1D4ED8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, overflow: 'hidden', border: selectedCand.facePhoto ? '1px solid #BFDBFE' : 'none', flexShrink: 0 }}>
                  {selectedCand.facePhoto ? (
                    <img src={selectedCand.facePhoto} alt={selectedCand.fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    initials(selectedCand.fullName)
                  )}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: 'monospace', fontSize: 11.5, fontWeight: 700, color: '#2563EB' }}>{selectedCand.candCode}</span>
                    <span style={{ padding: '1px 7px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: CANDIDATE_STAGE_META[selectedCand.stage].bg, color: CANDIDATE_STAGE_META[selectedCand.stage].text }}>
                      {CANDIDATE_STAGE_META[selectedCand.stage].label}
                    </span>
                  </div>
                  <div style={{ fontSize: 15.5, fontWeight: 700, color: '#0F172A' }}>{selectedCand.fullName}</div>
                  <div style={{ fontSize: 11.5, color: '#64748B', display: 'flex', gap: 8 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><Phone size={11} /> {selectedCand.phone}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><MapPin size={11} /> {selectedCand.address}</span>
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* Isolated Candidate Self-Update Link Box */}
              <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 10, padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#166534', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Link2 size={14} color="#15803D" /> Link riêng cập nhật hồ sơ &amp; khuôn mặt
                  </div>
                  {selectedCand.profileUpdatedAt && (
                    <span style={{ padding: '1px 7px', borderRadius: 999, fontSize: 10.5, fontWeight: 600, background: '#DCFCE7', color: '#15803D', border: '1px solid #86EFAC' }}>
                      UV đã tự cập nhật
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 11.5, color: '#166534', marginBottom: 8, wordBreak: 'break-all', fontFamily: 'monospace', background: '#FFFFFF', padding: '5px 8px', borderRadius: 6, border: '1px solid #DCFCE7' }}>
                  /candidate-update?token={selectedCand.updateToken}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => handleCopyUpdateLink(selectedCand.updateToken, selectedCand.fullName)}
                    style={{ flex: 1, height: 30, borderRadius: 7, border: 'none', background: '#15803D', color: '#FFFFFF', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                  >
                    <Copy size={13} /> Gửi / Copy Link
                  </button>
                  <a
                    href={buildCandidateUpdateUrl(selectedCand.updateToken)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ flex: 1, height: 30, borderRadius: 7, border: '1px solid #86EFAC', background: '#FFFFFF', color: '#166534', fontSize: 12, fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                  >
                    <ExternalLink size={13} /> Mở trang Link UV
                  </a>
                </div>
              </div>
              {/* Skill Evaluation Box */}
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <Award size={15} color="#059669" /> Phiếu chấm điểm Test tay nghề
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 8, marginBottom: 8 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, color: '#64748B', marginBottom: 3 }}>Điểm (/10)</label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      step={0.5}
                      value={evalScore}
                      onChange={(e) => setEvalScore(e.target.value)}
                      placeholder="VD: 8.5"
                      className="input"
                      style={{ height: 32, fontSize: 13 }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, color: '#64748B', marginBottom: 3 }}>Người chấm</label>
                    <div style={{ height: 32, display: 'flex', alignItems: 'center', fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
                      {selectedCand.reviewer}
                    </div>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={evalNotes}
                  onChange={(e) => setEvalNotes(e.target.value)}
                  placeholder="Nhận xét tay nghề, thái độ, khả năng đọc bản vẽ..."
                  className="input"
                  style={{ height: 'auto', padding: 8, fontSize: 12.5 }}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveEvaluation}
                    style={{ height: 29, padding: '0 12px', borderRadius: 7, border: 'none', background: '#059669', color: '#FFFFFF', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                  >
                    Lưu điểm
                  </button>
                </div>
              </div>

              {/* Email Invite & Result Box */}
              <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <Mail size={15} color="#2563EB" /> Gửi Email mời &amp; Trả kết quả PV
                </div>
                <div style={{ fontSize: 12, color: '#64748B', marginBottom: 8 }}>
                  Email: <strong>{selectedCand.email || 'Chưa cập nhật email'}</strong>
                </div>
                <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  <button
                    type="button"
                    onClick={() => openEmailComposer(selectedCand, 'invite')}
                    style={{ flex: 1, height: 30, borderRadius: 7, border: '1px solid #BFDBFE', background: '#EFF6FF', color: '#1D4ED8', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                  >
                    Mail Mời PV
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openEmailComposer(
                        selectedCand,
                        selectedCand.stage === 'rejected' ? 'reject' : 'pass',
                      )
                    }
                    style={{ flex: 1, height: 30, borderRadius: 7, border: '1px solid #DDD6FE', background: '#F5F3FF', color: '#6D28D9', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                  >
                    Mail Kết quả PV
                  </button>
                </div>
                {selectedCand.emailLogs.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#64748B' }}>Lịch sử gửi gần nhất:</div>
                    {selectedCand.emailLogs.slice(0, 2).map((log, i) => (
                      <div key={i} style={{ fontSize: 11.5, padding: '5px 8px', borderRadius: 6, background: '#F8FAFC', color: '#334155' }}>
                        <strong>{log.date}</strong> • {log.subject}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div style={{ padding: '12px 16px', borderTop: '1px solid #E2E8F0', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedCand)}
                style={{ height: 34, padding: '0 10px', borderRadius: 8, border: '1px solid #FECACA', background: '#FEF2F2', color: '#B91C1C', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <Trash2 size={13} /> Xóa
              </button>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                <button
                  type="button"
                  onClick={() => openEditModal(selectedCand)}
                  style={{ height: 34, padding: '0 10px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <Edit3 size={13} /> Sửa
                </button>
                {selectedCand.stage !== 'rejected' && selectedCand.stage !== 'hired' && (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleReject(selectedCand)}
                      style={{ height: 34, padding: '0 10px', borderRadius: 8, border: '1px solid #FECACA', background: '#FEF2F2', color: '#B91C1C', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <Ban size={13} /> Loại
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleAdvanceStage(selectedCand)}
                      style={{ height: 34, padding: '0 12px', borderRadius: 8, border: 'none', background: '#2563EB', color: '#FFFFFF', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <ArrowRight size={13} /> Chuyển bước tiếp theo
                    </button>
                  </>
                )}
                {selectedCand.stage === 'hired' && !selectedCand.convertedToEmp && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleConvertToEmp(selectedCand)}
                    style={{ height: 34, padding: '0 12px', borderRadius: 8, border: 'none', background: '#059669', color: '#FFFFFF', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <UserCheck size={14} /> Chuyển sang Hồ sơ NV
                  </button>
                )}
                {selectedCand.convertedToEmp && (
                  <span style={{ height: 34, padding: '0 10px', borderRadius: 8, background: '#ECFDF5', color: '#047857', fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <CheckCircle2 size={14} /> Đã chuyển NV
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Candidate Modal with PDF CV Parser */}
      {modalOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setModalOpen(false); }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveCandidate}
            style={{ width: '100%', maxWidth: 640, background: '#FFFFFF', borderRadius: 14, overflow: 'hidden', boxShadow: '0 20px 45px rgba(15,23,42,0.2)' }}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 700 }}>
                {editingCand ? `Cập nhật ứng viên (${editingCand.candCode})` : 'Tiếp nhận hồ sơ ứng viên mới'}
              </div>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12, maxHeight: '75vh', overflowY: 'auto' }}>
              {/* PDF CV Auto-Fill Box */}
              <div style={{ background: '#EFF6FF', border: '1px dashed #93C5FD', borderRadius: 10, padding: 12 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#1E40AF', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <FileUp size={15} /> Đọc CV PDF tự động điền hồ sơ (`pdf.js`)
                  </div>
                  <div style={{ display: 'flex', gap: 7 }}>
                    <label style={{ height: 28, padding: '0 10px', borderRadius: 6, background: '#2563EB', color: '#FFFFFF', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <span>Chọn file .PDF</span>
                      <input type="file" accept=".pdf" onChange={handlePdfUpload} style={{ display: 'none' }} />
                    </label>
                    <button
                      type="button"
                      onClick={handleTrySampleCv}
                      style={{ height: 28, padding: '0 10px', borderRadius: 6, border: '1px solid #93C5FD', background: '#FFFFFF', color: '#1D4ED8', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <Sparkles size={12} /> Thử mẫu CV
                    </button>
                  </div>
                </div>
                {pdfStatus.type !== 'idle' && (
                  <div style={{ fontSize: 11.5, marginTop: 6, fontWeight: 600, color: pdfStatus.type === 'ok' ? '#047857' : '#B45309' }}>
                    {pdfStatus.text}
                  </div>
                )}
              </div>

              {/* Isolated Self-Update Link Box inside Modal */}
              <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 10, padding: 10, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#166534', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Link2 size={13} color="#15803D" /> Link riêng để ứng viên tự cập nhật hồ sơ &amp; khuôn mặt
                  </div>
                  <div style={{ fontSize: 11, fontFamily: 'monospace', color: '#15803D', marginTop: 3, wordBreak: 'break-all' }}>
                    Token: <strong>{fUpdateToken}</strong> • /candidate-update?token={fUpdateToken}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyUpdateLink(fUpdateToken, fFullName || fCandCode)}
                  style={{ height: 28, padding: '0 10px', borderRadius: 6, border: 'none', background: '#15803D', color: '#FFFFFF', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}
                >
                  <Copy size={12} /> Gửi / Copy Link
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mã UV *</label>
                  <input type="text" value={fCandCode} onChange={(e) => setFCandCode(e.target.value.toUpperCase())} className="input" required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Họ và tên *</label>
                  <input type="text" value={fFullName} onChange={(e) => setFFullName(e.target.value)} className="input" required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>SĐT / Zalo *</label>
                  <input type="text" value={fPhone} onChange={(e) => setFPhone(e.target.value)} className="input" required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Email</label>
                  <input type="email" value={fEmail} onChange={(e) => setFEmail(e.target.value)} className="input" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Năm sinh</label>
                  <input type="number" value={fBirthYear} onChange={(e) => setFBirthYear(Number(e.target.value))} className="input" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Khu vực cư trú</label>
                  <input type="text" value={fAddress} onChange={(e) => setFAddress(e.target.value)} className="input" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Kế hoạch tuyển dụng</label>
                  <select value={fPlanCode} onChange={(e) => setFPlanCode(e.target.value)} className="input">
                    {planOptions.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Nguồn ứng viên</label>
                  <select value={fSource} onChange={(e) => setFSource(e.target.value)} className="input">
                    {sourceOptions.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vị trí ứng tuyển</label>
                  <input type="text" value={fPosition} onChange={(e) => setFPosition(e.target.value)} className="input" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Kinh nghiệm (năm)</label>
                  <input type="number" min={0} value={fExpYears} onChange={(e) => setFExpYears(Number(e.target.value))} className="input" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Lương mong muốn (VNĐ)</label>
                  <input type="number" min={0} value={fExpectedSalary} onChange={(e) => setFExpectedSalary(Number(e.target.value))} className="input" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Lịch PV / Test tay nghề</label>
                  <input type="text" value={fInterviewDate} onChange={(e) => setFInterviewDate(e.target.value)} placeholder="VD: 2026-12-15 09:00" className="input" />
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ghi chú &amp; Kỹ năng</label>
                  <textarea rows={2} value={fNotes} onChange={(e) => setFNotes(e.target.value)} className="input" style={{ height: 'auto', padding: 9 }} />
                </div>
              </div>
            </div>

            <div style={{ padding: '12px 18px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end', gap: 8, background: '#F8FAFC' }}>
              <button type="button" disabled={saving} onClick={() => setModalOpen(false)} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Hủy
              </button>
              <button type="submit" disabled={saving} style={{ height: 34, padding: '0 16px', borderRadius: 8, border: 'none', background: '#2563EB', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                {saving ? 'Đang lưu...' : 'Lưu ứng viên'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Email Composer Modal */}
      {emailModalCand && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setEmailModalCand(null); }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSendEmail}
            style={{ width: '100%', maxWidth: 560, background: '#FFFFFF', borderRadius: 14, overflow: 'hidden', boxShadow: '0 20px 45px rgba(15,23,42,0.2)' }}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 700 }}>Soạn &amp; Gửi Email cho {emailModalCand.fullName}</div>
              <button type="button" onClick={() => setEmailModalCand(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 6 }}>
                {(
                  [
                    { key: 'invite', label: 'Mời PV / Test nghề' },
                    { key: 'pass', label: 'Trúng tuyển & Offer' },
                    { key: 'reject', label: 'Thư cảm ơn' },
                  ] as { key: EmailTemplateType; label: string }[]
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => handleSwitchEmailTemplate(t.key)}
                    style={{
                      flex: 1,
                      height: 30,
                      borderRadius: 7,
                      border: `1px solid ${emailTemplateType === t.key ? '#2563EB' : '#CBD5E1'}`,
                      background: emailTemplateType === t.key ? '#EFF6FF' : '#FFFFFF',
                      color: emailTemplateType === t.key ? '#1D4ED8' : '#475569',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Email người nhận *</label>
                <input type="email" value={emailTo} onChange={(e) => setEmailTo(e.target.value)} className="input" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Tiêu đề *</label>
                <input type="text" value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} className="input" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Nội dung *</label>
                <textarea rows={7} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} className="input" style={{ height: 'auto', padding: 9, fontSize: 12.5 }} required />
              </div>
            </div>

            <div style={{ padding: '12px 18px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', background: '#F8FAFC' }}>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(`${emailSubject}\n\n${emailBody}`);
                  showToast('Đã copy nội dung email');
                }}
                style={{ height: 34, padding: '0 12px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <Copy size={13} /> Copy nội dung
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={() => setEmailModalCand(null)} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                  Đóng
                </button>
                <button type="submit" disabled={saving} style={{ height: 34, padding: '0 16px', borderRadius: 8, border: 'none', background: '#2563EB', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                  {saving ? 'Đang gửi...' : 'Gửi Email ngay'}
                </button>
              </div>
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
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Xác nhận xóa ứng viên</div>
            <div style={{ fontSize: 13, color: '#475569', marginBottom: 16 }}>
              Bạn có chắc muốn xóa hồ sơ ứng viên <strong>{deleteTarget.fullName}</strong> không?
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

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Search,
  X,
  Plus,
  Copy,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
  BellRing,
  Fingerprint,
  FileCheck2,
  Edit3,
  Archive,
  RotateCcw,
  Briefcase,
  Building2,
  Clock,
  Award,
  Phone,
  Mail,
  CreditCard,
  Calendar,
  Printer,
  Download,
  Upload,
} from 'lucide-react';
import type { HrSpecData } from '@/components/HrSuiteModule';
import type { SuiteActionFn } from '@/lib/orgApiService';
import {
  EmployeeApiService,
  EmployeeGroup,
  EmployeeRecord,
  EmployeeStatus,
  EMPLOYEE_GROUP_META,
  EMPLOYEE_STATUS_META,
  MOCK_EMPLOYEES,
  USE_MOCK_DATA,
  computeEmployeeAlerts,
  daysUntilDate,
} from '@/lib/employeeApiService';

interface Props {
  specData: HrSpecData;
  onSuiteAction: SuiteActionFn;
  mode?: 'active' | 'archived';
}

type ViewMode = 'table' | 'report17' | 'alerts';
type DrawerTab = 'overview' | 'job_salary' | 'contract_qual' | 'attendance';
type ModalTab = 'personal' | 'contact' | 'education' | 'expertise' | 'work';

const BANK_OPTIONS = [
  'MB Bank',
  'Sacombank',
  'Vietcombank',
  'BIDV',
  'Techcombank',
  'VietinBank',
  'ACB',
  'VPBank',
  'Agribank',
  'TPBank',
  'HDBank',
];

function fmtDmy(iso?: string): string {
  if (!iso) return '—';
  const m = String(iso).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

function parseAttCodes(raw?: string | null): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of String(raw).split(/[,;|]+/)) {
    const t = part.trim();
    if (t && !seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  }
  return out.slice(0, 2);
}

function joinAttCodes(c1: string, c2: string): string {
  const a = c1.trim();
  const b = c2.trim();
  if (a && b && a !== b) return `${a}, ${b}`;
  return a || b;
}

export default function EmployeesMasterModule({ specData, onSuiteAction, mode = 'active' }: Props) {
  const isArchivedView = mode === 'archived';
  const api = useMemo(() => new EmployeeApiService({ specData, suiteAction: onSuiteAction }), [specData, onSuiteAction]);

  const [employees, setEmployees] = useState<EmployeeRecord[]>(() =>
    isArchivedView ? [] : [...MOCK_EMPLOYEES],
  );
  useEffect(() => {
    let mounted = true;
    api.list().then((rows) => {
      if (!mounted) return;
      const filtered = isArchivedView
        ? rows.filter((e) => e.status === 'inactive')
        : rows.filter((e) => e.status !== 'inactive');
      setEmployees(filtered);
    });
    return () => {
      mounted = false;
    };
  }, [api, isArchivedView]);

  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | EmployeeStatus>('all');
  const [blockFilter, setBlockFilter] = useState<'all' | EmployeeGroup>('all');
  const [posFilter, setPosFilter] = useState<string>('all');
  const [genderFilter, setGenderFilter] = useState<string>('all');
  const [reportDate, setReportDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [showSalary, setShowSalary] = useState(false);
  const importCsvRef = React.useRef<HTMLInputElement | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('overview');
  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === selectedId) || null,
    [employees, selectedId],
  );

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<ModalTab>('personal');
  const backdropDownRef = React.useRef(false);
  const [editingEmp, setEditingEmp] = useState<EmployeeRecord | null>(null);
  const [fCode, setFCode] = useState('');
  const [fName, setFName] = useState('');
  const [fPhone, setFPhone] = useState('');
  const [fEmail, setFEmail] = useState('');
  const [fCccd, setFCccd] = useState('');
  const [fJoinDate, setFJoinDate] = useState('2026-12-01');
  const [fDeptId, setFDeptId] = useState('DEPT_TK');
  const [fGroup, setFGroup] = useState<EmployeeGroup>('office');
  const [fPositionId, setFPositionId] = useState('POS_KTS');
  const [fManagerId, setFManagerId] = useState('');
  const [fShift, setFShift] = useState('CA-VP');
  const [fAttCode, setFAttCode] = useState('');
  const [fAttCode2, setFAttCode2] = useState('');
  const [fDevice, setFDevice] = useState('MC-VP-01');
  const [fContractType, setFContractType] = useState('TV-60');
  const [fContractEnd, setFContractEnd] = useState('');
  const [fScale, setFScale] = useState('P4 • Bậc 1');
  const [fBaseSalary, setFBaseSalary] = useState<number>(12000000);
  const [fQual, setFQual] = useState('HV-DH');
  const [fCertNote, setFCertNote] = useState('Đầy đủ hồ sơ');
  const [fStatus, setFStatus] = useState<EmployeeStatus>('probation');
  // Extended fields (from NV_template.pdf + tabs)
  const [fAvatarUrl, setFAvatarUrl] = useState('');
  const [fGender, setFGender] = useState('Nam');
  const [fBirthDate, setFBirthDate] = useState('');
  const [fCccdIssueDate, setFCccdIssueDate] = useState('');
  const [fCccdIssuePlace, setFCccdIssuePlace] = useState('');
  const [fPermanentAddress, setFPermanentAddress] = useState('');
  const [fCurrentAddress, setFCurrentAddress] = useState('');
  const [fEmergencyContact, setFEmergencyContact] = useState('');
  const [fBankAccount, setFBankAccount] = useState('');
  const [fBankName, setFBankName] = useState('');
  const [fPersonalTaxCode, setFPersonalTaxCode] = useState('');
  const [fEducationLevel, setFEducationLevel] = useState('Đại học');
  const [fMajor, setFMajor] = useState('');
  const [fSchoolName, setFSchoolName] = useState('');
  const [fGraduationYear, setFGraduationYear] = useState('');
  const [fSkills, setFSkills] = useState('');
  const [saving, setSaving] = useState(false);

  // Quick Assign AttCode Modal
  const [assignModalEmp, setAssignModalEmp] = useState<EmployeeRecord | null>(null);
  const [quickAttInput, setQuickAttInput] = useState('');
  const [quickAttInput2, setQuickAttInput2] = useState('');

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<EmployeeRecord | null>(null);

  // Toast
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  const alerts = useMemo(() => computeEmployeeAlerts(employees), [employees]);

  const stats = useMemo(() => {
    const total = employees.length;
    const active = employees.filter((e) => e.status === 'active').length;
    const probation = employees.filter((e) => e.status === 'probation').length;
    const inactive = employees.filter((e) => e.status === 'inactive').length;
    const office = employees.filter((e) => e.group === 'office').length;
    const factory = employees.filter((e) => e.group === 'factory').length;
    const site = employees.filter((e) => e.group === 'site').length;
    const mappedAtt = employees.filter((e) => Boolean(e.attCode && e.attCode.trim())).length;
    return { total, active, probation, inactive, office, factory, site, mappedAtt };
  }, [employees]);

  const deptOptions = useMemo(() => {
    if (specData?.departments?.length) {
      return specData.departments.map((d) => ({ id: d.dept_id, name: d.dept_name }));
    }
    const map = new Map<string, string>();
    employees.forEach((e) => map.set(e.deptId, e.dept));
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [specData?.departments, employees]);

  const positionOptions = useMemo(() => {
    if (specData?.positions?.length) {
      return specData.positions.map((p) => ({ id: p.position_id, name: p.position_name }));
    }
    const map = new Map<string, string>();
    employees.forEach((e) => map.set(e.positionId, e.position));
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [specData?.positions, employees]);

  const filteredEmployees = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return employees.filter((e) => {
      if (blockFilter !== 'all' && e.group !== blockFilter) return false;
      if (deptFilter !== 'all' && e.deptId !== deptFilter) return false;
      if (posFilter !== 'all' && e.positionId !== posFilter) return false;
      if (genderFilter !== 'all' && (e.gender || 'Nam') !== genderFilter) return false;
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (viewMode === 'report17' && reportDate && e.joinDate && e.joinDate > reportDate) return false;
      if (!q) return true;
      return (
        (e.code || '').toLowerCase().includes(q) ||
        (e.name || '').toLowerCase().includes(q) ||
        (e.phone || '').toLowerCase().includes(q) ||
        (e.cccd || '').toLowerCase().includes(q) ||
        (e.position || '').toLowerCase().includes(q) ||
        (e.dept || '').toLowerCase().includes(q) ||
        (e.attCode || '').toLowerCase().includes(q)
      );
    });
  }, [employees, searchTerm, blockFilter, deptFilter, posFilter, genderFilter, statusFilter, viewMode, reportDate]);

  // 2-level grouped report (Khối -> Bộ phận -> Nhân viên) with continuous Stt 1..N
  const groupedReport17 = useMemo(() => {
    const blockOrder: EmployeeGroup[] = ['office', 'factory', 'site'];
    const blockNames: Record<EmployeeGroup, string> = {
      office: 'Văn phòng',
      factory: 'Sản xuất',
      site: 'Công trình',
    };
    let sttCounter = 0;
    const blocks: {
      group: EmployeeGroup;
      blockLabel: string;
      depts: { deptName: string; rows: { stt: number; emp: EmployeeRecord }[] }[];
    }[] = [];

    for (const grp of blockOrder) {
      const inBlock = filteredEmployees.filter((e) => e.group === grp);
      if (inBlock.length === 0) continue;
      const deptMap = new Map<string, EmployeeRecord[]>();
      for (const emp of inBlock) {
        const key = emp.dept || 'Khác';
        const arr = deptMap.get(key) ?? [];
        arr.push(emp);
        deptMap.set(key, arr);
      }
      const depts: { deptName: string; rows: { stt: number; emp: EmployeeRecord }[] }[] = [];
      for (const [deptName, list] of deptMap.entries()) {
        const rows = list.map((emp) => {
          sttCounter += 1;
          return { stt: sttCounter, emp };
        });
        depts.push({ deptName, rows });
      }
      blocks.push({ group: grp, blockLabel: blockNames[grp], depts });
    }
    return { blocks, totalCount: sttCounter };
  }, [filteredEmployees]);

  const exportExcel17 = () => {
    const headers = [
      'Stt',
      'Mã nhân viên',
      'Image',
      'Tên nhân viên',
      'Ngày vào làm',
      'Giới tính',
      'Bộ phận',
      'Chức danh',
      'Ngày sinh',
      'Số CMND/CCCD',
      'Ngày cấp',
      'Nơi cấp',
      'Địa chỉ thường trú',
      'Điện thoại',
      'Số tài khoản',
      'Tên ngân hàng',
      'Mã số thuế cá nhân',
    ];
    const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const keepZero = (v?: string) => (v ? `="${v.replace(/"/g, '')}"` : '');
    const lines: string[] = [headers.map(esc).join(',')];

    for (const blk of groupedReport17.blocks) {
      for (const dpt of blk.depts) {
        for (const { stt, emp } of dpt.rows) {
          lines.push(
            [
              stt,
              keepZero(emp.code),
              emp.avatarUrl || '',
              emp.name,
              fmtDmy(emp.joinDate),
              emp.gender || 'Nam',
              emp.dept,
              emp.position,
              fmtDmy(emp.birthDate),
              keepZero(emp.cccd),
              fmtDmy(emp.cccdIssueDate),
              emp.cccdIssuePlace || '',
              emp.permanentAddress || '',
              keepZero(emp.phone),
              keepZero(emp.bankAccount),
              emp.bankName || '',
              keepZero(emp.personalTaxCode),
            ]
              .map(esc)
              .join(','),
          );
        }
      }
    }
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `danh-sach-nhan-vien-17-cot-${reportDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất Excel (CSV 17 cột) gồm ${groupedReport17.totalCount} nhân sự`);
  };

  const handleImportCsv17 = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '').replace(/^\uFEFF/, '');
        const rows = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (rows.length <= 1) {
          showToast('File CSV không có dữ liệu nhân viên', 'error');
          return;
        }
        const parseLine = (line: string) => {
          const cols: string[] = [];
          let cur = '';
          let inQ = false;
          for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
              if (inQ && line[i + 1] === '"') {
                cur += '"';
                i++;
              } else {
                inQ = !inQ;
              }
            } else if (ch === ',' && !inQ) {
              cols.push(cur.replace(/^="/, '').replace(/"$/, '').trim());
              cur = '';
            } else {
              cur += ch;
            }
          }
          cols.push(cur.replace(/^="/, '').replace(/"$/, '').trim());
          return cols;
        };
        const toIso = (dmy: string) => {
          const m = dmy.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
          return m ? `${m[3]}-${m[2]}-${m[1]}` : dmy;
        };
        const existingCodes = new Set(employees.map((emp) => emp.code.toUpperCase()));
        let added = 0;
        let skipped = 0;
        const newRecords: EmployeeRecord[] = [];
        for (let i = 1; i < rows.length; i++) {
          const c = parseLine(rows[i]);
          const code = (c[1] || '').trim();
          const name = (c[3] || '').trim();
          if (!code || !name) continue;
          if (existingCodes.has(code.toUpperCase())) {
            skipped++;
            continue;
          }
          existingCodes.add(code.toUpperCase());
          const deptName = c[6] || deptOptions[0]?.name || 'Văn phòng';
          const posName = c[7] || positionOptions[0]?.name || 'Nhân viên';
          newRecords.push({
            id: code,
            code,
            avatarUrl: c[2] || '',
            name,
            joinDate: toIso(c[4] || ''),
            gender: c[5] || 'Nam',
            deptId: deptOptions.find((d) => d.name === deptName)?.id || deptOptions[0]?.id || 'DEPT_TK',
            dept: deptName,
            group: 'office',
            positionId: positionOptions.find((p) => p.name === posName)?.id || positionOptions[0]?.id || 'POS_KTS',
            position: posName,
            managerId: 'NV001',
            manager: '—',
            birthDate: toIso(c[8] || ''),
            cccd: c[9] || '',
            cccdIssueDate: toIso(c[10] || ''),
            cccdIssuePlace: c[11] || '',
            permanentAddress: c[12] || '',
            phone: c[13] || '',
            bankAccount: c[14] || '',
            bankName: c[15] || '',
            personalTaxCode: c[16] || '',
            email: '',
            shift: 'CA-VP',
            attCode: '',
            device: 'MC-VP-01',
            contractType: 'HDLD-12M',
            contractEnd: '',
            scale: 'P4 • Bậc 1',
            baseSalary: 10000000,
            qual: 'HV-DH',
            certNote: 'Nhập từ Excel/CSV',
            status: 'active',
          });
          added++;
        }
        if (newRecords.length > 0) {
          setEmployees((prev) => [...prev, ...newRecords]);
        }
        showToast(`Đã nhập ${added} hồ sơ từ CSV${skipped > 0 ? ` (bỏ qua ${skipped} mã trùng)` : ''}`);
      } catch {
        showToast('Lỗi đọc file CSV 17 cột', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const openAddModal = () => {
    setEditingEmp(null);
    setModalTab('personal');
    const nextCode = `NV${String(employees.length + 1).padStart(3, '0')}`;
    setFCode(nextCode);
    setFName('');
    setFPhone('');
    setFEmail('');
    setFCccd('');
    setFJoinDate(new Date().toISOString().slice(0, 10));
    setFDeptId(deptOptions[0]?.id || 'DEPT_TK');
    setFGroup('office');
    setFPositionId(positionOptions[0]?.id || 'POS_KTS');
    setFManagerId('');
    setFShift('CA-VP');
    setFAttCode('');
    setFAttCode2('');
    setFDevice('MC-VP-01');
    setFContractType('TV-60');
    setFContractEnd('');
    setFScale('P4 • Bậc 1');
    setFBaseSalary(12000000);
    setFQual('HV-DH');
    setFCertNote('Đầy đủ hồ sơ');
    setFStatus('probation');
    setFAvatarUrl('');
    setFGender('Nam');
    setFBirthDate('');
    setFCccdIssueDate('');
    setFCccdIssuePlace('');
    setFPermanentAddress('');
    setFCurrentAddress('');
    setFEmergencyContact('');
    setFBankAccount('');
    setFBankName('');
    setFPersonalTaxCode('');
    setFEducationLevel('Đại học');
    setFMajor('');
    setFSchoolName('');
    setFGraduationYear('');
    setFSkills('');
    setModalOpen(true);
  };

  const openEditModal = (
    emp: EmployeeRecord,
    initialTab: ModalTab = 'personal',
  ) => {
    setEditingEmp(emp);
    setModalTab(initialTab);
    setFCode(emp.code);
    setFName(emp.name);
    setFPhone(emp.phone);
    setFEmail(emp.email);
    setFCccd(emp.cccd);
    setFJoinDate(emp.joinDate || '2026-01-01');
    setFDeptId(emp.deptId);
    setFGroup(emp.group || 'office');
    setFPositionId(emp.positionId);
    setFManagerId(emp.managerId);
    setFShift(emp.shift);
    const parsedAtt = parseAttCodes(emp.attCode);
    setFAttCode(parsedAtt[0] || '');
    setFAttCode2(parsedAtt[1] || '');
    setFDevice(emp.device);
    setFContractType(emp.contractType);
    setFContractEnd(emp.contractEnd);
    setFScale(emp.scale);
    setFBaseSalary(emp.baseSalary);
    setFQual(emp.qual);
    setFCertNote(emp.certNote);
    setFStatus(emp.status);
    setFAvatarUrl(emp.avatarUrl || '');
    setFGender(emp.gender || 'Nam');
    setFBirthDate(emp.birthDate || '');
    setFCccdIssueDate(emp.cccdIssueDate || '');
    setFCccdIssuePlace(emp.cccdIssuePlace || '');
    setFPermanentAddress(emp.permanentAddress || '');
    setFCurrentAddress(emp.currentAddress || '');
    setFEmergencyContact(emp.emergencyContact || '');
    setFBankAccount(emp.bankAccount || '');
    setFBankName(emp.bankName || '');
    setFPersonalTaxCode(emp.personalTaxCode || '');
    setFEducationLevel(emp.educationLevel || 'Đại học');
    setFMajor(emp.major || '');
    setFSchoolName(emp.schoolName || '');
    setFGraduationYear(emp.graduationYear || '');
    setFSkills(emp.skills || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = fCode.trim();
    if (!cleanCode) {
      setModalTab('personal');
      showToast('Vui lòng nhập Mã nhân viên', 'error');
      return;
    }
    if (employees.some((emp) => emp.code.toLowerCase() === cleanCode.toLowerCase() && emp.id !== editingEmp?.id)) {
      setModalTab('personal');
      showToast(`Mã nhân viên "${cleanCode}" đã tồn tại`, 'error');
      return;
    }
    if (!fName.trim()) {
      setModalTab('personal');
      showToast('Vui lòng nhập họ và tên nhân viên', 'error');
      return;
    }
    setSaving(true);
    try {
      const deptName = deptOptions.find((d) => d.id === fDeptId)?.name || fDeptId;
      const posName = positionOptions.find((p) => p.id === fPositionId)?.name || fPositionId;
      const mgrName = employees.find((m) => m.id === fManagerId)?.name || '—';

      const extPayload = {
        avatarUrl: fAvatarUrl.trim(),
        gender: fGender,
        birthDate: fBirthDate,
        cccdIssueDate: fCccdIssueDate,
        cccdIssuePlace: fCccdIssuePlace.trim(),
        permanentAddress: fPermanentAddress.trim(),
        currentAddress: fCurrentAddress.trim(),
        emergencyContact: fEmergencyContact.trim(),
        bankAccount: fBankAccount.trim(),
        bankName: fBankName.trim(),
        personalTaxCode: fPersonalTaxCode.trim(),
        educationLevel: fEducationLevel,
        major: fMajor.trim(),
        schoolName: fSchoolName.trim(),
        graduationYear: fGraduationYear.trim(),
        skills: fSkills.trim(),
      };

      if (editingEmp) {
        await api.update(editingEmp.id, {
          code: cleanCode,
          name: fName.trim(),
          phone: fPhone.trim(),
          email: fEmail.trim(),
          cccd: fCccd.trim(),
          joinDate: fJoinDate,
          deptId: fDeptId,
          positionId: fPositionId,
          managerId: fManagerId,
          status: fStatus,
          shift: fShift,
          attCode: joinAttCodes(fAttCode, fAttCode2),
          device: fDevice,
          contractType: fContractType,
          contractEnd: fContractEnd,
          scale: fScale,
          baseSalary: Number(fBaseSalary) || 0,
          qual: fQual,
          certNote: fCertNote.trim(),
          ...extPayload,
        });
        setEmployees((prev) =>
          prev.map((it) =>
            it.id === editingEmp.id
              ? {
                  ...it,
                  id: cleanCode,
                  code: cleanCode,
                  name: fName.trim(),
                  phone: fPhone.trim(),
                  email: fEmail.trim(),
                  cccd: fCccd.trim(),
                  joinDate: fJoinDate,
                  deptId: fDeptId,
                  dept: deptName,
                  group: fGroup,
                  positionId: fPositionId,
                  position: posName,
                  managerId: fManagerId,
                  manager: mgrName,
                  status: fStatus,
                  shift: fShift,
                  attCode: joinAttCodes(fAttCode, fAttCode2),
                  device: fDevice,
                  contractType: fContractType,
                  contractEnd: fContractEnd,
                  scale: fScale,
                  baseSalary: Number(fBaseSalary) || 0,
                  qual: fQual,
                  certNote: fCertNote.trim(),
                  ...extPayload,
                }
              : it,
          ),
        );
        if (selectedId === editingEmp.id) setSelectedId(cleanCode);
        showToast(`Đã cập nhật hồ sơ ${fName.trim()}`);
      } else {
        await api.create({
          code: cleanCode,
          name: fName.trim(),
          phone: fPhone.trim(),
          email: fEmail.trim(),
          cccd: fCccd.trim(),
          joinDate: fJoinDate,
          deptId: fDeptId,
          group: fGroup,
          positionId: fPositionId,
          managerId: fManagerId,
          shift: fShift,
          attCode: joinAttCodes(fAttCode, fAttCode2),
          device: fDevice,
          contractType: fContractType,
          contractEnd: fContractEnd,
          scale: fScale,
          baseSalary: Number(fBaseSalary) || 0,
          qual: fQual,
          certNote: fCertNote.trim(),
          status: fStatus,
          ...extPayload,
        });
        setEmployees((prev) => [
          ...prev,
          {
            id: cleanCode,
            code: cleanCode,
            name: fName.trim(),
            phone: fPhone.trim(),
            email: fEmail.trim(),
            cccd: fCccd.trim(),
            joinDate: fJoinDate,
            deptId: fDeptId,
            dept: deptName,
            group: fGroup,
            positionId: fPositionId,
            position: posName,
            managerId: fManagerId,
            manager: mgrName,
            shift: fShift,
            attCode: joinAttCodes(fAttCode, fAttCode2),
            device: fDevice,
            contractType: fContractType,
            contractEnd: fContractEnd,
            scale: fScale,
            baseSalary: Number(fBaseSalary) || 0,
            qual: fQual,
            certNote: fCertNote.trim(),
            status: fStatus,
            ...extPayload,
          },
        ]);
        showToast(`Đã thêm nhân viên ${fName.trim()}`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu hồ sơ', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAssignAtt = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinAttCodes(quickAttInput, quickAttInput2);
    if (!assignModalEmp || !code) return;
    setSaving(true);
    try {
      await api.quickAssignAttCode(assignModalEmp.id, code);
      setEmployees((prev) => prev.map((it) => (it.id === assignModalEmp.id ? { ...it, attCode: code } : it)));
      showToast(`Đã cấp mã chấm công (${code}) cho ${assignModalEmp.name}`);
      setAssignModalEmp(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cấp mã', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickRenew = async (emp: EmployeeRecord) => {
    setSaving(true);
    const nextYear = '2027-12-31';
    try {
      await api.quickRenewContract(emp.id, 'HDLD-12M', nextYear);
      setEmployees((prev) =>
        prev.map((it) =>
          it.id === emp.id
            ? { ...it, contractType: 'HDLD-12M', contractEnd: nextYear, status: 'active' }
            : it,
        ),
      );
      showToast(`Đã gia hạn HĐLĐ 12 tháng cho ${emp.name} đến ${nextYear}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể gia hạn hợp đồng', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const restoring = isArchivedView;
    const nextStatus = restoring ? 'ACTIVE' : 'RESIGNED';
    const nextLocalStatus: EmployeeStatus = restoring ? 'active' : 'inactive';
    setDeleteTarget(null);
    if (selectedId === target.id) setSelectedId(null);
    setEmployees((prev) => prev.filter((it) => it.id !== target.id));
    showToast(
      restoring
        ? `Đã khôi phục hồ sơ ${target.name} về mục 2.1 Hồ sơ Nhân viên`
        : `Đã lưu trữ hồ sơ ${target.name} vào mục 2.5 Hồ sơ lưu trữ`,
    );
    try {
      await onSuiteAction(
        { action: 'UPDATE_EMPLOYEE_PROFILE', empId: target.id, status: nextStatus },
        restoring
          ? `Khôi phục hồ sơ ${target.name}`
          : `Lưu trữ hồ sơ nghỉ việc ${target.name}`,
      );
    } catch (err) {
      setEmployees((prev) =>
        prev.some((it) => it.id === target.id) ? prev : [...prev, { ...target, status: nextLocalStatus }],
      );
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái hồ sơ', 'error');
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(employees, null, 2));
      showToast(`Đã copy JSON (${employees.length} hồ sơ nhân viên)`);
    } catch {
      showToast('Không thể truy cập clipboard', 'error');
    }
  };

  const fmtSalary = (val: number) => (showSalary ? `${val.toLocaleString('vi-VN')} đ` : '••• ••• đ');

  const initials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        position: 'relative',
        height: 'calc(100vh - 104px)',
        minHeight: 520,
        overflow: 'hidden',
      }}
    >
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
          flexShrink: 0,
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
            <Users size={17} />
          </div>
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0F172A', lineHeight: 1.25 }}>
              {isArchivedView ? '2.5 Hồ sơ Lưu trữ (Nhân viên nghỉ việc)' : '2.1 Quản lý Hồ sơ Nhân viên'}
            </div>
            <div style={{ fontSize: 12, color: '#64748B', marginTop: 1 }}>
              {isArchivedView
                ? `${stats.total} hồ sơ lưu trữ`
                : `${stats.total} hồ sơ • ${stats.active} chính thức • ${stats.probation} thử việc`}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <div style={{ position: 'relative', width: 165, minWidth: 140 }}>
            <Search
              size={13}
              style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm mã, tên, SĐT, MCC..."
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

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả bộ phận</option>
            {deptOptions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | EmployeeStatus)}
            className="input"
            style={{ width: 'auto', height: 30, fontSize: 12, padding: '0 8px', borderRadius: 7 }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang làm việc</option>
            <option value="probation">Đang thử việc</option>
            <option value="inactive">Đã nghỉ việc</option>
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
              Hồ sơ 360°
            </button>
            <button
              type="button"
              onClick={() => setViewMode('report17')}
              style={{
                height: 26,
                padding: '0 10px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                background: viewMode === 'report17' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'report17' ? '#2563EB' : '#64748B',
              }}
            >
              Báo cáo 17 cột
            </button>
            <button
              type="button"
              onClick={() => setViewMode('alerts')}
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
                background: viewMode === 'alerts' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'alerts' ? '#0F172A' : '#64748B',
              }}
            >
              <span>Cảnh báo</span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '0 6px',
                  borderRadius: 999,
                  background: alerts.length > 0 ? '#FEE2E2' : '#E2E8F0',
                  color: alerts.length > 0 ? '#B91C1C' : '#475569',
                }}
              >
                {alerts.length}
              </span>
            </button>
          </div>

          {!isArchivedView && (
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
              <Plus size={14} />
              <span>Thêm nhân viên</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div style={{ flexShrink: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Tổng hồ sơ nhân sự</span>
            <Users size={15} color="#2563EB" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>{stats.total} nhân sự</div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            Chính thức: {stats.active} • Thử việc: {stats.probation} • Nghỉ: {stats.inactive}
          </div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Phân bổ khối làm việc</span>
            <Building2 size={15} color="#059669" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', marginTop: 4 }}>
            {stats.office} • {stats.factory} • {stats.site}
          </div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            Văn phòng • Xưởng SX • Công trình
          </div>
        </div>

        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Nối mã máy chấm công</span>
            <Fingerprint size={15} color="#7C3AED" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#7C3AED', marginTop: 4 }}>
            {stats.mappedAtt} / {stats.total}
          </div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            Đồng bộ từ Danh mục NV chấm công
          </div>
        </div>

        <div
          onClick={() => setViewMode('alerts')}
          style={{
            background: alerts.length > 0 ? '#FFFBEB' : '#FFFFFF',
            border: `1px solid ${alerts.length > 0 ? '#FDE68A' : '#E2E8F0'}`,
            borderRadius: 12,
            padding: '12px 14px',
            cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: alerts.length > 0 ? '#B45309' : '#64748B', fontWeight: 600 }}>
              Cảnh báo HĐ &amp; Chứng chỉ
            </span>
            <BellRing size={15} color="#D97706" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: alerts.length > 0 ? '#B45309' : '#059669', marginTop: 4 }}>
            {alerts.length} nhắc việc
          </div>
          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
            Hết hạn &lt;= 30 ngày hoặc thiếu mã CC →
          </div>
        </div>
      </div>

      {/* View 1: 360 Table */}
      {viewMode === 'table' && (
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              flexShrink: 0,
              padding: '10px 14px',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              background: '#F8FAFC',
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>
              Danh sách Hồ sơ 360° ({filteredEmployees.length}/{employees.length} nhân sự)
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                id="toggleSalaryBtn"
                onClick={() => setShowSalary((s) => !s)}
                style={{
                  height: 28,
                  padding: '0 10px',
                  borderRadius: 6,
                  border: '1px solid #CBD5E1',
                  background: showSalary ? '#EFF6FF' : '#FFFFFF',
                  color: showSalary ? '#1D4ED8' : '#334155',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                {showSalary ? <EyeOff size={13} /> : <Eye size={13} />}
                <span>{showSalary ? 'Ẩn mức lương' : 'Hiện mức lương'}</span>
              </button>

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
                <Copy size={13} />
                <span>Copy JSON (NocoBase)</span>
              </button>
            </div>
          </div>

          <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead style={{ position: 'sticky', top: 0, zIndex: 2 }}>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569' }}>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Nhân viên</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Bộ phận &amp; Chức vụ</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Ca &amp; Mã chấm công</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Hợp đồng &amp; Thang lương</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Trình độ / Chứng chỉ</th>
                  <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp) => {
                  const grpMeta = EMPLOYEE_GROUP_META[emp.group];
                  const stMeta = EMPLOYEE_STATUS_META[emp.status];
                  const certNoteLower = (emp.certNote || '').toLowerCase();
                  const certWarn =
                    certNoteLower.includes('hết hạn') ||
                    certNoteLower.includes('chờ cấp') ||
                    certNoteLower.includes('thiếu');
                  return (
                    <tr
                      key={emp.id}
                      onClick={() => {
                        setSelectedId(emp.id);
                        setDrawerTab('overview');
                      }}
                      style={{
                        borderBottom: '1px solid #F1F5F9',
                        cursor: 'pointer',
                        background: selectedId === emp.id ? '#EFF6FF' : '#FFFFFF',
                      }}
                    >
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <div
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: '50%',
                              background: grpMeta.bg,
                              color: grpMeta.text,
                              border: `1px solid ${grpMeta.border}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 12,
                              fontWeight: 700,
                              flexShrink: 0,
                            }}
                          >
                            {initials(emp.name)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: '#0F172A' }}>{emp.name}</div>
                            <div style={{ fontSize: 11.5, color: '#64748B' }}>
                              <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{emp.code}</span> • {emp.phone || '—'}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{emp.dept}</div>
                        <div style={{ fontSize: 11.5, color: '#64748B' }}>{emp.position}</div>
                      </td>

                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#334155' }}>
                          {emp.shift} • <span style={{ color: '#64748B', fontWeight: 400 }}>{emp.device}</span>
                        </div>
                        {emp.attCode ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
                            {parseAttCodes(emp.attCode).map((code, idx) => (
                              <span
                                key={code}
                                style={{
                                  display: 'inline-block',
                                  fontFamily: 'monospace',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  padding: '1px 7px',
                                  borderRadius: 5,
                                  background: idx === 0 ? '#F1F5F9' : '#EEF2FF',
                                  color: idx === 0 ? '#0F172A' : '#4338CA',
                                }}
                              >
                                MCC {parseAttCodes(emp.attCode).length > 1 ? idx + 1 : ''}: {code}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span
                            style={{
                              display: 'inline-block',
                              marginTop: 2,
                              fontSize: 11,
                              fontWeight: 600,
                              padding: '1px 7px',
                              borderRadius: 5,
                              background: '#FEF2F2',
                              color: '#B91C1C',
                              border: '1px solid #FECACA',
                            }}
                          >
                            Chưa nối mã
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>
                          {emp.contractType}{' '}
                          {emp.contractEnd && (
                            <span style={{ fontSize: 11, color: '#64748B', fontWeight: 400 }}>
                              ({emp.contractEnd})
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#059669', fontWeight: 600 }}>
                          {emp.scale} • {fmtSalary(emp.baseSalary)}
                        </div>
                      </td>

                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{emp.qual}</div>
                        <div style={{ fontSize: 11.5, color: certWarn ? '#D97706' : '#64748B', fontWeight: certWarn ? 600 : 400 }}>
                          {emp.certNote}
                        </div>
                      </td>

                      <td style={{ padding: '9px 12px' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 9px',
                            borderRadius: 999,
                            fontSize: 11.5,
                            fontWeight: 600,
                            background: stMeta.bg,
                            color: stMeta.text,
                            border: `1px solid ${stMeta.border}`,
                          }}
                        >
                          {stMeta.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {filteredEmployees.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ padding: 28, textAlign: 'center', color: '#64748B' }}>
                      Không tìm thấy nhân viên nào khớp bộ lọc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View: Báo cáo 17 cột (Theo Khối / Bộ phận) + A4 Landscape Print */}
      {viewMode === 'report17' && (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, paddingRight: 4 }}>
          <style>{`
            @page { size: A4 landscape; margin: 7mm; }
            @media print {
              body * { visibility: hidden !important; }
              #emp-report17-printable, #emp-report17-printable * { visibility: visible !important; }
              #emp-report17-printable {
                position: fixed !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                border: none !important;
                box-shadow: none !important;
                padding: 0 !important;
                margin: 0 !important;
                background: #ffffff !important;
              }
              .emp-report17-no-print { display: none !important; }
              #emp-report17-table { font-size: 8.5px !important; }
              #emp-report17-table th, #emp-report17-table td { padding: 3px 4px !important; }
              #emp-report17-table thead { display: table-header-group; }
            }
          `}</style>

          {/* Report Filters & Actions */}
          <div
            className="emp-report17-no-print"
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: 12,
              padding: '10px 14px',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <label style={{ fontSize: 12, color: '#475569', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span>Đến ngày báo cáo:</span>
                <input
                  type="date"
                  className="input"
                  style={{ height: 28, fontSize: 12, width: 135 }}
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                />
              </label>
              <select
                className="input"
                style={{ height: 28, fontSize: 12, width: 'auto' }}
                value={blockFilter}
                onChange={(e) => setBlockFilter(e.target.value as 'all' | EmployeeGroup)}
              >
                <option value="all">Tất cả Khối</option>
                <option value="office">Văn phòng</option>
                <option value="factory">Sản xuất</option>
                <option value="site">Công trình</option>
              </select>
              <select
                className="input"
                style={{ height: 28, fontSize: 12, width: 'auto' }}
                value={posFilter}
                onChange={(e) => setPosFilter(e.target.value)}
              >
                <option value="all">Tất cả Chức danh</option>
                {positionOptions.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <select
                className="input"
                style={{ height: 28, fontSize: 12, width: 'auto' }}
                value={genderFilter}
                onChange={(e) => setGenderFilter(e.target.value)}
              >
                <option value="all">Tất cả Giới tính</option>
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => importCsvRef.current?.click()}
              >
                <Upload size={13} /> Nhập Excel/CSV
              </button>
              <input
                ref={importCsvRef}
                type="file"
                accept=".csv,text/csv"
                style={{ display: 'none' }}
                onChange={handleImportCsv17}
              />
              <button type="button" className="btn btn-secondary btn-sm" onClick={exportExcel17}>
                <Download size={13} /> Xuất Excel (17 cột)
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => window.print()}
              >
                <Printer size={13} /> In / Xuất PDF (A4 Ngang)
              </button>
            </div>
          </div>

          {/* Printable A4 Landscape Report Container */}
          <div
            id="emp-report17-printable"
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: 12,
              padding: 16,
              overflowX: 'auto',
            }}
          >
            {/* Report Header (Company Info left + Title center) */}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 8,
                    background: 'linear-gradient(135deg, #454CF2, #1B1E6B)',
                    color: '#FFFFFF',
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 800,
                    fontSize: 13,
                    flexShrink: 0,
                  }}
                >
                  SĨ TẤN
                </div>
                <div style={{ fontSize: 10.5, lineHeight: 1.35, color: '#334155' }}>
                  <div style={{ fontWeight: 800, fontSize: 12, color: '#0F172A' }}>CÔNG TY TNHH XD NỘI THẤT SĨ TẤN</div>
                  <div>MST: 0318559015 • ĐT: (+84) 914 492 020 • Email: Sitancompany@sitan.com.vn</div>
                  <div>Website: www.sitan.com.vn • Đ/C: 366A22 Phan Văn Trị, P.5, Q. Gò Vấp, TP.HCM</div>
                </div>
              </div>
              <div style={{ textAlign: 'center', flex: '1 1 280px' }}>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#0F172A', letterSpacing: '0.02em' }}>
                  DANH SÁCH NHÂN VIÊN ĐẾN NGÀY BÁO CÁO
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#475569', marginTop: 2 }}>
                  Đến ngày {fmtDmy(reportDate)} ({groupedReport17.totalCount} nhân sự)
                </div>
              </div>
            </div>

            {/* 17-Column Grouped Table */}
            <table
              id="emp-report17-table"
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: 11,
                border: '1px solid #CBD5E1',
              }}
            >
              <thead>
                <tr style={{ background: '#F1F5F9', color: '#0F172A', borderBottom: '1.5px solid #94A3B8' }}>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 5px', textAlign: 'center', width: 34 }}>Stt</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 5px', textAlign: 'center', width: 64 }}>Mã nhân viên</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 5px', textAlign: 'center', width: 42 }}>Image</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 6px', textAlign: 'left', minWidth: 125 }}>Tên nhân viên</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 5px', textAlign: 'center', width: 74 }}>Ngày vào làm</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 5px', textAlign: 'center', width: 46 }}>Giới tính</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 6px', textAlign: 'left', minWidth: 95 }}>Bộ phận</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 6px', textAlign: 'left', minWidth: 105 }}>Chức danh</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 5px', textAlign: 'center', width: 74 }}>Ngày sinh</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 5px', textAlign: 'left', width: 92 }}>Số CMND/CCCD</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 5px', textAlign: 'center', width: 74 }}>Ngày cấp</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 6px', textAlign: 'left', minWidth: 105 }}>Nơi cấp</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 6px', textAlign: 'left', minWidth: 165 }}>Địa chỉ thường trú</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 5px', textAlign: 'left', width: 84 }}>Điện thoại</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 5px', textAlign: 'left', width: 98 }}>Số tài khoản</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 6px', textAlign: 'left', minWidth: 85 }}>Tên ngân hàng</th>
                  <th style={{ border: '1px solid #CBD5E1', padding: '6px 5px', textAlign: 'left', width: 88 }}>Mã số thuế cá nhân</th>
                </tr>
              </thead>
              <tbody>
                {groupedReport17.blocks.length === 0 ? (
                  <tr>
                    <td colSpan={17} style={{ textAlign: 'center', padding: 20, color: '#64748B' }}>
                      Không có nhân viên nào phù hợp điều kiện lọc đến ngày {fmtDmy(reportDate)}.
                    </td>
                  </tr>
                ) : (
                  groupedReport17.blocks.map((blk) => (
                    <React.Fragment key={blk.group}>
                      {/* Level 1: Khối */}
                      <tr style={{ background: '#E2E8F0' }}>
                        <td colSpan={17} style={{ border: '1px solid #CBD5E1', padding: '5px 8px', fontWeight: 800, color: '#0F172A' }}>
                          {blk.blockLabel}
                        </td>
                      </tr>
                      {blk.depts.map((dpt) => (
                        <React.Fragment key={`${blk.group}_${dpt.deptName}`}>
                          {/* Level 2: Bộ phận */}
                          <tr style={{ background: '#F8FAFC' }}>
                            <td colSpan={17} style={{ border: '1px solid #CBD5E1', padding: '4px 12px', fontWeight: 700, color: '#1E293B' }}>
                              {dpt.deptName} ({dpt.rows.length})
                            </td>
                          </tr>
                          {dpt.rows.map(({ stt, emp }) => (
                            <tr
                              key={emp.id}
                              onClick={() => openEditModal(emp)}
                              style={{ cursor: 'pointer' }}
                              title="Bấm để chỉnh sửa hồ sơ theo tab"
                            >
                              <td style={{ border: '1px solid #CBD5E1', padding: '4px 5px', textAlign: 'center' }}>{stt}</td>
                              <td className="mono" style={{ border: '1px solid #CBD5E1', padding: '4px 5px', textAlign: 'center', fontWeight: 700, color: '#2563EB' }}>{emp.code}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '3px 4px', textAlign: 'center' }}>
                                {emp.avatarUrl ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={emp.avatarUrl} alt={emp.name} style={{ width: 26, height: 26, borderRadius: 4, objectFit: 'cover', display: 'inline-block' }} />
                                ) : (
                                  <span style={{ display: 'inline-grid', placeItems: 'center', width: 26, height: 26, borderRadius: 4, background: '#E2E8F0', fontSize: 9.5, fontWeight: 700, color: '#475569' }}>
                                    {initials(emp.name)}
                                  </span>
                                )}
                              </td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '4px 6px', textAlign: 'left', fontWeight: 600 }}>{emp.name}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '4px 5px', textAlign: 'center' }}>{fmtDmy(emp.joinDate)}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '4px 5px', textAlign: 'center' }}>{emp.gender || 'Nam'}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '4px 6px', textAlign: 'left' }}>{emp.dept}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '4px 6px', textAlign: 'left' }}>{emp.position}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '4px 5px', textAlign: 'center' }}>{fmtDmy(emp.birthDate)}</td>
                              <td className="mono" style={{ border: '1px solid #CBD5E1', padding: '4px 5px', textAlign: 'left' }}>{emp.cccd || '—'}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '4px 5px', textAlign: 'center' }}>{fmtDmy(emp.cccdIssueDate)}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '4px 6px', textAlign: 'left', whiteSpace: 'normal' }}>{emp.cccdIssuePlace || '—'}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '4px 6px', textAlign: 'left', whiteSpace: 'normal' }}>{emp.permanentAddress || '—'}</td>
                              <td className="mono" style={{ border: '1px solid #CBD5E1', padding: '4px 5px', textAlign: 'left' }}>{emp.phone || '—'}</td>
                              <td className="mono" style={{ border: '1px solid #CBD5E1', padding: '4px 5px', textAlign: 'left' }}>{emp.bankAccount || '—'}</td>
                              <td style={{ border: '1px solid #CBD5E1', padding: '4px 6px', textAlign: 'left' }}>{emp.bankName || '—'}</td>
                              <td className="mono" style={{ border: '1px solid #CBD5E1', padding: '4px 5px', textAlign: 'left' }}>{emp.personalTaxCode || '—'}</td>
                            </tr>
                          ))}
                        </React.Fragment>
                      ))}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>

            {/* Report Footer Signature */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 16, fontSize: 11.5, color: '#334155' }}>
              <div>Tổng số nhân sự: <b>{groupedReport17.totalCount}</b></div>
              <div style={{ textAlign: 'center', minWidth: 200 }}>
                <div style={{ fontStyle: 'italic' }}>Ngày ....... tháng ....... năm ..............</div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>Người lập biểu</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View 2: Alert & Reminder Center */}
      {viewMode === 'alerts' && (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: 4 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
              gap: 10,
              alignContent: 'start',
            }}
          >
            {alerts.map(({ employee: emp, reasons }) => (
              <div
                key={emp.id}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #FDE68A',
                  borderTop: '4px solid #F59E0B',
                  borderRadius: 10,
                  padding: '10px 11px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  minWidth: 0,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      title={`${emp.name} (${emp.code})`}
                      style={{
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: '#0F172A',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {emp.name}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: '#64748B',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      <span style={{ fontFamily: 'monospace' }}>{emp.code}</span> • {emp.dept}
                    </div>
                  </div>
                  <span
                    style={{
                      flexShrink: 0,
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '2px 6px',
                      borderRadius: 999,
                      background: '#FEF3C7',
                      color: '#B45309',
                    }}
                  >
                    {reasons.length} CB
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {reasons.map((r, idx) => (
                    <div
                      key={`${r.severity}-${r.label}-${idx}`}
                      style={{
                        fontSize: 11,
                        padding: '4px 7px',
                        borderRadius: 6,
                        background: r.severity === 'high' ? '#FEF2F2' : '#FFFBEB',
                        color: r.severity === 'high' ? '#B91C1C' : '#B45309',
                        fontWeight: 600,
                        lineHeight: 1.35,
                      }}
                    >
                      • {r.label}
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, paddingTop: 2, marginTop: 'auto' }}>
                  {!emp.attCode && (
                    <button
                      type="button"
                      onClick={() => {
                        setAssignModalEmp(emp);
                        setQuickAttInput(`10${String(Math.floor(10 + Math.random() * 89))}`);
                      }}
                      style={{
                        height: 26,
                        padding: '0 8px',
                        borderRadius: 6,
                        border: 'none',
                        background: '#7C3AED',
                        color: '#FFFFFF',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Cấp mã CC
                    </button>
                  )}
                  {daysUntilDate(emp.contractEnd) !== null && (daysUntilDate(emp.contractEnd) ?? 999) <= 30 && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleQuickRenew(emp)}
                      style={{
                        height: 26,
                        padding: '0 8px',
                        borderRadius: 6,
                        border: 'none',
                        background: '#059669',
                        color: '#FFFFFF',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Gia hạn HĐ
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(emp.id);
                      setDrawerTab('overview');
                    }}
                    style={{
                      height: 26,
                      padding: '0 8px',
                      borderRadius: 6,
                      border: '1px solid #CBD5E1',
                      background: '#FFFFFF',
                      color: '#334155',
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Mở hồ sơ
                  </button>
                </div>
              </div>
            ))}
            {alerts.length === 0 && (
              <div style={{ gridColumn: '1 / -1', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 28, textAlign: 'center', color: '#059669', fontWeight: 600 }}>
                Tất cả hồ sơ nhân sự đều đầy đủ mã chấm công, hợp đồng và chứng chỉ!
              </div>
            )}
          </div>
        </div>
      )}

      {/* Right Detail Drawer 360° */}
      {selectedEmployee && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 900, background: 'rgba(15,23,42,0.35)', display: 'flex', justifyContent: 'flex-end' }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 480, height: '100%', background: '#FFFFFF', display: 'flex', flexDirection: 'column', boxShadow: '-10px 0 30px rgba(15,23,42,0.15)' }}
          >
            {/* Header */}
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: '50%',
                    background: EMPLOYEE_GROUP_META[selectedEmployee.group].bg,
                    color: EMPLOYEE_GROUP_META[selectedEmployee.group].text,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: 15,
                  }}
                >
                  {initials(selectedEmployee.name)}
                </div>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>{selectedEmployee.name}</div>
                  <div style={{ fontSize: 12, color: '#64748B' }}>
                    {selectedEmployee.code} • {selectedEmployee.position}
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            {/* 4 Internal Tabs */}
            <div style={{ display: 'flex', flexWrap: 'nowrap', overflowX: 'auto', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', padding: '0 8px', gap: 2 }}>
              {(
                [
                  { key: 'overview', label: 'Tổng quan' },
                  { key: 'job_salary', label: 'Công việc & Lương' },
                  { key: 'contract_qual', label: 'HĐ & Bằng cấp' },
                  { key: 'attendance', label: 'Chấm công' },
                ] as { key: DrawerTab; label: string }[]
              ).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setDrawerTab(t.key)}
                  style={{
                    flex: '1 0 auto',
                    whiteSpace: 'nowrap',
                    padding: '9px 10px',
                    fontSize: 12,
                    fontWeight: drawerTab === t.key ? 700 : 500,
                    color: drawerTab === t.key ? '#2563EB' : '#64748B',
                    border: 'none',
                    borderBottom: drawerTab === t.key ? '2px solid #2563EB' : '2px solid transparent',
                    background: 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Drawer Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 11 }}>
              {drawerTab === 'overview' && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                      <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Phone size={12} /> Điện thoại
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>{selectedEmployee.phone || '—'}</div>
                    </div>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                      <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <CreditCard size={12} /> CCCD
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>{selectedEmployee.cccd || '—'}</div>
                    </div>
                  </div>
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                    <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Mail size={12} /> Email công việc
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>{selectedEmployee.email || '—'}</div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                      <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Calendar size={12} /> Ngày vào làm
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>{selectedEmployee.joinDate || '—'}</div>
                    </div>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                      <div style={{ fontSize: 11, color: '#64748B' }}>Quản lý trực tiếp</div>
                      <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>{selectedEmployee.manager}</div>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                      <div style={{ fontSize: 11, color: '#64748B' }}>Giới tính • Ngày sinh</div>
                      <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>
                        {selectedEmployee.gender || '—'} • {selectedEmployee.birthDate || '—'}
                      </div>
                    </div>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                      <div style={{ fontSize: 11, color: '#64748B' }}>Ngày cấp &amp; Nơi cấp CCCD</div>
                      <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 3 }}>
                        {selectedEmployee.cccdIssueDate || '—'} {selectedEmployee.cccdIssuePlace ? `• ${selectedEmployee.cccdIssuePlace}` : ''}
                      </div>
                    </div>
                  </div>
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                    <div style={{ fontSize: 11, color: '#64748B' }}>Địa chỉ thường trú</div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 3 }}>{selectedEmployee.permanentAddress || '—'}</div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                      <div style={{ fontSize: 11, color: '#64748B' }}>Tài khoản ngân hàng</div>
                      <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 3 }}>
                        {selectedEmployee.bankAccount ? `${selectedEmployee.bankAccount} (${selectedEmployee.bankName || 'Ngân hàng'})` : '—'}
                      </div>
                    </div>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                      <div style={{ fontSize: 11, color: '#64748B' }}>Mã số thuế cá nhân</div>
                      <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>{selectedEmployee.personalTaxCode || '—'}</div>
                    </div>
                  </div>
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                    <div style={{ fontSize: 11, color: '#64748B' }}>Học vấn &amp; Chuyên môn</div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 3 }}>
                      {selectedEmployee.educationLevel || '—'} {selectedEmployee.major ? `• ${selectedEmployee.major}` : ''}
                      {selectedEmployee.schoolName ? ` (${selectedEmployee.schoolName})` : ''}
                    </div>
                  </div>
                </>
              )}

              {drawerTab === 'job_salary' && (
                <>
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                    <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Briefcase size={12} /> Bộ phận &amp; Chức vụ
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 3 }}>{selectedEmployee.dept}</div>
                    <div style={{ fontSize: 12.5, color: '#475569' }}>{selectedEmployee.position}</div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                      <div style={{ fontSize: 11, color: '#64748B' }}>Ngạch / Bậc lương</div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 3 }}>{selectedEmployee.scale}</div>
                    </div>
                    <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: 9, padding: 10 }}>
                      <div style={{ fontSize: 11, color: '#047857' }}>Lương cơ bản</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#047857', marginTop: 3 }}>
                        {fmtSalary(selectedEmployee.baseSalary)}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {drawerTab === 'contract_qual' && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                      <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <FileCheck2 size={12} /> Loại hợp đồng
                      </div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 3 }}>{selectedEmployee.contractType}</div>
                    </div>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                      <div style={{ fontSize: 11, color: '#64748B' }}>Ngày hết hạn</div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 3 }}>
                        {selectedEmployee.contractEnd || 'Vô thời hạn'}
                      </div>
                    </div>
                  </div>
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                    <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Award size={12} /> Trình độ &amp; Chứng chỉ ATLĐ/PCCC
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 3 }}>{selectedEmployee.qual}</div>
                    <div style={{ fontSize: 12.5, color: '#475569', marginTop: 3 }}>{selectedEmployee.certNote}</div>
                  </div>
                </>
              )}

              {drawerTab === 'attendance' && (
                <>
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                    <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={12} /> Ca làm việc chuẩn
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 700, marginTop: 3 }}>{selectedEmployee.shift}</div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                      <div style={{ fontSize: 11, color: '#64748B' }}>Thiết bị chấm công</div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 3 }}>{selectedEmployee.device}</div>
                    </div>
                    <div style={{ background: selectedEmployee.attCode ? '#F5F3FF' : '#FEF2F2', border: '1px solid #E2E8F0', borderRadius: 9, padding: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <div style={{ fontSize: 11, color: '#64748B' }}>Mã máy chấm công (`att_code`)</div>
                        <button
                          type="button"
                          onClick={() => {
                            const parsed = parseAttCodes(selectedEmployee.attCode);
                            setQuickAttInput(parsed[0] || '');
                            setQuickAttInput2(parsed[1] || '');
                            setAssignModalEmp(selectedEmployee);
                          }}
                          style={{
                            border: 'none',
                            background: 'none',
                            padding: 0,
                            fontSize: 11,
                            fontWeight: 600,
                            color: '#6D28D9',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                          }}
                        >
                          {selectedEmployee.attCode ? 'Sửa mã' : '+ Gắn mã'}
                        </button>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                        {parseAttCodes(selectedEmployee.attCode).length > 0 ? (
                          parseAttCodes(selectedEmployee.attCode).map((c, idx) => (
                            <span
                              key={c}
                              style={{
                                fontSize: 12.5,
                                fontWeight: 700,
                                fontFamily: 'monospace',
                                color: '#6D28D9',
                                background: '#EDE9FE',
                                padding: '2px 8px',
                                borderRadius: 6,
                              }}
                            >
                              MCC {idx + 1}: {c}
                            </span>
                          ))
                        ) : (
                          <span style={{ fontSize: 13.5, fontWeight: 700, fontFamily: 'monospace', color: '#B91C1C' }}>
                            Chưa nối mã
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div style={{ padding: '12px 16px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedEmployee)}
                style={{
                  height: 34,
                  padding: '0 12px',
                  borderRadius: 8,
                  border: isArchivedView ? '1px solid #A7F3D0' : '1px solid #FDE68A',
                  background: isArchivedView ? '#ECFDF5' : '#FFFBEB',
                  color: isArchivedView ? '#047857' : '#B45309',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                {isArchivedView ? (
                  <>
                    <RotateCcw size={14} /> Khôi phục hồ sơ
                  </>
                ) : (
                  <>
                    <Archive size={14} /> Lưu trữ (Nghỉ việc)
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => openEditModal(selectedEmployee, drawerTab === 'attendance' ? 'work' : 'personal')}
                style={{ height: 34, padding: '0 14px', borderRadius: 8, border: 'none', background: '#2563EB', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Edit3 size={14} /> Chỉnh sửa hồ sơ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal (Mở rộng & Chia 5 Tab) */}
      {modalOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onMouseDown={(e) => {
            backdropDownRef.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (!saving && backdropDownRef.current && e.target === e.currentTarget) setModalOpen(false);
            backdropDownRef.current = false;
          }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
            style={{ width: '100%', maxWidth: 920, background: '#FFFFFF', borderRadius: 14, overflow: 'hidden', boxShadow: '0 20px 45px rgba(15,23,42,0.2)' }}
          >
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 15.5, fontWeight: 700, color: '#0F172A' }}>
                  {editingEmp ? `Cập nhật hồ sơ ${editingEmp.code} — ${editingEmp.name}` : 'Thêm hồ sơ nhân viên mới'}
                </div>
                <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                  Điền đầy đủ thông tin cá nhân, liên hệ, học vấn, chuyên môn và chế độ công việc
                </div>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            {/* 5 Tabs Navigation */}
            <div style={{ display: 'flex', gap: 4, padding: '0 16px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', overflowX: 'auto' }}>
              {(
                [
                  { key: 'personal', label: '1. Cá nhân' },
                  { key: 'contact', label: '2. Thông tin liên hệ' },
                  { key: 'education', label: '3. Học Vấn' },
                  { key: 'expertise', label: '4. Chuyên Môn' },
                  { key: 'work', label: '5. Công việc & Lương' },
                ] as { key: ModalTab; label: string }[]
              ).map((t) => {
                const active = modalTab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setModalTab(t.key)}
                    style={{
                      padding: '11px 14px',
                      fontSize: 12.5,
                      fontWeight: active ? 700 : 600,
                      color: active ? '#2563EB' : '#475569',
                      border: 'none',
                      borderBottom: active ? '2.5px solid #2563EB' : '2.5px solid transparent',
                      background: 'transparent',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div style={{ padding: 20, height: 420, maxHeight: '68vh', overflowY: 'auto' }}>
              {/* TAB 1: CÁ NHÂN */}
              {modalTab === 'personal' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 14 }}>
                  {/* Ảnh nhân viên */}
                  <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 14, padding: 12, borderRadius: 10, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                    <div style={{ width: 56, height: 56, borderRadius: 12, background: '#E2E8F0', overflow: 'hidden', display: 'grid', placeItems: 'center', fontWeight: 700, color: '#475569', flexShrink: 0 }}>
                      {fAvatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={fAvatarUrl} alt="Ảnh nhân viên" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        (fName || 'NV').slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 12, fontWeight: 600, color: '#0F172A' }}>Ảnh nhân viên (Image)</label>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <input
                          type="text"
                          value={fAvatarUrl}
                          onChange={(e) => setFAvatarUrl(e.target.value)}
                          placeholder="Dán URL ảnh hoặc chọn file từ máy..."
                          className="input"
                          style={{ flex: 1, minWidth: 220 }}
                        />
                        <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}>
                          Tải ảnh lên
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => setFAvatarUrl(String(reader.result || ''));
                              reader.readAsDataURL(file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mã nhân viên *</label>
                    <input type="text" value={fCode} onChange={(e) => setFCode(e.target.value)} placeholder="VD: NV001, 1319..." className="input mono" required />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Tên nhân viên *</label>
                    <input type="text" value={fName} onChange={(e) => setFName(e.target.value)} className="input" required />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Giới tính</label>
                    <select value={fGender} onChange={(e) => setFGender(e.target.value)} className="input">
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                      <option value="Khác">Khác</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ngày sinh</label>
                    <input type="date" value={fBirthDate} onChange={(e) => setFBirthDate(e.target.value)} className="input" />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Số CMND / CCCD</label>
                    <input type="text" value={fCccd} onChange={(e) => setFCccd(e.target.value)} placeholder="VD: 079..." className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ngày cấp</label>
                    <input type="date" value={fCccdIssueDate} onChange={(e) => setFCccdIssueDate(e.target.value)} className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Nơi cấp</label>
                    <input type="text" value={fCccdIssuePlace} onChange={(e) => setFCccdIssuePlace(e.target.value)} placeholder="VD: Cục Cảnh Sát QL TT HC" className="input" />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mã số thuế cá nhân</label>
                    <input type="text" value={fPersonalTaxCode} onChange={(e) => setFPersonalTaxCode(e.target.value)} placeholder="VD: 8359595930" className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Số tài khoản</label>
                    <input type="text" value={fBankAccount} onChange={(e) => setFBankAccount(e.target.value)} placeholder="VD: 060040353006" className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Tên ngân hàng</label>
                    <select
                      value={BANK_OPTIONS.includes(fBankName) ? fBankName : fBankName ? '__other__' : ''}
                      onChange={(e) => setFBankName(e.target.value === '__other__' ? 'Ngân hàng khác' : e.target.value)}
                      className="input"
                    >
                      <option value="">-- Chọn ngân hàng --</option>
                      {BANK_OPTIONS.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                      <option value="__other__">Ngân hàng khác (tự nhập)</option>
                    </select>
                    {fBankName && !BANK_OPTIONS.includes(fBankName) && (
                      <input
                        type="text"
                        value={fBankName === 'Ngân hàng khác' ? '' : fBankName}
                        onChange={(e) => setFBankName(e.target.value)}
                        placeholder="Nhập tên ngân hàng..."
                        className="input"
                        style={{ marginTop: 6 }}
                      />
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: THÔNG TIN LIÊN HỆ */}
              {modalTab === 'contact' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Điện thoại / Zalo</label>
                    <input type="text" value={fPhone} onChange={(e) => setFPhone(e.target.value)} placeholder="VD: 090..." className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Email</label>
                    <input type="email" value={fEmail} onChange={(e) => setFEmail(e.target.value)} placeholder="VD: ten@sitan.com.vn" className="input" />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Địa chỉ thường trú</label>
                    <input type="text" value={fPermanentAddress} onChange={(e) => setFPermanentAddress(e.target.value)} placeholder="Số nhà, đường, ấp/khu phố, xã/phường, tỉnh/thành phố" className="input" />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Địa chỉ tạm trú / Chỗ ở hiện nay</label>
                    <input type="text" value={fCurrentAddress} onChange={(e) => setFCurrentAddress(e.target.value)} placeholder="Nếu khác địa chỉ thường trú..." className="input" />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Liên hệ khẩn cấp (Họ tên &amp; SĐT người thân)</label>
                    <input type="text" value={fEmergencyContact} onChange={(e) => setFEmergencyContact(e.target.value)} placeholder="VD: Nguyễn Văn A (Vợ/Chồng) - 090..." className="input" />
                  </div>
                </div>
              )}

              {/* TAB 3: HỌC VẤN */}
              {modalTab === 'education' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Trình độ học vấn</label>
                    <select value={fEducationLevel} onChange={(e) => setFEducationLevel(e.target.value)} className="input">
                      <option value="Sau đại học">Sau đại học (Thạc sĩ / Tiến sĩ)</option>
                      <option value="Đại học">Đại học</option>
                      <option value="Cao đẳng">Cao đẳng</option>
                      <option value="Trung cấp / Nghề">Trung cấp / Trường nghề</option>
                      <option value="THPT (12/12)">THPT (12/12)</option>
                      <option value="THCS">THCS</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Chuyên ngành đào tạo</label>
                    <input type="text" value={fMajor} onChange={(e) => setFMajor(e.target.value)} placeholder="VD: Thiết kế Nội thất, Kế toán, Cơ khí CNC..." className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Trường / Cơ sở đào tạo</label>
                    <input type="text" value={fSchoolName} onChange={(e) => setFSchoolName(e.target.value)} placeholder="VD: ĐH Kiến trúc TP.HCM..." className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Năm tốt nghiệp</label>
                    <input type="text" value={fGraduationYear} onChange={(e) => setFGraduationYear(e.target.value)} placeholder="VD: 2022" className="input" />
                  </div>
                </div>
              )}

              {/* TAB 4: CHUYÊN MÔN */}
              {modalTab === 'expertise' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mã trình độ / Bậc tay nghề (`qual`)</label>
                    <input type="text" value={fQual} onChange={(e) => setFQual(e.target.value)} placeholder="VD: HV-DH, TN-B4, CC-CNC" className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Chứng chỉ ATLĐ / PCCC / Hồ sơ</label>
                    <input type="text" value={fCertNote} onChange={(e) => setFCertNote(e.target.value)} placeholder="VD: Đầy đủ hồ sơ, Đã cấp ATLĐ 2026" className="input" />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Kỹ năng &amp; Nghiệp vụ chuyên môn</label>
                    <textarea
                      rows={3}
                      value={fSkills}
                      onChange={(e) => setFSkills(e.target.value)}
                      placeholder="VD: Vận hành CNC Homag, AutoCAD, 3DsMax, Bóc tách Nesting, Quản lý tổ sản xuất..."
                      className="input"
                      style={{ height: 'auto', padding: '8px 10px', resize: 'vertical' }}
                    />
                  </div>
                </div>
              )}

              {/* TAB 5: CÔNG VIỆC & LƯƠNG */}
              {modalTab === 'work' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 14 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ngày vào làm</label>
                    <input type="date" value={fJoinDate} onChange={(e) => setFJoinDate(e.target.value)} className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Khối làm việc</label>
                    <select value={fGroup} onChange={(e) => setFGroup(e.target.value as EmployeeGroup)} className="input">
                      <option value="office">Văn phòng</option>
                      <option value="factory">Sản xuất</option>
                      <option value="site">Công trình</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Bộ phận</label>
                    <select value={fDeptId} onChange={(e) => setFDeptId(e.target.value)} className="input">
                      {deptOptions.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Chức danh / Chức vụ</label>
                    <select value={fPositionId} onChange={(e) => setFPositionId(e.target.value)} className="input">
                      {positionOptions.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ca làm việc</label>
                    <select value={fShift} onChange={(e) => setFShift(e.target.value)} className="input">
                      <option value="CA-VP">CA-VP (Văn phòng)</option>
                      <option value="CA-X1">CA-X1 (Xưởng 1)</option>
                      <option value="CA-X2">CA-X2 (Xưởng 2)</option>
                      <option value="CA-CT">CA-CT (Công trình)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Thiết bị chấm công</label>
                    <input type="text" value={fDevice} onChange={(e) => setFDevice(e.target.value)} placeholder="VD: MC-VP-01" className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mã chấm công 1</label>
                    <input type="text" value={fAttCode} onChange={(e) => setFAttCode(e.target.value)} placeholder="VD: 1008" className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mã chấm công 2 (tùy chọn)</label>
                    <input type="text" value={fAttCode2} onChange={(e) => setFAttCode2(e.target.value)} placeholder="VD: 2008" className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Trạng thái</label>
                    <select value={fStatus} onChange={(e) => setFStatus(e.target.value as EmployeeStatus)} className="input">
                      <option value="active">Đang làm việc</option>
                      <option value="probation">Đang thử việc</option>
                      <option value="inactive">Đã nghỉ việc</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Loại hợp đồng</label>
                    <select value={fContractType} onChange={(e) => setFContractType(e.target.value)} className="input">
                      <option value="TV-60">TV-60 (Thử việc 60 ngày)</option>
                      <option value="HDLD-12M">HDLD-12M (12 tháng)</option>
                      <option value="HDLD-KXD">HDLD-KXD (Không xác định)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ngày hết hạn HĐ</label>
                    <input type="date" value={fContractEnd} onChange={(e) => setFContractEnd(e.target.value)} className="input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Lương cơ bản (VNĐ)</label>
                    <input type="number" value={fBaseSalary} onChange={(e) => setFBaseSalary(Number(e.target.value))} className="input" />
                  </div>
                </div>
              )}
            </div>

            <div style={{ padding: '12px 20px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#F8FAFC' }}>
              <span style={{ fontSize: 11.5, color: '#64748B' }}>
                * Trường bắt buộc: <b>Tên nhân viên</b> (Tab Cá nhân)
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" disabled={saving} onClick={() => setModalOpen(false)} style={{ height: 34, padding: '0 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                  Hủy
                </button>
                <button type="submit" disabled={saving} style={{ height: 34, padding: '0 16px', borderRadius: 8, border: 'none', background: '#2563EB', color: '#FFFFFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                  {saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Quick Assign AttCode Modal */}
      {assignModalEmp && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setAssignModalEmp(null); }}
        >
          <form onClick={(e) => e.stopPropagation()} onSubmit={handleQuickAssignAtt} style={{ width: '100%', maxWidth: 380, background: '#FFFFFF', borderRadius: 14, padding: 18 }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Cấp mã máy chấm công</div>
            <div style={{ fontSize: 12.5, color: '#64748B', marginBottom: 12 }}>
              Nhân viên: <strong>{assignModalEmp.name}</strong> ({assignModalEmp.code})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mã chấm công 1 *</label>
                <input type="text" value={quickAttInput} onChange={(e) => setQuickAttInput(e.target.value)} className="input" placeholder="Nhập mã chấm công 1..." required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mã chấm công 2 (tùy chọn)</label>
                <input type="text" value={quickAttInput2} onChange={(e) => setQuickAttInput2(e.target.value)} className="input" placeholder="Nhập mã chấm công 2 (nếu có)..." />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
              <button type="button" onClick={() => setAssignModalEmp(null)} style={{ height: 32, padding: '0 12px', borderRadius: 7, border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: 12, cursor: 'pointer' }}>
                Hủy
              </button>
              <button type="submit" disabled={saving} style={{ height: 32, padding: '0 14px', borderRadius: 7, border: 'none', background: '#7C3AED', color: '#FFFFFF', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                Lưu mã CC
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Archive / Restore Confirmation Modal */}
      {deleteTarget && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setDeleteTarget(null); }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 420, background: '#FFFFFF', borderRadius: 14, padding: 18 }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>
              {isArchivedView ? 'Khôi phục hồ sơ nhân viên' : 'Lưu trữ hồ sơ nhân viên nghỉ việc'}
            </div>
            <div style={{ fontSize: 13, color: '#475569', marginBottom: 16, lineHeight: 1.5 }}>
              {isArchivedView ? (
                <>
                  Bạn có muốn khôi phục hồ sơ <strong>{deleteTarget.code} — {deleteTarget.name}</strong> về trạng thái đang làm việc tại mục <b>2.1 Hồ sơ Nhân viên</b>?
                </>
              ) : (
                <>
                  Hồ sơ <strong>{deleteTarget.code} — {deleteTarget.name}</strong> sẽ chuyển sang trạng thái <b>Nghỉ việc</b> và được lưu tại mục <b>2.5 Hồ sơ lưu trữ</b> (vẫn giữ nguyên lịch sử chấm công, hợp đồng và lương).
                </>
              )}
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
                  background: isArchivedView ? '#059669' : '#D97706',
                  color: '#FFFFFF',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {isArchivedView ? 'Xác nhận khôi phục' : 'Xác nhận lưu trữ'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

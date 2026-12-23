'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  Award,
  Bell,
  Boxes,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  Database,
  DollarSign,
  FileText,
  GitBranch,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import HrSuiteModule, { type HrSubKey, type HrSpecData } from './HrSuiteModule';
import LoginPage from './LoginPage';
import AccountPermissionManagement from './AccountPermissionManagement';
import ApprovalWorkflowManagement from './ApprovalWorkflowManagement';
import CrmShell from '@/features/crm/CrmShell';
import type { CrmSubKey } from '@/features/crm/crm.types';
import WmsShell from '@/features/wms/WmsShell';
import type { WmsSubKey } from '@/features/wms/wms.types';
import ProductionShell from '@/features/production/ProductionShell';
import type { MesSubKey } from '@/features/production/types/production';
import SharedModule, { type SharedSubKey } from './SharedModule';
import { AuthRbacApiService } from '@/lib/authRbacApiService';
import { hasPermission, ROLE_LABELS, type RoleCode } from '@erp/shared';

type ViewKey = 'home' | 'shared' | 'hrm' | 'crm' | 'wms' | 'production' | 'general';

const VALID_VIEWS: ViewKey[] = ['home', 'shared', 'hrm', 'crm', 'wms', 'production', 'general'];

const HR_SUB_LABELS: Record<HrSubKey, string> = {
  '01_tong_quan': '01. Tuyển dụng • Tổng quan',
  '01_yeu_cau': '01. Tuyển dụng • 1.1 Yêu cầu',
  '01_ke_hoach': '01. Tuyển dụng • 1.2 Kế hoạch',
  '01_ung_vien': '01. Tuyển dụng • 1.3 Ứng viên',
  '01_lich_pv': '01. Tuyển dụng • 1.4 Lịch phỏng vấn',
  '02_ho_so_ns': '02. Nhân sự • 2.1 Hồ sơ NV',
  '02_hop_dong': '02. Nhân sự • 2.2 Hợp đồng',
  '02_quyet_dinh': '02. Nhân sự • 2.3 Quyết định',
  '02_thoi_viec': '02. Nhân sự • 2.4 Đơn thôi việc',
  '02_luu_tru': '02. Nhân sự • 2.5 Hồ sơ lưu trữ',
  '03_cham_cong': '03. Chấm công • Ca & Công tháng',
  '03_don_tu': '03. Chấm công • Đơn từ',
  '03_phan_ca': '03. Chấm công • 3.1 Phân ca - Lịch Phân Ca',
  '03_tg_may_cc': '03. Chấm công • 3.2 Thời gian máy chấm công',
  '03_tg_mobile': '03. Chấm công • 3.3 Thời gian Mobile app',
  '03_tong_hop_vao_ra': '03. Chấm công • 3.4 Tổng hợp chấm công vào ra',
  '03_don_nghi_phep': '03. Chấm công • 3.5 Đơn nghỉ phép',
  '03_don_nghi_giua_gio': '03. Chấm công • 3.6 Đơn nghỉ giữa giờ',
  '03_dang_ky_tang_ca': '03. Chấm công • 3.7 Đăng ký tăng ca',
  '03_ket_qua_tang_ca': '03. Chấm công • 3.8 Kết quả tăng ca',
  '03_duyet_tang_ca': '03. Chấm công • 3.9 Duyệt tăng ca',
  '03_don_nghi_bu': '03. Chấm công • 3.10 Đơn nghỉ bù',
  '03_tong_hop_nghi_bu': '03. Chấm công • 3.11 Tổng hợp nghỉ bù',
  '03_tong_hop_di_duong': '03. Chấm công • 3.12 Tổng hợp đi đường',
  '03_diem_danh': '03. Chấm công • 3.13 Điểm danh hằng ngày',
  '03_lich_cong_tac': '03. Chấm công • 3.14 Lịch công tác',
  '03_quy_tac_di_tre': '03. Chấm công • 3.15 Quy tắc đi trễ về sớm',
  '04_tong_hop_cong_ngay': '04. Tính lương • 4.1 Bảng tổng hợp công ngày',
  '04_tong_hop_cong_thang': '04. Tính lương • 4.2 Bảng tổng hợp công tháng',
  '04_tong_hop_phep_nam': '04. Tính lương • 4.3 Bảng tổng hợp phép năm',
  '04_chi_tiet_phep_nam': '04. Tính lương • 4.4 Bảng chi tiết phép năm',
  '04_chot_ky_luong': '04. Tính lương • 4.5 Chốt kỳ tính lương',
  '04_tinh_luong': '04. Tính lương • 4.6 Tính lương',
  '04_phieu_luong': '04. Tính lương • 4.7 Phiếu lương',
  '05_kho_vpp': '05. Kho VPP & Bảo hộ',
  '06_danh_muc': '06. Danh mục • Thuế & Bảo hiểm',
  '06_so_do_to_chuc': '06. Danh mục • 6.1 Sơ đồ tổ chức',
  '06_bo_phan': '06. Danh mục • 6.2 Bộ phận',
  '06_chuc_vu': '06. Danh mục • 6.3 Chức vụ',
  '06_thang_luong': '06. Danh mục • 6.4 Thang lương',
  '06_loai_hop_dong': '06. Danh mục • 6.5 Loại hợp đồng',
  '06_trinh_do': '06. Danh mục • 6.6 Trình độ',
  '06_chuyen_mon': '06. Danh mục • 6.7 Chuyên môn',
  '06_nv_cham_cong': '06. Danh mục • 6.8 NV chấm công',
  '06_ca_lam_viec': '06. Danh mục • 6.9 Ca làm việc',
  '06_di_tre_ve_som': '06. Danh mục • 6.10 Đi trễ về sớm',
  '06_may_cham_cong': '06. Danh mục • 6.11 Máy chấm công',
  '06_loai_cham_cong': '06. Danh mục • 6.12 Loại chấm công',
  '06_loai_ngay_cong': '06. Danh mục • 6.13 Loại ngày công',
  '06_loai_thu_nhap': '06. Danh mục • 6.14 Loại thu nhập',
  '06_dieu_kien_td': '06. Danh mục • 6.15 ĐK tuyển dụng',
  '06_tieu_chi_dg': '06. Danh mục • 6.16 Tiêu chí đánh giá',
  '06_tham_so_dg': '06. Danh mục • 6.17 Tham số đánh giá',
  '06_thuong_phat': '06. Danh mục • 6.18 Thưởng phạt',
  '06_thue_bh': '06. Danh mục • 6.19 Thuế & Bảo hiểm',
  '07_dao_tao': '07. Đào tạo • Kế hoạch & Chứng chỉ',
  '07_khoa_hoc': '07. Đào tạo • 7.1 Danh mục Khóa học & Tài liệu',
  '07_ma_tran_nang_luc': '07. Đào tạo • 7.2 Ma trận Năng lực & Chứng chỉ',
  '07_nhu_cau_dao_tao': '07. Đào tạo • 7.3 Đề xuất & Nhu cầu đào tạo',
  '07_lop_dao_tao': '07. Đào tạo • 7.4 Kế hoạch & Lớp đào tạo',
  '07_diem_danh': '07. Đào tạo • 7.5 Điểm danh & Đồng bộ công',
  '07_ket_qua_chung_chi': '07. Đào tạo • 7.6 Kết quả & Cấp chứng chỉ',
  '07_cam_ket_boi_hoan': '07. Đào tạo • 7.7 Cam kết đào tạo & Bồi hoàn',
  '07_bao_cao_dao_tao': '07. Đào tạo • 7.8 Hồ sơ & Báo cáo đào tạo',
  '08_danh_gia': '08. Đánh giá • KPI & Năng lực',
  '08_bo_tieu_chi': '08. Đánh giá • 8.1 Bộ tiêu chí & Thang điểm',
  '08_ky_danh_gia': '08. Đánh giá • 8.2 Kỳ đánh giá & Đối tượng',
  '08_tu_danh_gia': '08. Đánh giá • 8.3 Phiếu Tự đánh giá',
  '08_quan_ly_cham_diem': '08. Đánh giá • 8.4 Quản lý Chấm điểm & 360°',
  '08_hoi_dong_hieu_chinh': '08. Đánh giá • 8.5 Hội đồng Hiệu chỉnh',
  '08_de_xuat_sau_dg': '08. Đánh giá • 8.6 Đề xuất Sau đánh giá',
  '08_ke_hoach_pip': '08. Đánh giá • 8.7 Kế hoạch Cải thiện – PIP',
  '08_bao_cao_9box': '08. Đánh giá • 8.8 Báo cáo Năng lực & 9-Box',
  '09_bhxh_cong_doan': '09. BHXH & Công đoàn • Hồ sơ & Chế độ',
};

interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  roleCode: RoleCode;
  departmentId: string;
  departmentName: string;
  employeeId?: string;
  positionId?: string;
  dataScope?: 'own' | 'dept' | 'cross' | 'all';
}

interface AttendanceRecord {
  id: string;
  userId: string;
  workDate: string;
  checkIn: string | null;
  checkOut: string | null;
  status: string;
}

const QUICK_DEMO_EMAILS: { label: string; email: string }[] = [
  { label: 'Admin (Bảo)', email: 'nv001@noithat-erp.vn' },
  { label: 'Giám đốc (Quân)', email: 'nv002@noithat-erp.vn' },
  { label: 'Bán hàng & KTS (Hà)', email: 'nv003@noithat-erp.vn' },
  { label: 'Quản đốc Xưởng (Nam)', email: 'nv004@noithat-erp.vn' },
  { label: 'Kế toán (Thịnh)', email: 'nv005@noithat-erp.vn' },
  { label: 'Thủ kho (Tùng)', email: 'nv006@noithat-erp.vn' },
];

function formatTimeOnly(iso: string | null | undefined): string {
  if (!iso) return '--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(d);
}

/** Tách số thứ tự (vd "6.1") khỏi tên mục để hiển thị thành cột riêng, thẳng hàng. */
function NumLabel({ text }: { text: string }) {
  const m = text.match(/^(\d+\.\d+|\d{2}\.)\s+(.*)$/);
  if (!m) return <span className="subnav-text">{text}</span>;
  return (
    <span className="subnav-label">
      <span className="subnav-num">{m[1]}</span>
      <span className="subnav-text">{m[2]}</span>
    </span>
  );
}

const VALID_CRM_SUBS: CrmSubKey[] = [
  'crm_overview',
  'crm_customers',
  'crm_pipeline',
  'crm_surveys',
  'crm_boq',
  'crm_quotes',
  'crm_contracts',
  'crm_catalog',
];

const VALID_WMS_SUBS: WmsSubKey[] = [
  'wms_overview',
  'wms_warehouses',
  'wms_3d',
  'wms_inbound',
  'wms_outbound',
  'wms_borrow',
  'wms_inventory',
  'wms_cycle_count',
  'wms_catalog',
];

const VALID_PROD_SUBS: MesSubKey[] = [
  'mes_overview',
  'mes_orders',
  'mes_capacity',
  'mes_bom_mrp',
  'mes_shopfloor',
  'mes_reports',
  'prod_orders',
  'prod_cnc',
  'prod_packing',
];

export default function ErpApp() {
  const [hydrated, setHydrated] = useState(false);
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [activeView, setActiveView] = useState<ViewKey>('home');
  const [generalSub, setGeneralSub] = useState<'accounts_rbac' | 'profile' | 'approval_workflows'>('accounts_rbac');
  const [crmSub, setCrmSub] = useState<CrmSubKey>('crm_overview');
  const [wmsSub, setWmsSub] = useState<WmsSubKey>('wms_overview');
  const [prodSub, setProdSub] = useState<MesSubKey>('mes_overview');
  const [sharedSub, setSharedSub] = useState<SharedSubKey>('shared_thong_bao');
  const [hiddenFeatures, setHiddenFeatures] = useState<Set<string>>(new Set());
  const [homeMenuOpen, setHomeMenuOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [hrSub, setHrSub] = useState<HrSubKey>('03_don_tu');

  const sessionEmail = sessionUser?.email ?? '';
  const sessionDataScope = sessionUser?.dataScope;
  const sessionPositionId = sessionUser?.positionId;
  const sessionRoleCode = sessionUser?.roleCode;

  const loadEffectiveRbac = useCallback(async () => {
    if (!sessionEmail) return;
    try {
      const rbac = await AuthRbacApiService.fetchAll();
      const matchedUser = rbac.users.find(
        (u) =>
          u.email.toLowerCase() === sessionEmail.toLowerCase() ||
          (sessionUser?.employeeId && u.employee_id?.toLowerCase() === sessionUser.employeeId.toLowerCase()),
      );
      if (!matchedUser) {
        setHiddenFeatures(new Set());
        return;
      }

      if (matchedUser.status === 'locked' || matchedUser.status === 'archived') {
        setSessionUser(null);
        try {
          localStorage.removeItem('vieterp_session_user');
          sessionStorage.removeItem('vieterp_session_user');
        } catch {
          // ignore storage errors
        }
        notify(
          'error',
          matchedUser.status === 'archived'
            ? 'Tài khoản của bạn đã được chuyển vào Khu vực Lưu trữ và không còn hiệu lực.'
            : 'Tài khoản của bạn đã bị khóa bởi Quản trị viên.',
        );
        return;
      }

      const legacyRoleNormalize: Record<string, RoleCode> = {
        GIAM_DOC: 'DIRECTOR',
        QD_XUONG: 'MANAGER',
        BAN_HANG_KTS: 'SALES',
      };
      const currentRole = sessionRoleCode ?? 'STAFF';
      const normalizedRole =
        matchedUser.data_scope === 'all'
          ? 'ADMIN'
          : (legacyRoleNormalize[currentRole] ?? currentRole);

      if (
        matchedUser.data_scope !== sessionDataScope ||
        matchedUser.position_id !== sessionPositionId ||
        matchedUser.employee_id !== sessionUser?.employeeId ||
        normalizedRole !== sessionRoleCode
      ) {
        setSessionUser((prev) => {
          if (!prev) return prev;
          const updatedUser: SessionUser = {
            ...prev,
            dataScope: matchedUser.data_scope,
            positionId: matchedUser.position_id,
            employeeId: matchedUser.employee_id,
            roleCode: normalizedRole,
          };
          try {
            if (localStorage.getItem('vieterp_session_user')) {
              localStorage.setItem('vieterp_session_user', JSON.stringify(updatedUser));
            }
            if (sessionStorage.getItem('vieterp_session_user')) {
              sessionStorage.setItem('vieterp_session_user', JSON.stringify(updatedUser));
            }
          } catch {
            // ignore storage errors
          }
          return updatedUser;
        });
      }

      if (matchedUser.data_scope === 'all') {
        setHiddenFeatures(new Set());
        return;
      }

      const crossSet = new Set(
        rbac.crossRules
          .filter((r) => r.employee_id === matchedUser.employee_id && r.permissions.includes('Xem'))
          .map((r) => r.target_key),
      );
      const hidden = new Set<string>();
      for (const perm of rbac.permissions) {
        if (perm.position_id === matchedUser.position_id && !perm.can_view && !crossSet.has(perm.feature_key)) {
          hidden.add(perm.feature_key);
        }
      }
      setHiddenFeatures(hidden);
    } catch {
      // fallback to visible if RBAC endpoint unavailable
    }
  }, [sessionEmail, sessionDataScope, sessionPositionId, sessionRoleCode]);

  useEffect(() => {
    const handleExpired = () => {
      setSessionUser(null);
      try {
        localStorage.removeItem('vieterp_session_user');
        sessionStorage.removeItem('vieterp_session_user');
      } catch {
        // ignore storage errors
      }
      notify('error', 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    };
    window.addEventListener('vieterp:session-expired', handleExpired);
    return () => window.removeEventListener('vieterp:session-expired', handleExpired);
  }, []);

  const selectHrSub = (sub: HrSubKey) => {
    setHrSub(sub);
    setMobileSidebarOpen(false);
  };

  useEffect(() => {
    try {
      const savedUser =
        localStorage.getItem('vieterp_session_user') || sessionStorage.getItem('vieterp_session_user');
      if (savedUser) {
        setSessionUser(JSON.parse(savedUser) as SessionUser);
      }
      const params = new URLSearchParams(window.location.search);
      const urlView = params.get('view') as ViewKey | null;
      const urlSub = params.get('sub');
      const savedView = localStorage.getItem('vieterp_active_view') as ViewKey | null;
      const savedSub = localStorage.getItem('vieterp_hr_sub') as HrSubKey | null;
      const savedCrmSub = localStorage.getItem('vieterp_crm_sub') as CrmSubKey | null;
      const savedWmsSub = localStorage.getItem('vieterp_wms_sub') as WmsSubKey | null;
      const savedProdSub = localStorage.getItem('vieterp_prod_sub') as MesSubKey | null;
      const savedSharedSub = localStorage.getItem('vieterp_shared_sub') as SharedSubKey | null;
      const validSharedSubs: SharedSubKey[] = [
        'shared_thong_bao',
        'shared_danh_ba',
        'shared_lich_chung',
        'shared_quy_dinh',
        'shared_cong_viec',
        'shared_cau_hinh_vi_tri',
      ];

      const effectiveView =
        urlView && VALID_VIEWS.includes(urlView)
          ? urlView
          : savedView && VALID_VIEWS.includes(savedView)
            ? savedView
            : 'home';
      setActiveView(effectiveView);

      if (effectiveView === 'crm' && urlSub && VALID_CRM_SUBS.includes(urlSub as CrmSubKey)) {
        setCrmSub(urlSub as CrmSubKey);
      } else if (savedCrmSub && VALID_CRM_SUBS.includes(savedCrmSub)) {
        setCrmSub(savedCrmSub);
      }

      if (effectiveView === 'wms' && urlSub && VALID_WMS_SUBS.includes(urlSub as WmsSubKey)) {
        setWmsSub(urlSub as WmsSubKey);
      } else if (savedWmsSub && VALID_WMS_SUBS.includes(savedWmsSub)) {
        setWmsSub(savedWmsSub);
      }

      if (effectiveView === 'production' && urlSub && VALID_PROD_SUBS.includes(urlSub as MesSubKey)) {
        setProdSub(urlSub as MesSubKey);
      } else if (savedProdSub && VALID_PROD_SUBS.includes(savedProdSub)) {
        setProdSub(savedProdSub);
      }

      if (effectiveView === 'shared' && urlSub && validSharedSubs.includes(urlSub as SharedSubKey)) {
        setSharedSub(urlSub as SharedSubKey);
      } else if (savedSharedSub && validSharedSubs.includes(savedSharedSub)) {
        setSharedSub(savedSharedSub);
      }

      if (effectiveView === 'hrm' && urlSub) setHrSub(urlSub as HrSubKey);
      else if (savedSub) setHrSub(savedSub);

      const savedGroups = localStorage.getItem('vieterp_open_hr_groups');
      if (savedGroups) {
        setOpenHrGroups(JSON.parse(savedGroups) as Record<string, boolean>);
      } else {
        const effectiveSub = (effectiveView === 'hrm' ? (urlSub as HrSubKey | null) : null) || savedSub || '03_don_tu';
        const activeGroup = effectiveSub.slice(0, 2);
        setOpenHrGroups({
          '01': activeGroup === '01',
          '02': activeGroup === '02',
          '03': activeGroup === '03',
          '04': activeGroup === '04',
          '05': activeGroup === '05',
          '06': activeGroup === '06',
        });
      }
      const cachedHrSuite = sessionStorage.getItem('vieterp_hr_suite_cache_v1');
      if (cachedHrSuite) {
        setHrSuite(JSON.parse(cachedHrSuite) as HrSpecData);
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated || !sessionUser) return;
    try {
      localStorage.setItem('vieterp_active_view', activeView);
      localStorage.setItem('vieterp_hr_sub', hrSub);
      localStorage.setItem('vieterp_crm_sub', crmSub);
      localStorage.setItem('vieterp_wms_sub', wmsSub);
      localStorage.setItem('vieterp_prod_sub', prodSub);
      localStorage.setItem('vieterp_shared_sub', sharedSub);
      const qs =
        activeView === 'hrm'
          ? `?view=hrm&sub=${hrSub}`
          : activeView === 'crm'
            ? `?view=crm&sub=${crmSub}`
            : activeView === 'wms'
              ? `?view=wms&sub=${wmsSub}`
              : activeView === 'production'
                ? `?view=production&sub=${prodSub}`
                : activeView === 'shared'
                  ? `?view=shared&sub=${sharedSub}`
                  : `?view=${activeView}`;
      window.history.replaceState(null, '', qs);
    } catch {
      // ignore
    }
  }, [hydrated, sessionUser, activeView, hrSub, crmSub, wmsSub, prodSub, sharedSub]);

  const [openHrGroups, setOpenHrGroups] = useState<Record<string, boolean>>({
    '01': false,
    '02': false,
    '03': true,
    '04': false,
    '05': false,
    '06': false,
    '07': false,
    '08': false,
    '09': false,
  });

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem('vieterp_open_hr_groups', JSON.stringify(openHrGroups));
    } catch {
      // ignore
    }
  }, [hydrated, openHrGroups]);

  const toggleHrGroup = (g: string) =>
    setOpenHrGroups((prev) => ({ ...prev, [g]: !prev[g] }));

  const [hrSuite, setHrSuite] = useState<HrSpecData>({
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
  });
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastFetchedViewRef = useRef<ViewKey | null>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const apiFetch = useCallback(async <T,>(url: string, init?: RequestInit): Promise<T> => {
    const res = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      cache: 'no-store',
    });
    const text = await res.text();
    let json: { error?: string } | null = null;
    try {
      json = text ? (JSON.parse(text) as { error?: string }) : null;
    } catch {
      // non-JSON response body
    }
    if (res.status === 401) {
      localStorage.removeItem('vieterp_session_user');
      sessionStorage.removeItem('vieterp_session_user');
      setSessionUser(null);
    }
    if (!res.ok) {
      throw new Error(json?.error || `Lỗi HTTP ${res.status}`);
    }
    return json as T;
  }, []);

  const loadAttendance = useCallback(
    async (uid: string) => {
      const att = await apiFetch<{ record: AttendanceRecord | null }>(
        `/api/v1/hrm/attendance?userId=${encodeURIComponent(uid)}`,
      );
      setAttendance(att.record);
    },
    [apiFetch],
  );

  const loadHrSuite = useCallback(async () => {
    const data = await apiFetch<HrSpecData>('/api/v1/hrm/suite');
    setHrSuite(data);
    try {
      sessionStorage.setItem('vieterp_hr_suite_cache_v1', JSON.stringify(data));
    } catch {
      // ignore quota/storage errors
    }
  }, [apiFetch]);

  const handleSuiteAction = useCallback(
    async (payload: Record<string, unknown>, successMsg: string) => {
      try {
        await apiFetch('/api/v1/hrm/suite', { method: 'POST', body: JSON.stringify(payload) });
        notify('success', successMsg);
        void loadHrSuite().catch(() => {});
      } catch (err) {
        notify('error', (err as Error).message);
        throw err;
      }
    },
    [apiFetch, loadHrSuite, notify],
  );

  const sessionUserId = sessionUser?.id ?? '';

  useEffect(() => {
    if (!sessionUserId) {
      lastFetchedViewRef.current = null;
      return;
    }
    lastFetchedViewRef.current = activeView;
    loadAttendance(sessionUserId).catch(() => {});
    loadHrSuite().catch(() => {});
    loadEffectiveRbac().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionUserId, loadAttendance, loadHrSuite, loadEffectiveRbac]);

  useEffect(() => {
    if (!sessionUserId) return;
    if (lastFetchedViewRef.current === activeView) return;
    lastFetchedViewRef.current = activeView;
    if (activeView === 'home') {
      loadAttendance(sessionUserId).catch((e) => notify('error', e.message));
      loadHrSuite().catch(() => {});
    } else if (activeView === 'hrm') {
      loadHrSuite().catch((e) => notify('error', e.message));
    }
  }, [sessionUserId, activeView, loadAttendance, loadHrSuite, notify]);

  useEffect(() => {
    if (!sessionUserId) return;
    const onRefresh = () => {
      void loadHrSuite().catch(() => {});
    };
    window.addEventListener('hrm:refresh-suite', onRefresh);

    const runBgBiotimeCheck = async () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      try {
        const res = await fetch('/api/v1/hrm/biotime-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ incremental: true }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { insertedNew?: number };
        if (data.insertedNew && data.insertedNew > 0) {
          void loadHrSuite().catch(() => {});
        }
      } catch {
        // ignore transient background poll errors
      }
    };

    if (activeView !== 'home' && activeView !== 'hrm') {
      return () => {
        window.removeEventListener('hrm:refresh-suite', onRefresh);
      };
    }

    const timer = window.setInterval(runBgBiotimeCheck, 60_000);
    return () => {
      window.removeEventListener('hrm:refresh-suite', onRefresh);
      window.clearInterval(timer);
    };
  }, [sessionUserId, activeView, loadHrSuite]);

  const handleLogin = async (e: React.FormEvent, overrideEmail?: string) => {
    e.preventDefault();
    setLoginLoading(true);
    try {
      const emailToUse = overrideEmail ?? loginEmail;
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToUse, password: loginPassword }),
      });
      const text = await res.text();
      let json: { user?: SessionUser; error?: string } | null = null;
      try {
        json = text ? (JSON.parse(text) as { user?: SessionUser; error?: string }) : null;
      } catch {
        // non-JSON response
      }
      if (!res.ok || !json?.user) throw new Error(json?.error || 'Đăng nhập thất bại.');
      setSessionUser(json.user);
      if (rememberMe) {
        localStorage.setItem('vieterp_session_user', JSON.stringify(json.user));
        sessionStorage.removeItem('vieterp_session_user');
      } else {
        sessionStorage.setItem('vieterp_session_user', JSON.stringify(json.user));
        localStorage.removeItem('vieterp_session_user');
      }
      setActiveView('home');
      notify('success', `Chào mừng ${json.user.fullName} đã đăng nhập!`);
    } catch (err) {
      notify('error', (err as Error).message);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleAttendance = async (action: 'CHECK_IN' | 'CHECK_OUT') => {
    if (!sessionUser) return;
    try {
      const res = await apiFetch<{ record: AttendanceRecord | null }>('/api/v1/hrm/attendance', {
        method: 'POST',
        body: JSON.stringify({ userId: sessionUser.id, action }),
      });
      setAttendance(res.record);
      notify('success', action === 'CHECK_IN' ? 'Đã chấm công giờ vào!' : 'Đã chấm công giờ ra!');
    } catch (err) {
      notify('error', (err as Error).message);
    }
  };

  if (!hydrated) {
    return <div style={{ minHeight: '100vh', background: 'var(--bg-app)' }} />;
  }

  // 1. LOGIN SCREEN
  if (!sessionUser) {
    return (
      <LoginPage
        loginEmail={loginEmail}
        setLoginEmail={setLoginEmail}
        loginPassword={loginPassword}
        setLoginPassword={setLoginPassword}
        loginLoading={loginLoading}
        rememberMe={rememberMe}
        setRememberMe={setRememberMe}
        toast={toast}
        onLogin={handleLogin}
        onNotify={notify}
      />
    );
  }

  const moduleMenuItems: { key: ViewKey; label: string; dotColor: string; perm?: Parameters<typeof hasPermission>[1] }[] = [
    { key: 'home', label: 'Home', dotColor: '#6366f1' },
    { key: 'shared', label: 'Chung', dotColor: '#10b981' },
    { key: 'hrm', label: 'Nhân Sự', dotColor: '#0ea5e9', perm: 'hrm:read' },
    { key: 'crm', label: 'CRM - Bán hàng', dotColor: '#454CF2' },
    { key: 'wms', label: 'Kho & Vật tư', dotColor: '#f59e0b' },
    { key: 'production', label: 'Sản xuất', dotColor: '#8b5cf6' },
    { key: 'general', label: 'Cài đặt hệ thống', dotColor: '#64748b' },
  ];

  const pendingAttList = hrSuite.attRequests.filter((r) => r.status === 'PENDING');
  const totalPending = pendingAttList.length;
  const currentAppLabel = moduleMenuItems.find((m) => m.key === activeView)?.label ?? 'Home';

  const selectModule = (key: ViewKey, perm?: Parameters<typeof hasPermission>[1], label?: string) => {
    if (sessionUser.dataScope !== 'all' && perm && !hasPermission(sessionUser.roleCode, perm)) {
      notify('error', `Vai trò ${ROLE_LABELS[sessionUser.roleCode] ?? sessionUser.roleCode} không có quyền truy cập ${label ?? key}.`);
      return;
    }
    setActiveView(key);
    setHomeMenuOpen(false);
  };

  const todayStr = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());

  return (
    <div>
      {/* DARK TOP NAVBAR */}
      <header className="erp-topbar-dark">
        <div className="topbar-dark-left">
          <span className="topbar-brand-text">Next9ERP</span>

          <div className="topbar-nav-stack">
            <div className="home-pill-wrap">
              <button
                type="button"
                className="home-pill-btn"
                onClick={() => setHomeMenuOpen((o) => !o)}
              >
                <span className="dot" style={{ background: '#ffffff' }} />
                <span>{currentAppLabel}</span>
                <ChevronDown size={14} />
              </button>

              {homeMenuOpen && (
                <div className="home-dropdown-menu">
                  {moduleMenuItems.map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      className={`home-dropdown-item ${activeView === m.key ? 'active' : ''}`}
                      onClick={() => selectModule(m.key, m.perm, m.label)}
                    >
                      <span className="dot" style={{ background: m.dotColor }} />
                      <span>{m.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="topbar-dark-right">
          {totalPending > 0 && (
            <button
              type="button"
              className="pending-pill"
              onClick={() => {
                setHrSub('03_don_tu');
                selectModule('hrm', 'hrm:read', 'Nhân Sự');
              }}
            >
              <Bell size={13} />
              <span>
                {totalPending} <span className="hide-xs">Chờ duyệt</span>
              </span>
            </button>
          )}
          <div className="user-pill-dark">
            <div className="user-avatar">{sessionUser.fullName.slice(0, 1)}</div>
            <span className="hide-sm">{sessionUser.fullName}</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ background: 'rgba(255,255,255,0.12)', borderColor: 'transparent', color: '#fff' }}
            aria-label="Đăng xuất"
            onClick={() => {
              void fetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => {});
              localStorage.removeItem('vieterp_session_user');
              sessionStorage.removeItem('vieterp_session_user');
              localStorage.removeItem('vieterp_active_view');
              localStorage.removeItem('vieterp_hr_sub');
              window.history.replaceState(null, '', '/');
              setSessionUser(null);
              setLoginEmail('');
              setLoginPassword('');
              setActiveView('home');
              setHomeMenuOpen(false);
              setMobileSidebarOpen(false);
            }}
          >
            <LogOut size={14} /> <span className="hide-xs">Đăng xuất</span>
          </button>
        </div>
      </header>

      {toast?.type === 'error' && (
        <div
          style={{
            position: 'fixed',
            right: 20,
            bottom: 20,
            zIndex: 9999,
            background: '#dc2626',
            color: '#ffffff',
            padding: '10px 16px',
            borderRadius: 10,
            fontSize: 13,
            fontWeight: 600,
            boxShadow: '0 10px 25px rgba(15, 23, 42, 0.25)',
            maxWidth: 420,
          }}
        >
          {toast.text}
        </div>
      )}

      {/* HOME WORKSPACE */}
      {activeView === 'home' && (
        <main className="home-wrapper">
          <section className="welcome-card">
            <div>
              <h1>Xin chào, {sessionUser.fullName}</h1>
              <p>
                Hôm nay: <strong>{todayStr}</strong> • {sessionUser.departmentName} (
                {ROLE_LABELS[sessionUser.roleCode]})
              </p>
            </div>
            <div className="toolbar">
              <label htmlFor="quick-switch" style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600 }}>
                Chuyển nhanh phân hệ:
              </label>
              <select
                id="quick-switch"
                className="select"
                value={activeView}
                onChange={(e) => {
                  const found = moduleMenuItems.find((m) => m.key === e.target.value);
                  if (found) selectModule(found.key, found.perm, found.label);
                }}
              >
                {moduleMenuItems.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* Row 2: Truy cập & Tổng hợp nhanh + Thời gian check-in cổng hôm nay */}
          <section className="home-grid-2">
            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="dot" style={{ background: '#4f46e5' }} /> Truy cập &amp; Tổng hợp nhanh Nhân sự
                </h2>
                <span className="badge badge-info">Bấm vào thẻ để thao tác</span>
              </div>
              <div className="panel-body quick-tiles-grid">
                <button
                  type="button"
                  className="quick-tile"
                  style={{ background: '#eff6ff', borderColor: '#bfdbfe' }}
                  onClick={() => {
                    setHrSub('03_don_tu');
                    selectModule('hrm', 'hrm:read', 'Nhân Sự');
                  }}
                >
                  <div className="quick-tile-top">
                    <div className="quick-tile-icon" style={{ background: '#4f46e5' }}>
                      <ClipboardList size={17} />
                    </div>
                    <span className="quick-tile-badge" style={{ background: '#4f46e5' }}>
                      {pendingAttList.length} chờ duyệt
                    </span>
                  </div>
                  <div>
                    <div className="quick-tile-title">Đơn từ</div>
                    <div className="quick-tile-sub">+ Lập đơn phép / tăng ca</div>
                  </div>
                </button>

                <button
                  type="button"
                  className="quick-tile"
                  style={{ background: '#faf5ff', borderColor: '#e9d5ff' }}
                  onClick={() => {
                    setHrSub('02_ho_so_ns');
                    selectModule('hrm', 'hrm:read', 'Nhân Sự');
                  }}
                >
                  <div className="quick-tile-top">
                    <div className="quick-tile-icon" style={{ background: '#7c3aed' }}>
                      <Users size={17} />
                    </div>
                    <span className="quick-tile-badge" style={{ background: '#7c3aed' }}>
                      {hrSuite.employees.length} nhân sự
                    </span>
                  </div>
                  <div>
                    <div className="quick-tile-title">Hồ sơ Nhân viên</div>
                    <div className="quick-tile-sub">Quản lý danh sách &amp; điều chuyển</div>
                  </div>
                </button>

                <button
                  type="button"
                  className="quick-tile"
                  style={{ background: '#ecfdf5', borderColor: '#a7f3d0' }}
                  onClick={() => {
                    setHrSub('03_cham_cong');
                    selectModule('hrm', 'hrm:read', 'Nhân Sự');
                  }}
                >
                  <div className="quick-tile-top">
                    <div className="quick-tile-icon" style={{ background: '#059669' }}>
                      <CalendarClock size={17} />
                    </div>
                    <span className="quick-tile-badge" style={{ background: '#059669' }}>
                      {hrSuite.attSummaries.length} bảng công
                    </span>
                  </div>
                  <div>
                    <div className="quick-tile-title">Ngày công</div>
                    <div className="quick-tile-sub">Ca làm việc &amp; Chốt công tháng</div>
                  </div>
                </button>

                <button
                  type="button"
                  className="quick-tile"
                  style={{ background: '#fffbeb', borderColor: '#fde68a' }}
                  onClick={() => {
                    setHrSub('01_tong_quan');
                    selectModule('hrm', 'hrm:read', 'Nhân Sự');
                  }}
                >
                  <div className="quick-tile-top">
                    <div className="quick-tile-icon" style={{ background: '#d97706' }}>
                      <UserPlus size={17} />
                    </div>
                    <span className="quick-tile-badge" style={{ background: '#d97706' }}>
                      {hrSuite.recRequests.length} yêu cầu
                    </span>
                  </div>
                  <div>
                    <div className="quick-tile-title">Tuyển dụng</div>
                    <div className="quick-tile-sub">Yêu cầu, kế hoạch &amp; ứng viên</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Right: Daily Check-in Panel */}
            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="dot" style={{ background: '#059669' }} /> Thời gian check-in cổng hôm nay
                </h2>
                <span className="badge badge-success mono">attendance_logs</span>
              </div>
              <div className="panel-body">
                <div className="checkin-boxes">
                  <div className="checkin-slot">
                    <div className="checkin-slot-label">Giờ vào cổng (Check-in)</div>
                    <div className="checkin-slot-time">
                      {attendance?.checkIn ? formatTimeOnly(attendance.checkIn) : 'Chưa check-in'}
                    </div>
                    <div className="checkin-slot-label">
                      {attendance?.checkIn ? 'Đã ghi nhận vào ca' : 'Chờ bấm giờ vào'}
                    </div>
                  </div>
                  <div className="checkin-slot">
                    <div className="checkin-slot-label">Giờ ra cổng (Check-out)</div>
                    <div className="checkin-slot-time">
                      {attendance?.checkOut ? formatTimeOnly(attendance.checkOut) : 'Chưa ghi nhận'}
                    </div>
                    <div className="checkin-slot-label">
                      {attendance?.checkOut ? 'Đã hoàn thành ca' : 'Đang trong ca làm việc'}
                    </div>
                  </div>
                </div>

                <div className="checkin-meta-row">
                  <span style={{ color: 'var(--text-secondary)' }}>Ngày làm việc:</span>
                  <strong>{todayStr} (Hôm nay)</strong>
                </div>
                <div className="checkin-meta-row">
                  <span style={{ color: 'var(--text-secondary)' }}>Ca làm việc:</span>
                  <strong>Ca hành chính (08:00 - 17:30)</strong>
                </div>
                <div className="checkin-meta-row" style={{ borderBottom: 'none', marginBottom: 10 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Trạng thái công:</span>
                  <span className="badge badge-success">
                    {attendance?.checkIn ? 'Đang làm việc' : 'Sẵn sàng vào ca'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Đồng bộ máy chấm công &amp; Web
                  </span>
                  {!attendance?.checkIn ? (
                    <button
                      type="button"
                      className="btn btn-teal btn-sm"
                      onClick={() => handleAttendance('CHECK_IN')}
                    >
                      <Clock size={14} /> Bấm giờ vào ngay
                    </button>
                  ) : !attendance?.checkOut ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleAttendance('CHECK_OUT')}
                    >
                      <Clock size={14} /> Bấm giờ ra ngay
                    </button>
                  ) : (
                    <span className="badge badge-success">Đã chấm công đủ</span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Row 3: Chứng từ chờ duyệt + Hợp đồng lao động */}
          <section className="home-grid-2">
            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="dot" style={{ background: '#d97706' }} /> Chứng từ chờ duyệt ({pendingAttList.length})
                </h2>
                <span className="badge badge-warning mono">att_requests</span>
              </div>
              <div className="table-wrap">
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Người đề xuất</th>
                      <th>Loại đơn &amp; Lý do</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingAttList.map((r) => {
                      const emp = hrSuite.employees.find((e) => e.emp_id === r.emp_id);
                      return (
                        <tr key={r.request_id}>
                          <td style={{ fontWeight: 600 }}>{emp?.full_name ?? r.emp_id}</td>
                          <td>
                            <div className="mono">{r.request_type}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.reason}</div>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() =>
                                handleSuiteAction(
                                  { action: 'APPROVE_ATT_REQUEST', requestId: r.request_id, status: 'APPROVED' },
                                  `Đã duyệt đơn ${r.request_id}.`,
                                )
                              }
                            >
                              Duyệt
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {pendingAttList.length === 0 && (
                      <tr>
                        <td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                          Không có chứng từ nào đang chờ duyệt.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="dot" style={{ background: '#4f46e5' }} /> Yêu cầu tuyển dụng ({hrSuite.recRequests.length})
                </h2>
                <span className="badge badge-info mono">rec_requests</span>
              </div>
              <div className="table-wrap">
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Mã YC</th>
                      <th>Vị trí / Số lượng</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hrSuite.recRequests.slice(0, 4).map((req) => {
                      const pos = hrSuite.positions.find((p) => p.position_id === req.position_id);
                      return (
                        <tr key={req.req_id}>
                          <td className="mono">{req.req_id}</td>
                          <td style={{ fontWeight: 600 }}>
                            {pos?.position_name ?? req.position_id} ({req.quantity} người)
                          </td>
                          <td>
                            <span className="badge badge-info">{req.status}</span>
                          </td>
                        </tr>
                      );
                    })}
                    {hrSuite.recRequests.length === 0 && (
                      <tr>
                        <td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                          Chưa có yêu cầu tuyển dụng.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* MODULE WORKSPACES WITH LEFT VERTICAL SUB-NAV */}
      {activeView !== 'home' && (
        <div className="module-shell">
          {mobileSidebarOpen && (
            <div
              className="sidebar-backdrop"
              onClick={() => setMobileSidebarOpen(false)}
              aria-hidden="true"
            />
          )}

          <aside
            className={`module-sidebar ${mobileSidebarOpen ? 'open' : ''}`}
            aria-label="Tính năng phân hệ"
          >
            <div className="sidebar-drawer-header">
              <span>{currentAppLabel}</span>
              <button
                type="button"
                className="modal-close"
                aria-label="Đóng danh mục"
                onClick={() => setMobileSidebarOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="module-sidebar-title">{currentAppLabel}</div>

            {activeView === 'hrm' && (
              <>
                <button type="button" className="module-sidebar-title" onClick={() => toggleHrGroup('01')}>
                  <span>01. Tuyển Dụng</span>
                  {openHrGroups['01'] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
                {openHrGroups['01'] && (
                  <>
                    <button
                      type="button"
                      className={`module-subnav-item ${hrSub === '01_tong_quan' ? 'active' : ''}`}
                      onClick={() => selectHrSub('01_tong_quan')}
                    >
                      <span className="module-subnav-left">
                        <LayoutDashboard size={15} /> Tổng quan tuyển dụng
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`module-subnav-item ${hrSub === '01_yeu_cau' ? 'active' : ''}`}
                      onClick={() => selectHrSub('01_yeu_cau')}
                    >
                      <span className="module-subnav-left">
                        <ClipboardList size={15} /> <NumLabel text="1.1 Yêu cầu tuyển dụng" />
                      </span>
                      <span className="badge badge-warning">{hrSuite.recRequests.length}</span>
                    </button>
                    <button
                      type="button"
                      className={`module-subnav-item ${hrSub === '01_ke_hoach' ? 'active' : ''}`}
                      onClick={() => selectHrSub('01_ke_hoach')}
                    >
                      <span className="module-subnav-left">
                        <CalendarClock size={15} /> <NumLabel text="1.2 Kế hoạch tuyển dụng" />
                      </span>
                      <span className="badge badge-info">{hrSuite.recPosts.length}</span>
                    </button>
                    <button
                      type="button"
                      className={`module-subnav-item ${hrSub === '01_ung_vien' ? 'active' : ''}`}
                      onClick={() => selectHrSub('01_ung_vien')}
                    >
                      <span className="module-subnav-left">
                        <UserPlus size={15} /> <NumLabel text="1.3 Hồ sơ ứng viên" />
                      </span>
                      <span className="badge badge-info">{hrSuite.recCandidates.length}</span>
                    </button>
                    <button
                      type="button"
                      className={`module-subnav-item ${hrSub === '01_lich_pv' ? 'active' : ''}`}
                      onClick={() => selectHrSub('01_lich_pv')}
                    >
                      <span className="module-subnav-left">
                        <CalendarClock size={15} /> <NumLabel text="1.4 Lịch phỏng vấn" />
                      </span>
                      <span className="badge badge-warning">{hrSuite.recInterviews.length}</span>
                    </button>
                  </>
                )}

                <button type="button" className="module-sidebar-title" onClick={() => toggleHrGroup('02')}>
                  <span>02. Quản Lý Nhân Sự</span>
                  {openHrGroups['02'] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
                {openHrGroups['02'] && (
                  <>
                    <button
                      type="button"
                      className={`module-subnav-item ${hrSub === '02_ho_so_ns' ? 'active' : ''}`}
                      onClick={() => selectHrSub('02_ho_so_ns')}
                    >
                      <span className="module-subnav-left">
                        <Users size={15} /> <NumLabel text="2.1 Hồ sơ Nhân viên" />
                      </span>
                      <span className="badge badge-info">
                        {hrSuite.employees.filter((e) => (e.status || '').toUpperCase() !== 'RESIGNED').length}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`module-subnav-item ${hrSub === '02_hop_dong' ? 'active' : ''}`}
                      onClick={() => selectHrSub('02_hop_dong')}
                    >
                      <span className="module-subnav-left">
                        <FileText size={15} /> <NumLabel text="2.2 Hợp đồng Lao động" />
                      </span>
                      <span className="badge badge-warning">{hrSuite.contracts.length}</span>
                    </button>
                    <button
                      type="button"
                      className={`module-subnav-item ${hrSub === '02_quyet_dinh' ? 'active' : ''}`}
                      onClick={() => selectHrSub('02_quyet_dinh')}
                    >
                      <span className="module-subnav-left">
                        <Award size={15} /> <NumLabel text="2.3 Quyết định nhân sự" />
                      </span>
                      <span className="badge badge-info">{hrSuite.movements.length}</span>
                    </button>
                    <button
                      type="button"
                      className={`module-subnav-item ${hrSub === '02_thoi_viec' ? 'active' : ''}`}
                      onClick={() => selectHrSub('02_thoi_viec')}
                    >
                      <span className="module-subnav-left">
                        <UserMinus size={15} /> <NumLabel text="2.4 Đơn thôi việc" />
                      </span>
                      <span className="badge badge-warning">
                        {hrSuite.attRequests.filter((r) => r.request_type === 'THOI_VIEC').length}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`module-subnav-item ${hrSub === '02_luu_tru' ? 'active' : ''}`}
                      onClick={() => selectHrSub('02_luu_tru')}
                    >
                      <span className="module-subnav-left">
                        <Archive size={15} /> <NumLabel text="2.5 Hồ sơ lưu trữ" />
                      </span>
                      <span className="badge badge-info">
                        {hrSuite.employees.filter((e) => (e.status || '').toUpperCase() === 'RESIGNED').length}
                      </span>
                    </button>
                  </>
                )}

                <button type="button" className="module-sidebar-title" onClick={() => toggleHrGroup('03')}>
                  <span>03. Chấm Công</span>
                  {openHrGroups['03'] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
                {openHrGroups['03'] && (
                  <>
                    {[
                      { key: '03_phan_ca' as HrSubKey, label: '3.1 Phân ca - Lịch Phân Ca' },
                      { key: '03_tg_may_cc' as HrSubKey, label: '3.2 Thời gian máy chấm công' },
                      { key: '03_tg_mobile' as HrSubKey, label: '3.3 Thời gian Mobile app' },
                      { key: '03_tong_hop_vao_ra' as HrSubKey, label: '3.4 Tổng hợp chấm công vào ra' },
                      { key: '03_don_nghi_phep' as HrSubKey, label: '3.5 Đơn nghỉ phép' },
                      { key: '03_don_nghi_giua_gio' as HrSubKey, label: '3.6 Đơn nghỉ giữa giờ' },
                      { key: '03_dang_ky_tang_ca' as HrSubKey, label: '3.7 Đăng ký tăng ca' },
                      { key: '03_ket_qua_tang_ca' as HrSubKey, label: '3.8 Kết quả tăng ca' },
                      { key: '03_duyet_tang_ca' as HrSubKey, label: '3.9 Duyệt tăng ca' },
                      { key: '03_don_nghi_bu' as HrSubKey, label: '3.10 Đơn nghỉ bù' },
                      { key: '03_tong_hop_nghi_bu' as HrSubKey, label: '3.11 Tổng hợp nghỉ bù' },
                      { key: '03_tong_hop_di_duong' as HrSubKey, label: '3.12 Tổng hợp đi đường' },
                      { key: '03_diem_danh' as HrSubKey, label: '3.13 Điểm danh hằng ngày' },
                      { key: '03_lich_cong_tac' as HrSubKey, label: '3.14 Lịch công tác' },
                      { key: '03_quy_tac_di_tre' as HrSubKey, label: '3.15 Quy tắc đi trễ về sớm' },
                    ].map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        className={`module-subnav-item ${hrSub === item.key ? 'active' : ''}`}
                        onClick={() => selectHrSub(item.key)}
                      >
                        <span className="module-subnav-left">
                          <CalendarClock size={14} /> <NumLabel text={item.label} />
                        </span>
                      </button>
                    ))}
                  </>
                )}

                <button type="button" className="module-sidebar-title" onClick={() => toggleHrGroup('04')}>
                  <span>04. Tính Lương</span>
                  {openHrGroups['04'] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
                {openHrGroups['04'] && (
                  <>
                    {[
                      { key: '04_tong_hop_cong_ngay' as HrSubKey, label: '4.1 Bảng tổng hợp công ngày' },
                      { key: '04_tong_hop_cong_thang' as HrSubKey, label: '4.2 Bảng tổng hợp công tháng' },
                      { key: '04_tong_hop_phep_nam' as HrSubKey, label: '4.3 Bảng tổng hợp phép năm' },
                      { key: '04_chi_tiet_phep_nam' as HrSubKey, label: '4.4 Bảng chi tiết phép năm' },
                      { key: '04_chot_ky_luong' as HrSubKey, label: '4.5 Chốt kỳ tính lương' },
                      { key: '04_tinh_luong' as HrSubKey, label: '4.6 Tính lương', badge: hrSuite.payslips.length },
                      { key: '04_phieu_luong' as HrSubKey, label: '4.7 Phiếu lương', badge: hrSuite.payslips.length },
                    ].map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        className={`module-subnav-item ${hrSub === item.key ? 'active' : ''}`}
                        onClick={() => selectHrSub(item.key)}
                      >
                        <span className="module-subnav-left">
                          <DollarSign size={14} /> <NumLabel text={item.label} />
                        </span>
                        {item.badge !== undefined && <span className="badge badge-info">{item.badge}</span>}
                      </button>
                    ))}
                  </>
                )}

                <button type="button" className="module-sidebar-title" onClick={() => toggleHrGroup('05')}>
                  <span>05. Kho VPP &amp; Bảo Hộ</span>
                  {openHrGroups['05'] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
                {openHrGroups['05'] && (
                  <button
                    type="button"
                    className={`module-subnav-item ${hrSub === '05_kho_vpp' ? 'active' : ''}`}
                    onClick={() => selectHrSub('05_kho_vpp')}
                  >
                    <span className="module-subnav-left">
                      <Package size={15} /> Nhập/Xuất &amp; Định mức
                    </span>
                    <span className="badge badge-warning">
                      {hrSuite.vppTransactions.filter((r) => r.status === 'PENDING').length}
                    </span>
                  </button>
                )}

                <button type="button" className="module-sidebar-title" onClick={() => toggleHrGroup('06')}>
                  <span>06. Danh Mục</span>
                  {openHrGroups['06'] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
                {openHrGroups['06'] &&
                  (
                    [
                      { key: '06_so_do_to_chuc', label: '6.1 Sơ đồ tổ chức' },
                      { key: '06_bo_phan', label: '6.2 Danh mục bộ phận' },
                      { key: '06_chuc_vu', label: '6.3 Danh mục chức vụ' },
                      { key: '06_thang_luong', label: '6.4 Danh mục thang lương' },
                      { key: '06_loai_hop_dong', label: '6.5 Danh mục hợp đồng' },
                      { key: '06_trinh_do', label: '6.6 Danh mục trình độ' },
                      { key: '06_chuyen_mon', label: '6.7 Danh mục chuyên môn' },
                      { key: '06_nv_cham_cong', label: '6.8 NV chấm công' },
                      { key: '06_ca_lam_viec', label: '6.9 Ca làm việc' },
                      { key: '06_di_tre_ve_som', label: '6.10 Quy định đi trễ về sớm' },
                      { key: '06_may_cham_cong', label: '6.11 Máy chấm công' },
                      { key: '06_loai_cham_cong', label: '6.12 Loại chấm công' },
                      { key: '06_loai_ngay_cong', label: '6.13 Loại ngày công' },
                      { key: '06_loai_thu_nhap', label: '6.14 Loại thu nhập' },
                      { key: '06_dieu_kien_td', label: '6.15 ĐK tuyển dụng' },
                      { key: '06_tieu_chi_dg', label: '6.16 Tiêu chí đánh giá' },
                      { key: '06_tham_so_dg', label: '6.17 Tham số đánh giá' },
                      { key: '06_thuong_phat', label: '6.18 Quy định thưởng phạt' },
                      { key: '06_thue_bh', label: '6.19 Thuế & Bảo hiểm' },
                    ] as { key: HrSubKey; label: string }[]
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      className={`module-subnav-item ${hrSub === item.key ? 'active' : ''}`}
                      onClick={() => selectHrSub(item.key)}
                    >
                      <span className="module-subnav-left">
                        <Database size={14} /> <NumLabel text={item.label} />
                      </span>
                    </button>
                  ))}

                <button type="button" className="module-sidebar-title" onClick={() => toggleHrGroup('07')}>
                  <span>07. Đào Tạo</span>
                  {openHrGroups['07'] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
                {openHrGroups['07'] && (
                  <>
                    {[
                      { key: '07_khoa_hoc' as HrSubKey, label: '7.1 Danh mục Khóa học & Tài liệu', badge: (hrSuite.trainingCourses ?? []).length },
                      { key: '07_ma_tran_nang_luc' as HrSubKey, label: '7.2 Ma trận Năng lực & Chứng chỉ' },
                      { key: '07_nhu_cau_dao_tao' as HrSubKey, label: '7.3 Đề xuất & Nhu cầu đào tạo', badge: (hrSuite.trainingNeeds ?? []).filter((n) => n.status === 'pending').length },
                      { key: '07_lop_dao_tao' as HrSubKey, label: '7.4 Kế hoạch & Lớp đào tạo', badge: (hrSuite.trainingClasses ?? []).length },
                      { key: '07_diem_danh' as HrSubKey, label: '7.5 Điểm danh & Đồng bộ công' },
                      { key: '07_ket_qua_chung_chi' as HrSubKey, label: '7.6 Kết quả & Cấp chứng chỉ' },
                      { key: '07_cam_ket_boi_hoan' as HrSubKey, label: '7.7 Cam kết & Bồi hoàn' },
                      { key: '07_bao_cao_dao_tao' as HrSubKey, label: '7.8 Hồ sơ & Báo cáo đào tạo' },
                    ].map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        className={`module-subnav-item ${hrSub === item.key ? 'active' : ''}`}
                        onClick={() => selectHrSub(item.key)}
                      >
                        <span className="module-subnav-left">
                          <FileText size={14} /> <NumLabel text={item.label} />
                        </span>
                        {item.badge !== undefined && <span className="badge badge-info">{item.badge}</span>}
                      </button>
                    ))}
                  </>
                )}

                <button type="button" className="module-sidebar-title" onClick={() => toggleHrGroup('08')}>
                  <span>08. Đánh Giá</span>
                  {openHrGroups['08'] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
                {openHrGroups['08'] && (
                  <>
                    {[
                      { key: '08_bo_tieu_chi' as HrSubKey, label: '8.1 Bộ tiêu chí & Thang điểm', badge: (hrSuite.evalCriteria ?? []).length },
                      { key: '08_ky_danh_gia' as HrSubKey, label: '8.2 Kỳ đánh giá & Đối tượng', badge: (hrSuite.evalCycles ?? []).length },
                      { key: '08_tu_danh_gia' as HrSubKey, label: '8.3 Phiếu Tự đánh giá' },
                      { key: '08_quan_ly_cham_diem' as HrSubKey, label: '8.4 Quản lý Chấm điểm & 360°' },
                      { key: '08_hoi_dong_hieu_chinh' as HrSubKey, label: '8.5 Hội đồng Hiệu chỉnh', badge: (hrSuite.evalCalibrations ?? []).filter((c) => c.status === 'pending').length },
                      { key: '08_de_xuat_sau_dg' as HrSubKey, label: '8.6 Đề xuất Sau đánh giá', badge: (hrSuite.evalActions ?? []).filter((a) => a.status === 'proposed').length },
                      { key: '08_ke_hoach_pip' as HrSubKey, label: '8.7 Kế hoạch Cải thiện – PIP' },
                      { key: '08_bao_cao_9box' as HrSubKey, label: '8.8 Báo cáo Năng lực & 9-Box' },
                    ].map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        className={`module-subnav-item ${hrSub === item.key ? 'active' : ''}`}
                        onClick={() => selectHrSub(item.key)}
                      >
                        <span className="module-subnav-left">
                          <Award size={14} /> <NumLabel text={item.label} />
                        </span>
                        {item.badge !== undefined && <span className="badge badge-info">{item.badge}</span>}
                      </button>
                    ))}
                  </>
                )}

                <button type="button" className="module-sidebar-title" onClick={() => toggleHrGroup('09')}>
                  <span>09. BHXH &amp; Công Đoàn</span>
                  {openHrGroups['09'] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
                {openHrGroups['09'] && (
                  <button
                    type="button"
                    className={`module-subnav-item ${hrSub === '09_bhxh_cong_doan' ? 'active' : ''}`}
                    onClick={() => selectHrSub('09_bhxh_cong_doan')}
                  >
                    <span className="module-subnav-left">
                      <ShieldCheck size={15} /> Hồ sơ BHXH &amp; Công đoàn
                    </span>
                    <span className="badge badge-info">{hrSuite.employees.length}</span>
                  </button>
                )}
              </>
            )}

            {activeView === 'shared' && (
              <>
                {[
                  { key: 'shared_thong_bao' as SharedSubKey, label: '1. Thông báo & Bảng tin' },
                  { key: 'shared_danh_ba' as SharedSubKey, label: '2. Danh bạ Nội bộ' },
                  { key: 'shared_lich_chung' as SharedSubKey, label: '3. Lịch Công tác & Họp' },
                  { key: 'shared_quy_dinh' as SharedSubKey, label: '4. Quy định & Tài liệu' },
                  { key: 'shared_cong_viec' as SharedSubKey, label: '5. Quản lý công việc' },
                  { key: 'shared_cau_hinh_vi_tri' as SharedSubKey, label: '6. Cấu hình vị trí chấm công' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className={`module-subnav-item ${sharedSub === item.key ? 'active' : ''}`}
                    onClick={() => {
                      setSharedSub(item.key);
                      setMobileSidebarOpen(false);
                    }}
                  >
                    <span className="module-subnav-left">
                      <Bell size={14} /> <NumLabel text={item.label} />
                    </span>
                  </button>
                ))}
              </>
            )}

            {activeView === 'crm' && (
              <>
                {[
                  { key: 'crm_overview' as CrmSubKey, label: '01. Tổng quan Kinh doanh' },
                  { key: 'crm_customers' as CrmSubKey, label: '02. Khách hàng & Chủ đầu tư' },
                  { key: 'crm_pipeline' as CrmSubKey, label: '03. Cơ hội & Pipeline' },
                  { key: 'crm_surveys' as CrmSubKey, label: '04. Khảo sát & Thiết kế 3D' },
                  { key: 'crm_boq' as CrmSubKey, label: '05. Bóc tách khối lượng (BOQ)' },
                  { key: 'crm_quotes' as CrmSubKey, label: '06. Báo giá' },
                  { key: 'crm_contracts' as CrmSubKey, label: '07. Hợp đồng & Phụ lục' },
                  { key: 'crm_catalog' as CrmSubKey, label: '08. Danh mục Vật tư & Hàng hóa' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className={`module-subnav-item ${crmSub === item.key ? 'active' : ''}`}
                    onClick={() => {
                      setCrmSub(item.key);
                      setMobileSidebarOpen(false);
                    }}
                  >
                    <span className="module-subnav-left">
                      <LayoutDashboard size={14} /> <NumLabel text={item.label} />
                    </span>
                  </button>
                ))}
              </>
            )}

            {activeView === 'wms' && (
              <>
                {[
                  { key: 'wms_overview' as WmsSubKey, label: '01. Tổng quan & Cảnh báo' },
                  { key: 'wms_warehouses' as WmsSubKey, label: '02. Danh sách & Quản lý Kho' },
                  { key: 'wms_3d' as WmsSubKey, label: '03. Sơ đồ kho 3D' },
                  { key: 'wms_inbound' as WmsSubKey, label: '04. Nhập kho, OCR & Kiểm KCS' },
                  { key: 'wms_outbound' as WmsSubKey, label: '05. Xuất kho, BOM & Hoàn trả' },
                  { key: 'wms_borrow' as WmsSubKey, label: '06. Mượn & Cấp bù vật tư' },
                  { key: 'wms_inventory' as WmsSubKey, label: '07. Tồn kho, Lô & Thẻ kho' },
                  { key: 'wms_cycle_count' as WmsSubKey, label: '08. Báo cáo & Kiểm kê' },
                  { key: 'wms_catalog' as WmsSubKey, label: '09. Danh mục Vật tư & Hàng hóa' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className={`module-subnav-item ${wmsSub === item.key ? 'active' : ''}`}
                    onClick={() => {
                      setWmsSub(item.key);
                      setMobileSidebarOpen(false);
                    }}
                  >
                    <span className="module-subnav-left">
                      <Boxes size={14} /> <NumLabel text={item.label} />
                    </span>
                  </button>
                ))}
              </>
            )}

            {activeView === 'production' && (
              <>
                {[
                  { key: 'mes_overview' as MesSubKey, label: '01. Tổng quan Xưởng & AI Radar' },
                  { key: 'mes_orders' as MesSubKey, label: '02. Lệnh SX & Kanban Công đoạn' },
                  { key: 'mes_capacity' as MesSubKey, label: '03. Cân bằng tải & Lịch máy' },
                  { key: 'mes_bom_mrp' as MesSubKey, label: '04. Định mức BOM 3 cấp & MRP' },
                  { key: 'mes_shopfloor' as MesSubKey, label: '05. Trạm Xưởng 1-Chạm (QR)' },
                  { key: 'mes_reports' as MesSubKey, label: '06. Báo cáo 18:30 & Giá thành' },
                  { key: 'prod_orders' as MesSubKey, label: '07. Đơn hàng Gia công (OEM)' },
                  { key: 'prod_cnc' as MesSubKey, label: '08. Kỹ thuật & File CNC' },
                  { key: 'prod_packing' as MesSubKey, label: '09. Xếp Kiện & Container 3D' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className={`module-subnav-item ${prodSub === item.key ? 'active' : ''}`}
                    onClick={() => {
                      setProdSub(item.key);
                      setMobileSidebarOpen(false);
                    }}
                  >
                    <span className="module-subnav-left">
                      <Package size={14} /> <NumLabel text={item.label} />
                    </span>
                  </button>
                ))}
              </>
            )}

            {activeView === 'general' && (
              <>
                <button
                  type="button"
                  className={`module-subnav-item ${generalSub === 'accounts_rbac' ? 'active' : ''}`}
                  onClick={() => {
                    setGeneralSub('accounts_rbac');
                    setMobileSidebarOpen(false);
                  }}
                >
                  <span className="module-subnav-left">
                    <ShieldCheck size={15} /> <NumLabel text="1. Tài khoản và phân quyền" />
                  </span>
                </button>
                <button
                  type="button"
                  className={`module-subnav-item ${generalSub === 'profile' ? 'active' : ''}`}
                  onClick={() => {
                    setGeneralSub('profile');
                    setMobileSidebarOpen(false);
                  }}
                >
                  <span className="module-subnav-left">
                    <Settings size={15} /> <NumLabel text="2. Thông tin tài khoản cá nhân" />
                  </span>
                </button>
                <button
                  type="button"
                  className={`module-subnav-item ${generalSub === 'approval_workflows' ? 'active' : ''}`}
                  onClick={() => {
                    setGeneralSub('approval_workflows');
                    setMobileSidebarOpen(false);
                  }}
                >
                  <span className="module-subnav-left">
                    <GitBranch size={15} /> <NumLabel text="3. Quy trình duyệt chứng từ" />
                  </span>
                </button>
              </>
            )}
          </aside>

          <main className="erp-content">
            <div className="mobile-subnav-bar">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setMobileSidebarOpen(true)}
              >
                <Menu size={15} /> Danh mục
              </button>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', textAlign: 'right' }}>
                {activeView === 'hrm'
                  ? HR_SUB_LABELS[hrSub]
                  : activeView === 'shared'
                    ? 'Chung'
                    : activeView === 'crm'
                      ? 'CRM - Bán hàng'
                      : activeView === 'wms'
                        ? 'Kho & Vật tư'
                        : activeView === 'production'
                          ? 'Sản xuất'
                          : generalSub === 'accounts_rbac'
                            ? 'Cài đặt hệ thống • 1. Tài khoản và phân quyền'
                            : generalSub === 'approval_workflows'
                              ? 'Cài đặt hệ thống • 3. Quy trình duyệt chứng từ'
                              : 'Cài đặt hệ thống • 2. Thông tin tài khoản cá nhân'}
              </span>
            </div>

            {activeView === 'hrm' && (
              <HrSuiteModule
                activeSub={hrSub}
                specData={hrSuite}
                onSuiteAction={handleSuiteAction}
                onNavigateSub={selectHrSub}
                currentUserId={sessionUser.employeeId}
                currentUserName={sessionUser.fullName}
              />
            )}

            {activeView === 'shared' && (
              <SharedModule
                activeSub={sharedSub}
                specData={hrSuite}
                onSuiteAction={handleSuiteAction}
                currentUserId={sessionUser.employeeId || 'NV001'}
                currentUserName={sessionUser.fullName}
              />
            )}

            {activeView === 'crm' && (
              <CrmShell
                activeSub={crmSub}
                onNavigateSub={setCrmSub}
                employees={hrSuite.employees.map((e) => ({ id: e.emp_id, name: e.full_name }))}
              />
            )}

            {activeView === 'wms' && (
              <WmsShell
                activeSub={wmsSub}
                onNavigateSub={setWmsSub}
                operatorName={sessionUser.fullName}
              />
            )}

            {activeView === 'production' && (
              <ProductionShell activeSub={prodSub} onNavigateSub={setProdSub} />
            )}

            {activeView === 'general' && generalSub === 'accounts_rbac' && (
              <AccountPermissionManagement onPermissionsUpdated={loadEffectiveRbac} />
            )}

            {activeView === 'general' && generalSub === 'approval_workflows' && (
              <ApprovalWorkflowManagement currentUserName={sessionUser.fullName} />
            )}

            {activeView === 'general' && generalSub === 'profile' && (
              <div className="grid-2">
                <div className="panel">
                  <div className="panel-header">
                    <h2 className="panel-title">Thông tin tài khoản cá nhân</h2>
                    <ShieldCheck size={16} color="var(--odoo-plum)" />
                  </div>
                  <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div>
                      <strong>Họ và tên:</strong> {sessionUser.fullName}
                    </div>
                    <div>
                      <strong>Email:</strong> <span className="mono">{sessionUser.email}</span>
                    </div>
                    <div>
                      <strong>Bộ phận:</strong> {sessionUser.departmentName}
                    </div>
                    <div>
                      <strong>Vai trò RBAC:</strong>{' '}
                      <span className="badge badge-info">{ROLE_LABELS[sessionUser.roleCode]}</span>
                    </div>
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <h2 className="panel-title">Hạ tầng Phân hệ Nhân sự</h2>
                    <Bell size={16} color="var(--odoo-teal)" />
                  </div>
                  <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                      Hệ thống đang vận hành trên hạ tầng <strong>Vercel + Supabase PostgreSQL</strong> tập trung
                      vào phân hệ <strong>Quản trị Nhân sự &amp; Tiền lương</strong>.
                    </p>
                    <div>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => setActiveView('home')}>
                        Quay lại màn hình chính
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
}

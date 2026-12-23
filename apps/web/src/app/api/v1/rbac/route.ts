import { NextRequest, NextResponse } from 'next/server';
import { hasPermission } from '@erp/shared';
import { hashPassword, requireActor } from '@/lib/auth';
import { isSupabaseEnabled, sbAudit, sbFetch } from '@/lib/supabase';

const AUTO_SCAN_REGISTRY: {
  module_key: string;
  module_name: string;
  sort_order: number;
  features: { feature_key: string; feature_name: string; sort_order: number }[];
}[] = [
  {
    module_key: '01',
    module_name: '01. Tuyển Dụng',
    sort_order: 1,
    features: [
      { feature_key: '01_tong_quan', feature_name: 'Tổng quan tuyển dụng', sort_order: 1 },
      { feature_key: '01_yeu_cau', feature_name: '1.1 Yêu cầu tuyển dụng', sort_order: 2 },
      { feature_key: '01_ke_hoach', feature_name: '1.2 Kế hoạch tuyển dụng', sort_order: 3 },
      { feature_key: '01_ung_vien', feature_name: '1.3 Hồ sơ ứng viên', sort_order: 4 },
      { feature_key: '01_lich_pv', feature_name: '1.4 Lịch phỏng vấn', sort_order: 5 },
    ],
  },
  {
    module_key: '02',
    module_name: '02. Quản Lý Nhân Sự',
    sort_order: 2,
    features: [
      { feature_key: '02_ho_so_ns', feature_name: '2.1 Hồ sơ Nhân viên', sort_order: 1 },
      { feature_key: '02_hop_dong', feature_name: '2.2 Hợp đồng Lao động', sort_order: 2 },
      { feature_key: '02_quyet_dinh', feature_name: '2.3 Quyết định nhân sự', sort_order: 3 },
      { feature_key: '02_thoi_viec', feature_name: '2.4 Đơn thôi việc', sort_order: 4 },
      { feature_key: '02_luu_tru', feature_name: '2.5 Hồ sơ lưu trữ', sort_order: 5 },
    ],
  },
  {
    module_key: '03',
    module_name: '03. Chấm Công',
    sort_order: 3,
    features: [
      { feature_key: '03_phan_ca', feature_name: '3.1 Phân ca - Lịch Phân Ca', sort_order: 1 },
      { feature_key: '03_tg_may_cc', feature_name: '3.2 Thời gian máy chấm công', sort_order: 2 },
      { feature_key: '03_tg_mobile', feature_name: '3.3 Thời gian Mobile app', sort_order: 3 },
      { feature_key: '03_tong_hop_vao_ra', feature_name: '3.4 Tổng hợp chấm công vào ra', sort_order: 4 },
      { feature_key: '03_don_nghi_phep', feature_name: '3.5 Đơn nghỉ phép', sort_order: 5 },
      { feature_key: '03_don_nghi_giua_gio', feature_name: '3.6 Đơn nghỉ giữa giờ', sort_order: 6 },
      { feature_key: '03_dang_ky_tang_ca', feature_name: '3.7 Đăng ký tăng ca', sort_order: 7 },
      { feature_key: '03_ket_qua_tang_ca', feature_name: '3.8 Kết quả tăng ca', sort_order: 8 },
      { feature_key: '03_duyet_tang_ca', feature_name: '3.9 Duyệt tăng ca', sort_order: 9 },
      { feature_key: '03_don_nghi_bu', feature_name: '3.10 Đơn nghỉ bù', sort_order: 10 },
      { feature_key: '03_tong_hop_nghi_bu', feature_name: '3.11 Tổng hợp nghỉ bù', sort_order: 11 },
      { feature_key: '03_tong_hop_di_duong', feature_name: '3.12 Tổng hợp đi đường', sort_order: 12 },
      { feature_key: '03_diem_danh', feature_name: '3.13 Điểm danh hằng ngày', sort_order: 13 },
      { feature_key: '03_lich_cong_tac', feature_name: '3.14 Lịch công tác', sort_order: 14 },
      { feature_key: '03_quy_tac_di_tre', feature_name: '3.15 Quy tắc đi trễ về sớm', sort_order: 15 },
    ],
  },
  {
    module_key: '04',
    module_name: '04. Tính Lương',
    sort_order: 4,
    features: [
      { feature_key: '04_tong_hop_cong_ngay', feature_name: '4.1 Bảng tổng hợp công ngày', sort_order: 1 },
      { feature_key: '04_tong_hop_cong_thang', feature_name: '4.2 Bảng tổng hợp công tháng', sort_order: 2 },
      { feature_key: '04_tong_hop_phep_nam', feature_name: '4.3 Bảng tổng hợp phép năm', sort_order: 3 },
      { feature_key: '04_chi_tiet_phep_nam', feature_name: '4.4 Bảng chi tiết phép năm', sort_order: 4 },
      { feature_key: '04_chot_ky_luong', feature_name: '4.5 Chốt kỳ tính lương', sort_order: 5 },
      { feature_key: '04_tinh_luong', feature_name: '4.6 Tính lương', sort_order: 6 },
      { feature_key: '04_phieu_luong', feature_name: '4.7 Phiếu lương', sort_order: 7 },
    ],
  },
  {
    module_key: '05',
    module_name: '05. Kho VPP & Bảo Hộ',
    sort_order: 5,
    features: [{ feature_key: '05_kho_vpp', feature_name: '5.1 Nhập/Xuất & Định mức VPP', sort_order: 1 }],
  },
  {
    module_key: '06',
    module_name: '06. Danh Mục',
    sort_order: 6,
    features: [
      { feature_key: '06_so_do_to_chuc', feature_name: '6.1 Sơ đồ tổ chức', sort_order: 1 },
      { feature_key: '06_bo_phan', feature_name: '6.2 Danh mục bộ phận', sort_order: 2 },
      { feature_key: '06_chuc_vu', feature_name: '6.3 Danh mục chức vụ', sort_order: 3 },
    ],
  },
  {
    module_key: '07',
    module_name: '07. Đào Tạo',
    sort_order: 7,
    features: [
      { feature_key: '07_khoa_hoc', feature_name: '7.1 Danh mục Khóa học & Tài liệu', sort_order: 1 },
      { feature_key: '07_ma_tran_nang_luc', feature_name: '7.2 Ma trận Năng lực & Chứng chỉ', sort_order: 2 },
      { feature_key: '07_nhu_cau_dao_tao', feature_name: '7.3 Đề xuất & Nhu cầu đào tạo', sort_order: 3 },
      { feature_key: '07_lop_dao_tao', feature_name: '7.4 Kế hoạch & Lớp đào tạo', sort_order: 4 },
      { feature_key: '07_diem_danh', feature_name: '7.5 Điểm danh & Đồng bộ công', sort_order: 5 },
      { feature_key: '07_ket_qua_chung_chi', feature_name: '7.6 Kết quả & Cấp chứng chỉ', sort_order: 6 },
      { feature_key: '07_cam_ket_boi_hoan', feature_name: '7.7 Cam kết & Bồi hoàn', sort_order: 7 },
      { feature_key: '07_bao_cao_dao_tao', feature_name: '7.8 Hồ sơ & Báo cáo đào tạo', sort_order: 8 },
    ],
  },
  {
    module_key: '08',
    module_name: '08. Đánh Giá',
    sort_order: 8,
    features: [
      { feature_key: '08_bo_tieu_chi', feature_name: '8.1 Bộ tiêu chí & Thang điểm', sort_order: 1 },
      { feature_key: '08_ky_danh_gia', feature_name: '8.2 Kỳ đánh giá & Đối tượng', sort_order: 2 },
      { feature_key: '08_tu_danh_gia', feature_name: '8.3 Phiếu Tự đánh giá', sort_order: 3 },
      { feature_key: '08_quan_ly_cham_diem', feature_name: '8.4 Quản lý Chấm điểm & 360°', sort_order: 4 },
      { feature_key: '08_hoi_dong_hieu_chinh', feature_name: '8.5 Hội đồng Hiệu chỉnh', sort_order: 5 },
      { feature_key: '08_de_xuat_sau_dg', feature_name: '8.6 Đề xuất Sau đánh giá', sort_order: 6 },
      { feature_key: '08_ke_hoach_pip', feature_name: '8.7 Kế hoạch Cải thiện – PIP', sort_order: 7 },
      { feature_key: '08_bao_cao_9box', feature_name: '8.8 Báo cáo Năng lực & 9-Box', sort_order: 8 },
    ],
  },
  {
    module_key: '09',
    module_name: '09. BHXH & Công Đoàn',
    sort_order: 9,
    features: [{ feature_key: '09_bhxh_cong_doan', feature_name: '9.1 Hồ sơ BHXH & Công đoàn', sort_order: 1 }],
  },
];

export async function GET(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;
  const { actor } = auth;

  if (!isSupabaseEnabled()) {
    return NextResponse.json({ error: 'Yêu cầu kết nối Supabase.' }, { status: 400 });
  }

  const canReadUsers = hasPermission(actor.role, 'users:read');

  const [users, modules, features, permissions, crossRules, employees, positions, departments] = await Promise.all([
    canReadUsers
      ? sbFetch<Record<string, unknown>[]>(
          'app_users?select=user_id,email,employee_id,position_id,data_scope,cross_departments,status,last_login_at&order=user_id.asc',
        )
      : Promise.resolve({ data: [] as Record<string, unknown>[] }),
    sbFetch<Record<string, unknown>[]>('app_modules?select=*&order=sort_order.asc'),
    sbFetch<Record<string, unknown>[]>('app_features?select=*&order=module_key.asc,sort_order.asc'),
    sbFetch<Record<string, unknown>[]>('position_feature_permissions?select=*'),
    sbFetch<Record<string, unknown>[]>('cross_department_rules?select=*&order=created_at.desc'),
    sbFetch<Record<string, unknown>[]>('hr_employees?select=emp_id,full_name,dept_id,position_id,email,status&order=emp_id.asc'),
    sbFetch<Record<string, unknown>[]>('sys_positions?select=position_id,position_name,code&order=position_id.asc'),
    sbFetch<Record<string, unknown>[]>('sys_departments?select=dept_id,dept_name&order=dept_id.asc'),
  ]);

  return NextResponse.json({
    users: users.data,
    modules: modules.data,
    features: features.data,
    permissions: permissions.data,
    crossRules: crossRules.data,
    employees: employees.data,
    positions: positions.data,
    departments: departments.data,
  });
}

export async function POST(req: NextRequest) {
  const auth = requireActor(req, 'users:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const { actor } = auth;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Dữ liệu yêu cầu không hợp lệ.' }, { status: 400 });
  }
  const action = String(body.action ?? '');

  if (!isSupabaseEnabled()) {
    return NextResponse.json({ error: 'Yêu cầu kết nối Supabase.' }, { status: 400 });
  }

  if (action === 'CREATE_APP_USER' || action === 'UPDATE_APP_USER') {
    const userId = String(body.userId || `USR-${Date.now().toString().slice(-4)}`);
    const email = String(body.email || '').trim().toLowerCase();
    const employeeId = String(body.employeeId || '').trim();
    if (!email) return NextResponse.json({ error: 'Thiếu email tài khoản.' }, { status: 400 });
    if (!employeeId) {
      return NextResponse.json({ error: 'Bắt buộc phải liên kết tài khoản với Mã số nhân viên.' }, { status: 400 });
    }

    // Verify employee exists in hr_employees
    const empCheck = await sbFetch<{ emp_id: string; position_id: string; full_name: string }[]>(
      `hr_employees?select=emp_id,position_id,full_name&emp_id=eq.${encodeURIComponent(employeeId)}&limit=1`,
    );
    if (empCheck.data.length === 0) {
      return NextResponse.json({ error: `Không tìm thấy nhân viên có mã "${employeeId}" trong hồ sơ nhân sự.` }, { status: 404 });
    }

    // Enforce 1-to-1 link among non-archived accounts: 1 Mã số nhân viên <-> 1 Tài khoản hoạt động/khóa
    const dupCheck = await sbFetch<{ user_id: string; email: string; status: string }[]>(
      `app_users?select=user_id,email,status&employee_id=eq.${encodeURIComponent(employeeId)}`,
    );
    const conflictUser = dupCheck.data.find((u) => u.user_id !== userId && u.status !== 'archived');
    if (conflictUser) {
      return NextResponse.json(
        { error: `Mã nhân viên ${employeeId} đã được liên kết với tài khoản ${conflictUser.email} (${conflictUser.user_id}).` },
        { status: 409 },
      );
    }

    const resolvedPositionId = String(body.positionId || empCheck.data[0].position_id || '').trim();
    const dataScope = String(body.dataScope || 'dept');
    const crossDepartments =
      dataScope === 'cross' && Array.isArray(body.crossDepartments) ? body.crossDepartments : [];

    if (action === 'UPDATE_APP_USER' && body.userId) {
      const patchBody: Record<string, unknown> = {
        email,
        employee_id: employeeId,
        position_id: resolvedPositionId,
        data_scope: dataScope,
        cross_departments: crossDepartments,
        status: String(body.status || 'active'),
      };
      if (body.password && String(body.password).trim()) {
        patchBody.password = hashPassword(String(body.password).trim());
      }
      await sbFetch(`app_users?user_id=eq.${encodeURIComponent(userId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patchBody),
      });
    } else {
      const rawPassword = String(body.password || '').trim();
      if (!rawPassword) {
        return NextResponse.json({ error: 'Vui lòng nhập mật khẩu cho tài khoản mới.' }, { status: 400 });
      }
      await sbFetch('app_users?on_conflict=email', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({
          user_id: userId,
          email,
          password: hashPassword(rawPassword),
          employee_id: employeeId,
          position_id: resolvedPositionId,
          data_scope: dataScope,
          cross_departments: crossDepartments,
          status: String(body.status || 'active'),
        }),
      });
    }
    await sbAudit(actor.name, action, 'APP_USER', userId, `${action} tài khoản ${email} ↔ ${employeeId}`);
    return NextResponse.json({ ok: true, userId });
  }

  if (action === 'ARCHIVE_APP_USER') {
    const userId = String(body.userId || '').trim();
    if (!userId) return NextResponse.json({ error: 'Thiếu mã tài khoản.' }, { status: 400 });
    if (userId === 'USR-01') {
      return NextResponse.json({ error: 'Không thể lưu trữ tài khoản quản trị gốc (USR-01).' }, { status: 400 });
    }
    await sbFetch(`app_users?user_id=eq.${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'archived' }),
    });
    await sbAudit(actor.name, 'ARCHIVE_APP_USER', 'APP_USER', userId, `Chuyển tài khoản ${userId} vào Khu vực Lưu trữ (vô hiệu hóa đăng nhập)`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'RESTORE_APP_USER') {
    const userId = String(body.userId || '').trim();
    if (!userId) return NextResponse.json({ error: 'Thiếu mã tài khoản.' }, { status: 400 });
    const targetRes = await sbFetch<{ user_id: string; employee_id: string; email: string }[]>(
      `app_users?select=user_id,employee_id,email&user_id=eq.${encodeURIComponent(userId)}&limit=1`,
    );
    const target = targetRes.data[0];
    if (!target) return NextResponse.json({ error: 'Không tìm thấy tài khoản.' }, { status: 404 });

    if (target.employee_id) {
      const dupCheck = await sbFetch<{ user_id: string; email: string; status: string }[]>(
        `app_users?select=user_id,email,status&employee_id=eq.${encodeURIComponent(target.employee_id)}`,
      );
      const conflictUser = dupCheck.data.find((u) => u.user_id !== userId && u.status !== 'archived');
      if (conflictUser) {
        return NextResponse.json(
          { error: `Không thể khôi phục: Mã NV ${target.employee_id} đang được gắn cho tài khoản ${conflictUser.email}.` },
          { status: 409 },
        );
      }
    }

    await sbFetch(`app_users?user_id=eq.${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'active' }),
    });
    await sbAudit(actor.name, 'RESTORE_APP_USER', 'APP_USER', userId, `Khôi phục tài khoản ${target.email} từ Khu vực Lưu trữ`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'DELETE_APP_USER') {
    const userId = String(body.userId || '').trim();
    if (!userId) return NextResponse.json({ error: 'Thiếu mã tài khoản.' }, { status: 400 });
    if (userId === 'USR-01') {
      return NextResponse.json({ error: 'Không thể xóa tài khoản quản trị gốc (USR-01).' }, { status: 400 });
    }
    const checkRes = await sbFetch<{ user_id: string; status: string; email: string }[]>(
      `app_users?select=user_id,status,email&user_id=eq.${encodeURIComponent(userId)}&limit=1`,
    );
    const target = checkRes.data[0];
    if (!target) return NextResponse.json({ error: 'Không tìm thấy tài khoản.' }, { status: 404 });
    if (target.status !== 'archived') {
      return NextResponse.json(
        { error: 'Chỉ được phép xóa vĩnh viễn tài khoản đã được chuyển vào Khu vực Lưu trữ.' },
        { status: 400 },
      );
    }
    await sbFetch(`app_users?user_id=eq.${encodeURIComponent(userId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'DELETE_APP_USER', 'APP_USER', userId, `Xóa vĩnh viễn tài khoản lưu trữ ${target.email} (${userId})`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'SYNC_USER_POSITIONS') {
    const [usersRes, empsRes] = await Promise.all([
      sbFetch<{ user_id: string; employee_id: string; position_id: string }[]>('app_users?select=user_id,employee_id,position_id'),
      sbFetch<{ emp_id: string; position_id: string }[]>('hr_employees?select=emp_id,position_id'),
    ]);
    const empPosMap = new Map(empsRes.data.map((e) => [e.emp_id, e.position_id]));
    let syncedCount = 0;
    for (const u of usersRes.data) {
      const empPos = empPosMap.get(u.employee_id);
      if (empPos && empPos !== u.position_id) {
        await sbFetch(`app_users?user_id=eq.${encodeURIComponent(u.user_id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ position_id: empPos }),
        });
        syncedCount++;
      }
    }
    await sbAudit(actor.name, 'SYNC_USER_POSITIONS', 'APP_USER', 'ALL', `Đồng bộ vị trí cho ${syncedCount} tài khoản từ Hồ sơ NV`);
    return NextResponse.json({ ok: true, syncedCount });
  }

  if (action === 'TOGGLE_USER_STATUS') {
    const userId = String(body.userId || '');
    const status = String(body.status || 'active');
    await sbFetch(`app_users?user_id=eq.${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await sbAudit(actor.name, 'TOGGLE_USER_STATUS', 'APP_USER', userId, `Chuyển ${userId} -> ${status}`);
    return NextResponse.json({ ok: true });
  }

  if (action === 'SCAN_MODULES_AUTO') {
    const modPayload = AUTO_SCAN_REGISTRY.map((m) => ({
      module_key: m.module_key,
      module_name: m.module_name,
      sort_order: m.sort_order,
      is_active: true,
    }));
    const featPayload = AUTO_SCAN_REGISTRY.flatMap((m) =>
      m.features.map((f) => ({
        feature_key: f.feature_key,
        module_key: m.module_key,
        feature_name: f.feature_name,
        sort_order: f.sort_order,
      })),
    );
    await sbFetch('app_modules?on_conflict=module_key', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify(modPayload),
    });
    await sbFetch('app_features?on_conflict=feature_key', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify(featPayload),
    });
    await sbAudit(actor.name, 'SCAN_MODULES_AUTO', 'APP_MODULES', 'AUTO', `Quét tự động ${modPayload.length} phân hệ, ${featPayload.length} tính năng`);
    return NextResponse.json({ ok: true, modulesCount: modPayload.length, featuresCount: featPayload.length });
  }

  if (action === 'ADD_FEATURE_SUB') {
    const moduleKey = String(body.moduleKey || '01');
    const featureKey = String(body.featureKey || `${moduleKey}_sub_${Date.now().toString().slice(-3)}`);
    const featureName = String(body.featureName || 'Tính năng mới');
    await sbFetch('app_features?on_conflict=feature_key', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({
        feature_key: featureKey,
        module_key: moduleKey,
        feature_name: featureName,
        sort_order: Number(body.sortOrder ?? 99),
      }),
    });
    await sbAudit(actor.name, 'ADD_FEATURE_SUB', 'APP_FEATURES', featureKey, `Thêm mục con ${featureName}`);
    return NextResponse.json({ ok: true, featureKey }, { status: 201 });
  }

  if (action === 'UPSERT_POSITION_PERMISSIONS') {
    const items = Array.isArray(body.items) ? (body.items as Record<string, unknown>[]) : [];
    if (items.length === 0) return NextResponse.json({ ok: true });
    const payload = items.map((it) => ({
      perm_id: `P-${String(it.positionId)}-${String(it.featureKey)}`,
      position_id: String(it.positionId),
      feature_key: String(it.featureKey),
      can_view: Boolean(it.canView),
      can_create: Boolean(it.canCreate),
      can_edit: Boolean(it.canEdit),
      can_delete: Boolean(it.canDelete),
      can_approve: Boolean(it.canApprove),
      can_export: Boolean(it.canExport),
      default_scope: String(it.defaultScope || 'Phòng / Xưởng'),
    }));
    await sbFetch('position_feature_permissions?on_conflict=position_id,feature_key', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify(payload),
    });
    await sbAudit(actor.name, 'UPSERT_POSITION_PERMISSIONS', 'RBAC_PERM', String(items[0]?.positionId ?? ''), `Cập nhật ${payload.length} quyền tính năng`);
    return NextResponse.json({ ok: true, count: payload.length });
  }

  if (action === 'CREATE_CROSS_RULE') {
    const employeeId = String(body.employeeId || '').trim();
    const targetKey = String(body.targetKey || '').trim();
    const targetDepartments = Array.isArray(body.targetDepartments) ? body.targetDepartments.filter(Boolean) : [];
    const permissions = Array.isArray(body.permissions) ? body.permissions.filter(Boolean) : [];
    if (!employeeId) return NextResponse.json({ error: 'Vui lòng chọn nhân viên.' }, { status: 400 });
    if (!targetKey) return NextResponse.json({ error: 'Vui lòng chọn tính năng áp dụng.' }, { status: 400 });
    if (targetDepartments.length === 0) {
      return NextResponse.json({ error: 'Vui lòng chọn ít nhất 1 phòng ban / xưởng cấp chéo.' }, { status: 400 });
    }
    if (permissions.length === 0) {
      return NextResponse.json({ error: 'Vui lòng chọn ít nhất 1 quyền hạn.' }, { status: 400 });
    }

    const ruleId = `CDR-${Date.now().toString().slice(-4)}`;
    await sbFetch('cross_department_rules', {
      method: 'POST',
      body: JSON.stringify({
        rule_id: ruleId,
        employee_id: employeeId,
        target_key: targetKey,
        target_departments: targetDepartments,
        permissions,
        note: String(body.note || ''),
      }),
    });
    await sbAudit(actor.name, 'CREATE_CROSS_RULE', 'RBAC_CROSS', ruleId, `Tạo quyền liên phòng ban ${ruleId} (${employeeId})`);
    return NextResponse.json({ ok: true, ruleId }, { status: 201 });
  }

  if (action === 'DELETE_CROSS_RULE') {
    const ruleId = String(body.ruleId || '');
    await sbFetch(`cross_department_rules?rule_id=eq.${encodeURIComponent(ruleId)}`, { method: 'DELETE' });
    await sbAudit(actor.name, 'DELETE_CROSS_RULE', 'RBAC_CROSS', ruleId, `Xóa quyền liên phòng ban ${ruleId}`);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Hành động không hợp lệ.' }, { status: 400 });
}

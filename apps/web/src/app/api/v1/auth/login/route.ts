import { NextRequest, NextResponse } from 'next/server';
import type { RoleCode } from '@erp/shared';
import { getDb, writeAuditLog } from '@/lib/db';
import { isSupabaseEnabled, sbAudit, sbFetch } from '@/lib/supabase';
import { SESSION_COOKIE_NAME, signSessionToken, verifyPassword } from '@/lib/auth';

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  path: '/',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60,
};

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Dữ liệu yêu cầu không hợp lệ.' }, { status: 400 });
  }

  const identifier = String(body.email ?? '').trim();
  const email = identifier.toLowerCase();
  const password = String(body.password ?? '');

  if (!identifier) {
    return NextResponse.json({ error: 'Vui lòng nhập email hoặc mã số nhân viên.' }, { status: 400 });
  }
  if (!password) {
    return NextResponse.json({ error: 'Vui lòng nhập mật khẩu.' }, { status: 400 });
  }

  const now = new Date().toISOString();

  if (isSupabaseEnabled()) {
    type AppUserRow = {
      user_id: string;
      email: string;
      password: string;
      employee_id: string;
      position_id: string;
      data_scope: string;
      status: string;
    };

    // 1. Check app_users (Quản lý Tài khoản & Phân quyền) by email OR employee_id (Mã số nhân viên)
    let appUserRes = await sbFetch<AppUserRow[]>(
      `app_users?select=user_id,email,password,employee_id,position_id,data_scope,status&email=eq.${encodeURIComponent(email)}&limit=1`,
    );
    if (appUserRes.data.length === 0) {
      appUserRes = await sbFetch<AppUserRow[]>(
        `app_users?select=user_id,email,password,employee_id,position_id,data_scope,status&employee_id=ilike.${encodeURIComponent(identifier)}&limit=1`,
      );
    }

    if (appUserRes.data.length > 0) {
      const au = appUserRes.data[0];
      if (au.status === 'archived') {
        return NextResponse.json(
          { error: 'Tài khoản này đã được chuyển vào Khu vực Lưu trữ và không còn hiệu lực đăng nhập.' },
          { status: 403 },
        );
      }
      if (au.status === 'locked') {
        return NextResponse.json({ error: 'Tài khoản này đang bị tạm khóa.' }, { status: 403 });
      }
      if (!verifyPassword(password, au.password)) {
        return NextResponse.json({ error: 'Email hoặc mật khẩu không chính xác.' }, { status: 401 });
      }

      const [empRes, deptRes, posRes] = await Promise.all([
        au.employee_id
          ? sbFetch<{ emp_id: string; full_name: string; dept_id: string; position_id: string; status: string }[]>(
              `hr_employees?select=emp_id,full_name,dept_id,position_id,status&emp_id=eq.${encodeURIComponent(au.employee_id)}&limit=1`,
            )
          : Promise.resolve({
              data: [] as { emp_id: string; full_name: string; dept_id: string; position_id: string; status: string }[],
            }),
        sbFetch<{ dept_id: string; dept_name: string }[]>('sys_departments?select=dept_id,dept_name'),
        sbFetch<{ position_id: string; position_name: string; code: string }[]>(
          'sys_positions?select=position_id,position_name,code',
        ),
      ]);

      const emp = empRes.data[0];
      if (emp && (emp.status === 'TERMINATED' || emp.status === 'RESIGNED')) {
        return NextResponse.json(
          { error: `Nhân viên ${emp.emp_id} đã nghỉ việc, tài khoản không thể đăng nhập.` },
          { status: 403 },
        );
      }

      const effectivePosId = au.position_id || emp?.position_id || '';
      const posObj = posRes.data.find((p) => p.position_id === effectivePosId);
      const posCode = (posObj?.code ?? effectivePosId).toUpperCase();
      const posName = (posObj?.position_name ?? '').toUpperCase();

      const deptId = emp?.dept_id ?? 'DEPT_BGD';
      const deptName = deptRes.data.find((d) => d.dept_id === deptId)?.dept_name ?? 'Ban Giám đốc';
      const fullName = emp?.full_name ?? au.email;

      const posRoleMap: Record<string, RoleCode> = {
        POS_GD: 'DIRECTOR',
        CEO: 'DIRECTOR',
        POS_SX_DIR: 'MANAGER',
        'SX-DIR': 'MANAGER',
        POS_SX_QD: 'MANAGER',
        'SX-QD': 'MANAGER',
        POS_KTS: 'SALES',
        'TK-3D': 'SALES',
        POS_TK_SHOP: 'SALES',
        'TC-CHT': 'MANAGER',
        POS_KT: 'ACCOUNTANT',
        'KT-HR': 'ACCOUNTANT',
      };

      let roleCode: RoleCode = 'STAFF';
      if (au.data_scope === 'all' || posCode === 'CEO' || posCode === 'ADMIN') {
        roleCode = 'ADMIN';
      } else if (posRoleMap[effectivePosId]) {
        roleCode = posRoleMap[effectivePosId];
      } else if (posRoleMap[posCode]) {
        roleCode = posRoleMap[posCode];
      } else if (posName.includes('GIÁM ĐỐC') || posName.includes('TRƯỞNG PHÒNG') || posName.includes('QUẢN ĐỐC')) {
        roleCode = 'MANAGER';
      } else if (posName.includes('KẾ TOÁN')) {
        roleCode = 'ACCOUNTANT';
      }

      await sbFetch(`app_users?user_id=eq.${encodeURIComponent(au.user_id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ last_login_at: now }),
      });
      await sbAudit(fullName, 'USER_LOGIN', 'AUTH', au.user_id, `Đăng nhập ERP-ST (${au.employee_id || au.email} • ${effectivePosId})`);

      const token = signSessionToken({ userId: au.user_id, name: fullName, role: roleCode });
      const response = NextResponse.json({
        user: {
          id: au.user_id,
          email: au.email,
          fullName,
          roleCode,
          departmentId: deptId,
          departmentName: deptName,
          employeeId: au.employee_id,
          positionId: effectivePosId,
          dataScope: au.data_scope,
        },
        token,
      });
      response.cookies.set(SESSION_COOKIE_NAME, token, COOKIE_OPTIONS);
      return response;
    }

    // 2. Fallback to legacy users table
    const res = await sbFetch<{
      id: string;
      email: string;
      full_name: string;
      role_code: string;
      department_id: string;
      is_active: boolean;
      password_hash?: string | null;
      password?: string | null;
      departments: { name: string } | null;
    }[]>(`users?select=*,departments(name)&email=eq.${encodeURIComponent(email)}&limit=1`);

    if (res.data.length === 0) {
      return NextResponse.json({ error: 'Email hoặc mật khẩu không chính xác.' }, { status: 401 });
    }

    const u = res.data[0];
    if (!u.is_active) {
      return NextResponse.json({ error: 'Tài khoản này đang bị tạm khóa.' }, { status: 403 });
    }
    const storedSecret = u.password_hash ?? u.password ?? null;
    if (!verifyPassword(password, storedSecret)) {
      return NextResponse.json({ error: 'Email hoặc mật khẩu không chính xác.' }, { status: 401 });
    }

    await sbFetch(`users?id=eq.${encodeURIComponent(u.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ last_login_at: now }),
    });
    await sbAudit(u.full_name, 'USER_LOGIN', 'AUTH', u.id, `Đăng nhập hệ thống (${u.role_code})`);

    const roleCode = (u.role_code || 'STAFF') as RoleCode;
    const token = signSessionToken({ userId: u.id, name: u.full_name, role: roleCode });
    const response = NextResponse.json({
      user: {
        id: u.id,
        email: u.email,
        fullName: u.full_name,
        roleCode,
        departmentId: u.department_id,
        departmentName: u.departments?.name ?? '',
      },
      token,
    });
    response.cookies.set(SESSION_COOKIE_NAME, token, COOKIE_OPTIONS);
    return response;
  }

  const db = getDb();
  const u = db
    .prepare(
      `SELECT u.id, u.email, u.full_name as fullName, u.role_code as roleCode,
              u.department_id as departmentId, d.name as departmentName,
              u.is_active as isActive, u.password_hash as passwordHash
       FROM users u
       JOIN departments d ON d.id = u.department_id
       WHERE lower(u.email) = ?`,
    )
    .get(email) as
    | {
        id: string;
        email: string;
        fullName: string;
        roleCode: string;
        departmentId: string;
        departmentName: string;
        isActive: number;
        passwordHash: string | null;
      }
    | undefined;

  if (!u || !verifyPassword(password, u.passwordHash)) {
    return NextResponse.json({ error: 'Email hoặc mật khẩu không chính xác.' }, { status: 401 });
  }
  if (!u.isActive) {
    return NextResponse.json({ error: 'Tài khoản này đang bị tạm khóa.' }, { status: 403 });
  }

  db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now, u.id);
  writeAuditLog(u.fullName, 'USER_LOGIN', 'AUTH', u.id, `Đăng nhập hệ thống (${u.roleCode})`);

  const roleCode = (u.roleCode || 'STAFF') as RoleCode;
  const token = signSessionToken({ userId: u.id, name: u.fullName, role: roleCode });
  const response = NextResponse.json({
    user: {
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      roleCode,
      departmentId: u.departmentId,
      departmentName: u.departmentName,
    },
    token,
  });
  response.cookies.set(SESSION_COOKIE_NAME, token, COOKIE_OPTIONS);
  return response;
}

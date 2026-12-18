import { NextRequest, NextResponse } from 'next/server';
import { getDb, writeAuditLog } from '@/lib/db';
import { isSupabaseEnabled, sbAudit, sbFetch } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const email = String(body.email ?? '').trim().toLowerCase();

  if (!email) {
    return NextResponse.json({ error: 'Vui lòng nhập email tài khoản.' }, { status: 400 });
  }

  const now = new Date().toISOString();

  const password = String(body.password ?? '');

  if (isSupabaseEnabled()) {
    // 1. Check app_users (Quản lý Tài khoản & Phân quyền)
    const appUserRes = await sbFetch<{
      user_id: string;
      email: string;
      password: string;
      employee_id: string;
      position_id: string;
      data_scope: string;
      status: string;
    }[]>(`app_users?select=*&email=eq.${encodeURIComponent(email)}&limit=1`);

    if (appUserRes.data.length > 0) {
      const au = appUserRes.data[0];
      if (au.status === 'locked') {
        return NextResponse.json({ error: 'Tài khoản này đang bị tạm khóa.' }, { status: 403 });
      }
      if (au.password && password !== au.password) {
        return NextResponse.json({ error: 'Mật khẩu không chính xác.' }, { status: 401 });
      }

      const [empRes, deptRes] = await Promise.all([
        au.employee_id
          ? sbFetch<{ emp_id: string; full_name: string; dept_id: string }[]>(
              `hr_employees?select=emp_id,full_name,dept_id&emp_id=eq.${encodeURIComponent(au.employee_id)}&limit=1`,
            )
          : Promise.resolve({ data: [] as { emp_id: string; full_name: string; dept_id: string }[] }),
        sbFetch<{ dept_id: string; dept_name: string }[]>('sys_departments?select=dept_id,dept_name'),
      ]);

      const emp = empRes.data[0];
      const deptId = emp?.dept_id ?? 'DEPT_BGD';
      const deptName = deptRes.data.find((d) => d.dept_id === deptId)?.dept_name ?? 'Ban Giám đốc';
      const fullName = emp?.full_name ?? au.email;

      const posRoleMap: Record<string, string> = {
        POS_GD: 'DIRECTOR',
        POS_SX_DIR: 'MANAGER',
        POS_SX_QD: 'MANAGER',
        POS_KTS: 'SALES',
        POS_TK_SHOP: 'SALES',
        POS_KT: 'ACCOUNTANT',
      };
      const roleCode = au.data_scope === 'all' ? 'ADMIN' : (posRoleMap[au.position_id] ?? 'ADMIN');

      await sbFetch(`app_users?user_id=eq.${encodeURIComponent(au.user_id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ last_login_at: now }),
      });
      await sbAudit(fullName, 'USER_LOGIN', 'AUTH', au.user_id, `Đăng nhập ERP-ST (${au.position_id})`);

      return NextResponse.json({
        user: {
          id: au.user_id,
          email: au.email,
          fullName,
          roleCode,
          departmentId: deptId,
          departmentName: deptName,
          employeeId: au.employee_id,
          positionId: au.position_id,
          dataScope: au.data_scope,
        },
      });
    }

    // 2. Fallback to legacy users table
    const res = await sbFetch<{
      id: string;
      email: string;
      full_name: string;
      role_code: string;
      department_id: string;
      is_active: boolean;
      departments: { name: string } | null;
    }[]>(`users?select=*,departments(name)&email=eq.${encodeURIComponent(email)}&limit=1`);

    if (res.data.length === 0) {
      return NextResponse.json({ error: 'Không tìm thấy tài khoản với email này.' }, { status: 401 });
    }

    const u = res.data[0];
    if (!u.is_active) {
      return NextResponse.json({ error: 'Tài khoản này đang bị tạm khóa.' }, { status: 403 });
    }

    await sbFetch(`users?id=eq.${encodeURIComponent(u.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ last_login_at: now }),
    });
    await sbAudit(u.full_name, 'USER_LOGIN', 'AUTH', u.id, `Đăng nhập hệ thống (${u.role_code})`);

    return NextResponse.json({
      user: {
        id: u.id,
        email: u.email,
        fullName: u.full_name,
        roleCode: u.role_code,
        departmentId: u.department_id,
        departmentName: u.departments?.name ?? '',
      },
    });
  }

  const db = getDb();
  const u = db
    .prepare(
      `SELECT u.id, u.email, u.full_name as fullName, u.role_code as roleCode,
              u.department_id as departmentId, d.name as departmentName,
              u.is_active as isActive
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
      }
    | undefined;

  if (!u) {
    return NextResponse.json({ error: 'Không tìm thấy tài khoản với email này.' }, { status: 401 });
  }
  if (!u.isActive) {
    return NextResponse.json({ error: 'Tài khoản này đang bị tạm khóa.' }, { status: 403 });
  }

  db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now, u.id);
  writeAuditLog(u.fullName, 'USER_LOGIN', 'AUTH', u.id, `Đăng nhập hệ thống (${u.roleCode})`);

  return NextResponse.json({
    user: {
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      roleCode: u.roleCode,
      departmentId: u.departmentId,
      departmentName: u.departmentName,
    },
  });
}

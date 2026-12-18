import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getDb, writeAuditLog } from '@/lib/db';
import { assertPermission, getActorFromRequest } from '@/lib/auth';
import { isSupabaseEnabled, sbAudit, sbFetch } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get('page') ?? 1));
  const pageSize = Math.min(50, Math.max(5, Number(searchParams.get('pageSize') ?? 12)));
  const search = (searchParams.get('search') ?? '').trim();
  const role = (searchParams.get('role') ?? '').trim();
  const departmentId = (searchParams.get('departmentId') ?? '').trim();
  const offset = (page - 1) * pageSize;

  if (isSupabaseEnabled()) {
    const filters: string[] = [];
    if (search) {
      const s = encodeURIComponent(`*${search}*`);
      filters.push(`or=(full_name.ilike.${s},email.ilike.${s},phone.ilike.${s})`);
    }
    if (role) filters.push(`role_code=eq.${encodeURIComponent(role)}`);
    if (departmentId) filters.push(`department_id=eq.${encodeURIComponent(departmentId)}`);

    const query = `users?select=*,departments(name)&order=created_at.desc${
      filters.length ? `&${filters.join('&')}` : ''
    }`;

    const res = await sbFetch<{
      id: string;
      email: string;
      full_name: string;
      role_code: string;
      department_id: string;
      phone: string;
      is_active: boolean;
      last_login_at: string | null;
      created_at: string;
      departments: { name: string } | null;
    }[]>(query, {
      headers: {
        Prefer: 'count=exact',
        Range: `${offset}-${offset + pageSize - 1}`,
      },
    });

    const total = res.count ?? res.data.length;
    return NextResponse.json({
      items: res.data.map((r) => ({
        id: r.id,
        email: r.email,
        fullName: r.full_name,
        roleCode: r.role_code,
        departmentId: r.department_id,
        departmentName: r.departments?.name ?? '',
        phone: r.phone,
        isActive: r.is_active,
        lastLoginAt: r.last_login_at,
        createdAt: r.created_at,
      })),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  }

  const db = getDb();
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (search) {
    conditions.push('(u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  if (role) {
    conditions.push('u.role_code = ?');
    params.push(role);
  }
  if (departmentId) {
    conditions.push('u.department_id = ?');
    params.push(departmentId);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const totalRow = db
    .prepare(`SELECT COUNT(*) as total FROM users u ${whereClause}`)
    .get(...params) as { total: number };

  const items = db
    .prepare(
      `SELECT u.id, u.email, u.full_name as fullName, u.role_code as roleCode,
              u.department_id as departmentId, d.name as departmentName,
              u.phone, u.is_active as isActiveRaw, u.last_login_at as lastLoginAt,
              u.created_at as createdAt
       FROM users u
       JOIN departments d ON d.id = u.department_id
       ${whereClause}
       ORDER BY u.created_at DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...params, pageSize, offset)
    .map((r) => ({
      ...r,
      isActive: Boolean(r.isActiveRaw),
    }));

  return NextResponse.json({
    items,
    total: totalRow.total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(totalRow.total / pageSize)),
  });
}

export async function POST(req: NextRequest) {
  const actor = getActorFromRequest(req);
  const denied = assertPermission(actor, 'users:manage');
  if (denied) {
    return NextResponse.json({ error: denied }, { status: 403 });
  }

  const body = await req.json();
  const email = String(body.email ?? '').trim().toLowerCase();
  const fullName = String(body.fullName ?? '').trim();
  const roleCode = String(body.roleCode ?? 'STAFF').trim();
  const departmentId = String(body.departmentId ?? '').trim();
  const phone = String(body.phone ?? '').trim();

  if (!email || !fullName || !departmentId) {
    return NextResponse.json({ error: 'Vui lòng nhập đầy đủ họ tên, email và phòng ban.' }, { status: 400 });
  }

  const id = randomUUID();
  const empId = randomUUID();
  const now = new Date().toISOString();

  if (isSupabaseEnabled()) {
    const existing = await sbFetch<unknown[]>(`users?select=id&email=eq.${encodeURIComponent(email)}`);
    if (existing.data.length > 0) {
      return NextResponse.json({ error: 'Email này đã tồn tại trong hệ thống.' }, { status: 409 });
    }

    await sbFetch('users', {
      method: 'POST',
      body: JSON.stringify({
        id,
        email,
        full_name: fullName,
        role_code: roleCode,
        department_id: departmentId,
        phone: phone || '0900000000',
        is_active: true,
        created_at: now,
      }),
    });

    await sbFetch('employees', {
      method: 'POST',
      body: JSON.stringify({
        id: empId,
        user_id: id,
        employee_code: `NV-${Math.floor(1000 + Math.random() * 8999)}`,
        position: 'Nhân viên mới',
        join_date: now.slice(0, 10),
        status: 'WORKING',
      }),
    });

    await sbAudit(actor.name, 'USER_CREATE', 'USER', id, `Tạo tài khoản ${fullName} (${email}) - Vai trò ${roleCode}`);
    return NextResponse.json({ id, email, fullName, roleCode, departmentId, phone, isActive: true, lastLoginAt: null, createdAt: now }, { status: 201 });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return NextResponse.json({ error: 'Email này đã tồn tại trong hệ thống.' }, { status: 409 });
  }

  db.prepare(
    `INSERT INTO users (id, email, full_name, role_code, department_id, phone, is_active, last_login_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, NULL, ?)`,
  ).run(id, email, fullName, roleCode, departmentId, phone || '0900000000', now);

  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM employees').get() as { cnt: number };
  db.prepare(
    `INSERT INTO employees (id, user_id, employee_code, position, join_date, status)
     VALUES (?, ?, ?, ?, ?, 'WORKING')`,
  ).run(empId, id, `NV-${String(countRow.cnt + 1).padStart(4, '0')}`, 'Nhân viên mới', now.slice(0, 10));

  writeAuditLog(actor.name, 'USER_CREATE', 'USER', id, `Tạo tài khoản ${fullName} (${email}) - Vai trò ${roleCode}`);

  return NextResponse.json({ id, email, fullName, roleCode, departmentId, phone, isActive: true, lastLoginAt: null, createdAt: now }, { status: 201 });
}

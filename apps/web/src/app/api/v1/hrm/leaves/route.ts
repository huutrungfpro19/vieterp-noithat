import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getDb, writeAuditLog } from '@/lib/db';
import { requireActor } from '@/lib/auth';
import { isSupabaseEnabled, sbAudit, sbFetch } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;

  if (isSupabaseEnabled()) {
    const res = await sbFetch<{
      id: string;
      employee_id: string;
      leave_type: string;
      start_date: string;
      end_date: string;
      reason: string;
      status: string;
      created_at: string;
      employees: {
        users: {
          full_name: string;
          departments: { name: string } | null;
        } | null;
      } | null;
    }[]>('leave_requests?select=*,employees(users(full_name,departments(name)))&order=created_at.desc');

    return NextResponse.json({
      items: res.data.map((l) => ({
        id: l.id,
        employeeId: l.employee_id,
        employeeName: l.employees?.users?.full_name ?? 'Nhân sự',
        departmentName: l.employees?.users?.departments?.name ?? '',
        leaveType: l.leave_type,
        startDate: l.start_date,
        endDate: l.end_date,
        reason: l.reason,
        status: l.status,
        createdAt: l.created_at,
      })),
    });
  }

  const db = getDb();
  const items = db
    .prepare(
      `SELECT l.id, l.employee_id as employeeId, u.full_name as employeeName,
              d.name as departmentName, l.leave_type as leaveType,
              l.start_date as startDate, l.end_date as endDate,
              l.reason, l.status, l.created_at as createdAt
       FROM leave_requests l
       JOIN employees e ON e.id = l.employee_id
       JOIN users u ON u.id = e.user_id
       JOIN departments d ON d.id = u.department_id
       ORDER BY l.created_at DESC`,
    )
    .all();

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;
  const { actor } = auth;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Dữ liệu yêu cầu không hợp lệ.' }, { status: 400 });
  }

  const requestedEmployeeId = String(body.employeeId ?? '').trim();
  const leaveType = String(body.leaveType ?? 'ANNUAL');
  const startDate = String(body.startDate ?? '').trim();
  const endDate = String(body.endDate ?? '').trim();
  const reason = String(body.reason ?? '').trim();

  if (!startDate || !endDate || !reason) {
    return NextResponse.json({ error: 'Vui lòng nhập đầy đủ ngày nghỉ và lý do.' }, { status: 400 });
  }
  if (startDate > endDate) {
    return NextResponse.json(
      { error: 'Ngày bắt đầu nghỉ không được lớn hơn ngày kết thúc.' },
      { status: 400 },
    );
  }

  const id = randomUUID();
  const now = new Date().toISOString();

  if (isSupabaseEnabled()) {
    let targetEmployeeId = requestedEmployeeId;
    if (targetEmployeeId) {
      const empCheck = await sbFetch<{ id: string }[]>(
        `employees?select=id&id=eq.${encodeURIComponent(targetEmployeeId)}&limit=1`,
      );
      if (empCheck.data.length === 0) {
        return NextResponse.json({ error: 'Không tìm thấy hồ sơ nhân viên.' }, { status: 404 });
      }
    } else if (actor.userId) {
      const empRes = await sbFetch<{ id: string }[]>(
        `employees?select=id&user_id=eq.${encodeURIComponent(actor.userId)}&limit=1`,
      );
      if (empRes.data.length === 0) {
        return NextResponse.json({ error: 'Thiếu thông tin employeeId.' }, { status: 400 });
      }
      targetEmployeeId = empRes.data[0].id;
    } else {
      return NextResponse.json({ error: 'Thiếu thông tin employeeId.' }, { status: 400 });
    }

    await sbFetch('leave_requests', {
      method: 'POST',
      body: JSON.stringify({
        id,
        employee_id: targetEmployeeId,
        leave_type: leaveType,
        start_date: startDate,
        end_date: endDate,
        reason,
        status: 'PENDING',
        created_at: now,
      }),
    });
    await sbAudit(actor.name, 'LEAVE_CREATE', 'HRM_LEAVE', id, `Gửi đơn nghỉ phép (${leaveType}): ${startDate} -> ${endDate}`);
    return NextResponse.json({ id, status: 'PENDING' }, { status: 201 });
  }

  const db = getDb();
  let emp: { id: string } | undefined;
  if (requestedEmployeeId) {
    emp = db.prepare('SELECT id FROM employees WHERE id = ?').get(requestedEmployeeId) as
      | { id: string }
      | undefined;
    if (!emp) {
      return NextResponse.json({ error: 'Không tìm thấy hồ sơ nhân viên.' }, { status: 404 });
    }
  } else if (actor.userId) {
    emp = db.prepare('SELECT id FROM employees WHERE user_id = ?').get(actor.userId) as
      | { id: string }
      | undefined;
  }

  if (!emp) {
    return NextResponse.json({ error: 'Thiếu thông tin employeeId.' }, { status: 400 });
  }

  db.prepare(
    `INSERT INTO leave_requests (id, employee_id, leave_type, start_date, end_date, reason, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
  ).run(id, emp.id, leaveType, startDate, endDate, reason, now);

  writeAuditLog(actor.name, 'LEAVE_CREATE', 'HRM_LEAVE', id, `Gửi đơn nghỉ phép (${leaveType}): ${startDate} -> ${endDate}`);
  return NextResponse.json({ id, status: 'PENDING' }, { status: 201 });
}

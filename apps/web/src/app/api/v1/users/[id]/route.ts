import { NextRequest, NextResponse } from 'next/server';
import { getDb, writeAuditLog } from '@/lib/db';
import { assertPermission, getActorFromRequest } from '@/lib/auth';
import { isSupabaseEnabled, sbAudit, sbFetch } from '@/lib/supabase';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const actor = getActorFromRequest(req);
  const denied = assertPermission(actor, 'users:manage');
  if (denied) {
    return NextResponse.json({ error: denied }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const isActive = Boolean(body.isActive);

  if (isSupabaseEnabled()) {
    const found = await sbFetch<{ id: string; full_name: string }[]>(
      `users?select=id,full_name&id=eq.${encodeURIComponent(id)}`,
    );
    if (found.data.length === 0) {
      return NextResponse.json({ error: 'Không tìm thấy tài khoản.' }, { status: 404 });
    }
    await sbFetch(`users?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: isActive }),
    });
    await sbAudit(
      actor.name,
      isActive ? 'USER_ACTIVATE' : 'USER_DEACTIVATE',
      'USER',
      id,
      `${isActive ? 'Kích hoạt' : 'Khóa'} tài khoản ${found.data[0].full_name}`,
    );
    return NextResponse.json({ id, isActive });
  }

  const db = getDb();
  const user = db.prepare('SELECT id, full_name as fullName FROM users WHERE id = ?').get(id) as
    | { id: string; fullName: string }
    | undefined;

  if (!user) {
    return NextResponse.json({ error: 'Không tìm thấy tài khoản.' }, { status: 404 });
  }

  db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(isActive ? 1 : 0, id);
  writeAuditLog(
    actor.name,
    isActive ? 'USER_ACTIVATE' : 'USER_DEACTIVATE',
    'USER',
    id,
    `${isActive ? 'Kích hoạt' : 'Khóa'} tài khoản ${user.fullName}`,
  );

  return NextResponse.json({ id, isActive });
}

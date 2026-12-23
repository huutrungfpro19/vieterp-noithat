import { NextRequest, NextResponse } from 'next/server';
import { getDb, writeAuditLog } from '@/lib/db';
import { requireActor } from '@/lib/auth';
import { isSupabaseEnabled, sbAudit, sbFetch } from '@/lib/supabase';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = requireActor(req, 'hrm:approve');
  if (auth.errorResponse) return auth.errorResponse;
  const { actor } = auth;

  const { id } = await context.params;
  const body = await req.json();
  const status = body.status === 'APPROVED' ? 'APPROVED' : 'REJECTED';

  if (isSupabaseEnabled()) {
    await sbFetch(`leave_requests?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await sbAudit(actor.name, `LEAVE_${status}`, 'HRM_LEAVE', id, `${status === 'APPROVED' ? 'Duyệt' : 'Từ chối'} đơn nghỉ phép`);
    return NextResponse.json({ id, status });
  }

  const db = getDb();
  db.prepare('UPDATE leave_requests SET status = ? WHERE id = ?').run(status, id);
  writeAuditLog(actor.name, `LEAVE_${status}`, 'HRM_LEAVE', id, `${status === 'APPROVED' ? 'Duyệt' : 'Từ chối'} đơn nghỉ phép`);

  return NextResponse.json({ id, status });
}

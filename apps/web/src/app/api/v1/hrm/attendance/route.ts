import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getDb, writeAuditLog } from '@/lib/db';
import { requireActor } from '@/lib/auth';
import { isSupabaseEnabled, sbAudit, sbFetch } from '@/lib/supabase';

function todayDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export async function GET(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const userId = (searchParams.get('userId') ?? '').trim();
  const workDate = todayDate();

  if (!userId) {
    return NextResponse.json({ record: null });
  }

  if (isSupabaseEnabled()) {
    const res = await sbFetch<{
      id: string;
      user_id: string;
      work_date: string;
      check_in: string | null;
      check_out: string | null;
      status: string;
    }[]>(`attendance_logs?select=*&user_id=eq.${encodeURIComponent(userId)}&work_date=eq.${workDate}&limit=1`);

    const row = res.data[0];
    return NextResponse.json({
      record: row
        ? {
            id: row.id,
            userId: row.user_id,
            workDate: row.work_date,
            checkIn: row.check_in,
            checkOut: row.check_out,
            status: row.status,
          }
        : null,
    });
  }

  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, user_id as userId, work_date as workDate, check_in as checkIn, check_out as checkOut, status
       FROM attendance_logs WHERE user_id = ? AND work_date = ?`,
    )
    .get(userId, workDate);

  return NextResponse.json({ record: row ?? null });
}

export async function POST(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;
  const { actor } = auth;

  const body = await req.json();
  const userId = String(body.userId ?? '').trim();
  const action = body.action === 'CHECK_OUT' ? 'CHECK_OUT' : 'CHECK_IN';

  if (!userId) {
    return NextResponse.json({ error: 'Thiếu thông tin userId.' }, { status: 400 });
  }

  const workDate = todayDate();
  const now = new Date().toISOString();

  if (isSupabaseEnabled()) {
    const existing = await sbFetch<{ id: string; check_in: string | null }[]>(
      `attendance_logs?select=id,check_in&user_id=eq.${encodeURIComponent(userId)}&work_date=eq.${workDate}&limit=1`,
    );

    if (action === 'CHECK_IN') {
      if (existing.data.length === 0) {
        await sbFetch('attendance_logs', {
          method: 'POST',
          body: JSON.stringify({
            id: randomUUID(),
            user_id: userId,
            work_date: workDate,
            check_in: now,
            status: 'WORKING',
          }),
        });
      }
      await sbAudit(actor.name, 'CHECK_IN', 'ATTENDANCE', workDate, `Chấm công giờ vào lúc ${now}`);
    } else {
      if (existing.data.length === 0) {
        return NextResponse.json({ error: 'Bạn chưa chấm công vào hôm nay.' }, { status: 400 });
      }
      await sbFetch(`attendance_logs?id=eq.${encodeURIComponent(existing.data[0].id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ check_out: now, status: 'COMPLETED' }),
      });
      await sbAudit(actor.name, 'CHECK_OUT', 'ATTENDANCE', workDate, `Chấm công giờ ra lúc ${now}`);
    }

    const updated = await sbFetch<{
      id: string;
      user_id: string;
      work_date: string;
      check_in: string | null;
      check_out: string | null;
      status: string;
    }[]>(`attendance_logs?select=*&user_id=eq.${encodeURIComponent(userId)}&work_date=eq.${workDate}&limit=1`);

    const r = updated.data[0];
    return NextResponse.json({
      record: r
        ? {
            id: r.id,
            userId: r.user_id,
            workDate: r.work_date,
            checkIn: r.check_in,
            checkOut: r.check_out,
            status: r.status,
          }
        : null,
    });
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT id, check_in as checkIn FROM attendance_logs WHERE user_id = ? AND work_date = ?')
    .get(userId, workDate) as { id: string; checkIn: string | null } | undefined;

  if (action === 'CHECK_IN') {
    if (!existing) {
      db.prepare(
        `INSERT INTO attendance_logs (id, user_id, work_date, check_in, status) VALUES (?, ?, ?, ?, 'WORKING')`,
      ).run(randomUUID(), userId, workDate, now);
    }
    writeAuditLog(actor.name, 'CHECK_IN', 'ATTENDANCE', workDate, `Chấm công giờ vào lúc ${now}`);
  } else {
    if (!existing) {
      return NextResponse.json({ error: 'Bạn chưa chấm công vào hôm nay.' }, { status: 400 });
    }
    db.prepare(`UPDATE attendance_logs SET check_out = ?, status = 'COMPLETED' WHERE id = ?`).run(now, existing.id);
    writeAuditLog(actor.name, 'CHECK_OUT', 'ATTENDANCE', workDate, `Chấm công giờ ra lúc ${now}`);
  }

  const updated = db
    .prepare(
      `SELECT id, user_id as userId, work_date as workDate, check_in as checkIn, check_out as checkOut, status
       FROM attendance_logs WHERE user_id = ? AND work_date = ?`,
    )
    .get(userId, workDate);

  return NextResponse.json({ record: updated ?? null });
}

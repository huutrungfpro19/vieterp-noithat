import { NextRequest, NextResponse } from 'next/server';
import { requireActor } from '@/lib/auth';
import { isSupabaseEnabled } from '@/lib/supabase';
import { syncBiotimeSheet } from '@/lib/biotimeSync';

export const dynamic = 'force-dynamic';

function hasValidCronSecret(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const authHeader = req.headers.get('authorization');
  const cronHeader = req.headers.get('x-cron-secret');
  return authHeader === `Bearer ${secret}` || cronHeader === secret;
}

async function handleSync(req: NextRequest, actorName: string) {
  if (!isSupabaseEnabled()) {
    return NextResponse.json({ ok: true, skipped: true, reason: 'Supabase not configured' });
  }
  try {
    let body: Record<string, unknown> = {};
    if (req.method === 'POST') {
      body = await req.json().catch(() => ({}));
    }
    const result = await syncBiotimeSheet({
      sheetUrl: body.sheetUrl ? String(body.sheetUrl) : undefined,
      fromDate: body.fromDate ? String(body.fromDate) : undefined,
      toDate: body.toDate ? String(body.toDate) : undefined,
      machines: Array.isArray(body.machines) ? (body.machines as string[]) : undefined,
      applyDebounce: body.applyDebounce !== false,
      applyDualKey: body.applyDualKey !== false,
      incremental: body.incremental !== false,
      actorName,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Lỗi đồng bộ Biotime Google Sheet' },
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest) {
  if (!hasValidCronSecret(req)) {
    const auth = requireActor(req);
    if (auth.errorResponse) return auth.errorResponse;
    return handleSync(req, auth.actor.name);
  }
  return handleSync(req, 'Biotime Cron/Webhook');
}

export async function POST(req: NextRequest) {
  if (!hasValidCronSecret(req)) {
    const auth = requireActor(req);
    if (auth.errorResponse) return auth.errorResponse;
    return handleSync(req, auth.actor.name);
  }
  return handleSync(req, 'Biotime Cron/Webhook');
}

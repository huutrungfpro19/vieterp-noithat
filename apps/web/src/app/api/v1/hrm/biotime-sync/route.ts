import { NextRequest, NextResponse } from 'next/server';
import { isSupabaseEnabled } from '@/lib/supabase';
import { syncBiotimeSheet } from '@/lib/biotimeSync';

export const dynamic = 'force-dynamic';

async function handleSync(req: NextRequest) {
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
      actorName: req.method === 'GET' ? 'Biotime Cron/Webhook' : 'Tự động đồng bộ Biotime',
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
  return handleSync(req);
}

export async function POST(req: NextRequest) {
  return handleSync(req);
}

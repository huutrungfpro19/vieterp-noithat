import { NextRequest, NextResponse } from 'next/server';
import type { WmsDb } from '@/features/wms/wms.types';
import { MOCK_WMS_DB } from '@/features/wms/wmsMockData';
import { requireActor } from '@/lib/auth';
import {
  loadModuleStateWithMeta,
  saveModuleStateWithMeta,
  StateConflictError,
} from '@/lib/moduleStateStore';

const MODULE_KEY = 'wms_db';
const seedWms = (): WmsDb => JSON.parse(JSON.stringify(MOCK_WMS_DB)) as WmsDb;

export async function GET(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { data, updatedAt } = await loadModuleStateWithMeta(MODULE_KEY, seedWms);
    return NextResponse.json({ data, updatedAt });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không tải được dữ liệu WMS' },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = (await req.json()) as WmsDb & { _expectedUpdatedAt?: string | null };
    if (!body || !Array.isArray(body.warehouses) || !Array.isArray(body.balances)) {
      return NextResponse.json({ error: 'Dữ liệu WMS không hợp lệ' }, { status: 400 });
    }
    const { _expectedUpdatedAt, ...payload } = body;
    const { data, updatedAt } = await saveModuleStateWithMeta(
      MODULE_KEY,
      payload as WmsDb,
      _expectedUpdatedAt ?? req.headers.get('if-match'),
    );
    return NextResponse.json({ ok: true, data, updatedAt });
  } catch (err) {
    if (err instanceof StateConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không thể lưu dữ liệu WMS' },
      { status: 500 },
    );
  }
}

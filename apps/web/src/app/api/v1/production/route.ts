import { NextRequest, NextResponse } from 'next/server';
import type { ProdDb } from '@/features/production/prod.types';
import { MOCK_PROD_DB } from '@/features/production/prodMockData';
import { requireActor } from '@/lib/auth';
import {
  loadModuleStateWithMeta,
  saveModuleStateWithMeta,
  StateConflictError,
} from '@/lib/moduleStateStore';

const MODULE_KEY = 'production_db';
const seedProd = (): ProdDb => JSON.parse(JSON.stringify(MOCK_PROD_DB)) as ProdDb;

export async function GET(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { data, updatedAt } = await loadModuleStateWithMeta(MODULE_KEY, seedProd);
    return NextResponse.json({ data, updatedAt });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không tải được dữ liệu Sản xuất' },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = (await req.json()) as ProdDb & { _expectedUpdatedAt?: string | null };
    if (!body || !Array.isArray(body.orders)) {
      return NextResponse.json({ error: 'Dữ liệu Sản xuất không hợp lệ' }, { status: 400 });
    }
    const { _expectedUpdatedAt, ...payload } = body;
    const { data, updatedAt } = await saveModuleStateWithMeta(
      MODULE_KEY,
      payload as ProdDb,
      _expectedUpdatedAt ?? req.headers.get('if-match'),
    );
    return NextResponse.json({ ok: true, data, updatedAt });
  } catch (err) {
    if (err instanceof StateConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không thể lưu dữ liệu Sản xuất' },
      { status: 500 },
    );
  }
}

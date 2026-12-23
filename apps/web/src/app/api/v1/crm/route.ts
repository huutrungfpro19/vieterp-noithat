import { NextRequest, NextResponse } from 'next/server';
import type { CrmDb } from '@/features/crm/crm.types';
import { MOCK_DB } from '@/features/crm/crmMockData';
import { requireActor } from '@/lib/auth';
import {
  loadModuleStateWithMeta,
  saveModuleStateWithMeta,
  StateConflictError,
} from '@/lib/moduleStateStore';

const MODULE_KEY = 'crm_db';
const seedCrm = (): CrmDb => JSON.parse(JSON.stringify(MOCK_DB)) as CrmDb;

export async function GET(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { data, updatedAt } = await loadModuleStateWithMeta(MODULE_KEY, seedCrm);
    return NextResponse.json({ data, updatedAt });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không tải được dữ liệu CRM' },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = (await req.json()) as CrmDb & { _expectedUpdatedAt?: string | null };
    if (!body || !Array.isArray(body.customers)) {
      return NextResponse.json({ error: 'Dữ liệu CRM không hợp lệ' }, { status: 400 });
    }
    const { _expectedUpdatedAt, ...payload } = body;
    const { data, updatedAt } = await saveModuleStateWithMeta(
      MODULE_KEY,
      payload as CrmDb,
      _expectedUpdatedAt ?? req.headers.get('if-match'),
    );
    return NextResponse.json({ ok: true, data, updatedAt });
  } catch (err) {
    if (err instanceof StateConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không thể lưu dữ liệu CRM' },
      { status: 500 },
    );
  }
}

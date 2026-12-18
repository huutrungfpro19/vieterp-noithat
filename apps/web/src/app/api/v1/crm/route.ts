import { NextRequest, NextResponse } from 'next/server';
import type { CrmDb } from '@/features/crm/crm.types';
import { MOCK_DB } from '@/features/crm/crmMockData';
import { loadModuleState, saveModuleState } from '@/lib/moduleStateStore';

const MODULE_KEY = 'crm_db';
const seedCrm = (): CrmDb => JSON.parse(JSON.stringify(MOCK_DB)) as CrmDb;

export async function GET() {
  try {
    const data = await loadModuleState(MODULE_KEY, seedCrm);
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không tải được dữ liệu CRM' },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as CrmDb;
    if (!body || !Array.isArray(body.customers)) {
      return NextResponse.json({ error: 'Dữ liệu CRM không hợp lệ' }, { status: 400 });
    }
    const data = await saveModuleState(MODULE_KEY, body);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không thể lưu dữ liệu CRM' },
      { status: 500 },
    );
  }
}

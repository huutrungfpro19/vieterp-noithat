import { NextRequest, NextResponse } from 'next/server';
import type { WmsDb } from '@/features/wms/wms.types';
import { MOCK_WMS_DB } from '@/features/wms/wmsMockData';
import { loadModuleState, saveModuleState } from '@/lib/moduleStateStore';

const MODULE_KEY = 'wms_db';
const seedWms = (): WmsDb => JSON.parse(JSON.stringify(MOCK_WMS_DB)) as WmsDb;

export async function GET() {
  try {
    const data = await loadModuleState(MODULE_KEY, seedWms);
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không tải được dữ liệu WMS' },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as WmsDb;
    if (!body || !Array.isArray(body.warehouses) || !Array.isArray(body.balances)) {
      return NextResponse.json({ error: 'Dữ liệu WMS không hợp lệ' }, { status: 400 });
    }
    const data = await saveModuleState(MODULE_KEY, body);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không thể lưu dữ liệu WMS' },
      { status: 500 },
    );
  }
}

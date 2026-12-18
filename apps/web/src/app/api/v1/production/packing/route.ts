import { NextRequest, NextResponse } from 'next/server';
import type { PackingBomDb } from '@/features/production/packing/packing.types';
import { MOCK_PACKING_BOM_DB } from '@/features/production/packing/packingMockData';
import { loadModuleState, saveModuleState } from '@/lib/moduleStateStore';

const MODULE_KEY = 'packing_bom_db';
const seedPacking = (): PackingBomDb => JSON.parse(JSON.stringify(MOCK_PACKING_BOM_DB)) as PackingBomDb;

export async function GET() {
  try {
    const data = await loadModuleState(MODULE_KEY, seedPacking);
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không tải được dữ liệu Đóng kiện 3D' },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as PackingBomDb;
    if (!body || !Array.isArray(body.projects)) {
      return NextResponse.json({ error: 'Dữ liệu Đóng kiện 3D không hợp lệ' }, { status: 400 });
    }
    const data = await saveModuleState(MODULE_KEY, body);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không thể lưu dữ liệu Đóng kiện 3D' },
      { status: 500 },
    );
  }
}

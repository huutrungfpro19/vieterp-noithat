import { NextRequest, NextResponse } from 'next/server';
import type { ProdDb } from '@/features/production/prod.types';
import { MOCK_PROD_DB } from '@/features/production/prodMockData';
import { loadModuleState, saveModuleState } from '@/lib/moduleStateStore';

const MODULE_KEY = 'production_db';
const seedProd = (): ProdDb => JSON.parse(JSON.stringify(MOCK_PROD_DB)) as ProdDb;

export async function GET() {
  try {
    const data = await loadModuleState(MODULE_KEY, seedProd);
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không tải được dữ liệu Sản xuất' },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as ProdDb;
    if (!body || !Array.isArray(body.orders)) {
      return NextResponse.json({ error: 'Dữ liệu Sản xuất không hợp lệ' }, { status: 400 });
    }
    const data = await saveModuleState(MODULE_KEY, body);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không thể lưu dữ liệu Sản xuất' },
      { status: 500 },
    );
  }
}

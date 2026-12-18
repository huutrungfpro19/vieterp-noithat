import { NextRequest, NextResponse } from 'next/server';
import type { MesState } from '@/features/production/types/production';
import { SEED_MES_STATE } from '@/features/production/data/seedProduction';
import { loadModuleState, saveModuleState } from '@/lib/moduleStateStore';

const MODULE_KEY = 'production_mes_state';
const seedMes = (): MesState => JSON.parse(JSON.stringify(SEED_MES_STATE)) as MesState;

export async function GET() {
  try {
    const data = await loadModuleState(MODULE_KEY, seedMes);
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không tải được dữ liệu Smart MES' },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as MesState;
    if (!body || !Array.isArray(body.orders) || !Array.isArray(body.stages)) {
      return NextResponse.json({ error: 'Dữ liệu Smart MES không hợp lệ' }, { status: 400 });
    }
    const data = await saveModuleState(MODULE_KEY, body);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không thể lưu dữ liệu Smart MES' },
      { status: 500 },
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import type { TasksDb } from '@/features/tasks/tasks.types';
import { MOCK_TASKS_DB } from '@/features/tasks/tasksMockData';
import { loadModuleState, saveModuleState } from '@/lib/moduleStateStore';

const MODULE_KEY = 'tasks_db';
const seedTasks = (): TasksDb => JSON.parse(JSON.stringify(MOCK_TASKS_DB)) as TasksDb;

export async function GET() {
  try {
    const data = await loadModuleState(MODULE_KEY, seedTasks);
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không tải được dữ liệu công việc' },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as TasksDb;
    if (!body || !Array.isArray(body.tasks) || !Array.isArray(body.boards)) {
      return NextResponse.json({ error: 'Dữ liệu công việc không hợp lệ' }, { status: 400 });
    }
    const data = await saveModuleState(MODULE_KEY, body);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không thể lưu dữ liệu công việc' },
      { status: 500 },
    );
  }
}

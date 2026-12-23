import { NextRequest, NextResponse } from 'next/server';
import type { TasksDb } from '@/features/tasks/tasks.types';
import { MOCK_TASKS_DB } from '@/features/tasks/tasksMockData';
import { requireActor } from '@/lib/auth';
import {
  loadModuleStateWithMeta,
  saveModuleStateWithMeta,
  StateConflictError,
} from '@/lib/moduleStateStore';

const MODULE_KEY = 'tasks_db';
const seedTasks = (): TasksDb => JSON.parse(JSON.stringify(MOCK_TASKS_DB)) as TasksDb;

export async function GET(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { data, updatedAt } = await loadModuleStateWithMeta(MODULE_KEY, seedTasks);
    return NextResponse.json({ data, updatedAt });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không tải được dữ liệu công việc' },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  const auth = requireActor(req);
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = (await req.json()) as TasksDb & { _expectedUpdatedAt?: string | null };
    if (!body || !Array.isArray(body.tasks) || !Array.isArray(body.boards)) {
      return NextResponse.json({ error: 'Dữ liệu công việc không hợp lệ' }, { status: 400 });
    }
    const { _expectedUpdatedAt, ...payload } = body;
    const { data, updatedAt } = await saveModuleStateWithMeta(
      MODULE_KEY,
      payload as TasksDb,
      _expectedUpdatedAt ?? req.headers.get('if-match'),
    );
    return NextResponse.json({ ok: true, data, updatedAt });
  } catch (err) {
    if (err instanceof StateConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Không thể lưu dữ liệu công việc' },
      { status: 500 },
    );
  }
}

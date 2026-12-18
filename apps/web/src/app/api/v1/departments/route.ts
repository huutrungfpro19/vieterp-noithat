import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { isSupabaseEnabled, sbFetch } from '@/lib/supabase';

export async function GET() {
  if (isSupabaseEnabled()) {
    const [deptsRes, usersRes] = await Promise.all([
      sbFetch<{ id: string; code: string; name: string; manager_name: string }[]>(
        'departments?select=*&order=name.asc',
      ),
      sbFetch<{ department_id: string }[]>('users?select=department_id'),
    ]);

    const counts = new Map<string, number>();
    for (const u of usersRes.data) {
      counts.set(u.department_id, (counts.get(u.department_id) ?? 0) + 1);
    }

    return NextResponse.json({
      items: deptsRes.data.map((d) => ({
        id: d.id,
        code: d.code,
        name: d.name,
        managerName: d.manager_name,
        employeeCount: counts.get(d.id) ?? 0,
      })),
    });
  }

  const db = getDb();
  const items = db
    .prepare(
      `SELECT d.id, d.code, d.name, d.manager_name as managerName,
              COUNT(u.id) as employeeCount
       FROM departments d
       LEFT JOIN users u ON u.department_id = d.id
       GROUP BY d.id
       ORDER BY d.name ASC`,
    )
    .all();

  return NextResponse.json({ items });
}

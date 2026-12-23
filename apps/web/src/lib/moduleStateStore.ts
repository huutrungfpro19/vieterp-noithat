import { isSupabaseEnabled, sbFetch } from './supabase';

export class StateConflictError extends Error {
  constructor(message = 'Dữ liệu đã được người khác cập nhật. Vui lòng tải lại trước khi lưu.') {
    super(message);
    this.name = 'StateConflictError';
  }
}

export async function loadModuleState<T>(moduleKey: string, seedFactory: () => T): Promise<T> {
  const { data } = await loadModuleStateWithMeta(moduleKey, seedFactory);
  return data;
}

export async function loadModuleStateWithMeta<T>(
  moduleKey: string,
  seedFactory: () => T,
): Promise<{ data: T; updatedAt: string | null }> {
  if (!isSupabaseEnabled()) {
    return { data: seedFactory(), updatedAt: null };
  }
  const enc = encodeURIComponent(moduleKey);
  const res = await sbFetch<{ payload: T; updated_at?: string }[]>(
    `app_module_states?module_key=eq.${enc}&select=payload,updated_at&limit=1`,
  );
  if (res.data && res.data.length > 0 && res.data[0]?.payload) {
    return { data: res.data[0].payload, updatedAt: res.data[0].updated_at ?? null };
  }
  const initial = seedFactory();
  const saved = await saveModuleStateWithMeta(moduleKey, initial);
  return saved;
}

export async function saveModuleState<T>(
  moduleKey: string,
  payload: T,
  expectedUpdatedAt?: string | null,
): Promise<T> {
  const { data } = await saveModuleStateWithMeta(moduleKey, payload, expectedUpdatedAt);
  return data;
}

export async function saveModuleStateWithMeta<T>(
  moduleKey: string,
  payload: T,
  expectedUpdatedAt?: string | null,
): Promise<{ data: T; updatedAt: string }> {
  const nextUpdatedAt = new Date().toISOString();
  if (!isSupabaseEnabled()) {
    return { data: payload, updatedAt: nextUpdatedAt };
  }
  const enc = encodeURIComponent(moduleKey);
  if (expectedUpdatedAt) {
    const res = await sbFetch<{ updated_at: string }[]>(
      `app_module_states?module_key=eq.${enc}&updated_at=eq.${encodeURIComponent(expectedUpdatedAt)}`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          payload,
          updated_at: nextUpdatedAt,
        }),
      },
    );
    if (!res.data || res.data.length === 0) {
      throw new StateConflictError();
    }
    return { data: payload, updatedAt: res.data[0]?.updated_at ?? nextUpdatedAt };
  }
  await sbFetch('app_module_states?on_conflict=module_key', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      module_key: moduleKey,
      payload,
      updated_at: nextUpdatedAt,
    }),
  });
  return { data: payload, updatedAt: nextUpdatedAt };
}

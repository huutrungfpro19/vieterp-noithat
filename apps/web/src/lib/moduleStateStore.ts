import { isSupabaseEnabled, sbFetch } from './supabase';

export async function loadModuleState<T>(moduleKey: string, seedFactory: () => T): Promise<T> {
  if (!isSupabaseEnabled()) {
    return seedFactory();
  }
  const enc = encodeURIComponent(moduleKey);
  const res = await sbFetch<{ payload: T }[]>(`app_module_states?module_key=eq.${enc}&select=payload&limit=1`);
  if (res.data && res.data.length > 0 && res.data[0]?.payload) {
    return res.data[0].payload;
  }
  const initial = seedFactory();
  await saveModuleState(moduleKey, initial);
  return initial;
}

export async function saveModuleState<T>(moduleKey: string, payload: T): Promise<T> {
  if (!isSupabaseEnabled()) {
    return payload;
  }
  await sbFetch('app_module_states?on_conflict=module_key', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      module_key: moduleKey,
      payload,
      updated_at: new Date().toISOString(),
    }),
  });
  return payload;
}

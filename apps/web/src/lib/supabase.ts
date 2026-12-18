export function isSupabaseEnabled(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
}

function getHeaders(extra?: Record<string, string>): Record<string, string> {
  const key = process.env.SUPABASE_ANON_KEY ?? '';
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

export async function sbFetch<T>(path: string, init?: RequestInit): Promise<{ data: T; count: number | null }> {
  const baseUrl = (process.env.SUPABASE_URL ?? '').replace(/\/$/, '');
  const res = await fetch(`${baseUrl}/rest/v1/${path}`, {
    ...init,
    headers: getHeaders(init?.headers as Record<string, string> | undefined),
    cache: 'no-store',
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase REST error ${res.status}: ${errText}`);
  }

  const contentRange = res.headers.get('content-range');
  let count: number | null = null;
  if (contentRange && contentRange.includes('/')) {
    const totalStr = contentRange.split('/')[1];
    if (totalStr && totalStr !== '*') {
      count = Number(totalStr);
    }
  }

  const text = await res.text();
  const data = (text ? JSON.parse(text) : []) as T;
  return { data, count };
}

export async function sbAudit(
  actorName: string,
  action: string,
  entity: string,
  entityId: string,
  detail: string,
) {
  await sbFetch('audit_logs', {
    method: 'POST',
    body: JSON.stringify({
      id: crypto.randomUUID(),
      actor_name: actorName,
      action,
      entity,
      entity_id: entityId,
      detail,
    }),
  });
}

// This module accepts server-supplied configuration and never reads browser env vars.
export interface QuotaConfig { supabaseUrl: string; serviceRoleKey: string; budgetId: string }

export async function reserveDurableAttempt(config: QuotaConfig, request: typeof fetch): Promise<boolean> {
  const url = new URL(config.supabaseUrl);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new Error('Invalid quota configuration.');
  url.pathname = '/rest/v1/rpc/reserve_transitland_attempt';
  const response = await request(url, {
    method: 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(5000),
    headers: { apikey: config.serviceRoleKey, Authorization: `Bearer ${config.serviceRoleKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_budget_id: config.budgetId }),
  });
  if (!response.ok) { await response.body?.cancel(); throw new Error('Quota unavailable.'); }
  // PostgREST returns a JSON boolean for this scalar function; fail closed otherwise.
  const text = await response.text();
  if (text.trim() === 'true') return true;
  if (text.trim() === 'false') return false;
  throw new Error('Invalid quota response.');
}

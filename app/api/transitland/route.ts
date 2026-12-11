import 'server-only';
import { handleTransitland } from '@/lib/transitland/endpoint';
import { reserveDurableAttempt } from '@/lib/transitland/quota';

export const runtime = 'nodejs';

// POST-only operator endpoint. No page-load fetch, scheduler, or health check.
export async function POST(request: Request) {
  const supabaseUrl = process.env.TRANSITLAND_QUOTA_SUPABASE_URL;
  const serviceRoleKey = process.env.TRANSITLAND_QUOTA_SERVICE_ROLE_KEY;
  const budgetId = process.env.TRANSITLAND_BUDGET_ID;
  return handleTransitland(request, {
    enabled: process.env.TRANSITLAND_LIVE_ENABLED === 'true',
    apiKey: process.env.TRANSITLAND_API_KEY,
    operatorToken: process.env.TRANSITLAND_OPERATOR_TOKEN,
    quotaConfigured: Boolean(supabaseUrl && serviceRoleKey && budgetId),
  }, {
    fetch,
    reserve: async () => {
      if (!supabaseUrl || !serviceRoleKey || !budgetId) throw new Error('Quota not configured.');
      return reserveDurableAttempt({ supabaseUrl, serviceRoleKey, budgetId }, fetch);
    },
  });
}

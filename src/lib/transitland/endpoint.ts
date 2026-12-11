import { createHash, timingSafeEqual } from 'node:crypto';
import { planTransitland, readJson, TransitlandError, type ProviderDependencies } from './provider';

export interface EndpointConfig { enabled: boolean; apiKey?: string; operatorToken?: string; quotaConfigured: boolean }
const headers = { 'Cache-Control': 'no-store, private', 'X-Content-Type-Options': 'nosniff' };
const error = (code: string, message: string, status: number) => Response.json({ error: message, code }, { status, headers });

export async function handleTransitland(request: Request, config: EndpointConfig, dependencies: ProviderDependencies): Promise<Response> {
  if (!config.enabled) return error('disabled', 'Transitland live requests are disabled.', 503);
  if (!config.apiKey || !config.operatorToken || config.operatorToken.length < 32 || !config.quotaConfigured) return error('configuration', 'Transitland is not configured.', 503);
  const authorization = request.headers.get('authorization') ?? '';
  const hash = (value: string) => createHash('sha256').update(value).digest();
  if (!timingSafeEqual(hash(authorization), hash(`Bearer ${config.operatorToken}`))) return error('unauthorized', 'Operator authorization is required.', 401);
  if (request.method !== 'POST') return error('method', 'Use POST.', 405);
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return error('content_type', 'Send JSON.', 415);
  let input: unknown;
  try { input = await readJson(request, 4096); }
  catch (cause) { return error('invalid_request', 'Invalid or oversized request body.', cause instanceof TransitlandError ? cause.status : 400); }
  try { return Response.json(await planTransitland(input, config, dependencies), { headers }); }
  catch (cause) {
    if (cause instanceof TransitlandError) return error(cause.code, cause.message, cause.status);
    return error('unavailable', 'Transitland is unavailable.', 503);
  }
}

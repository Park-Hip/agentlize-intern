import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson } from '@lab/shared';
import type { GatewayDeps } from '../call.js';
import { currentSession, DEMO_QUICK_PASSWORD_ID } from './page-util.js';

export const SESSION_CHECK_PATH = '/noi-bo/phien';

export function handleSessionCheck(deps: GatewayDeps, req: IncomingMessage, res: ServerResponse): void {
  if (deps.demoQuickLogin !== true) return sendJson(res, 404, { error: 'not_found' });
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'method_not_allowed' }, { allow: 'GET' });
  const active = currentSession(deps, req);
  if (active === undefined || active.session.passwordId !== DEMO_QUICK_PASSWORD_ID) {
    return sendJson(res, 401, { ok: false });
  }
  sendJson(res, 200, { ok: true });
}

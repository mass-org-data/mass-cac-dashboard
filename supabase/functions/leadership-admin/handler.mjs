const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const roles = new Set(['Teacher', 'Cluster Officer', 'Leadership']);
const lifecycle = new Set(['deactivate', 'reactivate']);
const validPassword = value => typeof value === 'string' && value.length >= 8 && value.length <= 72 && new TextEncoder().encode(value).length <= 72;
const validLogin = value => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const version = value => Number.isSafeInteger(value) && value > 0;

export function projectPreviewOrigin(value) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.port === '' && url.pathname === '/' && !url.search && !url.hash && !url.username && !url.password
      && url.hostname.startsWith('mass-cac-dashboard-') && url.hostname.endsWith('-mass-data-dashboard.vercel.app');
  } catch { return false; }
}

function parse(body) {
  const {action, id, subject, centre, assignment, assignmentVersion} = body ?? {};
  if (action === 'directory') {
    const search = body.search ?? '';
    const offset = body.offset ?? 0;
    if (typeof search === 'string' && search.length <= 254 && Number.isInteger(offset) && offset >= 0 && offset <= 100000 && offset % 20 === 0) {
      return {action, search, offset};
    }
  }
  if (action === 'catalog') return {action};
  if (action === 'changePassword' && typeof body.currentPassword === 'string'
      && body.currentPassword.length > 0 && body.currentPassword.length <= 1024 && validPassword(body.password)) {
    return {action, currentPassword: body.currentPassword, password: body.password};
  }
  if (!uuid.test(id ?? '')) return null;
  if (action === 'retry') return {action, id};
  if (action === 'catalogWrite') {
    const keys = ['kind', 'target', 'version', 'label', 'status', 'year', 'donor', 'startsOn', 'activeVersion', 'activeYear'];
    const input = Object.fromEntries(keys.filter(key => Object.hasOwn(body, key)).map(key => [key, body[key]]));
    if (Object.keys(body).length !== Object.keys(input).length + 2
        || !Object.values(input).every(value => typeof value === 'string' || Number.isSafeInteger(value))) return null;
    return {action, id, input};
  }
  const role = body.role;
  const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (action === 'create') {
    if (validLogin(email) && roles.has(role)
        && displayName.length > 0 && displayName.length <= 160 && validPassword(body.password)) {
      return {action, id, input: {email, role, displayName}, password: body.password};
    }
    return null;
  }
  if (!uuid.test(subject ?? '') || !version(body.version)) return null;
  const input = {subject, version: body.version};
  if (action === 'editLogin' && validLogin(email)) return {action, id, input: {...input, email}};
  if (action === 'editName' && displayName.length > 0 && displayName.length <= 160) return {action, id, input: {...input, displayName}};
  if (action === 'resetPassword' && validPassword(body.password)) return {action, id, input, password: body.password};
  if (action === 'role' && roles.has(role)) return {action, id, input: {...input, role}};
  if (action === 'assign' && uuid.test(centre ?? '')) return {action, id, input: {...input, centre}};
  if (action === 'unassign' && uuid.test(assignment ?? '') && version(assignmentVersion)) {
    return {action, id, input: {...input, assignment, assignmentVersion}};
  }
  if (action === 'deactivate' || action === 'reactivate') return {action, id, input};
  return null;
}

export function administrationHandler({origin, verify, withDatabase, listAccounts, administer, provision, changePassword}) {
  return async request => {
    const requestOrigin = request.headers.get('origin');
    const originAllowed = typeof origin === 'function' ? origin(requestOrigin) : requestOrigin === origin;
    const cors = originAllowed && requestOrigin
      ? {'access-control-allow-origin': requestOrigin, 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
         'access-control-allow-methods': 'POST, OPTIONS', vary: 'Origin'}
      : {};
    const reply = (status, body) => Response.json(body, {status, headers: {...cors, 'cache-control': 'no-store'}});
    if (request.headers.get('origin') && !cors.vary) return reply(403, {error: 'forbidden'});
    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: cors});
    if (request.method !== 'POST') return reply(405, {error: 'invalid_request'});
    const authorization = request.headers.get('authorization');
    if (!authorization?.startsWith('Bearer ')) return reply(401, {error: 'sign_in_required'});
    try {
      const identity = await verify(authorization);
      if (!uuid.test(identity?.id ?? '') || !uuid.test(identity?.session ?? '')) return reply(401, {error: 'sign_in_required'});
      const text = await request.text();
      if (text.length > 4096) return reply(400, {error: 'invalid_request'});
      const operation = parse(JSON.parse(text));
      if (!operation) return reply(400, {error: 'invalid_request'});
      const actor = identity.id;
      const result = await withDatabase(identity.session, async db => {
        if (operation.action === 'directory') {
          await db.authorize(actor);
          const page = await listAccounts(operation.search, operation.offset);
          return {...await db.directory(actor, page.accounts), more: page.more};
        }
        if (operation.action === 'catalog') return await db.catalog(actor);
        if (operation.action === 'changePassword') {
          await db.authorizeSelf(actor);
          await changePassword(identity, operation.currentPassword, operation.password);
          return {state: 'complete'};
        }
        return await db.lock(operation.id, async () => {
          if (operation.action === 'catalogWrite') return await db.catalogWrite(actor, operation.id, operation.input);
          if (['create', 'resetPassword', 'editName', 'editLogin'].includes(operation.action)) {
            const prepared = await db.credentialPrepare(actor, operation.id, operation.action, operation.input);
            if (prepared.state !== 'pending') return prepared;
            let subject;
            try {
              subject = await provision(operation.action, operation.input, prepared.subject, operation.password, operation.id);
            } catch (error) {
              if (error?.code === 'PT409') {
                await db.credentialFinish(actor, operation.id, null, 'login_in_use');
                throw error;
              }
              return await db.credentialFinish(actor, operation.id, null, 'auth_unavailable');
            }
            return await db.credentialFinish(actor, operation.id, subject, null);
          }
          const {action, input} = operation.action === 'retry' ? await db.retry(actor, operation.id) : operation;
          if (!lifecycle.has(action) && operation.action === 'retry') throw Object.assign(new Error('Invalid retry'), {code: '22023'});
          const prepared = await db.prepare(actor, operation.id, action, input);
          if (!lifecycle.has(action) || prepared.state !== 'pending') return prepared;
          let authResult;
          try {
            authResult = await administer(action, input, prepared.subject);
          } catch {
            return await db.finish(actor, operation.id, null, 'auth_unavailable');
          }
          try {
            return await db.finish(actor, operation.id, authResult, null);
          } catch (error) {
            // Once Auth succeeded, application access stays inactive if database
            // finalization fails. A subsequent trusted retry can finish safely.
            if (error?.code === '42501') throw error;
            return await db.finish(actor, operation.id, null, 'auth_sync_failed');
          }
        });
      });
      return reply(200, result);
    } catch (error) {
      if (error?.code === 'invalid_current_password') return reply(400, {error: 'invalid_current_password'});
      if (error?.code === '42501') return reply(403, {error: 'forbidden'});
      if (['PT409', '23505', '40001', '55P03'].includes(error?.code)) return reply(409, {error: 'conflict'});
      if (error?.code === '23514') return reply(409, {error: 'assignments_conflict'});
      if (error instanceof SyntaxError || ['22023','22P02','23503'].includes(error?.code)) {
        return reply(400, {error: 'invalid_request'});
      }
      return reply(503, {error: 'administration_unavailable'});
    }
  };
}

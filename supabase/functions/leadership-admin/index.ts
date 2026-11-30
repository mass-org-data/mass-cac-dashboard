import postgres from 'npm:postgres@3.4.8';
import {administrationHandler, projectPreviewOrigin} from './handler.mjs';

const required = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error('Leadership administration configuration is incomplete.');
  return value;
};
const authUrl = new URL('/auth/v1/', required('SUPABASE_URL'));
const publicKey = required('SUPABASE_ANON_KEY');
const serviceKey = required('SUPABASE_SERVICE_ROLE_KEY');
const databaseUrl = required('MASS_ADMIN_DATABASE_URL');
const inviteUrl = new URL(required('MASS_ADMIN_INVITE_URL'));
if (inviteUrl.protocol !== 'https:' || inviteUrl.pathname !== '/' || inviteUrl.search || inviteUrl.hash || inviteUrl.username || inviteUrl.password) {
  throw new Error('Leadership invitation origin must be a fixed HTTPS site root.');
}
const previewProject = authUrl.hostname === 'nilzfsahxoxibvrwsqkd.supabase.co';
const allowedOrigin = (value: string | null) => {
  if (value === inviteUrl.origin) return true;
  return previewProject && projectPreviewOrigin(value);
};
const authRequest = (url: URL, init: RequestInit) => fetch(url, {
  ...init, redirect: 'error', signal: AbortSignal.timeout(8000),
});
const authAdminHeaders = {apikey: serviceKey, authorization: 'Bearer ' + serviceKey, 'content-type': 'application/json'};
interface AuthAccount {id: string; email?: string; email_confirmed_at?: string; banned_until?: string | null; app_metadata?: {mass_provisioning_request?: string}}
const isBanned = (account: AuthAccount) => account.banned_until != null && Date.parse(account.banned_until) > Date.now();
async function getAccounts(search: string, page: number, perPage: number) {
  const url = new URL('admin/users', authUrl);
  url.searchParams.set('page', String(page));
  url.searchParams.set('per_page', String(perPage));
  if (search) url.searchParams.set('filter', search);
  const response = await authRequest(url, {headers: authAdminHeaders});
  if (!response.ok) throw new Error('Auth directory unavailable.');
  const data = await response.json() as {users: AuthAccount[]};
  if (!Array.isArray(data.users) || data.users.length > perPage) throw new Error('Invalid Auth page.');
  return data.users;
}
function verifiedTokenSession(authorization: string, subject: string) {
  try {
    const encoded = authorization.split('.')[1].replaceAll('-','+').replaceAll('_','/');
    const claims = JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4,'=')));
    return claims.sub === subject && typeof claims.session_id === 'string' ? claims.session_id : null;
  } catch { return null; }
}


Deno.serve(administrationHandler({
  origin: allowedOrigin,
  async verify(authorization: string) {
    const response = await authRequest(new URL('user', authUrl), {headers: {apikey: publicKey, authorization}});
    if (response.status === 401 || response.status === 403) return null;
    if (!response.ok) throw new Error('Auth unavailable.');
    const user = await response.json();
    const session = verifiedTokenSession(authorization, user.id);
    return session ? {id: user.id, session, email: user.email} : null;
  },
  async listAccounts(search: string, offset: number) {
    const users = await getAccounts(search, offset / 20 + 1, 20);
    const filter = search.trim().toLowerCase();
    const accounts = users.filter(user => !filter || user.email?.toLowerCase().includes(filter))
      .map(user => ({id: user.id, email: user.email ?? null, confirmed: Boolean(user.email_confirmed_at)}));
    return {accounts, more: users.length === 20};
  },
  async withDatabase(session: string, run: (database: unknown) => Promise<unknown>) {
    // A dedicated connection (direct or Supavisor session mode) holds the
    // request lock across the provider call. Deactivation commits before Auth.
    const sql = postgres(databaseUrl, {max: 1, prepare: false, connect_timeout: 5, idle_timeout: 0, ssl: 'verify-full', onnotice: () => {}});
    try {
      await sql`SET ROLE mass_user_admin_bridge`;
      await sql`SELECT set_config('mass.administration_session',${session},false)`;
      return await run({
        async authorize(actor: string) {
          await sql`SELECT mass_core.require_administration_leader(${actor}::uuid)`;
        },
        async directory(actor: string, accounts: Array<{id:string;email:string | null;confirmed:boolean}>) {
          const [row] = await sql`SELECT mass_core.administration_directory(${actor}::uuid,${sql.json(accounts)}::jsonb) AS result`;
          return row.result;
        },
        async catalog(actor: string) {
          const [row] = await sql`SELECT mass_core.administration_catalog(${actor}::uuid) AS result`;
          return row.result;
        },
        async catalogWrite(actor: string, id: string, input: Record<string, string>) {
          const [row] = await sql`SELECT mass_core.administration_catalog_write(${actor}::uuid,${id}::uuid,${sql.json(input)}::jsonb) AS result`;
          return row.result;
        },
        async credentialPrepare(actor: string, id: string, action: string, input: Record<string, string>) {
          const [row] = await sql`SELECT mass_core.administration_credential_prepare(${actor}::uuid,${id}::uuid,${action}::text,${sql.json(input)}::jsonb) AS result`;
          return row.result;
        },
        async credentialFinish(actor: string, id: string, subject: string | null, failure: string | null) {
          const [row] = await sql`SELECT mass_core.administration_credential_finish(${actor}::uuid,${id}::uuid,${subject}::uuid,${failure}::text) AS result`;
          return row.result;
        },
        async authorizeSelf(actor: string) {
          await sql`SELECT mass_core.authorize_self_password_change(${actor}::uuid)`;
        },
        async lock(id: string, operation: () => Promise<unknown>) {
          const [row] = await sql`SELECT pg_try_advisory_lock(hashtextextended('mass-user-admin:' || ${id}::text,0)) AS locked`;
          if (!row.locked) throw Object.assign(new Error('Request in progress.'), {code: 'PT409'});
          try { return await operation(); }
          finally { await sql`SELECT pg_advisory_unlock(hashtextextended('mass-user-admin:' || ${id}::text,0))`; }
        },
        async retry(actor: string, id: string) {
          const [row] = await sql`SELECT mass_core.administration_retry_input(${actor}::uuid,${id}::uuid) AS result`;
          return row.result;
        },
        async prepare(actor: string, id: string, action: string, input: Record<string, string>) {
          const [row] = await sql`SELECT mass_core.administration_prepare(${actor}::uuid,${id}::uuid,${action}::text,${sql.json(input)}::jsonb) AS result`;
          return row.result;
        },
        async finish(actor: string, id: string, authSubject: string | null, failure: string | null) {
          const [row] = await sql`SELECT mass_core.administration_finish(${actor}::uuid,${id}::uuid,${authSubject}::uuid,${failure}::text) AS result`;
          return row.result;
        },
      });
    } finally { await sql.end({timeout: 1}); }
  },
  async administer(action: string, _input: unknown, subject: string) {
    const response = await authRequest(new URL('admin/users/' + encodeURIComponent(subject), authUrl), {
      method: 'PUT',
      headers: authAdminHeaders,
      body: JSON.stringify({ban_duration: action === 'deactivate' ? '876000h' : 'none'}),
    });
    if (!response.ok) throw new Error('Auth action failed.');
    const user = await response.json() as AuthAccount;
    if (user.id !== subject || (user.banned_until != null && !Number.isFinite(Date.parse(user.banned_until)))
        || isBanned(user) !== (action === 'deactivate')) throw new Error('Auth status mismatch.');
    return user.id;
  },
  async provision(action: string, input: {email?: string}, subject: string | null, password: string | undefined, requestId: string) {
    if (action === 'editLogin') {
      if (!subject || !input.email) throw new Error('Auth subject missing.');
      const existing = (await getAccounts(input.email, 1, 100)).find(account => account.email?.toLowerCase() === input.email);
      if (existing && existing.id !== subject) throw Object.assign(new Error('Login ID in use.'), {code: 'PT409'});
      if (existing?.email_confirmed_at) return subject;
      const response = await authRequest(new URL('admin/users/' + encodeURIComponent(subject), authUrl), {
        method: 'PUT', headers: authAdminHeaders, body: JSON.stringify({email: input.email, email_confirm: true}),
      });
      if (!response.ok) throw new Error('Auth Login ID change failed.');
      const user = await response.json() as AuthAccount;
      if (user.id !== subject || user.email?.toLowerCase() !== input.email || !user.email_confirmed_at) throw new Error('Auth subject mismatch.');
      return subject;
    }
    if (!password) throw new Error('Password missing.');
    if (action === 'create') {
      const email = input.email!;
      const existing = (await getAccounts(email, 1, 100)).find(account => account.email?.toLowerCase() === email);
      if (existing && existing.app_metadata?.mass_provisioning_request !== requestId) {
        throw Object.assign(new Error('Login ID in use.'), {code: 'PT409'});
      }
      if (!existing) {
        const response = await authRequest(new URL('admin/users', authUrl), {
          method: 'POST', headers: authAdminHeaders,
          body: JSON.stringify({email, password, email_confirm: true, app_metadata: {mass_provisioning_request: requestId}}),
        });
        if (!response.ok) throw new Error('Auth account creation failed.');
        const user = await response.json() as AuthAccount;
        if (!user.id || user.email?.toLowerCase() !== email || !user.email_confirmed_at) throw new Error('Auth subject mismatch.');
        return user.id;
      }
      if (!existing.email_confirmed_at || isBanned(existing)) throw new Error('Auth account unavailable.');
      subject = existing.id;
    }
    if (!subject) throw new Error('Auth subject missing.');
    const response = await authRequest(new URL('admin/users/' + encodeURIComponent(subject), authUrl), {
      method: 'PUT', headers: authAdminHeaders, body: JSON.stringify({password}),
    });
    if (!response.ok || (await response.json() as AuthAccount).id !== subject) throw new Error('Auth password change failed.');
    return subject;
  },
  async changePassword(identity: {id: string; email: string}, currentPassword: string, password: string) {
    if (!identity.email) throw Object.assign(new Error('Login ID missing.'), {code: 'invalid_current_password'});
    const response = await authRequest(new URL('token?grant_type=password', authUrl), {
      method: 'POST', headers: {apikey: publicKey, 'content-type': 'application/json'},
      body: JSON.stringify({email: identity.email, password: currentPassword}),
    });
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw Object.assign(new Error('Current password rejected.'), {code: 'invalid_current_password'});
    }
    if (!response.ok) throw new Error('Auth reauthentication unavailable.');
    const session = await response.json();
    if (session.user?.id !== identity.id || typeof session.access_token !== 'string') throw new Error('Auth subject mismatch.');
    const headers = {apikey: publicKey, authorization: 'Bearer ' + session.access_token, 'content-type': 'application/json'};
    try {
      const update = await authRequest(new URL('user', authUrl), {
        method: 'PUT', headers, body: JSON.stringify({password}),
      });
      if (!update.ok || (await update.json() as AuthAccount).id !== identity.id) throw new Error('Auth password change failed.');
    } finally {
      await authRequest(new URL('logout?scope=local', authUrl), {method: 'POST', headers}).catch(() => undefined);
    }
  },
}));

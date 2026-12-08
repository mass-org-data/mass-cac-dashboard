// Session and role controller. Framework-free so it can be tested without React.
// It reuses the current application's modules: the approved-project config check, the
// backend client, the sign-in verification, the read API and the role rules. The server
// stays the authority: the single role comes from get_context, and scope is re-verified every
// 30 seconds and whenever the tab becomes visible, exactly as in the current interface.
import type {Language} from '../i18n/I18n';
import type {MessageKey} from '../i18n/en';

export interface CentreScope {id: string; label: string; can_write?: boolean; status?: 'Active' | 'Inactive'}
export interface ProgrammeCapabilities {read_operational?: boolean; write_operational?: boolean; read_profiles?: boolean; read_visits?: boolean; export?: boolean; manage_users?: boolean}
export interface ProgrammeContext {user_id: string; role: string; capabilities?: ProgrammeCapabilities; centres: CentreScope[]}

export type SessionState =
  | {status: 'loading'}
  | {status: 'signed-out'; message?: string; messageKey?: MessageKey}
  | {status: 'error'; messageKey: MessageKey}
  | {status: 'ready'; userId: string; email: string; defaultLanguage: Language; context: ProgrammeContext; role: string};

export interface Backend {
  getSession(): Promise<{data: {session: {user?: {id: string; email?: string}} | null}; error: unknown}>;
  getUser(): Promise<{data: {user: {id: string; email?: string} | null}; error: {status?: number} | null}>;
  signIn(email: string, password: string): Promise<void>;
  googleAuth?: {start(): Promise<void>; complete(): Promise<'none' | 'complete' | 'failed'>};
  signOut(): Promise<void>;
  readContext(signal?: AbortSignal): Promise<ProgrammeContext>;
  readLanguage?(): Promise<Language>;
  setLanguage?(language: Language): Promise<Language>;
  onAuthorizationFailure?(callback: () => void): () => void;
}

export interface Timers {
  setInterval: (callback: () => void, ms: number) => unknown;
  clearInterval: (id: unknown) => void;
}

const defaultTimers: Timers = {setInterval: (callback, ms) => globalThis.setInterval(callback, ms), clearInterval: id => globalThis.clearInterval(id as number)};
const isAuthorizationFailure = (error: {status?: number} | null | undefined) => error?.status === 401 || error?.status === 403;

function permissionFingerprint(context: ProgrammeContext): string {
  if (context.role !== 'Leadership' || !Array.isArray(context.centres)) return JSON.stringify(context);
  // Leadership has global centre scope. The server still enforces each operation's centre status rules.
  return JSON.stringify({...context, centres: context.centres.map(centre => ({...centre, status: undefined}))});
}

export function createSessionController(backend: Backend, timers: Timers = defaultTimers) {
  let state: SessionState = {status: 'loading'};
  let timer: unknown = null;
  let verifying = false;
  let starting: Promise<void> | undefined;
  const listeners = new Set<() => void>();
  const set = (next: SessionState) => { state = next; for (const listener of listeners) listener(); };

  const stopVerifying = () => { if (timer !== null) timers.clearInterval(timer); timer = null; };

  const endSession = async (messageKey?: MessageKey) => {
    stopVerifying();
    try { await backend.signOut(); } finally { set({status: 'signed-out', messageKey}); }
  };

  async function verify() {
    if (state.status !== 'ready' || verifying) return;
    const userId = state.userId;
    verifying = true;
    try {
      const [auth, current] = await Promise.all([backend.getUser(), backend.readContext()]);
      if (state.status !== 'ready' || state.userId !== userId) return;
      if (auth.error) { if (isAuthorizationFailure(auth.error)) { await endSession('session.ended'); return; } throw auth.error; }
      if (auth.data.user?.id !== userId || current.user_id !== userId || permissionFingerprint(current) !== permissionFingerprint(state.context)) {
        await endSession('session.scopeChanged');
      } else if (JSON.stringify(current) !== JSON.stringify(state.context)) {
        set({...state, context: current});
      }
    } catch (error) {
      // A transport failure is not a permission change: keep the session but never show stale data silently.
      if (isAuthorizationFailure(error as {status?: number})) await endSession('session.ended');
    } finally { verifying = false; }
  }

  async function load(): Promise<void> {
    const session = await backend.getSession();
    if (session.error || !session.data.session) { set({status: 'signed-out'}); return; }
    const identity = await backend.getUser();
    if (identity.error || !identity.data.user || identity.data.user.id !== session.data.session.user?.id) { await endSession('session.ended'); return; }
    const [context, defaultLanguage] = await Promise.all([backend.readContext(), backend.readLanguage?.() ?? Promise.resolve<Language>('en')]);
    if (context.user_id !== identity.data.user.id || !context.centres?.length) { await endSession('session.noScope'); return; }
    const role = typeof context.role === 'string' ? context.role : null;
    if (!role) { await endSession('session.noRole'); return; }
    set({status: 'ready', userId: identity.data.user.id, email: identity.data.user.email ?? '', defaultLanguage, context, role});
    stopVerifying();
    timer = timers.setInterval(() => { void verify(); }, 30_000);
  }

  return {
    getState: () => state,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    start() {
      starting ??= (async () => {
        let google: Awaited<ReturnType<NonNullable<Backend['googleAuth']>['complete']>> = 'none';
        try {
          google = await backend.googleAuth?.complete() ?? 'none';
          if (google === 'failed') { await endSession('session.googleFailed'); return; }
          await load();
        } catch (error) {
          if (google === 'complete') await endSession(isAuthorizationFailure(error as {status?: number}) ? 'session.noScope' : 'session.googleFailed');
          else set({status: 'error', messageKey: 'session.loadFailed'});
        }
      })().finally(() => { starting = undefined; });
      return starting;
    },
    async signIn(email: string, password: string) {
      try { await backend.signIn(email, password); } catch (error) { set({status: 'signed-out', message: error instanceof Error ? error.message : undefined, messageKey: error instanceof Error ? undefined : 'session.signInFailed'}); return; }
      set({status: 'loading'});
      await this.start();
    },
    async signInWithGoogle() {
      try { await backend.googleAuth?.start(); }
      catch { set({status: 'signed-out', messageKey: 'session.googleFailed'}); }
    },
    async signOut() { await endSession(); },
    async setDefaultLanguage(language: Language) {
      if (state.status !== 'ready' || !backend.setLanguage) return false;
      const saved = await backend.setLanguage(language);
      if (state.status === 'ready') set({...state, defaultLanguage: saved});
      return true;
    },
    verify,
    dispose: stopVerifying,
  };
}

export type SessionController = ReturnType<typeof createSessionController>;

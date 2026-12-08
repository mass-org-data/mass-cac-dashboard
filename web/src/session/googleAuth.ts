import type {SupabaseClient} from '@supabase/supabase-js';

const callbackParameter = 'mass-google-auth';
type Completion = 'none' | 'complete' | 'failed';

export function createGoogleAuth(auth: Pick<SupabaseClient['auth'], 'signInWithOAuth' | 'exchangeCodeForSession'>) {
  let pending: Promise<Completion> | undefined;
  return {
    async start() {
      const redirect = new URL(window.location.pathname, window.location.origin);
      redirect.searchParams.set(callbackParameter, '1');
      const {error} = await auth.signInWithOAuth({provider: 'google', options: {redirectTo: redirect.toString()}});
      if (error) throw error;
    },
    async complete(): Promise<Completion> {
      if (pending) return pending;
      const url = new URL(window.location.href);
      if (url.searchParams.get(callbackParameter) !== '1') return 'none';
      const code = url.searchParams.get('code');
      const rejected = url.searchParams.has('error') || url.searchParams.has('error_code');
      for (const key of [callbackParameter, 'code', 'error', 'error_code', 'error_description']) url.searchParams.delete(key);
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
      if (!code || rejected) return 'failed';
      pending = auth.exchangeCodeForSession(code)
        .then(({data, error}): Completion => error || !data.session ? 'failed' : 'complete')
        .catch((): Completion => 'failed')
        .finally(() => { pending = undefined; });
      return pending;
    },
  };
}

import {afterEach, expect, it, vi} from 'vitest';
import {createGoogleAuth} from './googleAuth';
import {createSessionController, type Backend} from './controller';

const stub = () => {
  const signInWithOAuth = vi.fn(async () => ({error: null}));
  const exchangeCodeForSession = vi.fn(async () => ({data: {session: {}}, error: null}));
  const auth = createGoogleAuth({signInWithOAuth, exchangeCodeForSession} as unknown as Parameters<typeof createGoogleAuth>[0]);
  return {auth, signInWithOAuth, exchangeCodeForSession};
};
afterEach(() => window.history.replaceState(null, '', '/'));

it('starts the Google provider with a same-origin callback and ignores invite links', async () => {
  const {auth, signInWithOAuth, exchangeCodeForSession} = stub();
  window.history.replaceState(null, '', '/?other=1#/accept-invite');
  await auth.start();
  expect(signInWithOAuth).toHaveBeenCalledWith({provider: 'google', options: {redirectTo: window.location.origin + '/?mass-google-auth=1'}});
  expect(await auth.complete()).toBe('none');
  expect(exchangeCodeForSession).not.toHaveBeenCalled();
});

it('scrubs the callback URL and exchanges the code once during concurrent startup', async () => {
  const {auth, exchangeCodeForSession} = stub();
  window.history.replaceState(null, '', '/?mass-google-auth=1&code=synthetic&keep=1');
  const result = await Promise.all([auth.complete(), auth.complete()]);
  expect(result).toEqual(['complete', 'complete']);
  expect(exchangeCodeForSession).toHaveBeenCalledExactlyOnceWith('synthetic');
  expect(window.location.search).toBe('?keep=1');
});

it('signs out a Google identity rejected by the staff context API', async () => {
  const backend: Backend = {
    googleAuth: {start: vi.fn(), complete: vi.fn(async () => 'complete' as const)},
    getSession: vi.fn(async () => ({data: {session: {user: {id: 'user'}}}, error: null})),
    getUser: vi.fn(async () => ({data: {user: {id: 'user'}}, error: null})),
    readContext: vi.fn(async () => { throw {status: 403}; }),
    signIn: vi.fn(), signOut: vi.fn(),
  };
  const controller = createSessionController(backend);
  await controller.start();
  expect(backend.signOut).toHaveBeenCalledOnce();
  expect(controller.getState()).toEqual({status: 'signed-out', messageKey: 'session.noScope'});
});

import {beforeEach, expect, it, vi} from 'vitest';
const {init, client} = vi.hoisted(() => {
  const client = {identify: vi.fn(), reset: vi.fn(), capture: vi.fn()};
  return {client, init: vi.fn(() => client)};
});
vi.mock('posthog-js/no-external', () => ({default: {init}}));
import {posthogSink} from './posthog';
beforeEach(() => vi.clearAllMocks());
it('loads no client when unconfigured or when host/token are invalid', async () => {
  expect(await posthogSink()).toBeUndefined();
  expect(await posthogSink({token: 'personal-secret', host: 'https://evil.test'})).toBeUndefined();
  expect(init).not.toHaveBeenCalled();
});
it('disables automatic collection and strips URLs, form values, names and unknown events', async () => {
  const sink = await posthogSink({token: 'phc_examplePublicProjectToken', host: 'https://eu.i.posthog.com'});
  const options = (init.mock.calls[0] as unknown[])[1] as {autocapture: boolean; disable_session_recording: boolean; before_send: (e: unknown) => {properties: unknown} | null};
  expect(options.autocapture).toBe(false);
  expect(options.disable_session_recording).toBe(true);
  expect(options.before_send({event: 'ids_section_used', properties: {token: 'phc_publicToken', distinct_id: 'account', section: 'attendance', $current_url: 'secret', name: 'pupil', score: 20, $set: {email: 'secret'}}})?.properties)
    .toEqual({token: 'phc_publicToken', distinct_id: 'account', section: 'attendance', $geoip_disable: true});
  expect(options.before_send({event: '$autocapture', properties: {}})).toBeNull();
  sink?.identify('account'); sink?.reset();
  expect(client.identify).toHaveBeenCalledWith('account');
  expect(client.reset).toHaveBeenCalledOnce();
});

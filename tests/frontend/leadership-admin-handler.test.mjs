import assert from 'node:assert/strict';
import test from 'node:test';
import {administrationHandler, projectPreviewOrigin} from '../../supabase/functions/leadership-admin/handler.mjs';

const origin = 'https://dashboard.example.invalid';
const actor = '00000000-0000-4000-8000-000000000001';
const subject = '00000000-0000-4000-8000-000000000002';
const session = '00000000-0000-4000-8000-000000000014';
const id = '00000000-0000-4000-8000-000000000003';
const request = (body, authenticated = true, requestOrigin = origin) => new Request(origin, {
  method: 'POST',
  headers: {origin: requestOrigin, ...(authenticated ? {authorization:'Bearer synthetic'} : {})},
  body: JSON.stringify(body),
});
const statusError = code => Object.assign(new Error('test'), {code});

function fixture({providerFails = false, databaseFails = false, denied = false} = {}) {
  const steps = [];
  let state = 'Active';
  let completed = false;
  const handler = administrationHandler({
    origin,
    verify: async () => ({id:actor, session}),
    listAccounts: async () => ({accounts:[],more:false}),
    withDatabase: async (verifiedSession, action) => {
      assert.equal(verifiedSession,session);
      return action({
      authorize: async caller => {
        assert.equal(caller, actor);
        if (denied) throw statusError('42501');
      },
      directory: async caller => {
        assert.equal(caller, actor);
        if (denied) throw statusError('42501');
        return {users: []};
      },
      lock: async (operation, call) => { assert.equal(operation, id); return call(); },
      retry: async () => ({action:'deactivate',input:{subject,version:1}}),
      prepare: async (caller, operation, action, input) => {
        assert.equal(caller, actor);
        assert.equal(operation, id);
        if (denied) throw statusError('42501');
        steps.push(['prepare', action, input]);
        if (completed) return {state:'complete'};
        if (action === 'deactivate') state = 'Inactive';
        if (action === 'reactivate') assert.equal(state, 'Inactive');
        return {state:'pending', subject};
      },
      finish: async (caller, operation, target, failure) => {
        assert.equal(caller, actor);
        assert.equal(operation, id);
        if (failure) {
          assert.equal(state, 'Inactive');
          steps.push(['retry', failure]);
          return {state:'retry',failure};
        }
        assert.equal(target, subject);
        if (databaseFails) throw statusError('PT409');
        steps.push(['finish']);
        completed = true;
        return {state:'complete'};
      },
      });
    },
    administer: async (action, _input, target) => {
      assert.equal(state, 'Inactive');
      assert.equal(target, subject);
      steps.push([action === 'deactivate' ? 'ban' : 'unban']);
      if (providerFails) throw new Error('Sensitive provider output is discarded.');
      return subject;
    },
  });
  return {handler, steps};
}

const deactivate = {action:'deactivate',id,subject,version:1};
test('Edge administration denies anonymous, unauthorized and other-origin requests', async () => {
  const {handler,steps} = fixture({denied:true});
  assert.equal((await handler(request(deactivate, false))).status, 401);
  assert.equal((await handler(request(deactivate, true, 'https://other.example.invalid'))).status, 403);
  assert.equal((await handler(request({action:'directory'}))).status, 403);
  assert.equal((await handler(request(deactivate))).status, 403);
  assert.deepEqual(steps, []);
});

test('Edge administration reflects an explicitly allowed preview origin', async () => {
  const preview = 'https://mass-cac-dashboard-git-feedback-team.vercel.app';
  const {handler} = fixture();
  const allowed = administrationHandler({
    origin: value => value === preview,
    verify: async () => ({id: actor, session}),
    listAccounts: async () => ({accounts: [], more: false}),
    withDatabase: async (_session, action) => action({authorize: async () => {}, directory: async () => ({users: []})}),
    administer: async () => subject,
  });
  const preflight = await allowed(new Request(preview, {method: 'OPTIONS', headers: {origin: preview}}));
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), preview);
  assert.equal((await handler(request({action:'directory'}, true, preview))).status, 403);
});

test('Preview CORS accepts only this Vercel project deployment hostname pattern', () => {
  assert.equal(projectPreviewOrigin('https://mass-cac-dashboard-git-fix-vercel-fe-ed5737-mass-data-dashboard.vercel.app'), true);
  assert.equal(projectPreviewOrigin('https://mass-cac-dashboard-hfaqwsy7t-mass-data-dashboard.vercel.app'), true);
  for (const origin of [
    'http://mass-cac-dashboard-hfaqwsy7t-mass-data-dashboard.vercel.app',
    'https://mass-cac-dashboard-hfaqwsy7t-other-team.vercel.app',
    'https://other-project-hfaqwsy7t-mass-data-dashboard.vercel.app',
    'https://mass-cac-dashboard-hfaqwsy7t-mass-data-dashboard.vercel.app.attacker.invalid',
    'https://user@mass-cac-dashboard-hfaqwsy7t-mass-data-dashboard.vercel.app',
  ]) assert.equal(projectPreviewOrigin(origin), false, origin);
});

test('Edge deactivates application access before ban and finalization, then replays without Auth', async () => {
  const {handler,steps} = fixture();
  const first = await handler(request({...deactivate, actor:subject, password:'ignored test-only field'}));
  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), {state:'complete'});
  assert.deepEqual(steps, [['prepare','deactivate',{subject,version:1}],['ban'],['finish']]);
  assert.equal((await handler(request(deactivate))).status, 200);
  assert.deepEqual(steps.map(step=>step[0]), ['prepare','ban','finish','prepare']);
});

test('Edge returns sanitized retry state for provider and post-Auth database failures', async () => {
  for (const [failure, options] of [['auth_unavailable',{providerFails:true}],['auth_sync_failed',{databaseFails:true}]]) {
    const {handler,steps} = fixture(options);
    const response = await handler(request(deactivate));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {state:'retry',failure});
    assert.deepEqual(steps.map(step=>step[0]), ['prepare','ban','retry']);
  }
});

test('new invitations, links and retries of legacy invites are rejected', async () => {
  const {handler,steps}=fixture();
  for (const action of ['invite','link']) {
    assert.equal((await handler(request({action,id,email:'synthetic@example.invalid',role:'Teacher'}))).status,400);
  }
  assert.deepEqual(steps, []);
});

test('credential requests pass passwords only to Auth and replay without Auth', async () => {
  const testPassword = 'synthetic test password';
  const input = {email:'synthetic@example.invalid', role:'Teacher', displayName:'Synthetic account'};
  let completed = false;
  let providerCalls = 0;
  const handler = administrationHandler({
    origin,
    verify: async () => ({id:actor,session}),
    withDatabase: async (_session, run) => run({
      lock: async (_operation, call) => call(),
      credentialPrepare: async (_actor,_id,action,details) => {
        assert.equal(action,'create');
        assert.deepEqual(details,input);
        return completed ? {state:'complete',replayed:true} : {state:'pending',subject:null};
      },
      credentialFinish: async (_actor,_id,authSubject,failure) => {
        assert.equal(authSubject,subject);
        assert.equal(failure,null);
        completed = true;
        return {state:'complete'};
      },
    }),
    provision: async (action,details,target,password,requestId) => {
      assert.equal(action,'create');
      assert.deepEqual(details,input);
      assert.equal(target,null);
      assert.equal(password,testPassword);
      assert.equal(requestId,id);
      providerCalls++;
      return subject;
    },
  });
  const body = {action:'create',id,...input,password:testPassword};
  assert.deepEqual(await (await handler(request(body))).json(),{state:'complete'});
  assert.deepEqual(await (await handler(request(body))).json(),{state:'complete',replayed:true});
  assert.equal(providerCalls,1);
});

test('self-service reauthenticates the verified account and sends no password to the database', async () => {
  const log = [];
  const handler = administrationHandler({
    origin,
    verify: async () => ({id:actor,session,email:'synthetic@example.invalid'}),
    withDatabase: async (_session, run) => run({
      authorizeSelf: async (...args) => { assert.deepEqual(args,[actor]); log.push('scope'); },
    }),
    changePassword: async (identity,current,password) => {
      assert.equal(identity.id,actor);
      assert.equal(current,'test-current');
      assert.equal(password,'test-new-value');
      log.push('provider');
    },
  });
  const response = await handler(request({action:'changePassword',subject,currentPassword:'test-current',password:'test-new-value'}));
  assert.deepEqual(await response.json(),{state:'complete'});
  assert.deepEqual(log,['scope','provider']);
});

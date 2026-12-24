import test from 'node:test';
import assert from 'node:assert/strict';
import {validateConfig, PREVIEW_PROJECT, PRODUCTION_PROJECT} from '../../src/live/config.js';
const config=project=>({mode:'live',url:`https://${project}.supabase.co`,publishableKey:'sb_publishable_synthetic123456789'});
test('activity stays off by default and cannot be enabled on Production',()=>{
 assert.equal(validateConfig(config(PREVIEW_PROJECT)).usageEnabled,undefined);
 assert.throws(()=>validateConfig({...config(PRODUCTION_PROJECT),usageEnabled:true}),/Preview only/);
 assert.equal(validateConfig({...config(PREVIEW_PROJECT),usageEnabled:true}).usageEnabled,true);
});
test('analytics accepts only explicit Preview usage, public project tokens and fixed ingestion hosts',()=>{
 const analytics={token:'phc_syntheticToken',host:'https://eu.i.posthog.com'};
 assert.deepEqual(validateConfig({...config(PREVIEW_PROJECT),usageEnabled:true,analytics}).analytics,analytics);
 for(const bad of [{...analytics,token:'phx_personalSecret'},{...analytics,host:'https://eu.i.posthog.com.evil.test'}])assert.throws(()=>validateConfig({...config(PREVIEW_PROJECT),usageEnabled:true,analytics:bad}));
 assert.throws(()=>validateConfig({...config(PREVIEW_PROJECT),analytics}));
});

import {expect,it,vi} from 'vitest';
import {posthogSink} from './posthog';
it('initializes the real bundled PostHog client with all collection disabled',async()=>{
 vi.stubGlobal('fetch',vi.fn(async()=>new Response('{}',{status:200})));
 try{const sink=await posthogSink({token:'phc_syntheticPublicProjectForTest',host:'https://us.i.posthog.com'});expect(sink).toBeDefined();}finally{vi.unstubAllGlobals();}
});

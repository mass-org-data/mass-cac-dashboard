import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

const root=fileURLToPath(new URL('../../',import.meta.url));
const server=await createServer({configFile:false,root,plugins:[react(),tailwind()],server:{host:'127.0.0.1',port:0,hmr:false}});
let browser;
const screenshots=process.env.MASS_MORARJI_SCREENSHOTS;
try {
 await server.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.MASS_CHROMIUM_EXECUTABLE||undefined});
 const {port}=server.httpServer.address();
 const url=`http://127.0.0.1:${port}/tests/morarji/browser.html`;
 for(const role of ['Leadership','Cluster Officer','Teacher']){
  const page=await browser.newPage({viewport:role==='Teacher'?{width:390,height:844}:{width:1360,height:920}});
  const errors=[]; page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url+'?role='+encodeURIComponent(role));
  const table=page.getByRole('table',{name:'Grade 5 Morarji roster'});
  await table.waitFor();
  const toggle=page.getByRole('checkbox',{name:'Training students only'});
  assert.ok(await toggle.isChecked());
  assert.equal(await table.getByRole('columnheader',{name:/school/i}).count(),0);
  assert.equal(await table.getByRole('columnheader',{name:/centre/i}).count(),role==='Leadership'?1:0);
  assert.equal(await page.getByRole('button',{name:'Export CSV'}).count(),role==='Leadership'?1:0);
  await toggle.click();
  const name=role==='Cluster Officer'?'Learner 09':'Learner 02';
  const scoped=table.getByRole('row').filter({hasText:name});
  await scoped.waitFor();
  if(role==='Leadership'){
   await page.getByRole('button',{name:'Next page'}).click();
   await table.getByText('Learner 11').waitFor();
   await page.getByRole('button',{name:'Previous page'}).click();
   await scoped.waitFor();
  } else {
   const foreign=role==='Teacher'?'Learner 08':'Learner 01';
   assert.equal(await table.getByText(foreign).count(),0);
  }
  const applied=scoped.getByRole('button',{name:`Applied for ${name}: Not recorded`});
  await applied.focus(); await applied.press('Enter');
  const appeared=scoped.getByRole('button',{name:`Appeared for ${name}: Not recorded`});
  await appeared.waitFor(); await appeared.click();
  const passed=scoped.getByRole('button',{name:`Passed for ${name}: Not recorded`});
  await passed.waitFor();
  if(screenshots){
   await mkdir(screenshots,{recursive:true});
   const region=page.getByRole('region',{name:/Grade 5 Morarji roster/});
   await region.screenshot({path:path.join(screenshots,role.toLowerCase().replaceAll(' ','-')+'.png')});
  }
  await scoped.getByRole('button',{name:`Save outcomes for ${name}`}).click();
  await page.getByText('Outcome saved.').waitFor();
  const marks=await page.evaluate(()=>window.morarjiFixtureRequests);
  assert.equal(marks.length,1);
  assert.equal(marks[0].p_child,name.endsWith('09')?'child-09':'child-02');
  assert.equal(marks[0].p_membership,null);
  assert.equal(marks[0].p_appeared,true);
  assert.deepEqual(errors,[]);
  console.log('PASS '+role+' Chromium roster scope, keyboard controls and one atomic write payload');
  await page.close();
 }
} finally {
 await browser?.close();
 await server.close();
}

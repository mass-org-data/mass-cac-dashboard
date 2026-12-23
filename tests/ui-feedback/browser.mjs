import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({configFile:false,root,plugins:[react(),tailwind()],optimizeDeps:{entries:['tests/ui-feedback/browser.html']},server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
let browser;
const errors = [];
try {
  console.log('Starting local UI fixture server');
  await server.listen();
  console.log('Starting isolated Chromium session');
  browser = await chromium.launch({headless:true,timeout:30000,executablePath:process.env.MASS_CHROMIUM_EXECUTABLE || undefined});
  const url = `http://127.0.0.1:${server.httpServer.address().port}/tests/ui-feedback/browser.html`;
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  page.setDefaultNavigationTimeout(15000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  for (const width of [320,390,768,1360]) {
    await page.setViewportSize({width,height:900});
    await page.goto(`${url}?view=charts`);
    const charts = page.getByRole('img');
    await charts.first().waitFor();
    await page.getByRole('button', {name:'Change filter'}).click();
    await page.getByRole('img', {name:/Training 31/}).waitFor();
    const geometry = await charts.evaluateAll(nodes => nodes.map(node => {
      const scroll = node.parentElement;
      return {width:node.getBoundingClientRect().width, container:scroll.clientWidth, viewWidth:node.viewBox.baseVal.width, font:Number(node.querySelector('text').getAttribute('font-size'))};
    }));
    for (const chart of geometry) {
      assert.ok(chart.width >= chart.container - 2, 'chart uses its available width');
      assert.ok(Math.abs(chart.width - chart.viewWidth) < 3, 'labels stay at their readable size');
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no page overflow');
    if (process.env.MASS_UI_SCREENSHOTS && [320,1360].includes(width)) {
      await mkdir(process.env.MASS_UI_SCREENSHOTS, {recursive:true});
      await page.screenshot({path:path.join(process.env.MASS_UI_SCREENSHOTS, `charts-${width}.png`),fullPage:true});
    }
    const issue = page.getByRole('link', {name:/Report Issues/});
    assert.equal(await issue.getAttribute('target'), '_blank');
    assert.equal(await issue.getAttribute('rel'), 'noopener noreferrer');
    for (const role of ['Leadership','Cluster Officer','Teacher']) {
      await page.goto(`${url}?view=attendance&role=${encodeURIComponent(role)}`);
      await page.getByText('Synthetic Learner', {exact:true}).waitFor();
      const shift = await page.getByRole('combobox', {name:/^Shift/}).boundingBox();
      const date = await page.getByLabel('Date', {exact:true}).boundingBox();
      assert.ok(Math.abs(shift.y - date.y) < 2, 'shift and date share a row');
      assert.ok(shift.height >= 44 && date.height >= 44, 'touch target sizes');
      const present = await page.getByRole('button',{name:'Present: Synthetic Learner',exact:true}).boundingBox();
      const absent = await page.getByRole('button',{name:'Absent: Synthetic Learner',exact:true}).boundingBox();
      assert.ok(Math.abs(present.y - absent.y) < 2, 'P/A controls share a row');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const dialog = page.getByRole('dialog');
      assert.ok(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth + 1), 'dialog contains its content');
      if (process.env.MASS_UI_SCREENSHOTS && width === 320 && role === 'Leadership') await page.screenshot({path:path.join(process.env.MASS_UI_SCREENSHOTS,'attendance-320.png')});
      if (role === 'Teacher') assert.equal(await page.getByRole('combobox', {name:'Centre'}).count(),0);
      await page.goto(`${url}?view=assessment&role=${encodeURIComponent(role)}`);
      const lookup = page.getByRole('combobox', {name:'Centre / village'});
      if (role !== 'Teacher') {
        await lookup.fill('34');
        const option = page.getByRole('option', {name:'Synthetic Centre 34'});
        await option.click();
        assert.equal(await lookup.inputValue(),'Synthetic Centre 34');
      } else assert.equal(await lookup.count(),0);
      await page.getByRole('combobox', {name:/^Shift/}).selectOption('Morning');
      await page.getByLabel('Assessment date').fill('2026-11-14');
      await page.getByRole('button',{name:'Continue',exact:true}).click();
      await page.getByText('No students', {exact:false}).waitFor();
      const requests = await page.evaluate(() => window.uiFeedbackRequests);
      assert.equal(requests[0][0], role === 'Teacher' ? 'c0' : 'c34');
    }
    console.log(`PASS ${width}px: chart width/values, navigation link, attendance layout and scoped marks selection for three role fixtures`);
  }
  await page.setViewportSize({width:1360,height:900});
  await page.goto(`${url}?view=admin`);
  await page.getByRole('tab',{name:'Donor Management'}).click();
  await page.getByRole('button',{name:'Manage donor assignment'}).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox',{name:/^Centre/}).selectOption('c0');
  await dialog.getByRole('combobox',{name:/^Donor/}).selectOption('d1');
  await dialog.getByRole('button',{name:'Confirm change'}).click();
  await dialog.waitFor({state:'hidden'});
  await page.getByRole('button',{name:'Manage donor assignment'}).click();
  dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox',{name:/^Centre/}).selectOption('c0');
  assert.equal(await dialog.getByRole('combobox',{name:/^Donor/}).inputValue(),'d1');
  assert.equal((await page.evaluate(() => window.uiFeedbackRequests)).length,1);
  for (const width of [320,1360]) {
    await page.setViewportSize({width,height:900});
    await page.goto(`${url}?view=bands`);
    for (const caption of ['score','days']) {
      const table = page.getByRole('table',{name:caption,exact:true});
      const strong = table.getByRole('row').filter({hasText:'Student 3'});
      await strong.waitFor();
      const colours = await strong.evaluate(row => ({background:getComputedStyle(row).backgroundColor,text:getComputedStyle(row).color,cells:[...row.cells].map(cell => getComputedStyle(cell).color),detail:getComputedStyle(row.querySelector('span')).color}));
      assert.notEqual(colours.background,'rgba(0, 0, 0, 0)');
      assert.ok((await strong.getAttribute('class')).includes('text-green-950'));
      assert.ok(!(await strong.getAttribute('class')).includes('bg-green-'));
      assert.notEqual(colours.text,'rgb(255, 255, 255)');
      assert.ok(colours.cells.every(colour => colour === colours.text));
      assert.equal(colours.detail,colours.text);
      assert.ok((await strong.getAttribute('class')).includes('odd:bg-white'));
      const missing = table.getByRole('row').filter({hasText:'Student 4'});
      assert.ok((await missing.getAttribute('class')).includes('odd:bg-white'));
      const zero = table.getByRole('row').filter({hasText:'Student 0'});
      assert.equal(await zero.evaluate(row => getComputedStyle(row).backgroundColor), await missing.evaluate(row => getComputedStyle(row).backgroundColor));
      assert.notEqual(await zero.evaluate(row => getComputedStyle(row).color), await missing.evaluate(row => getComputedStyle(row).color));
      const contrasts = await table.locator('tbody tr').evaluateAll(rows => {
        const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d');
        const luminance = colour => {
          ctx.fillStyle = colour; ctx.fillRect(0,0,1,1);
          const linear = [...ctx.getImageData(0,0,1,1).data].slice(0,3).map(v => {const c=v/255;return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4;});
          return linear[0]*0.2126+linear[1]*0.7152+linear[2]*0.0722;
        };
        return rows.map(row => {const style=getComputedStyle(row),a=luminance(style.color),b=luminance(style.backgroundColor);return(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);});
      });
      assert.ok(contrasts.every(ratio => ratio >= 4.5), `readable text contrast: ${contrasts.join(', ')}`);
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  console.log('PASS score/day text colours across rows, unchanged zebra backgrounds, neutral missing rows and contained tables');
  assert.deepEqual(errors,[]);
  console.log('PASS donor save/reopen with one versioned request; no browser errors');
} finally {
  await browser?.close();
  await server.close();
}

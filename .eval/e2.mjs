import { chromium, devices } from 'playwright-core';
import { buildScratch, serve, chromiumLaunch, vendor, STORAGE_KEY } from '../tests/harness.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const ROOT='/home/user/705-v1';
const SHOT='/tmp/claude-0/-home-user-705-v1/9bfed4f2-bd70-54e6-9552-aca5bb1bf3ac/scratchpad/';
vendor(ROOT);
const SCRATCH = mkdtempSync(tmpdir()+'/eval-');
buildScratch(ROOT, SCRATCH);
const { server, url } = await serve(ROOT, SCRATCH);
const browser = await chromium.launch(chromiumLaunch());
const ctx = await browser.newContext({...devices['iPhone 13'], timezoneId:'America/New_York'});
const page = await ctx.newPage();
await page.addInitScript(([k,v])=>{ try{localStorage.setItem(k,JSON.stringify(v));}catch(_){} },
  [STORAGE_KEY, {setupComplete:true, baseRate:62}]);
await page.route('**/rest/v1/**', r=>r.fulfill({status:201,contentType:'application/json',body:''}));
await page.goto(url, {waitUntil:'domcontentloaded'});
await page.waitForSelector('.cell[data-date]', {timeout:20000});

const read = async (tag)=>{
  const h = await page.locator('.wk-hint').count() ? (await page.locator('.wk-hint').first().innerText()).replace(/\n/g,' ') : '(NO HINT)';
  const lit = await page.$$eval('.chips-grid .chip-sel.on .lines span:first-child', e=>e.map(x=>x.textContent));
  const prev = await page.locator('.sheet .preview').count() ? (await page.locator('.sheet .preview').innerText()).replace(/\n/g,' | ') : '-';
  console.log(`[${tag}] lit=${JSON.stringify(lit)}  hint="${h}"  prev="${prev}"`);
};
const open = async (d)=>{ await page.click(`.cell[data-date="${d}"]`); await page.waitForTimeout(800); };
const close = async ()=>{ const b=page.locator('.sheet .back'); if(await b.count()) await b.first().click(); await page.waitForTimeout(500); };
const start = async (v)=>{ const i=page.locator('.sheet input[type=time]'); await i.fill(v); await page.waitForTimeout(600); };

// --- Saturday default
await open('2026-12-05'); await read('SAT open');
// type 7am
await start('07:00'); await read('SAT 07:00');
await page.locator('.wk-hint').first().scrollIntoViewIfNeeded().catch(()=>{});
await page.screenshot({path:SHOT+'e2-sat-7am.png'});
// late start
await start('19:00'); await read('SAT 19:00');
await start('23:30'); await read('SAT 23:30');
await start('12:00'); await read('SAT 12:00 noon');
await start('17:00'); await read('SAT 17:00');
await start('05:00'); await read('SAT 05:00');
await start('');     await read('SAT cleared');
// tap the hint
await start('07:00'); await read('SAT 07:00 again');
await page.locator('.wk-hint').first().click(); await page.waitForTimeout(600); await read('SAT after tap');
await page.screenshot({path:SHOT+'e2-sat-after-tap.png'});
await close();

// --- Sunday
await open('2026-12-06'); await read('SUN open');
await start('07:00'); await read('SUN 07:00');
await close();

// --- weekday
await open('2026-12-08'); await read('TUE open');
await start('07:00'); await read('TUE 07:00');
await close();

// --- Saturday, I pick a type myself first
await open('2026-12-12'); await read('SAT2 open');
await page.getByRole('button',{pressed:false}).filter({hasText:'Day (regular)'}).first().click();
await page.waitForTimeout(500); await read('SAT2 picked Day');
await start('07:00'); await read('SAT2 picked Day + 07:00');
await start('22:00'); await read('SAT2 picked Day + 22:00');
await close();

await browser.close(); server.close(); rmSync(SCRATCH,{recursive:true,force:true});

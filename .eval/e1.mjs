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
const dates = await page.$$eval('.cell[data-date]', els=>els.map(e=>e.dataset.date));
console.log('CELLS', dates[0], '->', dates[dates.length-1], 'n='+dates.length);
await page.screenshot({path:SHOT+'e1-home.png', fullPage:false});
// open Saturday Dec 5
await page.click('.cell[data-date="2026-12-05"]');
await page.waitForTimeout(900);
await page.screenshot({path:SHOT+'e1-sat.png'});
const txt = await page.evaluate(()=>{
  const s=document.querySelector('.sheet'); return s? s.innerText : '(no .sheet)';
});
console.log('--- SAT SHEET ---\n'+txt);
const html = await page.evaluate(()=>{const s=document.querySelector('.sheet');return s?s.innerHTML.slice(0,6000):''});
console.log('--- HTML head ---\n'+html);
await browser.close(); server.close(); rmSync(SCRATCH,{recursive:true,force:true});

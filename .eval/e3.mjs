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
const hint = async ()=> (await page.locator('.wk-hint').count()) ? (await page.locator('.wk-hint').first().innerText()).replace(/\n/g,' ') : '(NO HINT)';
await page.click('.cell[data-date="2026-12-05"]'); await page.waitForTimeout(900);
const i = page.locator('.sheet input[type=time]');
for (const t of ['00:30','02:00','03:00','04:00','04:30','06:00','11:00','13:00','14:00','15:00','16:00','16:30','17:30','18:00','18:30','19:00','20:00']) {
  await i.fill(t); await page.waitForTimeout(250);
  console.log(t.padEnd(6), await hint());
}
// geometry: where is the hint vs the time input vs viewport, after focusing the time field
await i.fill('07:00'); await page.waitForTimeout(400);
const g = await page.evaluate(()=>{
  const h=document.querySelector('.wk-hint'), t=document.querySelector('.sheet input[type=time]'), s=document.querySelector('.sheet');
  const r=e=>e?{top:Math.round(e.getBoundingClientRect().top),bot:Math.round(e.getBoundingClientRect().bottom)}:null;
  return {hint:r(h), time:r(t), vh:innerHeight, sheetScroll:s?{top:Math.round(s.scrollTop),h:s.clientHeight,sh:s.scrollHeight}:null};
});
console.log('GEO', JSON.stringify(g));
await page.screenshot({path:SHOT+'e3-viewport-after-7am.png'});
// scroll the sheet to the time field and shoot
await i.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
await page.screenshot({path:SHOT+'e3-at-time-field.png'});
// now scroll hint into view
await page.locator('.wk-hint').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
await page.screenshot({path:SHOT+'e3-hint-visible.png'});
// clicking hint then re-typing a night time: does it re-offer?
await page.locator('.wk-hint').first().click(); await page.waitForTimeout(500);
console.log('after tap ->', await hint());
await i.fill('19:00'); await page.waitForTimeout(500);
console.log('weekend-day lit + 19:00 ->', await hint());
await browser.close(); server.close(); rmSync(SCRATCH,{recursive:true,force:true});

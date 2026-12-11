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
  [STORAGE_KEY, {setupComplete:true, baseRate:62,
    shifts:{'2026-12-12':[{id:'x1',hours:12,shiftType:'night'}]}}]);
await page.route('**/rest/v1/**', r=>r.fulfill({status:201,contentType:'application/json',body:''}));
await page.goto(url, {waitUntil:'domcontentloaded'});
await page.waitForSelector('.cell[data-date]', {timeout:20000});
const hint = async ()=> (await page.locator('.wk-hint').count()) ? (await page.locator('.wk-hint').first().innerText()).replace(/\n/g,' ') : '(NO HINT)';
const sheetTxt = async ()=> (await page.locator('.sheet').innerText()).split('\n').slice(0,8).join(' / ');

// Day that already has a shift
await page.click('.cell[data-date="2026-12-12"]'); await page.waitForTimeout(900);
console.log('EXISTING SAT sheet:', await sheetTxt());
console.log('EXISTING SAT hint:', await hint());
await page.screenshot({path:SHOT+'e4-existing.png'});
const add = page.locator('.sheet').getByText('+ Add to this day');
if (await add.count()) { await add.first().click(); await page.waitForTimeout(700);
  console.log('after +Add hint:', await hint());
  const i = page.locator('.sheet input[type=time]');
  if (await i.count()) { await i.fill('07:00'); await page.waitForTimeout(500); console.log('after +Add 07:00 hint:', await hint()); }
}
// partial typing via keyboard on a clean Saturday
await page.locator('.sheet .back').first().click().catch(()=>{}); await page.waitForTimeout(500);
await page.click('.cell[data-date="2026-12-19"]'); await page.waitForTimeout(900);
const i2 = page.locator('.sheet input[type=time]');
await i2.click();
await page.keyboard.type('0'); await page.waitForTimeout(400); console.log('typed "0":', await hint());
await page.keyboard.type('7'); await page.waitForTimeout(400); console.log('typed "07":', await hint());
await page.keyboard.type('3'); await page.waitForTimeout(400); console.log('typed "07:3":', await hint());
await page.keyboard.type('0'); await page.waitForTimeout(400); console.log('typed "07:30":', await hint());
await page.keyboard.type('AM'); await page.waitForTimeout(400); console.log('AM:', await hint(), await i2.inputValue());
// 16h night-ish
await i2.fill('18:45'); await page.waitForTimeout(400); console.log('18:45 (classic night report time):', await hint());
await browser.close(); server.close(); rmSync(SCRATCH,{recursive:true,force:true});

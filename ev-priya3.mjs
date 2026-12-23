import { chromium, devices } from 'playwright-core';
import { vendor, buildScratch, serve, SEEDED_STATE, STORAGE_KEY, chromiumLaunch } from './tests/harness.mjs';
import os from 'node:os'; import path from 'node:path'; import fs from 'node:fs';
const ROOT='/home/user/705-v1';
const SHOTS='/tmp/claude-0/-home-user-705-v1/7ea10310-2af0-5b29-908b-5c9b2657f845/scratchpad/shots';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ev-'));
vendor(ROOT); buildScratch(ROOT,tmp);
const {url,server}=await serve(ROOT,tmp);
const browser=await chromium.launch(chromiumLaunch());
const DAY='2026-12-10';
const L={night:{name:'Night shift differential premium',amount:10,type:'flat',active:true}};
async function open(width,height,diffs){
  const cx=await browser.newContext({...devices['iPhone 13'],viewport:{width,height},timezoneId:'America/New_York'});
  const pg=await cx.newPage();
  const state={...SEEDED_STATE, baseRate:62, shifts:{ [DAY]: [
    {id:1, shiftType:'night', hours:12, bonusType:'none', customBonus:0, isOvertime:false, start:'19:00'},
    {id:2, shiftType:'base',  hours:8,  bonusType:'none', customBonus:0, isOvertime:false}]}};
  if(diffs) state.differentials={...(SEEDED_STATE.differentials||{}), ...diffs};
  await pg.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}},[STORAGE_KEY,state]);
  await pg.goto(url,{waitUntil:'domcontentloaded'});
  await pg.waitForSelector('.avatar',{timeout:20000});
  await pg.click(`.cell[data-date="${DAY}"]`);
  await pg.waitForSelector('.sheet.sheet-col .preview',{timeout:20000});
  await pg.waitForTimeout(420);
  return {cx,pg};
}
const rows=pg=>pg.$$eval('.sheet-scroll .row-item',ns=>ns.map(n=>n.innerText.replace(/\n/g,'|')));
const undos=pg=>pg.$$eval('.undo-row',ns=>ns.map(n=>n.innerText.replace(/\n/g,' / ')));

// 1. 320 default: real tap 14px below Undo
{
 console.log('\n### 320 default: real tap 14px below Undo centre');
 const {cx,pg}=await open(320,568);
 await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(300);
 const r=await pg.locator('.undo-link').boundingBox();
 console.log('undo box',JSON.stringify(r));
 await pg.mouse.click(r.x+r.width/2, r.y+r.height+14);
 await pg.waitForTimeout(350);
 console.log('rows after:',JSON.stringify(await rows(pg)));
 console.log('undo lines after:',JSON.stringify(await undos(pg)));
 await pg.screenshot({path:`${SHOTS}/G-320-overshoot.png`});
 await cx.close();
}
// 2. 320 default: tap at undo bottom+6 (just past the pill)
{
 console.log('\n### 320 default: tap 6px below Undo');
 const {cx,pg}=await open(320,568);
 await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(300);
 const r=await pg.locator('.undo-link').boundingBox();
 await pg.mouse.click(r.x+r.width/2, r.y+r.height+6);
 await pg.waitForTimeout(350);
 console.log('rows:',JSON.stringify(await rows(pg)),'undos:',JSON.stringify(await undos(pg)));
 await cx.close();
}
// 3. long name 390: tap 2px below Undo
{
 console.log('\n### 390 long name: tap 2px below Undo');
 const {cx,pg}=await open(390,664,L);
 await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(300);
 const r=await pg.locator('.undo-link').boundingBox();
 console.log('undo box',JSON.stringify(r));
 await pg.mouse.click(r.x+r.width/2, r.y+r.height+2);
 await pg.waitForTimeout(400);
 console.log('heading:',await pg.locator('.sheet-h').innerText());
 console.log('primary:',await pg.locator('.sheet .btn-primary').innerText());
 console.log('rows:',JSON.stringify(await rows(pg)));
 await pg.screenshot({path:`${SHOTS}/H-390L-below.png`});
 await cx.close();
}
// 4. order after remove-both-undo-both, on screen
{
 console.log('\n### order after two removes + two undos');
 const {cx,pg}=await open(390,664);
 console.log('before:',JSON.stringify(await rows(pg)));
 await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(200);
 await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(200);
 await pg.locator('.undo-link').first().click(); await pg.waitForTimeout(200);
 await pg.locator('.undo-link').first().click(); await pg.waitForTimeout(250);
 console.log('after undo both:',JSON.stringify(await rows(pg)));
 await pg.screenshot({path:`${SHOTS}/I-order.png`});
 await cx.close();
}
// 5. accessibility: focus after pressing Undo, aria
{
 console.log('\n### a11y after Undo');
 const {cx,pg}=await open(390,664);
 await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(250);
 const a=await pg.evaluate(()=>{const e=document.querySelector('.undo-link');const p=e.closest('[role],[aria-live]');
   return {label:e.getAttribute('aria-label'),txt:e.innerText,parentRole:p&&p.getAttribute('role'),parentLive:p&&p.getAttribute('aria-live'),active:document.activeElement.tagName+'.'+document.activeElement.className};});
 console.log(JSON.stringify(a));
 await pg.locator('.undo-link').click(); await pg.waitForTimeout(250);
 console.log('focus after undo:',await pg.evaluate(()=>document.activeElement.tagName+'.'+document.activeElement.className));
 const live=await pg.evaluate(()=>[...document.querySelectorAll('[role=status]')].map(n=>n.innerText));
 console.log('status regions after undo:',JSON.stringify(live));
 await cx.close();
}
// 6. scroll: is the undo line still reachable after scrolling to the save button?
{
 console.log('\n### scroll position of undo vs save');
 const {cx,pg}=await open(320,568);
 await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(250);
 const info=await pg.evaluate(()=>{const sc=document.querySelector('.sheet-scroll');
   const u=document.querySelector('.undo-link').getBoundingClientRect();
   const b=document.querySelector('.sheet .btn-primary').getBoundingClientRect();
   return {scrollTop:sc.scrollTop,scrollH:sc.scrollHeight,clientH:sc.clientHeight,undoY:u.y,saveY:b.y,vh:innerHeight};});
 console.log(JSON.stringify(info));
 await cx.close();
}
await browser.close(); server.close();

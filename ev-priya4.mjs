import { chromium, devices } from 'playwright-core';
import { vendor, buildScratch, serve, SEEDED_STATE, STORAGE_KEY, chromiumLaunch } from './tests/harness.mjs';
import os from 'node:os'; import path from 'node:path'; import fs from 'node:fs';
const ROOT='/home/user/705-v1';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ev-'));
vendor(ROOT); buildScratch(ROOT,tmp);
const {url,server}=await serve(ROOT,tmp);
const browser=await chromium.launch(chromiumLaunch());
const cx=await browser.newContext({...devices['iPhone 13'],viewport:{width:390,height:664},timezoneId:'America/New_York'});
const pg=await cx.newPage();
await pg.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}},[STORAGE_KEY,
 {...SEEDED_STATE,baseRate:62,shifts:{'2026-12-10':[
  {id:1,shiftType:'night',hours:12,bonusType:'none',customBonus:0,isOvertime:false,start:'19:00'},
  {id:2,shiftType:'base',hours:8,bonusType:'none',customBonus:0,isOvertime:false}]}}]);
await pg.goto(url,{waitUntil:'domcontentloaded'});
await pg.waitForSelector('.avatar'); await pg.click('.cell[data-date="2026-12-10"]');
await pg.waitForSelector('.sheet.sheet-col .preview'); await pg.waitForTimeout(420);
await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(300);
const s=await pg.evaluate(()=>{const e=document.querySelector('.undo-t');const cs=getComputedStyle(e);
 return {color:cs.color,fs:cs.fontSize,fw:cs.fontWeight,op:cs.opacity};});
console.log('undo-t style',JSON.stringify(s));
// sample real pixels: text vs background around the sentence
const box=await pg.locator('.undo-t').boundingBox();
const shot=await pg.screenshot({clip:{x:box.x,y:box.y,width:box.width,height:box.height}});
fs.writeFileSync('/tmp/claude-0/-home-user-705-v1/7ea10310-2af0-5b29-908b-5c9b2657f845/scratchpad/shots/undo-t.png',shot);
// keyboard reachability: tab order
const tabs=await pg.evaluate(()=>{
 const f=[...document.querySelectorAll('.sheet button, .sheet input, .sheet [tabindex]')].filter(e=>e.offsetParent!==null);
 return f.slice(0,8).map(e=>e.tagName+'.'+e.className+' "'+(e.innerText||e.getAttribute('aria-label')||'').slice(0,28)+'"');});
console.log('first focusables in sheet:',JSON.stringify(tabs,null,1));
await browser.close(); server.close();

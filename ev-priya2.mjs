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

async function open(width,height,diffs,shifts){
  const cx=await browser.newContext({...devices['iPhone 13'],viewport:{width,height},timezoneId:'America/New_York'});
  const pg=await cx.newPage();
  const state={...SEEDED_STATE, baseRate:62, shifts:{ [DAY]: shifts||[
    {id:1, shiftType:'night', hours:12, bonusType:'none', customBonus:0, isOvertime:false, start:'19:00'},
    {id:2, shiftType:'base',  hours:8,  bonusType:'none', customBonus:0, isOvertime:false}
  ]}};
  if(diffs) state.differentials={...(SEEDED_STATE.differentials||{}), ...diffs};
  await pg.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}},[STORAGE_KEY,state]);
  await pg.goto(url,{waitUntil:'domcontentloaded'});
  await pg.waitForSelector('.avatar',{timeout:20000});
  await pg.click(`.cell[data-date="${DAY}"]`);
  await pg.waitForSelector('.sheet.sheet-col .preview',{timeout:20000});
  await pg.waitForTimeout(420);
  return {cx,pg};
}
const blob=pg=>pg.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}').shifts,STORAGE_KEY);
const geom=pg=>pg.evaluate(()=>{
  const g=s=>{const e=document.querySelector(s);return e?{...e.getBoundingClientRect().toJSON(),txt:e.innerText}:null;};
  return {undoRow:g('.undo-row'),undoT:g('.undo-t'),undoLink:g('.undo-link'),
    rows:[...document.querySelectorAll('.sheet-scroll .row-item')].map(n=>({t:n.innerText.replace(/\n/g,'|'),r:n.getBoundingClientRect().toJSON()})),
    edits:[...document.querySelectorAll('.sheet-scroll .edit-link')].map(n=>n.getBoundingClientRect().toJSON()),
    rems:[...document.querySelectorAll('.sheet-scroll .danger-link')].map(n=>n.getBoundingClientRect().toJSON())};
});

function section(t){console.log('\n################ '+t);}

// --- A: does Undo restore, at 390
{
 section('A 390 undo restores');
 const {cx,pg}=await open(390,664);
 const before=await blob(pg);
 await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(250);
 console.log('after remove, list rows:',(await geom(pg)).rows.map(r=>r.t));
 await pg.locator('.undo-link').click(); await pg.waitForTimeout(250);
 const g=await geom(pg);
 console.log('after undo rows:',g.rows.map(r=>r.t),'undoRow present:',!!g.undoRow);
 await pg.locator('.sheet .btn-primary').click(); await pg.waitForTimeout(900);
 const after=await blob(pg);
 console.log('blob before:',JSON.stringify(before));
 console.log('blob after undo+save:',JSON.stringify(after));
 console.log('identical:', JSON.stringify(before)===JSON.stringify(after));
 await cx.close();
}
// --- B: close with X after remove (no undo)
{
 section('B 390 remove then X close');
 const {cx,pg}=await open(390,664);
 await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(250);
 const clicked=await pg.locator('.sheet-h .back[aria-label="Close"]').count();
 console.log('X selector count',clicked);
 await pg.locator('.sheet-h .back[aria-label="Close"]').click(); await pg.waitForTimeout(1100);
 console.log('sheet open?',await pg.locator('.sheet.sheet-col').count());
 const t=await pg.evaluate(()=>{const e=document.querySelector('.toast');return e?{txt:e.innerText,btns:[...e.querySelectorAll('button')].map(b=>b.innerText)}:null;});
 console.log('toast:',JSON.stringify(t));
 console.log('blob after X:',JSON.stringify(await blob(pg)));
 await pg.screenshot({path:`${SHOTS}/B-after-X.png`});
 await cx.close();
}
// --- C: remove then Save changes (commit)
{
 section('C 390 remove then Save');
 const {cx,pg}=await open(390,664);
 await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(250);
 await pg.locator('.sheet .btn-primary').click(); await pg.waitForTimeout(900);
 const t=await pg.evaluate(()=>{const e=document.querySelector('.toast');return e?{txt:e.innerText,btns:[...e.querySelectorAll('button')].map(b=>b.innerText)}:null;});
 console.log('toast:',JSON.stringify(t));
 console.log('blob:',JSON.stringify(await blob(pg)));
 await cx.close();
}
// --- D: geometry + overlap + hit sweep, all 4 configs
for(const [w,h,dl,lbl] of [[390,664,null,'390'],[320,568,null,'320'],[390,664,L,'390L'],[320,568,L,'320L']]){
 section('D geometry '+lbl);
 const {cx,pg}=await open(w,h,dl);
 await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(300);
 const g=await geom(pg);
 console.log('undoRow',JSON.stringify(g.undoRow&&{y:g.undoRow.y,h:g.undoRow.height,x:g.undoRow.x,w:g.undoRow.width}));
 console.log('undoT  ',JSON.stringify(g.undoT&&{y:g.undoT.y,h:g.undoT.height,x:g.undoT.x,w:g.undoT.width,txt:g.undoT.txt}));
 console.log('undoLink',JSON.stringify(g.undoLink&&{y:g.undoLink.y,h:g.undoLink.height,x:g.undoLink.x,w:g.undoLink.width}));
 if(g.undoT&&g.undoLink){
   const ov=Math.min(g.undoT.bottom,g.undoLink.bottom)-Math.max(g.undoT.top,g.undoLink.top);
   const ox=Math.min(g.undoT.right,g.undoLink.right)-Math.max(g.undoT.left,g.undoLink.left);
   console.log('TEXT/BUTTON overlap  vertical:',ov.toFixed(2),'horizontal:',ox.toFixed(2));
 }
 const surv=g.rows.find(r=>/Day \(regular\)/.test(r.t));
 if(surv&&g.undoLink) console.log('gap undoLink.bottom -> survivor row top:',(surv.r.top-g.undoLink.bottom).toFixed(2));
 if(g.rems[0]&&g.undoLink) console.log('gap undoLink.bottom -> survivor Remove top:',(g.rems[0].top-g.undoLink.bottom).toFixed(2),'x overlap:',(Math.min(g.rems[0].right,g.undoLink.right)-Math.max(g.rems[0].left,g.undoLink.left)).toFixed(2));
 const sweep=await pg.evaluate(()=>{
   const el=document.querySelector('.undo-link'); const r=el.getBoundingClientRect();
   const hit=(x,y)=>{const e=document.elementFromPoint(x,y);return e?e.tagName+'.'+(e.className||''):'null';};
   const o={inside:[],below:[],above:[],right:[]};
   for(let i=0;i<=10;i++){const x=r.left+ r.width*i/10; o.inside.push([Math.round(x),hit(Math.min(x,r.right-0.5),r.top+r.height/2)]);}
   for(const d of [1,3,6,10,14,20]) o.below.push([d,hit(r.left+r.width/2,r.bottom+d)]);
   for(const d of [1,3,6,10,14,20]) o.above.push([d,hit(r.left+r.width/2,r.top-d)]);
   for(const d of [2,6,12,24]) o.right.push([d,hit(r.right+d,r.top+r.height/2)]);
   return o;
 });
 console.log('sweep',JSON.stringify(sweep));
 // contrast of undo text on its bg
 const cc=await pg.evaluate(()=>{const e=document.querySelector('.undo-link');const cs=getComputedStyle(e);return {color:cs.color,bg:cs.backgroundColor,bc:cs.borderColor,fs:cs.fontSize,fw:cs.fontWeight};});
 console.log('style',JSON.stringify(cc));
 await pg.screenshot({path:`${SHOTS}/D-${lbl}.png`});
 await cx.close();
}
// --- E: two removals ordering
{
 section('E 390 two removals order');
 const {cx,pg}=await open(390,664);
 await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(250);
 await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(250);
 const lines=await pg.$$eval('.undo-row',ns=>ns.map(n=>n.innerText.replace(/\n/g,' / ')));
 console.log('undo rows:',JSON.stringify(lines));
 await pg.screenshot({path:`${SHOTS}/E-two.png`});
 await pg.locator('.undo-link').first().click(); await pg.waitForTimeout(200);
 await pg.locator('.undo-link').first().click(); await pg.waitForTimeout(200);
 await pg.locator('.sheet .btn-primary').click(); await pg.waitForTimeout(900);
 console.log('blob after both undone+save:',JSON.stringify(await blob(pg)));
 await cx.close();
}
// --- F: single-shift day; what does preview/hero say
{
 section('F 390 single shift day remove');
 const {cx,pg}=await open(390,664,null,[{id:9,shiftType:'night',hours:12,bonusType:'none',customBonus:0,isOvertime:false,start:'19:00'}]);
 const heroBefore=await pg.evaluate(()=>document.body.innerText.split('\n').slice(0,14).join(' | '));
 await pg.locator('.sheet-scroll .danger-link').first().click(); await pg.waitForTimeout(300);
 const g=await geom(pg);
 console.log('rows now:',JSON.stringify(g.rows.map(r=>r.t)));
 console.log('preview:',await pg.locator('.sheet .preview').innerText());
 console.log('primary:',await pg.locator('.sheet .btn-primary').innerText());
 await pg.screenshot({path:`${SHOTS}/F-single.png`});
 await cx.close();
}
await browser.close(); server.close();

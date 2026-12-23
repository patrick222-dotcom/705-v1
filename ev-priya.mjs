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

async function run(width,height,label,diffs){
  const cx=await browser.newContext({...devices['iPhone 13'],viewport:{width,height},timezoneId:'America/New_York'});
  const pg=await cx.newPage();
  const state={...SEEDED_STATE, baseRate:62, shifts:{ [DAY]: [
    {id:1, shiftType:'night', hours:12, bonusType:'none', customBonus:0, isOvertime:false, start:'19:00'},
    {id:2, shiftType:'base',  hours:8,  bonusType:'none', customBonus:0, isOvertime:false}
  ]}};
  if(diffs) state.differentials={...(SEEDED_STATE.differentials||{}), ...diffs};
  await pg.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}},[STORAGE_KEY,state]);
  await pg.goto(url,{waitUntil:'domcontentloaded'});
  await pg.waitForSelector('.avatar',{timeout:20000});
  await pg.click(`.cell[data-date="${DAY}"]`);
  await pg.waitForSelector('.sheet.sheet-col .preview',{timeout:20000});
  await pg.waitForTimeout(400);
  const sc=pg.locator('.sheet-scroll');
  await pg.screenshot({path:`${SHOTS}/${label}-00-open.png`});
  // dump rows
  const rows=await pg.$$eval('.sheet-scroll .row-item',ns=>ns.map(n=>({t:n.innerText.replace(/\n/g,' | '),r:n.getBoundingClientRect().toJSON()})));
  console.log(`\n=== ${label} (${width}x${height}) rows before ===`);
  console.log(JSON.stringify(rows,null,1));
  // find Remove buttons
  const rem=await pg.$$eval('.sheet-scroll button', ns=>ns.map((n,i)=>({i,txt:n.innerText,cls:n.className,rect:n.getBoundingClientRect().toJSON()})).filter(o=>/remove/i.test(o.txt)));
  console.log('remove buttons:',JSON.stringify(rem));
  // click first Remove
  const removeBtn=pg.locator('.sheet-scroll button', {hasText:/^Remove$/}).first();
  const cnt=await pg.locator('.sheet-scroll .danger-link').count();
  console.log('danger-link count',cnt);
  const box=await pg.locator('.sheet-scroll .danger-link').first().boundingBox();
  console.log('first danger-link box',JSON.stringify(box));
  await pg.locator('.sheet-scroll .danger-link').first().click();
  await pg.waitForTimeout(350);
  await pg.screenshot({path:`${SHOTS}/${label}-01-removed.png`});
  const after=await pg.evaluate(()=>{
    const sc=document.querySelector('.sheet-scroll');
    const o={html_snip:'',items:[]};
    const nodes=sc.querySelectorAll('.row-item, .undo-row, .undo-link, [class*=undo]');
    nodes.forEach(n=>o.items.push({cls:n.className,tag:n.tagName,txt:n.innerText,rect:n.getBoundingClientRect().toJSON()}));
    const live=document.querySelectorAll('[role=status],[aria-live]');
    o.live=[...live].map(n=>({cls:n.className,role:n.getAttribute('role'),txt:n.innerText}));
    o.toast=document.querySelector('.toast')?document.querySelector('.toast').innerText:null;
    o.primary=document.querySelector('.sheet .btn-primary')?.innerText||null;
    return o;
  });
  console.log(`=== ${label} after remove ===`);
  console.log(JSON.stringify(after,null,1));
  // computed style of undo control
  const styleInfo=await pg.evaluate(()=>{
    const el=document.querySelector('.sheet-scroll .undo-link, .sheet-scroll [class*=undo] button, .sheet-scroll button.linklike');
    if(!el) return null;
    const cs=getComputedStyle(el);
    return {tag:el.tagName,cls:el.className,txt:el.innerText,color:cs.color,bg:cs.backgroundColor,border:cs.border,textDecoration:cs.textDecorationLine,fontSize:cs.fontSize,fontWeight:cs.fontWeight,padding:cs.padding,rect:el.getBoundingClientRect().toJSON()};
  });
  console.log('undo control style:',JSON.stringify(styleInfo,null,1));
  return {pg,cx};
}

const a=await run(390,664,'w390',null);
// hit test around undo
const ht=await a.pg.evaluate(()=>{
  const el=document.querySelector('.sheet-scroll .undo-link')||[...document.querySelectorAll('.sheet-scroll button')].find(b=>/undo|restore/i.test(b.innerText));
  if(!el) return 'no undo';
  const r=el.getBoundingClientRect();
  const out=[];
  for(let dx=0;dx<r.width;dx+=Math.max(1,Math.floor(r.width/12))){
    const e=document.elementFromPoint(r.left+dx, r.top+r.height/2);
    out.push({x:Math.round(r.left+dx),hit:e?e.tagName+'.'+e.className:'null'});
  }
  // below
  for(const dy of [2,6,10,14,20]){
    const e=document.elementFromPoint(r.left+r.width/2, r.bottom+dy);
    out.push({below:dy,hit:e?e.tagName+'.'+e.className:'null'});
  }
  for(const dy of [2,6,10,14,20]){
    const e=document.elementFromPoint(r.left+r.width/2, r.top-dy);
    out.push({above:dy,hit:e?e.tagName+'.'+e.className:'null'});
  }
  return out;
});
console.log('hit test 390:',JSON.stringify(ht,null,1));
await a.cx.close();

const b=await run(320,568,'w320',null);
await b.cx.close();

const c=await run(390,664,'w390-long',{night:{name:'Night shift differential premium',amount:10,type:'flat',active:true}});
await c.cx.close();

const d=await run(320,568,'w320-long',{night:{name:'Night shift differential premium',amount:10,type:'flat',active:true}});
await d.cx.close();

await browser.close(); server.close();

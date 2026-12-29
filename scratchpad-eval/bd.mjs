import { buildScratch, serve, STORAGE_KEY, chromiumLaunch } from '../tests/harness.mjs';
import { chromium, devices } from 'playwright-core';
const ROOT='/home/user/705-v1', SCRATCH='/home/user/705-v1/.eval-scratch';
buildScratch(ROOT, SCRATCH);
const { server, url } = await serve(ROOT, SCRATCH);
const browser = await chromium.launch(chromiumLaunch());
const st={ setupComplete:true, baseRate:62, payPeriodStart:'2026-12-22',
  shifts:{'2026-12-26':[{id:1,hours:12,shiftType:'weekend-eve',start:'19:00',bonus:'charge'}]}};
let s=777; const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};
const g=()=>{let u=0,v=0;while(u===0)u=rnd();while(v===0)v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
for (const [W,H] of [[390,844],[320,568]]) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId:'America/New_York', viewport:{width:W,height:H}, screen:{width:W,height:H} });
  const page = await ctx.newPage(); await page.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}},[STORAGE_KEY,st]);
  await page.goto(url+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('splash'),{timeout:15000}); await page.waitForTimeout(350);
  const b = await page.evaluate(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('full breakdown'));const r=e.getBoundingClientRect();return{cx:r.x+r.width/2,cy:r.y+r.height/2,w:r.width,h:r.height};});
  console.log(`\n390/320 ${W}x${H} breakdown link box ${b.w.toFixed(0)}x${b.h.toFixed(0)} centre (${b.cx.toFixed(0)},${b.cy.toFixed(0)})`);
  s=777; let open=0, tot=25, what={};
  for(let i=0;i<tot;i++){
    const dx=Math.round(g()*8), dy=Math.round(g()*8);
    const el = await page.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);return e?(e.getAttribute('aria-label')||e.className||e.tagName):'NULL';},[b.cx+dx,b.cy+dy]);
    await page.mouse.click(b.cx+dx,b.cy+dy); await page.waitForTimeout(140);
    const modal = await page.evaluate(()=>!!document.querySelector('.modal,[role=dialog]'));
    if(modal){open++; await page.keyboard.press('Escape'); await page.waitForTimeout(150);}
    else what[String(el).slice(0,20)]=(what[String(el).slice(0,20)]||0)+1;
  }
  console.log(`  sigma8 thumb: ${open}/${tot} opened the breakdown; misses landed on`, JSON.stringify(what));
  await ctx.close();
}
await browser.close(); server.close();

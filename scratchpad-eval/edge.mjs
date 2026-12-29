import { buildScratch, serve, STORAGE_KEY, chromiumLaunch } from '../tests/harness.mjs';
import { chromium, devices } from 'playwright-core';
const ROOT=process.env.SRC, SCRATCH=process.env.SCR, TAG=process.env.TAG;
buildScratch(ROOT, SCRATCH);
const { server, url } = await serve(ROOT, SCRATCH);
const browser = await chromium.launch(chromiumLaunch());
for (const [len,W,H] of [[7,320,568],[14,320,568],[7,390,844]]) {
  const st={ setupComplete:true, baseRate:62, payPeriodStart:'2026-12-22', payPeriodLength:len,
    shifts:{'2026-12-26':[{id:1,hours:12,shiftType:'weekend-eve',start:'19:00',bonus:'charge'}]}};
  const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId:'America/New_York', viewport:{width:W,height:H}, screen:{width:W,height:H} });
  const page = await ctx.newPage();
  await page.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}},[STORAGE_KEY,st]);
  await page.goto(url+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('splash'),{timeout:15000});
  await page.waitForTimeout(350);
  const o = await page.evaluate(()=>{
    const f=l=>[...document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===l);
    const n=f('Next pay period'), p=f('Previous pay period');
    const ar=e=>{const b=e.getBoundingClientRect();const s=getComputedStyle(e,'::after');const i=parseFloat(s.top);return {l:+(b.x+i).toFixed(1), r:+(b.right-i).toFixed(1)};};
    const lab=document.querySelector('.period span');
    const la=lab.getBoundingClientRect();
    const P=ar(p),N=ar(n);
    // mid-label hit test
    const mid=document.elementFromPoint(la.x+la.width/2, la.y+la.height/2);
    return {label:lab.innerText, labBox:`${la.x.toFixed(1)}-${la.right.toFixed(1)}`, prevHit:`${P.l}-${P.r}`, nextHit:`${N.l}-${N.r}`,
      gap:+(N.l-P.r).toFixed(1), midLabelEl: mid? (mid.getAttribute('aria-label')||mid.tagName+'.'+mid.className):'NULL',
      labelLeftEdgeEl: (e=>e?(e.getAttribute('aria-label')||e.tagName):'NULL')(document.elementFromPoint(la.x+2, la.y+la.height/2)),
      labelRightEdgeEl:(e=>e?(e.getAttribute('aria-label')||e.tagName):'NULL')(document.elementFromPoint(la.right-2, la.y+la.height/2))};
  });
  console.log(`${TAG} len${len} ${W}x${H}`, JSON.stringify(o));
  await ctx.close();
}
await browser.close(); server.close();

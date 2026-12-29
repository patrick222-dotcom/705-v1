import { buildScratch, serve, STORAGE_KEY, chromiumLaunch } from '../tests/harness.mjs';
import { chromium, devices } from 'playwright-core';
const ROOT=process.env.SRC, SCRATCH=process.env.SCR, TAG=process.env.TAG;
buildScratch(ROOT, SCRATCH);
const { server, url } = await serve(ROOT, SCRATCH);
const browser = await chromium.launch(chromiumLaunch());
const st={ setupComplete:true, baseRate:62, payPeriodStart:'2026-12-22',
  shifts:{'2026-12-26':[{id:1,hours:12,shiftType:'weekend-eve',start:'19:00',bonus:'charge'}]}};
for (const [W,H] of [[390,844],[320,568]]) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId:'America/New_York', viewport:{width:W,height:H}, screen:{width:W,height:H} });
  const page = await ctx.newPage(); await page.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}},[STORAGE_KEY,st]);
  await page.goto(url+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('splash'),{timeout:15000}); await page.waitForTimeout(350);
  const o = await page.evaluate(()=>{
    const out=[];
    document.querySelectorAll('button,[role=button]').forEach(e=>{
      const b=e.getBoundingClientRect(); if(b.width<1) return;
      if(b.height>=44 && b.width>=44) return;
      const s=getComputedStyle(e,'::after'); const ins=(s.content&&s.content!=='none')?parseFloat(s.top)||0:0;
      const eh=b.height-2*ins, ew=b.width-2*ins;
      out.push(`${(e.getAttribute('aria-label')||e.innerText||'').trim().slice(0,24).padEnd(25)} box ${b.width.toFixed(0)}x${b.height.toFixed(0)}  after_inset ${ins}  effective ${ew.toFixed(0)}x${eh.toFixed(0)}`);
    });
    return out;
  });
  console.log(`\n${TAG} ${W}x${H} controls under 44px:`); o.forEach(x=>console.log('  ',x));
  await ctx.close();
}
await browser.close(); server.close();

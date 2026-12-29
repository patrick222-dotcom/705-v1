import { buildScratch, serve, STORAGE_KEY, chromiumLaunch } from '../tests/harness.mjs';
import { chromium, devices } from 'playwright-core';
const ROOT=process.env.SRC, SCRATCH=process.env.SCR, TAG=process.env.TAG;
buildScratch(ROOT, SCRATCH);
const { server, url } = await serve(ROOT, SCRATCH);
const browser = await chromium.launch(chromiumLaunch());
const st={ setupComplete:true, baseRate:62, payPeriodStart:'2026-12-22', payPeriodLength:14,
  shifts:{'2026-12-26':[{id:1,hours:12,shiftType:'weekend-eve',start:'19:00',bonus:'charge'}]}};
for (const [W,H] of [[390,844],[320,568]]) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId:'America/New_York', viewport:{width:W,height:H}, screen:{width:W,height:H} });
  const page = await ctx.newPage();
  await page.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}},[STORAGE_KEY,st]);
  await page.goto(url+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('splash'),{timeout:15000});
  await page.waitForTimeout(400);
  const o = await page.evaluate(()=>{
    const r=s=>{const e=document.querySelector(s); if(!e) return null; const b=e.getBoundingClientRect(); return `${b.x.toFixed(1)},${b.y.toFixed(1)} ${b.width.toFixed(1)}x${b.height.toFixed(1)}`;};
    const lab=document.querySelector('.period')?.querySelector('span,div:not(:has(*))');
    const labs=[...(document.querySelector('.period')?.children||[])].map(c=>{const b=c.getBoundingClientRect();return `${c.tagName} "${(c.innerText||'').trim().slice(0,24)}" ${b.x.toFixed(1)},${b.y.toFixed(1)} ${b.width.toFixed(1)}x${b.height.toFixed(1)}`;});
    return {docH:document.documentElement.scrollHeight, greetRow:r('.greet-row'), period:r('.period'), hero:r('.hero'),
      cal:r('.cal'), labs, fold: window.innerHeight};
  });
  console.log(`${TAG} ${W}x${H}: docH=${o.docH} greetRow=${o.greetRow} period=${o.period} hero=${o.hero} cal=${o.cal}`);
  o.labs.forEach(l=>console.log('   ',l));
  await ctx.close();
}
await browser.close(); server.close();

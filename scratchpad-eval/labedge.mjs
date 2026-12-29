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
  const la = await page.evaluate(()=>{const b=document.querySelector('.period span').getBoundingClientRect();return {x:b.x,r:b.right,cy:b.y+b.height/2};});
  const lab=()=>page.evaluate(()=>document.querySelector('.period span').innerText);
  for (const [name,x] of [['label left +2px', la.x+2],['label left +6px', la.x+6],['label right -2px', la.r-2],['label centre',(la.x+la.r)/2]]) {
    const b=await lab(); await page.mouse.click(x, la.cy); await page.waitForTimeout(160); const a=await lab();
    console.log(`${TAG} ${W}x${H} ${name} @(${x.toFixed(1)},${la.cy.toFixed(0)}): ${b} -> ${a} ${b!==a?'*** CHANGED ***':'(no change)'}`);
    if(b!==a) { await page.evaluate(()=>document.querySelector('.period').querySelectorAll('button').forEach(()=>{}) ); await page.reload({waitUntil:'domcontentloaded'}); await page.waitForFunction(()=>!document.getElementById('splash'),{timeout:15000}); await page.waitForTimeout(300);}
  }
  await ctx.close();
}
await browser.close(); server.close();

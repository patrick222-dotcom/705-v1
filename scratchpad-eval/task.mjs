import { buildScratch, serve, STORAGE_KEY, chromiumLaunch } from '../tests/harness.mjs';
import { chromium, devices } from 'playwright-core';
const ROOT=process.env.SRC, SCRATCH=process.env.SCR, TAG=process.env.TAG;
buildScratch(ROOT, SCRATCH);
const { server, url } = await serve(ROOT, SCRATCH);
const browser = await chromium.launch(chromiumLaunch());
const st={ setupComplete:true, baseRate:62, payPeriodStart:'2026-12-22', payPeriodLength:14,
  shifts:{'2026-12-26':[{id:1,hours:12,shiftType:'weekend-eve',start:'19:00',bonus:'charge'}],
          '2026-12-27':[{id:5,hours:12,shiftType:'weekend-day',start:'07:00',bonus:'charge'}],
          '2027-01-09':[{id:2,hours:12,shiftType:'weekend-eve',start:'19:00',bonus:'charge'}],
          '2027-01-10':[{id:3,hours:12,shiftType:'weekend-day',start:'07:00',bonus:'charge'}],
          '2027-01-23':[{id:4,hours:12,shiftType:'weekend-eve',start:'19:00',bonus:'charge'}]}};
for (const [W,H] of [[390,844],[320,568]]) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId:'America/New_York', viewport:{width:W,height:H}, screen:{width:W,height:H} });
  const page = await ctx.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push(e.message)); page.on('console',m=>{if(m.type()==='error')errs.push('con:'+m.text().slice(0,90));});
  await page.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}},[STORAGE_KEY,st]);
  await page.goto(url+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('splash'),{timeout:15000});
  await page.waitForTimeout(400);
  console.log(`\n=== ${TAG} ${W}x${H} ===`);
  const read=()=>page.evaluate(()=>({per:document.querySelector('.period span')?.innerText, take:document.querySelector('.hero')?.innerText.replace(/\n/g,' ').slice(0,90)}));
  const box = await page.evaluate(()=>{const n=[...document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')==='Next pay period');const r=n.getBoundingClientRect();return {cx:r.x+r.width/2, cy:r.y+r.height/2};});
  // paint of ::after
  const paint = await page.evaluate(()=>{const n=[...document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')==='Next pay period');const s=getComputedStyle(n,'::after');return {bg:s.backgroundColor,bd:s.border,out:s.outline,op:s.opacity};});
  console.log('::after paint', JSON.stringify(paint));
  console.log('start', JSON.stringify(await read()));
  // Val's task: next check, and the one after. Tap at an off-centre thumb point both times.
  let t0=Date.now();
  await page.mouse.click(box.cx-9, box.cy+11); await page.waitForTimeout(120);
  console.log('after tap1 ('+(box.cx-9).toFixed(0)+','+(box.cy+11).toFixed(0)+')', JSON.stringify(await read()), (Date.now()-t0)+'ms');
  t0=Date.now();
  await page.mouse.click(box.cx-9, box.cy+11); await page.waitForTimeout(120);
  console.log('after tap2', JSON.stringify(await read()), (Date.now()-t0)+'ms');
  // rapid double tap 110ms apart from fresh
  await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='Previous pay period');b.click();b.click();});
  await page.waitForTimeout(200);
  const b4=await read();
  await page.mouse.click(box.cx, box.cy); await page.waitForTimeout(110); await page.mouse.click(box.cx, box.cy);
  await page.waitForTimeout(250);
  console.log('rapid x2 from', b4.per, '->', (await read()).per);
  // how far does next go? spam 8 times
  for(let i=0;i<8;i++){ await page.mouse.click(box.cx, box.cy); await page.waitForTimeout(70); }
  console.log('after 8 more', JSON.stringify(await read()));
  console.log('errors', errs.length? errs.slice(0,4):'none');
  await ctx.close();
}
await browser.close(); server.close();

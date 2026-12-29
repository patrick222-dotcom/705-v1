import { buildScratch, serve, SEEDED_STATE, STORAGE_KEY, chromiumLaunch } from '../tests/harness.mjs';
import { chromium, devices } from 'playwright-core';
const ROOT='/home/user/705-v1', SCRATCH=ROOT+'/.eval-scratch';
buildScratch(ROOT, SCRATCH);
const { server, url } = await serve(ROOT, SCRATCH);
const browser = await chromium.launch(chromiumLaunch());
const W = Number(process.env.W||390), H = Number(process.env.H||844);
const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId:'America/New_York',
  viewport:{width:W,height:H}, screen:{width:W,height:H} });
const page = await ctx.newPage();
page.on('pageerror', e=>console.log('PAGEERROR', e.message));
await page.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}} ,
  [STORAGE_KEY, SEEDED_STATE]);
await page.goto(url+'/index.html', {waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>!document.getElementById('splash'), {timeout:15000});
await page.waitForTimeout(600);

// Dump all buttons with rects + text
const info = await page.evaluate(()=>{
  const out=[];
  document.querySelectorAll('button,[role=button],a').forEach(el=>{
    const r=el.getBoundingClientRect();
    if(r.width===0&&r.height===0) return;
    out.push({tag:el.tagName, cls:el.className&&String(el.className).slice(0,40), txt:(el.innerText||'').trim().slice(0,40), al:el.getAttribute('aria-label'), x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)});
  });
  return {buttons:out, docH:document.documentElement.scrollHeight, body:document.body.innerText.slice(0,2500)};
});
console.log('DOCH', info.docH);
console.log(JSON.stringify(info.buttons,null,0).replace(/},/g,'},\n'));
console.log('----BODY----');
console.log(info.body);
await browser.close(); server.close();

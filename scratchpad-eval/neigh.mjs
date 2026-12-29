import { buildScratch, serve, STORAGE_KEY, chromiumLaunch } from '../tests/harness.mjs';
import { chromium, devices } from 'playwright-core';
const ROOT=process.env.SRC||'/home/user/705-v1', SCRATCH=process.env.SCR||'/home/user/705-v1/.eval-scratch';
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
  const out = await page.evaluate(()=>{
    const r=e=>{const b=e.getBoundingClientRect();return `${b.x.toFixed(1)},${b.y.toFixed(1)} ${b.width.toFixed(1)}x${b.height.toFixed(1)}`;};
    const pp=document.querySelector('[aria-label="Pay period"]');
    const nav=pp?pp.parentElement:null;
    const rows=[];
    if(nav) [...nav.children].forEach(c=>rows.push(`${c.tagName}.${c.className} al=${c.getAttribute('aria-label')} role=${c.getAttribute('role')} txt="${(c.innerText||'').trim().slice(0,30)}" rect=${r(c)} tabIdx=${c.tabIndex} onclick=${!!c.onclick} cursor=${getComputedStyle(c).cursor}`));
    // all elements' ::after insets in the nav row
    const after=[];
    if(nav)[...nav.querySelectorAll('*'),nav].forEach(c=>{const s=getComputedStyle(c,'::after'); if(s.content && s.content!=='none') after.push(`${c.tagName}.${c.className} after inset ${s.top}/${s.right}/${s.bottom}/${s.left} ${s.width}x${s.height}`);});
    // tab order of whole page first 12
    const tabs=[...document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter(e=>e.tabIndex>=0 && e.offsetParent!==null).slice(0,12).map(e=>`${e.tagName}.${String(e.className).slice(0,16)}|${(e.getAttribute('aria-label')||e.innerText||'').trim().slice(0,18)}`);
    return {navTag: nav? nav.tagName+'.'+nav.className:null, navRect: nav?r(nav):null, rows, after, tabs,
      ppIsButton: pp? pp.tagName : null, ppRect: pp? r(pp):null};
  });
  console.log(`\n=== ${W}x${H} ===`);
  console.log('nav', out.navTag, out.navRect);
  out.rows.forEach(x=>console.log('  ',x));
  console.log('pp', out.ppIsButton, out.ppRect);
  out.after.forEach(x=>console.log('  AFTER',x));
  console.log('tabs', out.tabs.join('  >  '));
  await ctx.close();
}
await browser.close(); server.close();

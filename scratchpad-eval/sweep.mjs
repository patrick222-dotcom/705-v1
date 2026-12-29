import { buildScratch, serve, SEEDED_STATE, STORAGE_KEY, chromiumLaunch } from '../tests/harness.mjs';
import { chromium, devices } from 'playwright-core';
const ROOT=process.env.SRC||'/home/user/705-v1', SCRATCH=process.env.SCR||'/home/user/705-v1/.eval-scratch';
buildScratch(ROOT, SCRATCH);
const { server, url } = await serve(ROOT, SCRATCH);
const browser = await chromium.launch(chromiumLaunch());
for (const [W,H] of [[390,844],[320,568]]) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId:'America/New_York',
    viewport:{width:W,height:H}, screen:{width:W,height:H} });
  const page = await ctx.newPage();
  page.on('pageerror', e=>console.log('PAGEERROR', e.message));
  await page.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}},[STORAGE_KEY,SEEDED_STATE]);
  await page.goto(url+'/index.html', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('splash'), {timeout:15000});
  await page.waitForTimeout(500);
  const g = await page.evaluate(()=>{
    const f=(l)=>[...document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===l);
    const n=f('Next pay period'), p=f('Previous pay period');
    const box=e=>{const r=e.getBoundingClientRect();return{x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1),cx:+(r.x+r.width/2).toFixed(1),cy:+(r.y+r.height/2).toFixed(1)};};
    const cs=e=>{const s=getComputedStyle(e);return{pad:s.padding,m:s.margin,mw:s.minWidth,mh:s.minHeight,disp:s.display,pe:s.pointerEvents,fs:s.fontSize};};
    const psu=e=>{const s=getComputedStyle(e,'::after');return{content:s.content,pos:s.position,inset:`${s.top}/${s.right}/${s.bottom}/${s.left}`,w:s.width,h:s.height};};
    return {next:box(n),prev:box(p),nextCS:cs(n),nextAfter:psu(n),prevAfter:psu(p),
      label:document.querySelector('.pp-nav,.period')?.innerText||null};
  });
  console.log(`\n=== ${W}x${H} ===`);
  console.log('next', JSON.stringify(g.next), 'prev', JSON.stringify(g.prev));
  console.log('nextCS', JSON.stringify(g.nextCS));
  console.log('next::after', JSON.stringify(g.nextAfter));
  console.log('prev::after', JSON.stringify(g.prevAfter));
  // sweep a grid around the next arrow
  const b=g.next;
  const grid = await page.evaluate(([b])=>{
    const rows=[];
    for(let dy=-26; dy<=26; dy+=4){
      let row='';
      for(let dx=-26; dx<=26; dx+=4){
        const x=b.cx+dx, y=b.cy+dy;
        const el=document.elementFromPoint(x,y);
        let ch='.';
        if(!el) ch=' ';
        else if(el.getAttribute && el.getAttribute('aria-label')==='Next pay period') ch='N';
        else if(el.getAttribute && el.getAttribute('aria-label')==='Previous pay period') ch='P';
        else if(el.closest && el.closest('button[aria-label="Next pay period"]')) ch='n';
        else ch = (el.tagName||'?')[0].toLowerCase();
        row+=ch;
      }
      rows.push(`dy${String(dy).padStart(3)} ${row}`);
    }
    return rows;
  },[b]);
  console.log('grid dx -26..26 step4 (N=next arrow):');
  grid.forEach(r=>console.log(r));
  await ctx.close();
}
await browser.close(); server.close();

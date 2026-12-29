import { buildScratch, serve, STORAGE_KEY, chromiumLaunch } from '../tests/harness.mjs';
import { chromium, devices } from 'playwright-core';
const ROOT=process.env.SRC, SCRATCH=process.env.SCR, TAG=process.env.TAG;
buildScratch(ROOT, SCRATCH);
const { server, url } = await serve(ROOT, SCRATCH);
const browser = await chromium.launch(chromiumLaunch());
const st={ setupComplete:true, baseRate:62, payPeriodStart:'2026-12-22', payPeriodLength:14,
  shifts:{'2026-12-26':[{id:1,hours:12,shiftType:'weekend-eve',start:'19:00',bonus:'charge'}],
          '2027-01-09':[{id:2,hours:12,shiftType:'weekend-eve',start:'19:00',bonus:'charge'}]}};
// deterministic RNG
let s=12345; const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff;};
const gauss=()=>{let u=0,v=0;while(u===0)u=rnd();while(v===0)v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
for (const [W,H] of [[390,844],[320,568]]) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId:'America/New_York', viewport:{width:W,height:H}, screen:{width:W,height:H} });
  const page = await ctx.newPage();
  await page.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}},[STORAGE_KEY,st]);
  await page.goto(url+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('splash'),{timeout:15000});
  await page.waitForTimeout(400);
  const box = await page.evaluate(()=>{const n=[...document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')==='Next pay period');const r=n.getBoundingClientRect();return {cx:r.x+r.width/2, cy:r.y+r.height/2};});
  const lab=()=>page.evaluate(()=>document.querySelector('.period span')?.innerText||'');
  const models=[['sloppy sigma12 unbiased',0,0,12],['awkward reach: bias(-6,+8) sigma10',-6,8,10],['careful sigma7',0,0,7]];
  for(const [name,mx,my,sig] of models){
    s=12345; let hit=0, tot=40, miss=[];
    for(let i=0;i<tot;i++){
      const dx=Math.round(mx+gauss()*sig), dy=Math.round(my+gauss()*sig);
      const before=await lab();
      await page.mouse.click(box.cx+dx, box.cy+dy);
      await page.waitForTimeout(90);
      const after=await lab();
      if(after!==before){hit++; await page.evaluate(()=>[...document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')==='Previous pay period').click()); await page.waitForTimeout(90);}
      else miss.push(`${dx},${dy}`);
    }
    console.log(`${TAG} ${W}x${H} ${name}: ${hit}/${tot} taps registered  misses=[${miss.join(' ')}]`);
  }
  await ctx.close();
}
await browser.close(); server.close();

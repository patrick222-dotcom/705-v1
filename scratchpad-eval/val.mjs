import { buildScratch, serve, STORAGE_KEY, chromiumLaunch } from '../tests/harness.mjs';
import { chromium, devices } from 'playwright-core';
const ROOT=process.env.SRC||'/home/user/705-v1', SCRATCH=process.env.SCR||'/home/user/705-v1/.eval-scratch';
const TAG=process.env.TAG||'cur';
buildScratch(ROOT, SCRATCH);
const { server, url } = await serve(ROOT, SCRATCH);
const browser = await chromium.launch(chromiumLaunch());

// Val: charge nurse, weekend rotation, charge + weekend differentials.
// Seed real shifts across three pay periods so each "check" is a different number.
function valState(){
  const shifts={};
  // pay periods: Dec 22-Jan 4, Jan 5-18, Jan 19-Feb 1 (we'll let app decide; just spread shifts)
  const days=[
   ['2026-12-26','weekend-eve'],['2026-12-27','weekend-day'],['2026-12-29','base'],
   ['2027-01-02','base'],['2027-01-03','weekend-day'],
   ['2027-01-06','base'],['2027-01-09','weekend-eve'],['2027-01-10','weekend-day'],['2027-01-13','base'],
   ['2027-01-20','base'],['2027-01-23','weekend-eve'],['2027-01-24','weekend-day'],
  ];
  let id=9000;
  for(const [d,t] of days){
    shifts[d]=[{id:id++, hours:12, shiftType:t, start: t==='weekend-eve'?'19:00':'07:00', bonus:'charge'}];
  }
  return { setupComplete:true, baseRate:62, shifts, payPeriodStart:'2026-12-22', payPeriodLength:14 };
}

for (const [W,H] of [[390,844],[320,568]]) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId:'America/New_York',
    viewport:{width:W,height:H}, screen:{width:W,height:H} });
  const page = await ctx.newPage();
  page.on('pageerror', e=>console.log('PAGEERROR', e.message));
  await page.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}},[STORAGE_KEY, valState()]);
  await page.goto(url+'/index.html', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('splash'), {timeout:15000});
  await page.waitForTimeout(500);
  console.log(`\n######## ${TAG} ${W}x${H} ########`);
  const read=()=>page.evaluate(()=>{
    const f=(l)=>[...document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===l);
    const n=f('Next pay period');
    const hero=document.querySelector('.hero')?.innerText.replace(/\n+/g,' | ')||null;
    const r=n.getBoundingClientRect();
    return {hero, next:{x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1),cx:+(r.x+r.width/2).toFixed(1),cy:+(r.y+r.height/2).toFixed(1)}};
  });
  let s = await read();
  console.log('HERO:', s.hero);
  console.log('NEXT BOX:', JSON.stringify(s.next));

  // Realistic thumb taps: offsets from centre a one-handed, imprecise thumb produces.
  // Right thumb on a phone tends to land low and to the right/left of a top-right target.
  const offsets = [[0,0],[6,8],[-8,10],[12,-6],[-14,-12],[18,14],[-20,16],[22,-18],[-24,20],[24,24],[-26,-22],[20,22],[-18,24],[25,10],[10,25]];
  for (const [dx,dy] of offsets){
    const before = (await read()).hero;
    const x = s.next.cx+dx, y = s.next.cy+dy;
    const at = await page.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);return e? (e.getAttribute('aria-label')||e.className||e.tagName) : 'NULL';},[x,y]);
    await page.mouse.click(x,y);
    await page.waitForTimeout(250);
    const after = (await read()).hero;
    const moved = before!==after;
    console.log(`tap dx${String(dx).padStart(3)} dy${String(dy).padStart(3)} @(${x.toFixed(0)},${y.toFixed(0)}) hit=${String(at).slice(0,28).padEnd(28)} moved=${moved?'YES':'no '} -> ${after?after.slice(0,62):''}`);
    // reset back to first period if moved
    if(moved){ await page.evaluate(()=>{const f=(l)=>[...document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===l); f('Previous pay period').click();}); await page.waitForTimeout(250); }
  }
  await ctx.close();
}
await browser.close(); server.close();

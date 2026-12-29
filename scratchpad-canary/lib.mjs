import { buildScratch, serve, SEEDED_STATE, STORAGE_KEY, chromiumLaunch } from '../tests/harness.mjs';
import { chromium, devices } from 'playwright-core';
export const ROOT='/home/user/705-v1', SCRATCH=ROOT+'/.canary-scratch';
export { SEEDED_STATE, STORAGE_KEY };

export function todayNY(){
  const f=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
  return f.format(new Date()); // YYYY-MM-DD
}
export function addDays(dk,n){
  const [y,m,d]=dk.split('-').map(Number);
  const t=new Date(Date.UTC(y,m-1,d+n));
  return t.toISOString().slice(0,10);
}
export function dowNY(dk){
  const [y,m,d]=dk.split('-').map(Number);
  return new Date(Date.UTC(y,m-1,d)).getUTCDay();
}
let built=false;
export async function boot(seed, opts={}){
  if(!built){ buildScratch(ROOT, SCRATCH); built=true; }
  const { server, url } = await serve(ROOT, SCRATCH);
  const browser = await chromium.launch(chromiumLaunch());
  const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId:'America/New_York', ...(opts.ctx||{}) });
  const page = await ctx.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
  await page.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}} , [STORAGE_KEY, seed||SEEDED_STATE]);
  await page.goto(url+'/index.html', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('splash'), {timeout:20000});
  return { page, browser, server, errs, url, close: async()=>{ await browser.close(); server.close(); } };
}

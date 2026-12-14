import { chromium, devices } from 'playwright-core';
import { vendor, buildScratch, serve, STORAGE_KEY, chromiumLaunch } from './tests/harness.mjs';
import os from 'node:os'; import fs from 'node:fs'; import path from 'node:path';
const root='/home/user/705-v1';
const out=fs.mkdtempSync(path.join(os.tmpdir(),'verify-'));
vendor(root); buildScratch(root,out);
const {url,server}=await serve(root,out);
const browser=await chromium.launch(chromiumLaunch());
const SAMPLE='__sample__';
const mk=o=>({id:1,shiftType:'night',hours:12,bonusType:'none',customBonus:0,isOvertime:false,...o});
const today=new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'});
const d=n=>{const [y,m,dd]=today.split('-').map(Number);const t=new Date(y,m-1,dd+n);
  return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;};
const seed={setupComplete:true,baseRate:62,payPeriodStart:today,shifts:{
  [d(1)]:[mk({id:201,patternId:SAMPLE})],[d(2)]:[mk({id:202,patternId:SAMPLE,shiftType:'base'})],
  [d(3)]:[mk({id:203,patternId:SAMPLE})],[d(8)]:[mk({id:204,patternId:SAMPLE,shiftType:'base'})],
  [d(9)]:[mk({id:205,shiftType:'base',hours:8})],[d(10)]:[mk({id:206,shiftType:'base',hours:8})]}};

for (const prof of [['iPhone 13', devices['iPhone 13']], ['iPhone SE 320x568', {...devices['iPhone 13'], viewport:{width:320,height:568}}]]) {
  const ctx=await browser.newContext({...prof[1], timezoneId:'America/New_York'});
  const page=await ctx.newPage();
  await page.addInitScript(([k,v])=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}} ,[STORAGE_KEY,seed]);
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForSelector('.avatar',{timeout:20000}); await page.waitForTimeout(800);
  const r=await page.evaluate(()=>{
    const lum=c=>{const [r,g,b]=c.match(/\d+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});
      return 0.2126*r+0.7152*g+0.0722*b;};
    const ratio=(f,b)=>{const a=lum(f),c=lum(b);const hi=Math.max(a,c),lo=Math.min(a,c);return Math.round(((hi+0.05)/(lo+0.05))*100)/100;};
    const bgOf=el=>{let n=el;while(n){const bg=getComputedStyle(n).backgroundColor;if(bg&&!/rgba\(0, 0, 0, 0\)|transparent/.test(bg))return bg;n=n.parentElement;}return 'rgb(255,255,255)';};
    const probe=sel=>{const n=document.querySelector(sel);if(!n)return null;const cs=getComputedStyle(n);
      return {text:(n.innerText||'').trim().slice(0,30),color:cs.color,bg:bgOf(n),size:cs.fontSize,ratio:ratio(cs.color,bgOf(n))};};
    const note=document.querySelector('.hero .ex-note');
    const fab=document.querySelector('.fab');
    let overlap=null;
    if(note&&fab){const a=note.getBoundingClientRect(),b=fab.getBoundingClientRect();
      const hits=[];for(let i=0;i<=10;i++){const x=a.left+(a.width*i/10)-(i===10?1:0);const y=a.top+6;
        const el=document.elementFromPoint(Math.max(0,Math.min(innerWidth-1,x)),y);hits.push(el?(el.tagName+'.'+(el.className||'').split(' ')[0]):'none');}
      overlap={noteRect:[a.left,a.top,a.right,a.bottom].map(Math.round),fabRect:[b.left,b.top,b.right,b.bottom].map(Math.round),
        overlaps:a.top<b.bottom&&a.bottom>b.top&&a.left<b.right&&a.right>b.left,hits};}
    return {heroNote:probe('.hero .ex-note'),heroLbl:probe('.hero .lbl'),heroNum:probe('.hero .num'),
      bdNote:probe('.bd-note.ex-note'),overlap};
  });
  console.log('==',prof[0],'==');console.log(JSON.stringify(r,null,1));
  await ctx.close();
}
await browser.close(); server.close(); fs.rmSync(out,{recursive:true,force:true});

import { boot, todayNY, addDays, STORAGE_KEY } from './lib.mjs';
const today=todayNY();
function ics(start){
  const [y,m,d]=start.split('-').map(Number); const base=Date.UTC(y,m-1,d);
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//NurseGrid//EN']; let n=0;
  for(let w=0;w<6;w++) for(const off of [0,2,4]){
    const t=new Date(base+((w*7+off)*86400000));
    const ds=t.toISOString().slice(0,10).replace(/-/g,'');
    const e=new Date(base+((w*7+off)*86400000)+(6*3600000+45*60000)+12*3600000);
    const de=e.toISOString().slice(0,10).replace(/-/g,'');
    n++;
    L.push('BEGIN:VEVENT',`UID:ng-${ds}-${n}@app.nursegrid.com`,`DTSTART:${ds}T184500`,`DTEND:${de}T064500`,'SUMMARY:12 HR NIGHT','END:VEVENT');
  }
  L.push('END:VCALENDAR'); return L.join('\r\n');
}
const body=ics(addDays(today,1));
const h=await boot({setupComplete:true, baseRate:62}); const {page}=h;
let b=await page.locator('.avatar').boundingBox();
await page.mouse.click(b.x+b.width/2,b.y+b.height/2); await page.waitForTimeout(400);
const c=await page.evaluate(()=>[...document.querySelectorAll('button')].map(x=>{const r=x.getBoundingClientRect();return {t:x.innerText||'',x:r.x,y:r.y,w:r.width,h:r.height};}).filter(o=>/^Settings$/.test(o.t)&&o.w>0));
await page.mouse.click(c[0].x+c[0].w/2,c[0].y+c[0].h/2); await page.waitForTimeout(700);
await page.locator('input[accept=".ics,text/calendar"]').setInputFiles({name:'nursegrid.ics',mimeType:'text/calendar',buffer:Buffer.from(body,'utf8')});
await page.waitForTimeout(1500);
const cards=[];
for(let step=0; step<8; step++){
  const info=await page.evaluate(()=>{
    const s=document.querySelector('.sheet'); if(!s) return null;
    const head=(s.innerText||'').split('\n').slice(0,4).join(' | ');
    const chips=[...s.querySelectorAll('button.chip-sel')].map(x=>({t:x.innerText.replace(/\n/g,' '),on:x.getAttribute('aria-pressed')==='true'||/\bon\b/.test(x.className)}));
    const btns=[...s.querySelectorAll('button')].map(x=>x.innerText).filter(Boolean);
    return {head, chips, btns, full:(s.innerText||'').slice(0,500)};
  });
  if(!info) break;
  cards.push(info);
  const next=await page.evaluate(()=>{const s=document.querySelector('.sheet');const bs=[...s.querySelectorAll('button')].filter(x=>/^(Next|Review|Confirm)$/.test(x.innerText.trim()));if(!bs.length)return null;const r=bs[0].getBoundingClientRect();return {t:bs[0].innerText.trim(),x:r.x,y:r.y,w:r.width,h:r.height};});
  if(!next) break;
  await page.mouse.click(next.x+next.w/2,next.y+next.h/2);
  await page.waitForTimeout(900);
  if(next.t==='Confirm') break;
}
console.log(JSON.stringify(cards,null,1).slice(0,4000));
await page.waitForTimeout(1200);
const blob=await page.evaluate((k)=>JSON.parse(localStorage.getItem(k)||'{}'), STORAGE_KEY);
const sh=blob.shifts||{};
const keys=Object.keys(sh).sort();
console.log('days imported:', keys.length, keys.slice(0,4));
console.log('sample rows:', JSON.stringify(keys.slice(0,3).map(k=>sh[k])));
await h.close();

import { boot, todayNY, addDays } from './lib.mjs';
const today=todayNY();
// build ics: 12h nights starting 18:45, 3/week for 6 weeks
function ics(start){
  const [y,m,d]=start.split('-').map(Number); const base=Date.UTC(y,m-1,d);
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//NurseGrid//EN']; let n=0;
  for(let w=0;w<6;w++) for(const off of [0,2,4]){
    const t=new Date(base+((w*7+off)*86400000));
    const ds=t.toISOString().slice(0,10).replace(/-/g,'');
    const e=new Date(base+((w*7+off)*86400000)+ (6*3600000+45*60000) + 12*3600000);
    const de=e.toISOString().slice(0,10).replace(/-/g,'');
    n++;
    L.push('BEGIN:VEVENT',`UID:ng-${ds}-${n}@app.nursegrid.com`,`DTSTART:${ds}T184500`,`DTEND:${de}T064500`,'SUMMARY:12 HR NIGHT','END:VEVENT');
  }
  L.push('END:VCALENDAR'); return L.join('\r\n');
}
const body=ics(addDays(today,1));
console.log(body.split('\r\n').slice(0,10).join('\n'));
const h=await boot({setupComplete:true, baseRate:62}); const {page}=h;
const inp=page.locator('input[type=file]'); // need settings open first
let b=await page.locator('.avatar').boundingBox();
await page.mouse.click(b.x+b.width/2,b.y+b.height/2); await page.waitForTimeout(400);
const cands=await page.evaluate(()=>[...document.querySelectorAll('button')].map(x=>{const r=x.getBoundingClientRect();return {t:(x.innerText||''),x:r.x,y:r.y,w:r.width,h:r.height};}).filter(o=>/^Settings$/.test(o.t)&&o.w>0));
await page.mouse.click(cands[0].x+cands[0].w/2, cands[0].y+cands[0].h/2); await page.waitForTimeout(700);
const icsInput=page.locator('input[accept=".ics,text/calendar"]');
console.log('ics input count', await icsInput.count());
await icsInput.setInputFiles({name:'nursegrid.ics', mimeType:'text/calendar', buffer:Buffer.from(body,'utf8')});
await page.waitForTimeout(1500);
console.log('--- sheet after import ---');
console.log(await page.evaluate(()=>[...document.querySelectorAll('.sheet,.modal')].map(s=>s.className+'::'+(s.innerText||'').slice(0,900))));
await h.close();

import { boot, todayNY, addDays, STORAGE_KEY } from './lib.mjs';
const today=todayNY();
// seed the 18 imported shifts directly as the import produced them (base/weekend-day, start 18:45)
const sh={}; let n=0;
const [y,m,d]=addDays(today,1).split('-').map(Number); const base=Date.UTC(y,m-1,d);
for(let w=0;w<6;w++) for(const off of [0,2,4]){
  const t=new Date(base+((w*7+off)*86400000)); const dk=t.toISOString().slice(0,10);
  const dow=t.getUTCDay(); n++;
  sh[dk]=[{id:1000+n, shiftType:(dow===0||dow===6)?'weekend-day':'base', hours:12, bonusType:'none', customBonus:0, start:'18:45', icsUid:`ng-${n}@app.nursegrid.com`}];
}
const h=await boot({setupComplete:true, baseRate:62, shifts:sh}); const {page}=h;
for(let i=0;i<3;i++){
  const per=await page.evaluate(()=>{
    const prev=document.querySelector('[aria-label="Previous pay period"]');
    const lab=prev&&prev.parentElement?prev.parentElement.innerText.replace(/\n/g,' '):null;
    return {label:lab, num:document.querySelector('.hero .num')?.innerText, chips:[...document.querySelectorAll('.hero .chip')].map(c=>c.innerText)};
  });
  console.log('period',i+1, JSON.stringify(per));
  const nx=page.getByRole('button',{name:'Next pay period'});
  const b=await nx.boundingBox(); await page.mouse.click(b.x+b.width/2,b.y+b.height/2); await page.waitForTimeout(600);
}
await h.close();

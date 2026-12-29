import { boot, todayNY, addDays, dowNY } from './lib.mjs';
const today=todayNY();
let sat=null; for(let i=1;i<14;i++){const d=addDays(today,i); if(dowNY(d)===6){sat=d;break;}}
const seed={setupComplete:true, baseRate:62, shifts:{
  [addDays(today,1)]:[{id:11,shiftType:'night',hours:12,bonusType:'none',customBonus:0,isOvertime:false,start:'19:00'}]}};
const h=await boot(seed); const {page}=h;
let taps=0;
const tap=async(loc,label)=>{await loc.scrollIntoViewIfNeeded();const b=await loc.boundingBox();if(!b)throw new Error('no box '+label);await page.mouse.click(b.x+b.width/2,b.y+b.height/2);taps++;await page.waitForTimeout(550);console.log('tap',taps,label);};
await tap(page.locator(`[data-date="${sat}"]`),'Saturday cell '+sat);
await tap(page.locator('.sheet button.chip-sel',{hasText:'Weekend night'}),'Weekend night chip');
const m=await page.evaluate(()=>{
  const s=document.querySelector('.sheet');
  const prev=s.querySelector('.preview');
  const chips=[...s.querySelectorAll('button.chip-sel.two-line')].map(c=>({t:c.innerText.replace(/\n/g,' / '),on:c.getAttribute('aria-pressed')==='true'||/\bon\b/.test(c.className), vis:(()=>{const b=c.getBoundingClientRect();return b.top>=0&&b.bottom<=window.innerHeight;})()}));
  const perhr=[...s.querySelectorAll('*')].filter(e=>e.children.length===0&&/\/hr take-home/.test(e.textContent)).map(e=>e.textContent);
  return {preview:prev?.innerText.replace(/\n/g,' | '), chips, perhr, all:s.innerText};
});
console.log('preview:', m.preview);
console.log('per-hour:', m.perhr);
console.log('chips:', JSON.stringify(m.chips,null,1));
console.log('taps used:', taps);
// does anything split base dollars from differential dollars for this shift?
const splits=await page.evaluate(()=>{
  const t=document.querySelector('.sheet').innerText;
  return {hasBaseWord:/base/i.test(t), lines:t.split('\n').filter(l=>/base|differential|\+\$/i.test(l))};
});
console.log('split-ish lines:', JSON.stringify(splits.lines));
await h.close();

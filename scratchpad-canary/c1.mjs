import { boot, todayNY, addDays } from './lib.mjs';
const today=todayNY();
const seed={setupComplete:true, baseRate:62, shifts:{
  [today]:[{id:1,shiftType:'night',hours:12,bonusType:'none',customBonus:0,isOvertime:false,start:'19:00'}],
  [addDays(today,2)]:[{id:2,shiftType:'night',hours:12,bonusType:'charge',customBonus:0,isOvertime:false,start:'19:00'}],
  [addDays(today,4)]:[{id:3,shiftType:'base',hours:12,bonusType:'none',customBonus:0,isOvertime:false,start:'07:00'}],
}};
const h=await boot(seed); const {page}=h;
const m=await page.evaluate(()=>{
  const vh=window.innerHeight;
  const hero=document.querySelector('.hero');
  const lbl=hero?.querySelector('.lbl'); const num=hero?.querySelector('.num');
  const r=(e)=>e?e.getBoundingClientRect():null;
  const chips=[...(hero?.querySelectorAll('.chip')||[])].map(c=>c.innerText);
  return { scrollTop:document.documentElement.scrollTop||document.body.scrollTop||window.scrollY,
    vh, label:lbl?.innerText, num:num?.innerText, lblRect:r(lbl), numRect:r(num), chips,
    numVisible: (()=>{const b=r(num); return !!b && b.top>=0 && b.bottom<=vh;})(),
    elAtNum: (()=>{const b=r(num); if(!b) return null; const e=document.elementFromPoint(b.x+b.width/2, b.y+b.height/2); return e? e.className||e.tagName : null;})() };
});
console.log(JSON.stringify(m,null,1));
await h.close();

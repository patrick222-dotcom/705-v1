import { boot, todayNY, addDays, dowNY } from './lib.mjs';
const today=todayNY();
const seed={setupComplete:true, baseRate:62,
  shifts:{ [today]:[{id:901, shiftType:'base', hours:12, bonusType:'none', customBonus:0, isOvertime:false}] }};
const h=await boot(seed); const {page}=h;
const hero=await page.evaluate(()=>{
  const out={};
  const r=(sel)=>{const e=document.querySelector(sel); if(!e) return null; const b=e.getBoundingClientRect(); return {t:b.top,b:b.bottom,text:(e.innerText||'').slice(0,300)};};
  out.hero=r('.hero'); out.vh=window.innerHeight;
  out.heroHtml=(document.querySelector('.hero')||{}).outerHTML?.slice(0,1500);
  return out;
});
console.log(JSON.stringify(hero,null,1));
await h.close();

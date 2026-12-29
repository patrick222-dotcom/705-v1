import { boot, todayNY, addDays } from './lib.mjs';
const today=todayNY();
const seed={setupComplete:true, baseRate:62, shifts:{
  [today]:[{id:1,shiftType:'night',hours:12,bonusType:'none',customBonus:0,isOvertime:false,start:'19:00'}],
  [addDays(today,2)]:[{id:2,shiftType:'night',hours:12,bonusType:'charge',customBonus:0,isOvertime:false,start:'19:00'}]}};
const h=await boot(seed,{ctx:{viewport:{width:320,height:568}}}); const {page,errs}=h;
const m=await page.evaluate(()=>{const n=document.querySelector('.hero .num'),l=document.querySelector('.hero .lbl');const b=n.getBoundingClientRect();
  return {vh:innerHeight, scrollTop:window.scrollY, label:l.innerText, num:n.innerText, top:b.top, bottom:b.bottom,
    at:(()=>{const e=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return e?e.className:null;})()};});
console.log('320px:',JSON.stringify(m));
console.log('pageerrors:', errs);
await h.close();

import { boot, todayNY, addDays } from './lib.mjs';
const today=todayNY();
const setups=[
  {name:'nia 3x12 nights @ $34 (new grad)', baseRate:34, shifts:[['night',12,'19:00'],['night',12,'19:00'],['night',12,'19:00']]},
  {name:'one 12h day @ $48', baseRate:48, shifts:[['base',12,'07:00']]},
  {name:'2x12 @ $62 night+charge', baseRate:62, shifts:[['night',12,'19:00'],['night',12,'19:00']]},
];
for(const s of setups){
  const sh={};
  s.shifts.forEach((x,i)=>{ sh[addDays(today,i*2)] = [{id:100+i,shiftType:x[0],hours:x[1],bonusType:'none',customBonus:0,isOvertime:false,start:x[2]}]; });
  const h=await boot({setupComplete:true, baseRate:s.baseRate, shifts:sh}); const {page}=h;
  const parse=(txt)=>{
    const nums=[...txt.matchAll(/[–-]\$([\d,]+(?:\.\d+)?)/g)].map(m=>Number(m[1].replace(/,/g,'')));
    return nums;
  };
  // embedded card
  const emb=await page.evaluate(()=>{
    const nodes=[...document.querySelectorAll('*')].filter(e=>/Where it goes/.test(e.textContent)&&e.children.length<40);
    const card=nodes[nodes.length-1];
    return card? card.innerText : null;
  });
  // modal
  await page.getByRole('button',{name:/See the full breakdown/}).click(); await page.waitForTimeout(500);
  const modal=await page.locator('.modal').first().innerText();
  const rows=await page.evaluate(()=>{
    const m=document.querySelector('.modal');
    return [...m.querySelectorAll('.bd-row, .row, li, div')].map(d=>d.innerText).filter(t=>t&&t.split('\n').length<=4&&/\$/.test(t)).slice(0,20);
  });
  const g=(t)=>{const m=t.match(/Gross pay\s*\n?[^$]*\$([\d,]+)/); return m?Number(m[1].replace(/,/g,'')):null;};
  const th=(t)=>{const m=t.match(/Take-home\s*\n[^$]*\$([\d,]+)/); return m?Number(m[1].replace(/,/g,'')):null;};
  const ded=parse(modal);
  console.log('=== '+s.name);
  console.log(modal.replace(/\n/g,' | '));
  console.log('gross',g(modal),'take-home',th(modal),'deduction rows',ded,'sum',ded.reduce((a,b)=>a+b,0),'gap',(g(modal)-th(modal)));
  console.log('FICA spelled out:', /Federal Insurance Contributions Act/.test(modal));
  console.log('--- embedded card ---'); console.log((emb||'(none)').replace(/\n/g,' | '));
  await h.close();
}

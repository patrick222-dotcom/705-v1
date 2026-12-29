import { boot, todayNY, addDays } from './lib.mjs';
const today=todayNY();
const setups=[
  {name:'nia 3x12 nights @ $34', baseRate:34, shifts:[['night',12,'19:00'],['night',12,'19:00'],['night',12,'19:00']]},
  {name:'one 12h day @ $48', baseRate:48, shifts:[['base',12,'07:00']]},
  {name:'2x12 night @ $62', baseRate:62, shifts:[['night',12,'19:00'],['night',12,'19:00']]},
  {name:'1x8 day @ $40', baseRate:40, shifts:[['base',8,'07:00']]},
];
for(const s of setups){
  const sh={}; s.shifts.forEach((x,i)=>{ sh[addDays(today,i*2)]=[{id:100+i,shiftType:x[0],hours:x[1],bonusType:'none',customBonus:0,isOvertime:false,start:x[2]}]; });
  const h=await boot({setupComplete:true, baseRate:s.baseRate, shifts:sh}); const {page}=h;
  const emb=await page.evaluate(()=>{
    const el=[...document.querySelectorAll('div,section')].filter(e=>e.children.length&&e.children.length<12&&/^Where it goes/.test((e.innerText||'').trim()));
    return el.length? el[el.length-1].innerText : null;
  });
  await page.getByRole('button',{name:/See the full breakdown/}).click(); await page.waitForTimeout(500);
  const modal=await page.locator('.modal').first().innerText();
  const num=(re,t)=>{const m=t.match(re); return m?Number(m[1].replace(/,/g,'')):null;};
  const deds=(t)=>[...t.matchAll(/[–-]\$([\d,]+)/g)].map(m=>Number(m[1].replace(/,/g,'')));
  for(const [lab,t] of [['modal',modal],['embedded',emb||'']]){
    const g=num(/Gross pay[\s\S]*?\$([\d,]+)/,t), th=num(/Take-home[\s\S]*?\$([\d,]+)/,t), d=deds(t);
    console.log(`${s.name} [${lab}] gross=${g} take-home=${th} gap=${g&&th?g-th:null} rows=${JSON.stringify(d)} sum=${d.reduce((a,b)=>a+b,0)} fica_spelled=${/Federal Insurance Contributions Act/.test(t)}`);
  }
  console.log('   embedded text:', (emb||'(none)').replace(/\n/g,' | '));
  await h.close();
}

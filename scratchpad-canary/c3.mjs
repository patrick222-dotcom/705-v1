import { boot, todayNY, addDays, dowNY, STORAGE_KEY } from './lib.mjs';
const today=todayNY();
let sun=null; for(let i=0;i<14;i++){const d=addDays(today,i); if(dowNY(d)===0){sun=d;break;}}
console.log('sunday', sun);
const seed={setupComplete:true, baseRate:62, shifts:{
  [sun]:[
    {id:7001,shiftType:'base',hours:8,bonusType:'charge',customBonus:0,isOvertime:false,start:'07:00',icsUid:'feed-7001@nursegrid'},
    {id:7002,shiftType:'night',hours:12,bonusType:'none',customBonus:0,isOvertime:false,start:'19:00'}
  ]},
  notes:{[sun]:'floated to ICU'}};
const h=await boot(seed); const {page}=h;
const before=await page.locator('.hero .num').innerText();
const blobBefore=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),STORAGE_KEY);
console.log('hero before', before);
const tap=async(loc,label)=>{await loc.scrollIntoViewIfNeeded();const b=await loc.boundingBox();if(!b)throw new Error('no box '+label);await page.mouse.click(b.x+b.width/2,b.y+b.height/2);await page.waitForTimeout(550);console.log('tap',label);};
await tap(page.locator(`[data-date="${sun}"]`),'cell');
console.log('rows:', await page.evaluate(()=>[...document.querySelectorAll('.sheet .row-item')].map(r=>r.innerText.replace(/\n/g,' | '))));
// Edit on the first (8h) row
const editBtns=page.locator('.sheet button.edit-link');
console.log('edit buttons:', await editBtns.count());
await tap(editBtns.first(),'Edit row 1');
console.log('heading:', await page.evaluate(()=>document.querySelector('.sheet')?.innerText.split('\n').slice(0,3).join(' | ')));
console.log('remove present?', await page.locator('.sheet button.danger-link').count());
await tap(page.locator('.sheet button.hc',{hasText:'12h'}),'12h chip');
console.log('footer:', (await page.locator('.sheet-foot').innerText()).replace(/\n/g,' | '));
await tap(page.locator('.sheet-foot .btn-primary'),'Save changes');
await page.waitForTimeout(1300);
const after=await page.locator('.hero .num').innerText();
const blobAfter=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),STORAGE_KEY);
console.log('hero after', after);
console.log('rows before:', JSON.stringify(blobBefore.shifts[sun]));
console.log('rows after :', JSON.stringify(blobAfter.shifts[sun]));
console.log('note after:', JSON.stringify(blobAfter.notes?.[sun]), 'icsIgnored:', JSON.stringify(blobAfter.icsIgnored||{}));
await h.close();

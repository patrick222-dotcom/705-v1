import { boot, todayNY, addDays, STORAGE_KEY } from './lib.mjs';
const today=todayNY(); const yest=addDays(today,-1);
const h=await boot({setupComplete:true, baseRate:62}); const {page}=h;
let taps=0; const typed=[];
page.on('console',()=>{});
const tap=async(loc,label)=>{ await loc.scrollIntoViewIfNeeded(); const b=await loc.boundingBox();
  if(!b) throw new Error('no box for '+label);
  await page.mouse.click(b.x+b.width/2,b.y+b.height/2); taps++; await page.waitForTimeout(500);
  console.log('tap',taps,label); };
// tap 1: yesterday's cell
await tap(page.locator(`[data-date="${yest}"]`),'calendar cell '+yest);
// tap 2: Charge chip
await tap(page.locator('.sheet button.chip-sel',{hasText:'Charge'}),'Charge chip');
// tap 3: save
await tap(page.locator('.sheet-foot .btn-primary'),'primary save');
await page.waitForTimeout(1200);
const blob=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),STORAGE_KEY);
console.log('taps used:', taps, 'typed chars:', typed.length);
console.log('saved:', JSON.stringify(blob.shifts?.[yest]));
// reopen and read the row text
await tap(page.locator(`[data-date="${yest}"]`),'reopen');
const rows=await page.evaluate(()=>[...document.querySelectorAll('.sheet .row-item')].map(r=>r.innerText.replace(/\n/g,' | ')));
console.log('rows:', rows);
await h.close();

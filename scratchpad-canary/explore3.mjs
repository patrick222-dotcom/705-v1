import { boot, todayNY, addDays } from './lib.mjs';
const today=todayNY(); const yest=addDays(today,-1);
const h=await boot({setupComplete:true, baseRate:62}); const {page}=h;
// find the cell for yesterday
const cell=page.locator(`[data-date="${yest}"]`);
console.log('cells with data-date:', await page.locator('[data-date]').count(), 'yest cell:', await cell.count());
if(await cell.count()){
  await cell.scrollIntoViewIfNeeded();
  const b=await cell.boundingBox();
  await page.mouse.click(b.x+b.width/2, b.y+b.height/2);
  await page.waitForTimeout(600);
}
const txt=await page.locator('.sheet').innerText().catch(()=>'(no sheet)');
console.log('--- sheet text ---\n'+txt);
console.log('--- buttons ---');
console.log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('.sheet button')].map(b=>({c:b.className, t:(b.innerText||'').replace(/\n/g,'|').slice(0,60)}))),null,0));
await h.close();

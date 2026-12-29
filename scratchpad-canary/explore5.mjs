import { boot, todayNY, addDays, dowNY } from './lib.mjs';
const today=todayNY();
// find next Saturday
let sat=today; for(let i=1;i<14;i++){ const d=addDays(today,i); if(dowNY(d)===6){sat=d;break;} }
console.log('saturday', sat);
const h=await boot({setupComplete:true, baseRate:62}); const {page}=h;
const cell=page.locator(`[data-date="${sat}"]`);
await cell.scrollIntoViewIfNeeded();
let b=await cell.boundingBox(); await page.mouse.click(b.x+b.width/2,b.y+b.height/2);
await page.waitForTimeout(500);
console.log('--- footer ---');
console.log(await page.locator('.sheet-foot').innerText().catch(()=>'(none)'));
console.log('--- preview html ---');
console.log(await page.evaluate(()=>document.querySelector('.sheet .preview')?.outerHTML.slice(0,900)));
// tap weekend night
const wn=page.getByRole('button',{name:/Weekend night/});
b=await wn.boundingBox(); if(b){ await page.mouse.click(b.x+b.width/2,b.y+b.height/2);} 
await page.waitForTimeout(400);
console.log('--- after weekend night, footer ---');
console.log(await page.locator('.sheet-foot').innerText());
// save
const save=page.locator('.sheet-foot .btn-primary');
b=await save.boundingBox(); await page.mouse.click(b.x+b.width/2,b.y+b.height/2);
await page.waitForTimeout(800);
console.log('--- hero after ---', (await page.locator('.hero').innerText()).replace(/\n/g,' | '));
// reopen day
await cell.scrollIntoViewIfNeeded(); b=await cell.boundingBox(); await page.mouse.click(b.x+b.width/2,b.y+b.height/2);
await page.waitForTimeout(600);
console.log('--- reopened sheet rows ---');
console.log(await page.evaluate(()=>[...document.querySelectorAll('.sheet .row-item')].map(r=>r.innerText.replace(/\n/g,' | '))));
await h.close();

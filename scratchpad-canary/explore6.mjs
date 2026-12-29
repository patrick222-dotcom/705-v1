import { boot, todayNY, addDays, dowNY } from './lib.mjs';
const today=todayNY();
let sat=today; for(let i=1;i<14;i++){ const d=addDays(today,i); if(dowNY(d)===6){sat=d;break;} }
const h=await boot({setupComplete:true, baseRate:62}); const {page}=h;
const cell=page.locator(`[data-date="${sat}"]`);
await cell.scrollIntoViewIfNeeded();
let b=await cell.boundingBox(); await page.mouse.click(b.x+b.width/2,b.y+b.height/2);
await page.waitForTimeout(500);
const wn=page.locator('.sheet button.chip-sel', {hasText:'Weekend night'});
await wn.scrollIntoViewIfNeeded(); b=await wn.boundingBox(); await page.mouse.click(b.x+b.width/2,b.y+b.height/2);
await page.waitForTimeout(400);
console.log('footer:', (await page.locator('.sheet-foot').innerText()).replace(/\n/g,' | '));
console.log('detail sibling:', await page.evaluate(()=>{
  const p=document.querySelector('.sheet .preview'); if(!p) return null;
  return [p.previousElementSibling?.outerHTML?.slice(0,300), p.nextElementSibling?.outerHTML?.slice(0,300)];
}));
console.log('per-hour line:', await page.evaluate(()=>{
  const el=[...document.querySelectorAll('.sheet *')].filter(e=>/\/hr take-home/.test(e.textContent)&&e.children.length===0);
  return el.map(e=>e.textContent);
}));
const save=page.locator('.sheet-foot .btn-primary');
b=await save.boundingBox(); await page.mouse.click(b.x+b.width/2,b.y+b.height/2);
await page.waitForTimeout(900);
console.log('hero:', (await page.locator('.hero').innerText()).replace(/\n/g,' | '));
await cell.scrollIntoViewIfNeeded(); b=await cell.boundingBox(); await page.mouse.click(b.x+b.width/2,b.y+b.height/2);
await page.waitForTimeout(700);
console.log('rows:', await page.evaluate(()=>[...document.querySelectorAll('.sheet .row-item')].map(r=>r.innerText.replace(/\n/g,' | '))));
await h.close();

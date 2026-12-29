import { boot } from './lib.mjs';
const h=await boot({setupComplete:true, baseRate:62}); const {page}=h;
// open settings via avatar
const av=page.locator('.avatar').first();
let b=await av.boundingBox(); await page.mouse.click(b.x+b.width/2,b.y+b.height/2);
await page.waitForTimeout(600);
const t=await page.locator('body').innerText();
console.log(t.replace(/\n{2,}/g,'\n').slice(0,4000));
console.log('--- inputs ---', await page.evaluate(()=>[...document.querySelectorAll('input[type=file]')].map(i=>({a:i.accept,id:i.id,cls:i.className}))));
await h.close();

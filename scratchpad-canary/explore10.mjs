import { boot } from './lib.mjs';
const h=await boot({setupComplete:true, baseRate:62}); const {page}=h;
const av=page.locator('.avatar');
const b=await av.boundingBox(); console.log('avatar box',b);
await page.mouse.click(b.x+b.width/2,b.y+b.height/2);
await page.waitForTimeout(700);
console.log('buttons now:', await page.evaluate(()=>[...document.querySelectorAll('button')].map(x=>(x.innerText||x.getAttribute('aria-label')||'').slice(0,28)).filter(Boolean).slice(0,40)));
await h.close();

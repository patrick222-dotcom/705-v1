import { boot } from './lib.mjs';
const h=await boot({setupComplete:true, baseRate:62}); const {page}=h;
console.log(await page.evaluate(()=>[...document.querySelectorAll('header button,.topbar button,.bar button,button')].slice(0,14).map(b=>({c:b.className,t:(b.innerText||'').slice(0,30),al:b.getAttribute('aria-label')}))));
const av=page.locator('button.avatar, .avatar').first();
console.log('avatar count', await page.locator('.avatar').count(), await page.locator('.avatar').first().evaluate(e=>e.tagName+' '+e.className));
await page.locator('.avatar').first().click({force:true});
await page.waitForTimeout(700);
console.log('after click, sheets:', await page.evaluate(()=>[...document.querySelectorAll('.sheet,.modal')].map(s=>s.className+' :: '+(s.innerText||'').slice(0,200))));
await h.close();

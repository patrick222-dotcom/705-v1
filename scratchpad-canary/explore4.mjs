import { boot, todayNY, addDays } from './lib.mjs';
const today=todayNY();
const seed={setupComplete:true, baseRate:62,
  shifts:{ [today]:[{id:901, shiftType:'night', hours:12, bonusType:'none', customBonus:0, isOvertime:false, start:'19:00'}] }};
const h=await boot(seed); const {page}=h;
console.log('HERO:', (await page.locator('.hero').innerText()).replace(/\n/g,' | '));
await page.getByRole('button',{name:/See the full breakdown/}).click();
await page.waitForTimeout(500);
const m=await page.locator('.modal, [role=dialog]').first().innerText().catch(()=>'(none)');
console.log('--- breakdown ---\n'+m);
await h.close();

import {test,expect} from '@playwright/test';
test('title, movement, XP choice, circle gate, pause and boss',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('/?harness=1');await expect(page.getByRole('button',{name:'전투 시작'})).toBeEnabled();
 await page.getByRole('button',{name:'전투 시작'}).click();await expect(page.locator('#title')).toBeHidden();
 const x=await page.evaluate(()=> (window as any).__NOVA_HARNESS__.snapshot().player.x);
 await page.keyboard.down('d');
 try {await expect.poll(()=>page.evaluate(()=> (window as any).__NOVA_HARNESS__.snapshot().player.x),{timeout:6000}).toBeGreaterThan(x+10)} finally {await page.keyboard.up('d')}
 await page.evaluate(()=> (window as any).__NOVA_HARNESS__.grantXP(10));await expect(page.locator('#upgrade')).toBeVisible();await expect(page.locator('.choice')).toHaveCount(3);
 await page.locator('.choice').first().click();await expect(page.locator('#upgrade')).toBeHidden();await expect(page.locator('#level')).toHaveText('LV. 2');
 await page.evaluate(()=> (window as any).__NOVA_HARNESS__.setTime(150));await expect(page.locator('#circle')).toContainText('3서클');await expect(page.locator('#awaken')).toBeEnabled();
 await page.keyboard.press('q');await expect(page.locator('#awaken')).toBeDisabled();
 await page.keyboard.press('Escape');await expect(page.locator('#pause-panel')).toBeVisible();await page.getByRole('button',{name:'계속하기',exact:true}).last().click();await expect(page.locator('#pause-panel')).toBeHidden();
 await page.evaluate(()=> (window as any).__NOVA_HARNESS__.setTime(245));await expect(page.locator('#boss-meter')).toBeVisible();
 expect(errors).toEqual([]);
});

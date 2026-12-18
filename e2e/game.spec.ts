import {test,expect} from '@playwright/test';
test('title, movement, XP choice, circle gate, pause and boss',async({page},testInfo)=>{
 const capture=async(name:string)=>page.locator('#arena').screenshot({path:testInfo.outputPath(name+'.png')});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('/?harness=1');await expect(page.getByRole('button',{name:'전투 시작'})).toBeEnabled();
 await capture('title');
 await page.getByRole('button',{name:'전투 시작'}).click();await expect(page.locator('#title')).toBeHidden();
 const start=await page.evaluate(()=> (window as any).__NOVA_HARNESS__.snapshot());
 const x=start.player.x;
 await expect(page.locator('#stage-name')).toContainText('별의 성소');
 await capture('arena');
 await page.keyboard.down('d');
 try {await expect.poll(()=>page.evaluate(()=> (window as any).__NOVA_HARNESS__.snapshot().player.x),{timeout:6000}).toBeGreaterThan(x+10)} finally {await page.keyboard.up('d')}
 expect(await page.evaluate(()=> (window as any).__NOVA_HARNESS__.snapshot().camera.x)).toBeGreaterThan(start.camera.x);
 await page.evaluate(()=> (window as any).__NOVA_HARNESS__.grantXP(20));await expect(page.locator('#upgrade')).toBeVisible();await expect(page.locator('.choice')).toHaveCount(3);
 await capture('upgrade');
 await page.locator('.choice').first().click();await expect(page.locator('#upgrade')).toBeHidden();await expect(page.locator('#level')).toHaveText('LV. 2');
 await page.evaluate(()=> (window as any).__NOVA_HARNESS__.setTime(150));await expect(page.locator('#circle')).toContainText('3서클');await expect(page.locator('#awaken')).toBeEnabled();
 await page.keyboard.press('q');await expect(page.locator('#awaken')).toBeDisabled();
 await page.keyboard.press('Escape');await expect(page.locator('#pause-panel')).toBeVisible();await capture('pause');await page.getByRole('button',{name:'계속하기',exact:true}).last().click();await expect(page.locator('#pause-panel')).toBeHidden();
 await page.evaluate(()=> (window as any).__NOVA_HARNESS__.setTime(245));await expect(page.locator('#boss-meter')).toBeVisible();
 await page.evaluate(()=> (window as any).__NOVA_HARNESS__.setTime(300));
 await expect(page.locator('#result')).toBeVisible();
 await capture('result');
 await page.locator('#retry').click();
 await expect(page.locator('#level')).toHaveText('LV. 1');
 await expect(page.locator('#boss-meter')).toBeHidden();
 expect(errors).toEqual([]);
});

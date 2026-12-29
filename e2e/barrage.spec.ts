import {test,expect} from '@playwright/test';

test('boss pattern and meteor impact are visible together, then clear on victory',async({page},info)=>{
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('/?harness=1');await page.locator('#start').click();
 await page.evaluate(()=>{
   const h=(window as any).__NOVA_HARNESS__;
   h.swarmFixture(4,0);
   h.bossSkillFixture(4);
 });
 await page.waitForFunction(()=>(window as any).__NOVA_HARNESS__.snapshot().charging==='ring');
 await page.locator('[data-ultimate=meteor]').click();
 await page.waitForFunction(()=>{
   const s=(window as any).__NOVA_HARNESS__.snapshot();
   return s.barrage>0&&s.meteorLanded;
 });
 await page.screenshot({path:info.outputPath('meteor-ring.png')});
 await page.waitForFunction(()=>(window as any).__NOVA_HARNESS__.snapshot().barrage>0);
 await page.evaluate(()=>(window as any).__NOVA_HARNESS__.defeatBoss());
 const state=await page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot());
 expect(state.bossDefeated).toBe(true);expect(state.barrage).toBe(0);
 expect(errors).toEqual([]);
});

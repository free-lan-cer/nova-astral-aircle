import {test,expect} from '@playwright/test';
test.use({viewport:{width:844,height:390},isMobile:true,hasTouch:true});

test('black hole and meteor run together with separate clocks and no resource meter',async({page},testInfo)=>{
 await page.goto('/?harness=1');await page.locator('#start').tap();
 await page.evaluate(()=>{
  const h=(window as any).__NOVA_HARNESS__;
  const settle=()=>{for(let i=0;i<5&&h.snapshot().phase==='upgrade';i++)h.choose(h.snapshot().options[0])};
  for(let stage=0;stage<4;stage++){settle();h.setTime(120);settle();h.defeatBoss();settle();h.advanceStage();settle()}
  h.spawn('eclipse',240,0);
 });
 await expect(page.locator('#soul')).toHaveCount(0);
 await page.locator('[data-ultimate=void]').tap();
 await expect(page.locator('[data-ultimate=meteor]')).toBeEnabled();
 await page.locator('[data-ultimate=meteor]').tap();
 await expect(page.locator('#ultimate-list .active')).toHaveCount(2);
 const state=await page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot());
 expect(state.ultimates).toEqual(['void','meteor']);
 expect(state.ultimateCooldowns.void).toBeGreaterThan(27);
 expect(state.ultimateCooldowns.meteor).toBeGreaterThan(39);
 await page.screenshot({path:testInfo.outputPath('combined-ultimates.png')});
 await page.locator('#pause').tap();
 const clocks=await page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().ultimateCooldowns);
 await page.waitForTimeout(120);
 expect(await page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().ultimateCooldowns)).toEqual(clocks);
});

test('twenty stages select their own monster and boss frames',async({page},testInfo)=>{
 test.setTimeout(60000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{localStorage.setItem('nova-easy-cleared','1');localStorage.setItem('nova-normal-cleared','1')});
 await page.goto('/?harness=1');await page.locator('[data-mode=hard]').tap();await page.locator('#start').tap();
 for(let stage=0;stage<20;stage++){
  await page.evaluate(()=>{
   const h=(window as any).__NOVA_HARNESS__;
   if(h.snapshot().phase==='upgrade')h.choose(h.snapshot().options[0]);
   h.spawn('construct',180,0);h.spawn('eclipse',160,-40);
  });
  await page.waitForFunction(stage=>{
   const s=(window as any).__NOVA_HARNESS__.snapshot();
   return s.enemySkins.includes('stage-bosses')&&s.enemyFrames.length>=2&&s.enemyFrames.every((f:number)=>Math.floor(f/4)===stage);
  },stage);
  if([0,1,2,10,19].includes(stage))await page.locator('#arena').screenshot({path:testInfo.outputPath('roster-'+stage+'.png')});
  await page.evaluate(()=>{
   const h=(window as any).__NOVA_HARNESS__;
   h.defeatBoss();if(h.snapshot().phase==='upgrade')h.choose(h.snapshot().options[0]);h.advanceStage();
  });
 }
 await expect(page.locator('#result')).toBeVisible();expect(errors).toEqual([]);
});

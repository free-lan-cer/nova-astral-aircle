import {test,expect} from '@playwright/test';
test('twenty bosses render their authored art, play their own audio and retain walking frames',async({page},testInfo)=>{
 test.setTimeout(90000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{localStorage.setItem('nova-easy-cleared','1');localStorage.setItem('nova-normal-cleared','1')});
 await page.goto('/?harness=1');await page.locator('[data-mode=hard]').click();await page.locator('#start').click();
 for(let stage=0;stage<20;stage++){
  await page.evaluate(stage=>(window as any).__NOVA_HARNESS__.bossSkillFixture(stage),stage);
  const initial=await page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().enemyFrames);
  await page.waitForFunction(initial=>(window as any).__NOVA_HARNESS__.snapshot().enemyFrames.some((f:number,i:number)=>f!==initial[i]),initial);
  await page.waitForFunction(stage=>{
   const s=(window as any).__NOVA_HARNESS__.snapshot();
   return s.bossEffectTextures.includes('boss-skill-'+(stage+1))&&s.playingAudio.includes('boss-skill-'+(stage+1));
  },stage);
  if([0,7,11,15,16,19].includes(stage))await page.locator('#arena').screenshot({path:testInfo.outputPath('boss-'+(stage+1)+'.png')});
 }
 expect(errors).toEqual([]);
});

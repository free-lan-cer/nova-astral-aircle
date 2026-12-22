import {test,expect} from '@playwright/test';

test('landscape home fits the phone viewport without page dragging',async({browser},testInfo)=>{
  for(const [width,height] of [[844,390],[667,375],[568,320]]){
    const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true});
    try{
      const page=await context.newPage();
      await page.goto('/');
      await expect(page.locator('#start')).toBeEnabled();
      const layout=await page.evaluate(()=>{
        const bounds=(selector:string)=>{
          const box=document.querySelector(selector)!.getBoundingClientRect();
          return {top:box.top,bottom:box.bottom,left:box.left,right:box.right};
        };
        return {viewport:[innerWidth,innerHeight],scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],
          home:bounds('#title'),hero:bounds('.hero-card'),cards:bounds('#difficulty-cards'),start:bounds('#start')};
      });
      expect(layout.scroll[0]).toBeLessThanOrEqual(width+1);
      expect(layout.scroll[1]).toBeLessThanOrEqual(height+1);
      for(const box of [layout.hero,layout.cards,layout.start]){
        expect(box.top).toBeGreaterThanOrEqual(-1);
        expect(box.left).toBeGreaterThanOrEqual(-1);
        expect(box.bottom).toBeLessThanOrEqual(height+1);
        expect(box.right).toBeLessThanOrEqual(width+1);
      }
      await page.screenshot({path:testInfo.outputPath(`landscape-home-${width}x${height}.png`)});
      await page.locator('#start').tap();
      await expect(page.locator('#arena')).toBeVisible();
      const combatScroll=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
      expect(combatScroll[0]).toBeLessThanOrEqual(width+1);
      expect(combatScroll[1]).toBeLessThanOrEqual(height+1);
    }finally{await context.close()}
  }
});
test('growth tree spends TP along connected nodes and applies every upgraded branch',async({page},testInfo)=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(String(error)));
  await page.addInitScript(()=>localStorage.setItem('nova-talismans-v1',JSON.stringify({version:2,tp:60,ranks:{},mission:null})));
  await page.goto('/?harness=1');await expect(page.locator('#start')).toBeEnabled();
  await expect(page.locator('#magic-open')).toHaveCount(0);
  await expect(page.locator('#title #talismans-open')).toHaveCount(0);
  await page.locator('#title [data-settings]').click();await page.locator('#talismans-open').click();
  await expect(page.locator('#talisman-tree [data-node]')).toHaveCount(24);
  await page.locator('[data-node=blaze]').click();await expect(page.locator('#grow-node')).toBeDisabled();
  await page.locator('[data-node=ember]').click();await page.locator('#grow-node').click();
  await page.locator('[data-node=blaze]').click();await expect(page.locator('#grow-node')).toBeDisabled();
  for(const id of ['ember','blaze','hourglass','vitality']){
    await page.locator('[data-node='+id+']').click();await page.locator('#grow-node').click();
  }
  await expect(page.locator('#tp-balance')).toHaveText('TP 1');
  await expect(page.locator('#global-bonuses')).toContainText('공격력 +2%');
  await expect(page.locator('#talisman-tree path.grown')).toHaveCount(4);
  await page.screenshot({path:testInfo.outputPath('desktop-tree.png')});
  await page.locator('#talisman-dialog form button').click();await page.locator('#settings form button').click();
  await page.screenshot({path:testInfo.outputPath('desktop-home.png'),fullPage:true});
  await page.locator('#start').click();
  const bonuses=await page.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().bonuses);
  expect(bonuses.attack).toBeCloseTo(.02);expect(bonuses.cooldown).toBeCloseTo(.006);expect(bonuses.health).toBeCloseTo(.01);
  expect(errors).toEqual([]);
});
test('clear TP and growth transfer to a fresh mobile browser without repeating rewards',async({page,browser},testInfo)=>{
  test.setTimeout(60000);
  await page.goto('/?harness=1');await page.locator('#start').click();
  for(let stage=0;stage<10;stage++){
    await page.evaluate(()=>{
      const api=(window as any).__NOVA_HARNESS__;
      if(api.snapshot().phase==='upgrade')api.choose(api.snapshot().options[0]);
      api.setTime(120);
      if(api.snapshot().phase==='upgrade')api.choose(api.snapshot().options[0]);
      api.defeatBoss();
      if(api.snapshot().phase==='upgrade')api.choose(api.snapshot().options[0]);
      api.advanceStage();
    });
  }
  await expect(page.locator('#result-reward')).toContainText('10 TP');
  await page.locator('.top [data-settings]').click();await page.locator('#talismans-open').click();
  await expect(page.locator('#tp-balance')).toHaveText('TP 10');
  await page.locator('[data-node=ember]').click();await page.locator('#grow-node').click();
  await page.locator('#talisman-dialog form button').click();await page.locator('#settings form button').click();
  await page.locator('#result-save').click();
  const code=await page.locator('#save-output').inputValue();expect(code).toMatch(/^NOVA3\./);
  await page.close();
  const destination=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{
    const mobile=await destination.newPage();await mobile.goto('/?harness=1',{waitUntil:'domcontentloaded'});
    await expect(mobile.locator('[data-mode=normal]')).toBeDisabled();await mobile.locator('#save-open').tap();
    await mobile.locator('#save-input').fill('NOVA2.invalid');await expect(mobile.locator('#load-save')).toBeDisabled();
    await mobile.locator('#save-input').fill(code);await expect(mobile.locator('#save-preview')).toContainText('TP 0');
    await mobile.locator('#load-save').tap();await expect(mobile.locator('#save-status')).toContainText('불러왔습니다');
    await mobile.locator('#save-dialog form button').tap();await mobile.reload();
    await expect(mobile.locator('[data-mode=normal]')).toBeEnabled();
    await mobile.locator('#title [data-settings]').tap();await mobile.locator('#talismans-open').tap();
    await expect(mobile.locator('#tp-balance')).toHaveText('TP 0');
    await expect(mobile.locator('[data-node=ember]')).toContainText('1 / 3');
    await mobile.screenshot({path:testInfo.outputPath('mobile-tree.png')});
    await mobile.locator('#talisman-dialog form button').tap();await mobile.locator('#settings form button').tap();
    await mobile.locator('[data-mode=normal]').tap();await mobile.locator('#start').tap();
    expect(await mobile.evaluate(()=>(window as any).__NOVA_HARNESS__.snapshot().bonuses.attack)).toBe(.006);
  }finally{await destination.close()}
});
test.describe('mobile preparation',()=>{
  test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  test('home keeps only stage selection while the growth tree opens through settings',async({page},testInfo)=>{
    await page.goto('/?harness=1');await expect(page.locator('#start')).toBeEnabled();
    await expect(page.locator('#magic-open')).toHaveCount(0);
    await expect(page.locator('#title #talismans-open')).toHaveCount(0);
    await page.screenshot({path:testInfo.outputPath('mobile-home.png'),fullPage:true});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.locator('#title [data-settings]').tap();await page.locator('#talismans-open').tap();
    await page.locator('[data-branch=soul]').tap();await expect(page.locator('[data-node=soul]')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#grow-node')).toBeDisabled();
    await page.screenshot({path:testInfo.outputPath('mobile-tree.png')});
    await page.locator('#talisman-dialog form button').tap();await page.locator('#settings form button').tap();
    await page.setViewportSize({width:844,height:390});await page.locator('#start').scrollIntoViewIfNeeded();
    await page.locator('#start').tap();await expect(page.locator('#title')).toBeHidden();
  });
});
